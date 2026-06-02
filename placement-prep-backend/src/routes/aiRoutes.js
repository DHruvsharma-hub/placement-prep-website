const express = require('express');
const router = express.Router();
const { getRoadmap, resumeMatch, summarizeExperience, getRecommendations } = require('../controllers/aiController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.post('/roadmap', protect, getRoadmap);
router.post('/resume-match', protect, resumeMatch);
router.post('/summarize/:experienceId', protect, authorize('admin', 'senior'), summarizeExperience);
router.get('/recommendations', getRecommendations);

module.exports = router;
