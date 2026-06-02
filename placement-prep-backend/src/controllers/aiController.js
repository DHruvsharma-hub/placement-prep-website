const axios = require('axios');
const Experience = require('../models/Experience');
const Question = require('../models/Question');
const Company = require('../models/Company');
const { successResponse, errorResponse } = require('../utils/apiResponse');

const ML_URL = process.env.ML_SERVICE_URL || 'http://localhost:5001';

// @desc    Get personalized prep roadmap
// @route   POST /api/ai/roadmap
// @access  Private
const getRoadmap = async (req, res, next) => {
  try {
    const { companyId, role, prepWeeks } = req.body;

    const company = await Company.findById(companyId);
    if (!company) return errorResponse(res, 404, 'Company not found');

    // Gather data for ML model
    const topQuestions = await Question.find({ companies: companyId })
      .sort({ frequency: -1 })
      .limit(30)
      .select('text topic difficulty frequency');

    const recentExperiences = await Experience.find({ company: companyId, isPublished: true })
      .sort({ createdAt: -1 })
      .limit(10)
      .select('rounds overallPreparation resourcesUsed difficultyRating');

    let mlPrediction = null;
    try {
      const mlRes = await axios.post(`${ML_URL}/predict/roadmap`, {
        company: company.name,
        role,
        prep_weeks: prepWeeks,
        top_questions: topQuestions,
      }, { timeout: 5000 });
      mlPrediction = mlRes.data;
    } catch {
      // ML service unavailable — fall back to frequency-based logic
    }

    // Frequency-based fallback roadmap
    const topicFrequency = {};
    topQuestions.forEach((q) => {
      topicFrequency[q.topic] = (topicFrequency[q.topic] || 0) + q.frequency;
    });
    const sortedTopics = Object.entries(topicFrequency).sort((a, b) => b[1] - a[1]);

    const roadmap = {
      company: company.name,
      role,
      prepWeeks,
      topicsToFocus: sortedTopics.map(([topic, freq]) => ({ topic, priority: freq })),
      mustDoQuestions: topQuestions.slice(0, 10),
      prepTips: recentExperiences.flatMap((e) => e.overallPreparation ? [e.overallPreparation] : []).slice(0, 5),
      resources: [...new Set(recentExperiences.flatMap((e) => e.resourcesUsed || []))].slice(0, 8),
      mlPrediction,
    };

    return successResponse(res, 200, 'Roadmap generated', { roadmap });
  } catch (err) {
    next(err);
  }
};

// @desc    Resume skill matcher
// @route   POST /api/ai/resume-match
// @access  Private
const resumeMatch = async (req, res, next) => {
  try {
    const { companyId, role, skills } = req.body;

    const company = await Company.findById(companyId);
    if (!company) return errorResponse(res, 404, 'Company not found');

    // Build expected skill set from question bank tags
    const questions = await Question.find({ companies: companyId }).select('tags topic');
    const expectedTopics = [...new Set(questions.map((q) => q.topic))];
    const expectedTags = [...new Set(questions.flatMap((q) => q.tags))];

    const userSkillsLower = (skills || req.user?.skills || []).map((s) => s.toLowerCase());
    const matched = expectedTags.filter((t) => userSkillsLower.includes(t.toLowerCase()));
    const missing = expectedTags.filter((t) => !userSkillsLower.includes(t.toLowerCase())).slice(0, 10);

    const matchPercent = expectedTags.length
      ? Math.round((matched.length / expectedTags.length) * 100)
      : 0;

    let mlResult = null;
    try {
      const mlRes = await axios.post(`${ML_URL}/predict/resume-match`, {
        user_skills: userSkillsLower,
        company: company.name,
        role,
        expected_topics: expectedTopics,
      }, { timeout: 5000 });
      mlResult = mlRes.data;
    } catch {
      // ML service unavailable
    }

    return successResponse(res, 200, 'Resume match result', {
      matchPercent,
      matched,
      missing,
      expectedTopics,
      mlResult,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Summarize an interview experience using ML
// @route   POST /api/ai/summarize/:experienceId
// @access  Private/Admin,Senior
const summarizeExperience = async (req, res, next) => {
  try {
    const experience = await Experience.findById(req.params.experienceId)
      .populate('company', 'name')
      .populate('author', 'name');

    if (!experience) return errorResponse(res, 404, 'Experience not found');

    try {
      const mlRes = await axios.post(`${ML_URL}/summarize`, {
        experience: {
          company: experience.company.name,
          role: experience.role,
          rounds: experience.rounds,
          overallPreparation: experience.overallPreparation,
          outcome: experience.outcome,
        },
      }, { timeout: 8000 });

      experience.summary = mlRes.data.summary;
      await experience.save();

      return successResponse(res, 200, 'Summary generated', { summary: mlRes.data.summary });
    } catch {
      return errorResponse(res, 503, 'ML summarization service unavailable');
    }
  } catch (err) {
    next(err);
  }
};

// @desc    Get smart question recommendations
// @route   GET /api/ai/recommendations
// @access  Private
const getRecommendations = async (req, res, next) => {
  try {
    const { companyId, topic, limit = 10 } = req.query;
    const filter = {};
    if (companyId) filter.companies = companyId;
    if (topic) filter.topic = topic;

    const questions = await Question.find(filter)
      .sort({ frequency: -1, upvoteCount: -1 })
      .limit(parseInt(limit))
      .populate('companies', 'name slug');

    return successResponse(res, 200, 'Recommendations fetched', { questions });
  } catch (err) {
    next(err);
  }
};

module.exports = { getRoadmap, resumeMatch, summarizeExperience, getRecommendations };
