const Experience = require('../models/Experience');
const Company = require('../models/Company');
const Question = require('../models/Question');
const FAQ = require('../models/FAQ');
const User = require('../models/User');
const { successResponse, errorResponse, paginatedResponse } = require('../utils/apiResponse');

// @desc    Get all experiences (with filters)
// @route   GET /api/experiences
// @access  Public
const getExperiences = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, company, roleType, year, outcome, topic } = req.query;
    const filter = { isPublished: true };

    if (company) filter.company = company;
    if (roleType) filter.roleType = roleType;
    if (year) filter.year = parseInt(year);
    if (outcome) filter.outcome = outcome;

    const total = await Experience.countDocuments(filter);
    const experiences = await Experience.find(filter)
      .populate('author', 'name college graduationYear placedAt')
      .populate('company', 'name logo slug industry')
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .sort({ createdAt: -1 });

    return paginatedResponse(res, experiences, total, page, limit);
  } catch (err) {
    next(err);
  }
};

// @desc    Get single experience
// @route   GET /api/experiences/:id
// @access  Public
const getExperienceById = async (req, res, next) => {
  try {
    const experience = await Experience.findById(req.params.id)
      .populate('author', 'name college graduationYear placedAt linkedinUrl profilePhoto')
      .populate('company', 'name logo slug industry rolesOffered');

    if (!experience || !experience.isPublished) return errorResponse(res, 404, 'Experience not found');

    // Increment view count
    experience.views += 1;
    await experience.save();

    return successResponse(res, 200, 'Experience fetched', { experience });
  } catch (err) {
    next(err);
  }
};

// @desc    Submit a new experience (senior only)
// @route   POST /api/experiences
// @access  Private/Senior
const createExperience = async (req, res, next) => {
  try {
    const { company: companyId, rounds, questionsAsked } = req.body;

    const company = await Company.findById(companyId);
    if (!company) return errorResponse(res, 404, 'Company not found');

    const experience = await Experience.create({ ...req.body, author: req.user._id });

    // Update company experience count
    await Company.findByIdAndUpdate(companyId, { $inc: { experienceCount: 1 } });

    // Bump contributor credibility
    await User.findByIdAndUpdate(req.user._id, {
      $inc: { credibilityScore: 10, contributionCount: 1 },
    });

    // Auto-extract questions and upsert into Question bank + FAQ
    if (rounds && rounds.length > 0) {
      for (const round of rounds) {
        if (round.questionsAsked && round.questionsAsked.length > 0) {
          for (const qText of round.questionsAsked) {
            let question = await Question.findOne({ text: qText });
            if (question) {
              question.frequency += 1;
              if (!question.companies.includes(companyId)) question.companies.push(companyId);
              await question.save();
            } else {
              question = await Question.create({
                text: qText,
                topic: 'other',
                companies: [companyId],
                roles: [req.body.role],
                contributedBy: req.user._id,
                source: 'senior_submission',
              });
              await Company.findByIdAndUpdate(companyId, { $inc: { questionCount: 1 } });
            }

            // Upsert FAQ
            await FAQ.findOneAndUpdate(
              { question: question._id, company: companyId },
              { $inc: { frequency: 1 }, lastAsked: new Date() },
              { upsert: true, new: true }
            );
          }
        }
      }
    }

    return successResponse(res, 201, 'Experience submitted successfully', { experience });
  } catch (err) {
    next(err);
  }
};

// @desc    Update experience (author or admin)
// @route   PUT /api/experiences/:id
// @access  Private
const updateExperience = async (req, res, next) => {
  try {
    const experience = await Experience.findById(req.params.id);
    if (!experience) return errorResponse(res, 404, 'Experience not found');

    if (experience.author.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return errorResponse(res, 403, 'Not authorized to update this experience');
    }

    const updated = await Experience.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    return successResponse(res, 200, 'Experience updated', { experience: updated });
  } catch (err) {
    next(err);
  }
};

// @desc    Delete experience
// @route   DELETE /api/experiences/:id
// @access  Private
const deleteExperience = async (req, res, next) => {
  try {
    const experience = await Experience.findById(req.params.id);
    if (!experience) return errorResponse(res, 404, 'Experience not found');

    if (experience.author.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return errorResponse(res, 403, 'Not authorized');
    }

    await experience.deleteOne();
    await Company.findByIdAndUpdate(experience.company, { $inc: { experienceCount: -1 } });
    return successResponse(res, 200, 'Experience deleted');
  } catch (err) {
    next(err);
  }
};

// @desc    Upvote / un-upvote experience
// @route   PUT /api/experiences/:id/upvote
// @access  Private
const upvoteExperience = async (req, res, next) => {
  try {
    const experience = await Experience.findById(req.params.id);
    if (!experience) return errorResponse(res, 404, 'Experience not found');

    const already = experience.upvotes.includes(req.user._id);
    if (already) {
      experience.upvotes.pull(req.user._id);
      experience.upvoteCount = Math.max(0, experience.upvoteCount - 1);
    } else {
      experience.upvotes.push(req.user._id);
      experience.upvoteCount += 1;
      // Give author credibility for receiving upvote
      await User.findByIdAndUpdate(experience.author, { $inc: { credibilityScore: 2 } });
    }
    await experience.save();
    return successResponse(res, 200, already ? 'Upvote removed' : 'Upvoted', {
      upvoteCount: experience.upvoteCount,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Verify experience (admin)
// @route   PUT /api/experiences/:id/verify
// @access  Private/Admin
const verifyExperience = async (req, res, next) => {
  try {
    const experience = await Experience.findByIdAndUpdate(
      req.params.id,
      { isVerified: true, verifiedBy: req.user._id },
      { new: true }
    );
    if (!experience) return errorResponse(res, 404, 'Experience not found');
    return successResponse(res, 200, 'Experience verified', { experience });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getExperiences,
  getExperienceById,
  createExperience,
  updateExperience,
  deleteExperience,
  upvoteExperience,
  verifyExperience,
};
