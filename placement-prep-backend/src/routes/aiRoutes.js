const express = require('express');
const router = express.Router();
const { 
  getRoadmap, 
  resumeMatch, 
  summarizeExperience, 
  getRecommendations,
  getQuestionDifficulty,
  getSelectionProbability
} = require('../controllers/aiController');
const { protect, authorize } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

router.post('/roadmap', protect, getRoadmap);
router.post('/resume-match', protect, upload.single('resume'), resumeMatch);
router.post('/summarize/:experienceId', protect, authorize('admin', 'senior'), summarizeExperience);
router.get('/recommendations', getRecommendations);
router.post('/question-difficulty', protect, getQuestionDifficulty);
router.post('/selection-probability', protect, getSelectionProbability);

module.exports = router;

