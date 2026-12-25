const express = require('express');
const authMiddleware = require('../middlewares/authMiddleware');
const upload = require('../middlewares/uploadMiddleware');
const receiptController = require('../controllers/receiptController');

const router = express.Router();

router.use(authMiddleware);

router.post('/', upload.single('image'), receiptController.createReceipt);
router.get('/dashboard', receiptController.getDashboard);
router.get('/whatsapp-summary', receiptController.getWhatsappSummary);

module.exports = router;
