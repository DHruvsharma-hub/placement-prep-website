const Company = require('../models/Company');
const Experience = require('../models/Experience');
const Question = require('../models/Question');
const { successResponse, errorResponse, paginatedResponse } = require('../utils/apiResponse');

// @desc    Get all companies
// @route   GET /api/companies
// @access  Public
const getCompanies = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, industry, difficulty, search } = req.query;
    const filter = { isActive: true };
    if (industry) filter.industry = industry;
    if (difficulty) filter.difficulty = difficulty;
    if (search) filter.name = new RegExp(search, 'i');

    const total = await Company.countDocuments(filter);
    const companiesList = await Company.find(filter)
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    // Calculate actual counts for each company dynamically
    const companies = await Promise.all(companiesList.map(async (company) => {
      const companyObj = company.toObject();
      companyObj.experienceCount = await Experience.countDocuments({ company: company._id, isPublished: true });
      companyObj.questionCount = await Question.countDocuments({ companies: company._id });
      return companyObj;
    }));

    // Sort by experienceCount descending
    companies.sort((a, b) => b.experienceCount - a.experienceCount);

    return paginatedResponse(res, companies, total, page, limit);
  } catch (err) {
    next(err);
  }
};

// @desc    Get single company by slug
// @route   GET /api/companies/:slug
// @access  Public
const getCompanyBySlug = async (req, res, next) => {
  try {
    const company = await Company.findOne({ slug: req.params.slug, isActive: true });
    if (!company) return errorResponse(res, 404, 'Company not found');

    // Recent experiences
    const recentExperiences = await Experience.find({ company: company._id, isPublished: true })
      .populate('author', 'name college graduationYear')
      .sort({ createdAt: -1 })
      .limit(5);

    // Top questions
    const topQuestions = await Question.find({ companies: company._id })
      .sort({ frequency: -1 })
      .limit(10);

    const companyObj = company.toObject();
    companyObj.experienceCount = await Experience.countDocuments({ company: company._id, isPublished: true });
    companyObj.questionCount = await Question.countDocuments({ companies: company._id });

    return successResponse(res, 200, 'Company fetched', { company: companyObj, recentExperiences, topQuestions });
  } catch (err) {
    next(err);
  }
};

// @desc    Create company (admin)
// @route   POST /api/companies
// @access  Private/Admin
const createCompany = async (req, res, next) => {
  try {
    const company = await Company.create(req.body);
    return successResponse(res, 201, 'Company created', { company });
  } catch (err) {
    next(err);
  }
};

// @desc    Update company (admin)
// @route   PUT /api/companies/:id
// @access  Private/Admin
const updateCompany = async (req, res, next) => {
  try {
    const company = await Company.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!company) return errorResponse(res, 404, 'Company not found');
    return successResponse(res, 200, 'Company updated', { company });
  } catch (err) {
    next(err);
  }
};

// @desc    Delete company (admin)
// @route   DELETE /api/companies/:id
// @access  Private/Admin
const deleteCompany = async (req, res, next) => {
  try {
    const company = await Company.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
    if (!company) return errorResponse(res, 404, 'Company not found');
    return successResponse(res, 200, 'Company removed');
  } catch (err) {
    next(err);
  }
};

module.exports = { getCompanies, getCompanyBySlug, createCompany, updateCompany, deleteCompany };
