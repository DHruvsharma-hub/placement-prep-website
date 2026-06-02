const express = require('express');
const router = express.Router();
const { getExperiences, getExperienceById, createExperience, updateExperience, deleteExperience, upvoteExperience, verifyExperience } = require('../controllers/experienceController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.get('/', getExperiences);
router.get('/:id', getExperienceById);
router.post('/', protect, authorize('senior', 'admin'), createExperience);
router.put('/:id', protect, updateExperience);
router.delete('/:id', protect, deleteExperience);
router.put('/:id/upvote', protect, upvoteExperience);
router.put('/:id/verify', protect, authorize('admin'), verifyExperience);

module.exports = router;
