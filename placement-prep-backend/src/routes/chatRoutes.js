const express = require('express');
const router = express.Router();
const { getConversations, getMessages, startConversation } = require('../controllers/chatController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect); // All chat routes require authentication

router.get('/conversations', getConversations);
router.get('/messages/:conversationId', getMessages);
router.post('/conversations', startConversation);

module.exports = router;
