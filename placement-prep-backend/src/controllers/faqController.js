const FAQ = require('../models/FAQ');
const { successResponse, errorResponse } = require('../utils/apiResponse');

// @desc    Get FAQs for a company (sorted by frequency)
// @route   GET /api/faqs?company=:id
// @access  Public
const getFAQs = async (req, res, next) => {
  try {
    const { company, role, limit = 20 } = req.query;
    const filter = {};
    if (company) filter.company = company;
    if (role) filter.role = role;

    const faqs = await FAQ.find(filter)
      .populate({ path: 'question', populate: { path: 'companies', select: 'name slug' } })
      .populate('company', 'name slug')
      .sort({ frequency: -1 })
      .limit(parseInt(limit));

    return successResponse(res, 200, 'FAQs fetched', { faqs });
  } catch (err) {
    next(err);
  }
};

// @desc    Get must-do / high priority FAQs
// @route   GET /api/faqs/priority
// @access  Public
const getPriorityFAQs = async (req, res, next) => {
  try {
    const { company } = req.query;
    const filter = { priority: { $in: ['high', 'must_do'] } };
    if (company) filter.company = company;

    const faqs = await FAQ.find(filter)
      .populate('question')
      .populate('company', 'name slug')
      .sort({ frequency: -1 });

    return successResponse(res, 200, 'Priority FAQs fetched', { faqs });
  } catch (err) {
    next(err);
  }
};

// @desc    Update FAQ priority (admin)
// @route   PUT /api/faqs/:id/priority
// @access  Private/Admin
const updateFAQPriority = async (req, res, next) => {
  try {
    const faq = await FAQ.findByIdAndUpdate(
      req.params.id,
      { priority: req.body.priority },
      { new: true }
    );
    if (!faq) return errorResponse(res, 404, 'FAQ not found');
    return successResponse(res, 200, 'Priority updated', { faq });
  } catch (err) {
    next(err);
  }
};

module.exports = { getFAQs, getPriorityFAQs, updateFAQPriority };
