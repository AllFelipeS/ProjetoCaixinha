const mongoose = require('mongoose');
const Receipt = require('../models/Receipt');
const cloudinary = require('../config/cloudinary');

function uploadToCloudinary(fileBuffer) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: 'projeto-caixinha',
        resource_type: 'image',
      },
      (error, result) => {
        if (error) return reject(error);
        return resolve(result);
      }
    );

    stream.end(fileBuffer);
  });
}

const currencyFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

const dateFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'America/Sao_Paulo',
});

function parseDateFilter(startDate, endDate) {
  const range = {};

  if (startDate) {
    const parsedStart = new Date(startDate);
    if (Number.isNaN(parsedStart.getTime())) {
      return { error: 'Parâmetro startDate inválido.' };
    }
    range.$gte = parsedStart;
  }

  if (endDate) {
    const parsedEnd = new Date(endDate);
    if (Number.isNaN(parsedEnd.getTime())) {
      return { error: 'Parâmetro endDate inválido.' };
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(String(endDate).trim())) {
      parsedEnd.setUTCHours(23, 59, 59, 999);
    }
    range.$lte = parsedEnd;
  }

  return { range: Object.keys(range).length ? range : null };
}

function buildMatchFilter(req) {
  const { startDate, endDate, userId } = req.query;
  const { range, error } = parseDateFilter(startDate, endDate);

  if (error) {
    return { error };
  }

  const match = {};

  if (req.user.role !== 'admin') {
    match.userId = req.user._id;
  } else if (userId) {
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return { error: 'Parâmetro userId inválido.' };
    }
    match.userId = new mongoose.Types.ObjectId(userId);
  }

  if (range) {
    match.capturedAt = range;
  }

  return { match };
}

async function createReceipt(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'A imagem do cupom fiscal é obrigatória.' });
    }

    const { amount, capturedAt, description } = req.body;

    const numericAmount = Number(amount);
    if (amount === undefined || amount === null || amount === '' || !Number.isFinite(numericAmount) || numericAmount < 0) {
      return res.status(400).json({ message: 'O campo amount deve ser um número válido maior ou igual a zero.' });
    }

    let parsedDate;
    if (capturedAt !== undefined && capturedAt !== null && capturedAt !== '') {
      parsedDate = new Date(capturedAt);
      if (Number.isNaN(parsedDate.getTime())) {
        return res.status(400).json({ message: 'O campo capturedAt é inválido.' });
      }
    }

    const uploadResult = await uploadToCloudinary(req.file.buffer);

    const receipt = await Receipt.create({
      userId: req.user._id,
      amount: numericAmount,
      capturedAt: parsedDate || new Date(),
      imageUrl: uploadResult.secure_url,
      description: description ? String(description).trim() : '',
    });

    return res.status(201).json(receipt);
  } catch (error) {
    return next(error);
  }
}

async function getDashboard(req, res, next) {
  try {
    const { match, error } = buildMatchFilter(req);
    if (error) {
      return res.status(400).json({ message: error });
    }

    const [result] = await Receipt.aggregate([
      { $match: match },
      { $sort: { capturedAt: -1, createdAt: -1 } },
      {
        $lookup: {
          from: 'users',
          localField: 'userId',
          foreignField: '_id',
          as: 'user',
          pipeline: [{ $project: { name: 1, role: 1 } }],
        },
      },
      {
        $unwind: {
          path: '$user',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $facet: {
          receipts: [
            {
              $project: {
                _id: 1,
                userId: 1,
                userName: '$user.name',
                amount: 1,
                capturedAt: 1,
                imageUrl: 1,
                description: 1,
                createdAt: 1,
                updatedAt: 1,
              },
            },
          ],
          summary: [
            {
              $group: {
                _id: null,
                totalAmount: { $sum: '$amount' },
                count: { $sum: 1 },
              },
            },
          ],
        },
      },
    ]);

    const summary = result?.summary?.[0] || { totalAmount: 0, count: 0 };

    return res.status(200).json({
      period: {
        startDate: req.query.startDate || null,
        endDate: req.query.endDate || null,
      },
      count: summary.count,
      totalAmount: Number(summary.totalAmount.toFixed(2)),
      receipts: result?.receipts || [],
    });
  } catch (error) {
    return next(error);
  }
}

async function getWhatsappSummary(req, res, next) {
  try {
    const { match, error } = buildMatchFilter(req);
    if (error) {
      return res.status(400).json({ message: error });
    }

    const [result] = await Receipt.aggregate([
      { $match: match },
      { $sort: { capturedAt: 1, createdAt: 1 } },
      {
        $lookup: {
          from: 'users',
          localField: 'userId',
          foreignField: '_id',
          as: 'user',
          pipeline: [{ $project: { name: 1 } }],
        },
      },
      {
        $unwind: {
          path: '$user',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $facet: {
          receipts: [
            {
              $project: {
                amount: 1,
                capturedAt: 1,
                imageUrl: 1,
                description: 1,
                userName: '$user.name',
              },
            },
          ],
          summary: [
            {
              $group: {
                _id: null,
                totalAmount: { $sum: '$amount' },
                count: { $sum: 1 },
              },
            },
          ],
        },
      },
    ]);

    const receipts = result?.receipts || [];
    const summary = result?.summary?.[0] || { totalAmount: 0, count: 0 };
    const totalAmount = Number(summary.totalAmount.toFixed(2));

    const periodLabel =
      req.query.startDate || req.query.endDate
        ? `${req.query.startDate || '...'} até ${req.query.endDate || '...'}`
        : 'Todo o período';

    const lines = [
      '*Resumo - Projeto Caixinha*',
      `Período: ${periodLabel}`,
      '',
    ];

    if (receipts.length === 0) {
      lines.push('Nenhuma nota fiscal registrada neste período.');
    } else {
      receipts.forEach((item, index) => {
        const dateStr = dateFormatter.format(new Date(item.capturedAt));
        const amountStr = currencyFormatter.format(item.amount);
        const desc = item.description || 'Sem descrição';
        const author = item.userName ? ` (${item.userName})` : '';

        lines.push(`${index + 1}. *${dateStr}* - ${desc}${author}`);
        lines.push(`   Valor: ${amountStr}`);
        lines.push(`   Foto: ${item.imageUrl}`);
      });
    }

    lines.push('');
    lines.push(`Quantidade de notas: *${summary.count}*`);
    lines.push(`*Total Geral: ${currencyFormatter.format(totalAmount)}*`);

    const text = lines.join('\n');

    return res.status(200).json({
      count: summary.count,
      totalAmount,
      text,
      whatsappUrl: `https://wa.me/?text=${encodeURIComponent(text)}`,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  createReceipt,
  getDashboard,
  getWhatsappSummary,
};
