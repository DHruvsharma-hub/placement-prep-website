const Question = require('../models/Question');
const Company = require('../models/Company');
const User = require('../models/User');
const { successResponse, errorResponse, paginatedResponse } = require('../utils/apiResponse');

// @desc    Get all questions
// @route   GET /api/questions
// @access  Public
const getQuestions = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, topic, difficulty, company, search } = req.query;
    const filter = {};

    if (topic) filter.topic = topic;
    if (difficulty) filter.difficulty = difficulty;
    if (company) filter.companies = company;
    if (search) filter.text = new RegExp(search, 'i');

    const total = await Question.countDocuments(filter);
    const questions = await Question.find(filter)
      .populate('companies', 'name slug logo')
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .sort({ frequency: -1 });

    return paginatedResponse(res, questions, total, page, limit);
  } catch (err) {
    next(err);
  }
};

// @desc    Get single question
// @route   GET /api/questions/:id
// @access  Public
const getQuestionById = async (req, res, next) => {
  try {
    const question = await Question.findById(req.params.id).populate('companies', 'name slug logo');
    if (!question) return errorResponse(res, 404, 'Question not found');
    return successResponse(res, 200, 'Question fetched', { question });
  } catch (err) {
    next(err);
  }
};

// @desc    Add question to bank
// @route   POST /api/questions
// @access  Private/Senior,Admin
const createQuestion = async (req, res, next) => {
  try {
    const question = await Question.create({ ...req.body, contributedBy: req.user._id });

    if (req.body.companies) {
      await Company.updateMany(
        { _id: { $in: req.body.companies } },
        { $inc: { questionCount: 1 } }
      );
    }

    await User.findByIdAndUpdate(req.user._id, { $inc: { credibilityScore: 5, contributionCount: 1 } });

    return successResponse(res, 201, 'Question added', { question });
  } catch (err) {
    next(err);
  }
};

// @desc    Update question
// @route   PUT /api/questions/:id
// @access  Private/Admin
const updateQuestion = async (req, res, next) => {
  try {
    const question = await Question.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!question) return errorResponse(res, 404, 'Question not found');
    return successResponse(res, 200, 'Question updated', { question });
  } catch (err) {
    next(err);
  }
};

// @desc    Delete question
// @route   DELETE /api/questions/:id
// @access  Private/Admin
const deleteQuestion = async (req, res, next) => {
  try {
    const question = await Question.findByIdAndDelete(req.params.id);
    if (!question) return errorResponse(res, 404, 'Question not found');
    return successResponse(res, 200, 'Question deleted');
  } catch (err) {
    next(err);
  }
};

// @desc    Upvote question
// @route   PUT /api/questions/:id/upvote
// @access  Private
const upvoteQuestion = async (req, res, next) => {
  try {
    const question = await Question.findById(req.params.id);
    if (!question) return errorResponse(res, 404, 'Question not found');

    const already = question.upvotes.includes(req.user._id);
    if (already) {
      question.upvotes.pull(req.user._id);
      question.upvoteCount = Math.max(0, question.upvoteCount - 1);
    } else {
      question.upvotes.push(req.user._id);
      question.upvoteCount += 1;
    }
    await question.save();
    return successResponse(res, 200, already ? 'Upvote removed' : 'Upvoted', {
      upvoteCount: question.upvoteCount,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get questions grouped by topic for a company
// @route   GET /api/questions/company/:companyId/topics
// @access  Public
const getQuestionsByTopic = async (req, res, next) => {
  try {
    const grouped = await Question.aggregate([
      { $match: { companies: require('mongoose').Types.ObjectId(req.params.companyId) } },
      { $group: { _id: '$topic', questions: { $push: '$$ROOT' }, count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);
    return successResponse(res, 200, 'Questions by topic', { grouped });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getQuestions,
  getQuestionById,
  createQuestion,
  updateQuestion,
  deleteQuestion,
  upvoteQuestion,
  getQuestionsByTopic,
};
