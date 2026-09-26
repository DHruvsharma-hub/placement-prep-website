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
    let expectedTags = [...new Set(questions.flatMap((q) => q.tags || []))].filter(Boolean);

    // Fallback to default tags if database has no tags for this company
    if (expectedTags.length === 0) {
      const roleLower = (role || '').toLowerCase();
      if (roleLower.includes('data')) {
        expectedTags = ['python', 'sql', 'machine learning', 'data analysis', 'pandas', 'numpy', 'statistics', 'git'];
      } else if (roleLower.includes('sde') || roleLower.includes('software') || roleLower.includes('web') || roleLower.includes('developer')) {
        expectedTags = ['algorithms', 'data structures', 'javascript', 'python', 'java', 'react', 'node.js', 'sql', 'git', 'problem solving'];
      } else {
        expectedTags = ['algorithms', 'data structures', 'problem solving', 'git', 'communication', 'software engineering'];
      }
    }

    let skillsArray = [];
    if (typeof skills === 'string') {
      skillsArray = skills.split(',').map((s) => s.trim()).filter(Boolean);
    } else if (Array.isArray(skills)) {
      skillsArray = skills;
    } else if (req.user?.skills) {
      skillsArray = req.user.skills;
    }

    const userSkillsLower = skillsArray.map((s) => s.toLowerCase());
    const matched = expectedTags.filter((t) => userSkillsLower.includes(t.toLowerCase()));
    const missing = expectedTags.filter((t) => !userSkillsLower.includes(t.toLowerCase())).slice(0, 10);

    const matchPercent = expectedTags.length
      ? Math.round((matched.length / expectedTags.length) * 100)
      : 0;

    let mlResult = null;
    let finalMatchPercent = matchPercent;
    let finalMatched = matched;
    let finalMissing = missing;

    try {
      const mlPayload = {
        user_skills: userSkillsLower,
        company: company.name,
        role,
        expected_topics: expectedTags,
      };

      if (req.file) {
        const filePath = req.file.path;
        if (filePath.startsWith('http://') || filePath.startsWith('https://')) {
          mlPayload.resume_url = filePath;
        } else {
          const path = require('path');
          mlPayload.resume_path = path.resolve(filePath);
        }
      }

      const mlRes = await axios.post(`${ML_URL}/predict/resume-match`, mlPayload, { timeout: 8000 });
      mlResult = mlRes.data;
      if (mlResult) {
        finalMatchPercent = mlResult.match_score !== undefined ? mlResult.match_score : finalMatchPercent;
        finalMatched = mlResult.matched || finalMatched;
        finalMissing = mlResult.missing || finalMissing;
      }
    } catch (err) {
      console.error('ML service resume-match prediction failed:', err.message);
    }

    return successResponse(res, 200, 'Resume match result', {
      matchPercent: finalMatchPercent,
      matched: finalMatched,
      missing: finalMissing,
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

// @desc    Predict question difficulty
// @route   POST /api/ai/question-difficulty
// @access  Private
const getQuestionDifficulty = async (req, res, next) => {
  try {
    const { text } = req.body;
    if (!text) return errorResponse(res, 400, 'Question text is required');

    let difficulty = 'medium';
    let confidence = 50.0;
    let modelUsed = 'nodejs_fallback';

    try {
      const mlRes = await axios.post(`${ML_URL}/predict/question-difficulty`, { text }, { timeout: 5000 });
      if (mlRes.data) {
        difficulty = mlRes.data.difficulty || difficulty;
        confidence = mlRes.data.confidence !== undefined ? mlRes.data.confidence : confidence;
        modelUsed = mlRes.data.model_used || modelUsed;
      }
    } catch (err) {
      console.error('ML service question-difficulty prediction failed, using fallback:', err.message);
      const textLower = text.toLowerCase();
      if (['design', 'dynamic programming', 'dijkstra', 'shortest path', 'optimize', 'cache', 'concurrency'].some(k => textLower.includes(k))) {
        difficulty = 'hard';
        confidence = 65.0;
      } else if (['what is', 'explain', 'difference between', 'simple', 'define', 'basic'].some(k => textLower.includes(k))) {
        difficulty = 'easy';
        confidence = 70.0;
      }
    }

    return successResponse(res, 200, 'Question difficulty predicted', {
      difficulty,
      confidence,
      modelUsed
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Predict selection probability for student dashboard
// @route   POST /api/ai/selection-probability
// @access  Private
const getSelectionProbability = async (req, res, next) => {
  try {
    const { companyId, role, prepWeeks, resumeMatchScore, numTopicsCovered } = req.body;
    if (!companyId) return errorResponse(res, 400, 'Company ID is required');

    const company = await Company.findById(companyId);
    if (!company) return errorResponse(res, 404, 'Company not found');

    const experiences = await Experience.find({ company: companyId, isPublished: true }).select('difficultyRating');
    let avgDifficulty = 3.0;
    if (experiences.length > 0) {
      const sum = experiences.reduce((acc, exp) => acc + (exp.difficultyRating || 3), 0);
      avgDifficulty = sum / experiences.length;
    }

    let probability = 50.0;
    let contributingFactors = [];
    let modelUsed = 'nodejs_fallback';

    try {
      const mlRes = await axios.post(`${ML_URL}/predict/selection-probability`, {
        company_industry: company.industry || 'product',
        role_type: (role || '').toLowerCase().includes('intern') ? 'intern' : 'fulltime',
        prep_weeks: prepWeeks || 4,
        difficulty_rating: avgDifficulty,
        num_topics_covered: numTopicsCovered || 3,
        resume_match_score: resumeMatchScore || 70
      }, { timeout: 5000 });

      if (mlRes.data) {
        probability = mlRes.data.probability !== undefined ? mlRes.data.probability : probability;
        contributingFactors = mlRes.data.contributing_factors || contributingFactors;
        modelUsed = mlRes.data.model_used || modelUsed;
      }
    } catch (err) {
      console.error('ML service selection-probability prediction failed, using fallback:', err.message);
      const pWeeks = prepWeeks || 4;
      const rmScore = resumeMatchScore || 70;
      const topics = numTopicsCovered || 3;
      const score = (rmScore * 0.5) + (Math.min(pWeeks, 12) * 3) + (Math.min(topics, 8) * 3);
      probability = Math.min(Math.max(score, 15), 95);
      contributingFactors = [
        { factor: 'resume_match_score', importance: 50.0 },
        { factor: 'prep_weeks', importance: 30.0 },
        { factor: 'num_topics_covered', importance: 20.0 }
      ];
    }

    return successResponse(res, 200, 'Selection probability predicted', {
      probability,
      contributingFactors,
      modelUsed
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { 
  getRoadmap, 
  resumeMatch, 
  summarizeExperience, 
  getRecommendations,
  getQuestionDifficulty,
  getSelectionProbability
};

