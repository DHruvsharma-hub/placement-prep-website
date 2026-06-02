const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const User = require('./models/User');
const Message = require('./models/Message');
const Conversation = require('./models/Conversation');

const initSocket = (server) => {
  const io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:3000',
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  // Socket middleware for authentication
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token || socket.handshake.query?.token;
      if (!token) {
        return next(new Error('Authentication error: Token is required'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id);
      if (!user || !user.isActive) {
        return next(new Error('Authentication error: User not found or inactive'));
      }

      socket.user = user;
      next();
    } catch (err) {
      next(new Error('Authentication error: Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.user._id.toString();
    console.log(`User connected: ${socket.user.name} (${userId})`);
    
    // Join the user to a private room based on their userId
    socket.join(userId);

    // Handle incoming messages
    socket.on('send_message', async (data) => {
      try {
        const { recipientId, text } = data;
        if (!recipientId || !text) return;

        // Find or create conversation
        let conversation = await Conversation.findOne({
          participants: { $all: [userId, recipientId] }
        });

        if (!conversation) {
          conversation = await Conversation.create({
            participants: [userId, recipientId]
          });
        }

        // Create new message
        const message = await Message.create({
          conversation: conversation._id,
          sender: userId,
          recipient: recipientId,
          text
        });

        // Update conversation lastMessage
        conversation.lastMessage = message._id;
        await conversation.save();

        const populatedMessage = {
          _id: message._id,
          conversation: message.conversation,
          sender: userId,
          recipient: recipientId,
          text: message.text,
          createdAt: message.createdAt,
          isRead: message.isRead
        };

        // Emit to recipient's private room
        io.to(recipientId).emit('receive_message', populatedMessage);
        
        // Emit confirmation back to sender
        socket.emit('message_sent', populatedMessage);

      } catch (error) {
        console.error('Socket error in send_message:', error);
        socket.emit('send_message_error', { message: 'Failed to send message' });
      }
    });

    socket.on('disconnect', () => {
      console.log(`User disconnected: ${socket.user.name} (${userId})`);
    });
  });

  return io;
};

module.exports = initSocket;
