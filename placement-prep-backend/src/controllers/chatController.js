const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const User = require('../models/User');
const { successResponse, errorResponse } = require('../utils/apiResponse');

// @desc    Get all conversations for user
// @route   GET /api/chats/conversations
// @access  Private
const getConversations = async (req, res, next) => {
  try {
    const userId = req.user._id;

    const conversations = await Conversation.find({
      participants: userId
    })
      .populate('participants', 'name college graduationYear placedAt profilePhoto role')
      .populate({
        path: 'lastMessage',
        select: 'text sender recipient isRead createdAt'
      })
      .sort({ updatedAt: -1 });

    return successResponse(res, 200, 'Conversations fetched successfully', { conversations });
  } catch (err) {
    next(err);
  }
};

// @desc    Get messages for a conversation
// @route   GET /api/chats/messages/:conversationId
// @access  Private
const getMessages = async (req, res, next) => {
  try {
    const { conversationId } = req.params;
    const userId = req.user._id;

    // Verify user is participant in conversation
    const conversation = await Conversation.findOne({
      _id: conversationId,
      participants: userId
    });

    if (!conversation) {
      return errorResponse(res, 403, 'Not authorized to view this conversation');
    }

    const messages = await Message.find({ conversation: conversationId })
      .sort({ createdAt: 1 })
      .limit(100);

    // Optionally mark messages sent to this user as read
    await Message.updateMany(
      { conversation: conversationId, recipient: userId, isRead: false },
      { $set: { isRead: true } }
    );

    return successResponse(res, 200, 'Messages fetched successfully', { messages });
  } catch (err) {
    next(err);
  }
};

// @desc    Start/Get conversation with recipient
// @route   POST /api/chats/conversations
// @access  Private
const startConversation = async (req, res, next) => {
  try {
    const { recipientId } = req.body;
    const userId = req.user._id;

    if (!recipientId) {
      return errorResponse(res, 400, 'Recipient ID is required');
    }

    if (userId.toString() === recipientId.toString()) {
      return errorResponse(res, 400, 'Cannot start conversation with yourself');
    }

    // Verify recipient exists
    const recipient = await User.findById(recipientId);
    if (!recipient) {
      return errorResponse(res, 404, 'Recipient not found');
    }

    // Check if conversation already exists
    let conversation = await Conversation.findOne({
      participants: { $all: [userId, recipientId] }
    }).populate('participants', 'name college graduationYear placedAt profilePhoto role');

    if (!conversation) {
      conversation = await Conversation.create({
        participants: [userId, recipientId]
      });
      conversation = await Conversation.findById(conversation._id)
        .populate('participants', 'name college graduationYear placedAt profilePhoto role');
    }

    return successResponse(res, 200, 'Conversation created/retrieved', { conversation });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getConversations,
  getMessages,
  startConversation
};
