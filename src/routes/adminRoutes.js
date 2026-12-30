const express = require('express');
const {
  adminAuthMiddleware,
  getCompanyMonthlyReport,
} = require('../controllers/adminController');

const router = express.Router();

router.use(adminAuthMiddleware);

router.get('/reports', getCompanyMonthlyReport);

module.exports = router;
