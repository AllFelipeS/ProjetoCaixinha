const crypto = require('crypto');
const Receipt = require('../models/Receipt');

function isValidAdminKey(providedKey) {
  const expectedKey = process.env.ADMIN_API_KEY;
  if (!expectedKey || typeof providedKey !== 'string') {
    return false;
  }

  const providedBuffer = Buffer.from(providedKey);
  const expectedBuffer = Buffer.from(expectedKey);

  if (providedBuffer.length !== expectedBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(providedBuffer, expectedBuffer);
}

function adminAuthMiddleware(req, res, next) {
  if (!process.env.ADMIN_API_KEY) {
    return res.status(503).json({
      message: 'ADMIN_API_KEY não configurada no servidor.',
    });
  }

  const providedKey = req.headers['x-admin-key'];
  if (!isValidAdminKey(providedKey)) {
    return res.status(401).json({
      message: 'Chave administrativa inválida ou não fornecida.',
    });
  }

  return next();
}

async function getCompanyMonthlyReport(req, res, next) {
  try {
    const { company, month, year } = req.query;

    if (typeof company !== 'string' || !company.trim()) {
      return res.status(400).json({ message: 'Parâmetro company é obrigatório.' });
    }

    const parsedMonth = Number(month);
    const parsedYear = Number(year);

    if (!Number.isInteger(parsedMonth) || parsedMonth < 1 || parsedMonth > 12) {
      return res.status(400).json({ message: 'Parâmetro month deve ser um inteiro entre 1 e 12.' });
    }

    if (!Number.isInteger(parsedYear) || parsedYear < 2000 || parsedYear > 2100) {
      return res.status(400).json({ message: 'Parâmetro year inválido.' });
    }

    const cleanCompany = company.trim();
    const companyNormalized = cleanCompany.toLowerCase();

    const monthPadded = String(parsedMonth).padStart(2, '0');
    const lastDayOfMonth = new Date(Date.UTC(parsedYear, parsedMonth, 0)).getUTCDate();
    const startDate = new Date(`${parsedYear}-${monthPadded}-01T00:00:00.000-03:00`);
    const endDate = new Date(
      `${parsedYear}-${monthPadded}-${String(lastDayOfMonth).padStart(2, '0')}T23:59:59.999-03:00`
    );

    const receipts = await Receipt.find({
      companyNormalized,
      $or: [
        { date: { $gte: startDate, $lte: endDate } },
        { date: { $exists: false }, capturedAt: { $gte: startDate, $lte: endDate } },
      ],
    })
      .populate('userId', 'name company')
      .sort({ date: 1, createdAt: 1 });

    const totalAmount = Number(
      receipts
        .reduce((sum, item) => sum + (Number(item.amount) || 0), 0)
        .toFixed(2)
    );

    const formattedReceipts = receipts.map((item) => ({
      id: item._id,
      collaborator: item.userId?.name || 'Desconhecido',
      company: item.company || item.userId?.company || cleanCompany,
      date: item.date || item.capturedAt || item.createdAt,
      description: item.description || '',
      amount: item.amount,
      comment: item.comment || '',
      status: item.status || 'open',
      closedAt: item.closedAt || null,
      isPossibleDuplicate: Boolean(item.isPossibleDuplicate),
      imageUrl: item.imageUrl || '',
    }));

    return res.status(200).json({
      company: formattedReceipts[0]?.company || cleanCompany,
      month: parsedMonth,
      year: parsedYear,
      totalReceipts: formattedReceipts.length,
      totalAmount,
      receipts: formattedReceipts,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  adminAuthMiddleware,
  getCompanyMonthlyReport,
};
