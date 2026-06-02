const express = require('express');
const router = express.Router();
const { getCompanies, getCompanyBySlug, createCompany, updateCompany, deleteCompany } = require('../controllers/companyController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.get('/', getCompanies);
router.get('/:slug', getCompanyBySlug);
router.post('/', protect, authorize('admin', 'tpo'), createCompany);
router.put('/:id', protect, authorize('admin', 'tpo'), updateCompany);
router.delete('/:id', protect, authorize('admin'), deleteCompany);

module.exports = router;
