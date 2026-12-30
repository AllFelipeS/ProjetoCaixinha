const express = require('express');
const authMiddleware = require('../middlewares/authMiddleware');
const upload = require('../middlewares/uploadMiddleware');
const receiptController = require('../controllers/receiptController');

const router = express.Router();

router.use(authMiddleware);

router.get('/', receiptController.getDashboard);
router.post('/', upload.single('image'), receiptController.createReceipt);
router.post('/close', receiptController.closeReceipts);
router.delete('/open', receiptController.deleteOpenReceipts);
router.get('/dashboard', receiptController.getDashboard);
router.get('/whatsapp-summary', receiptController.getWhatsappSummary);
router.put('/:id', upload.single('image'), receiptController.updateReceipt);
router.patch('/:id', upload.single('image'), receiptController.updateReceipt);

module.exports = router;
