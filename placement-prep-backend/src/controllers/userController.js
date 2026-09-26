const User = require('../models/User');
const Experience = require('../models/Experience');
const { successResponse, errorResponse, paginatedResponse } = require('../utils/apiResponse');

// @desc    Get all users (admin)
// @route   GET /api/users
// @access  Private/Admin
const getUsers = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, role, college } = req.query;
    const filter = {};
    if (role) filter.role = role;
    if (college) filter.college = new RegExp(college, 'i');

    const total = await User.countDocuments(filter);
    const users = await User.find(filter)
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .sort({ createdAt: -1 });

    return paginatedResponse(res, users, total, page, limit);
  } catch (err) {
    next(err);
  }
};

// @desc    Get single user profile
// @route   GET /api/users/:id
// @access  Public
const getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return errorResponse(res, 404, 'User not found');
    return successResponse(res, 200, 'User fetched', { user });
  } catch (err) {
    next(err);
  }
};

// @desc    Update own profile
// @route   PUT /api/users/profile
// @access  Private
const updateProfile = async (req, res, next) => {
  try {
    const allowed = ['name', 'college', 'graduationYear', 'branch', 'linkedinUrl', 'bio', 'skills', 'placedAt', 'placementYear'];
    const updates = {};
    allowed.forEach((field) => {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    });

    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true });
    return successResponse(res, 200, 'Profile updated', { user });
  } catch (err) {
    next(err);
  }
};

// @desc    Upload resume
// @route   PUT /api/users/resume
// @access  Private
const uploadResume = async (req, res, next) => {
  try {
    if (!req.file) return errorResponse(res, 400, 'No file uploaded');
    
    // Determine path based on Cloudinary vs local upload
    const isCloudinary = req.file.path.startsWith('http');
    const resumeUrl = isCloudinary 
      ? req.file.path 
      : `/uploads/${req.file.filename}`;

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { resumeUrl },
      { new: true }
    );
    return successResponse(res, 200, 'Resume uploaded', { resumeUrl: user.resumeUrl });
  } catch (err) {
    next(err);
  }
};

// @desc    Get senior leaderboard by credibility score
// @route   GET /api/users/leaderboard
// @access  Public
const getLeaderboard = async (req, res, next) => {
  try {
    const seniors = await User.find({ role: 'senior', isActive: true })
      .select('name college placedAt placementYear credibilityScore contributionCount profilePhoto')
      .sort({ credibilityScore: -1 })
      .limit(20);
    return successResponse(res, 200, 'Leaderboard fetched', { seniors });
  } catch (err) {
    next(err);
  }
};

// @desc    Get experiences by a specific senior
// @route   GET /api/users/:id/experiences
// @access  Public
const getUserExperiences = async (req, res, next) => {
  try {
    const experiences = await Experience.find({ author: req.params.id, isPublished: true })
      .populate('company', 'name logo slug')
      .sort({ createdAt: -1 });
    return successResponse(res, 200, 'Experiences fetched', { experiences });
  } catch (err) {
    next(err);
  }
};

// @desc    Delete user (admin)
// @route   DELETE /api/users/:id
// @access  Private/Admin
const deleteUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return errorResponse(res, 404, 'User not found');
    user.isActive = false;
    await user.save();
    return successResponse(res, 200, 'User deactivated');
  } catch (err) {
    next(err);
  }
};

module.exports = { getUsers, getUserById, updateProfile, uploadResume, getLeaderboard, getUserExperiences, deleteUser };
