const express = require('express');
const router = express.Router();
const { getFAQs, getPriorityFAQs, updateFAQPriority } = require('../controllers/faqController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.get('/', getFAQs);
router.get('/priority', getPriorityFAQs);
router.put('/:id/priority', protect, authorize('admin'), updateFAQPriority);

module.exports = router;
