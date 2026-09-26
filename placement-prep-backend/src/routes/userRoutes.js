const express = require('express');
const router = express.Router();
const { getUsers, getUserById, updateProfile, uploadResume, getLeaderboard, getUserExperiences, deleteUser } = require('../controllers/userController');
const { protect, authorize } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

router.get('/leaderboard', getLeaderboard);
router.get('/', protect, authorize('admin'), getUsers);
router.get('/:id', getUserById);
router.get('/:id/experiences', getUserExperiences);
router.put('/profile', protect, updateProfile);
router.put('/resume', protect, upload.single('resume'), uploadResume);
router.delete('/:id', protect, authorize('admin'), deleteUser);

module.exports = router;
