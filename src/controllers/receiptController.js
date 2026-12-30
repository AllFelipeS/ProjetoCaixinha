const mongoose = require('mongoose');
const Receipt = require('../models/Receipt');
const cloudinary = require('../config/cloudinary');

function uploadToCloudinary(fileBuffer) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: 'nota-facil',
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

function extractPublicIdFromUrl(imageUrl) {
  if (!imageUrl || typeof imageUrl !== 'string') return null;
  const match = imageUrl.match(/\/upload\/(?:v\d+\/)?(.+?)\.[a-zA-Z0-9]+(?:\?.*)?$/);
  return match ? match[1] : null;
}

async function destroyFromCloudinary(publicId) {
  if (!publicId) return;
  try {
    const result = await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
    if (result && result.result && result.result !== 'ok' && result.result !== 'not found') {
      console.warn(`Aviso ao remover imagem no Cloudinary (${publicId}):`, result);
    }
  } catch (err) {
    console.error(
      `Erro ao remover imagem antiga no Cloudinary (${publicId}):`,
      err?.message || err
    );
  }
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

const brIsoDateFormatter = new Intl.DateTimeFormat('en-CA', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  timeZone: 'America/Sao_Paulo',
});

function getBrazilDayRange(date) {
  const isoDay = brIsoDateFormatter.format(date);
  return {
    dayStart: new Date(`${isoDay}T00:00:00.000-03:00`),
    dayEnd: new Date(`${isoDay}T23:59:59.999-03:00`),
  };
}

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

function parseReceiptDate(raw) {
  if (raw === undefined || raw === null || raw === '') {
    return { date: null };
  }

  const trimmed = String(raw).trim();
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(trimmed)
    ? `${trimmed}T12:00:00.000Z`
    : trimmed;

  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) {
    return { error: 'Data da nota inválida.' };
  }

  return { date: parsed };
}

const OPEN_STATUS_FILTER = {
  $or: [{ status: 'open' }, { status: { $exists: false } }, { status: null }],
};

function buildMatchFilter(req, { allowStatusQuery = true } = {}) {
  const { startDate, endDate, userId, status } = req.query;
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

  if (allowStatusQuery && status) {
    if (status === 'closed') {
      match.status = 'closed';
    } else if (status === 'open') {
      Object.assign(match, OPEN_STATUS_FILTER);
    } else {
      return { error: "Parâmetro status inválido. Use 'open' ou 'closed'." };
    }
  } else {
    Object.assign(match, OPEN_STATUS_FILTER);
  }

  return { match, dateRange: range };
}

async function createReceipt(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'A imagem do cupom fiscal é obrigatória.' });
    }

    const { amount, date, capturedAt, description, comment, confirmDuplicate } =
      req.body || {};

    const numericAmount = Number(amount);
    if (amount === undefined || amount === null || amount === '' || !Number.isFinite(numericAmount) || numericAmount < 0) {
      return res.status(400).json({ message: 'O campo amount deve ser um número válido maior ou igual a zero.' });
    }

    const rawDate = date !== undefined && date !== null && date !== '' ? date : capturedAt;
    const { date: parsedDate, error: dateError } = parseReceiptDate(rawDate);
    if (dateError) {
      return res.status(400).json({ message: dateError });
    }

    const receiptDate = parsedDate || new Date();
    const { dayStart, dayEnd } = getBrazilDayRange(receiptDate);

    const existingDuplicate = await Receipt.exists({
      userId: req.user._id,
      amount: numericAmount,
      $or: [
        { date: { $gte: dayStart, $lte: dayEnd } },
        { date: { $exists: false }, capturedAt: { $gte: dayStart, $lte: dayEnd } },
      ],
    });

    const isDuplicateConfirmed =
      confirmDuplicate === true || confirmDuplicate === 'true';

    if (existingDuplicate && !isDuplicateConfirmed) {
      const formattedAmount = currencyFormatter.format(numericAmount);
      const formattedDate = dateFormatter.format(receiptDate);

      return res.status(409).json({
        requiresConfirmation: true,
        message: `Você já lançou uma nota de ${formattedAmount} na data ${formattedDate}. Tem certeza que não é duplicata?`,
      });
    }

    const uploadResult = await uploadToCloudinary(req.file.buffer);

    const userCompany = req.user.company ? String(req.user.company).trim() : '';
    const userCompanyNormalized =
      req.user.companyNormalized || userCompany.toLowerCase();

    const receipt = await Receipt.create({
      userId: req.user._id,
      company: userCompany,
      companyNormalized: userCompanyNormalized,
      amount: numericAmount,
      date: receiptDate,
      capturedAt: receiptDate,
      imageUrl: uploadResult.secure_url,
      imagePublicId: uploadResult.public_id || null,
      description: description ? String(description).trim() : '',
      comment: comment ? String(comment).trim() : '',
      isPossibleDuplicate: Boolean(existingDuplicate),
    });

    return res.status(201).json(receipt);
  } catch (error) {
    return next(error);
  }
}

async function updateReceipt(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ message: 'Nota não encontrada ou já fechada.' });
    }

    const receipt = await Receipt.findOne({
      _id: id,
      userId: req.user._id,
      ...OPEN_STATUS_FILTER,
    });

    if (!receipt) {
      return res.status(404).json({ message: 'Nota não encontrada ou já fechada.' });
    }

    const { description, amount, comment, date, removeImage } = req.body || {};

    if (description !== undefined) {
      const trimmedDescription = String(description).trim();
      if (!trimmedDescription) {
        return res.status(400).json({ message: 'A descrição da nota não pode ficar vazia.' });
      }
      receipt.description = trimmedDescription;
    }

    if (amount !== undefined) {
      const numericAmount = Number(amount);
      if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
        return res.status(400).json({ message: 'O campo amount deve ser um número válido maior que zero.' });
      }
      receipt.amount = numericAmount;
    }

    if (comment !== undefined) {
      receipt.comment = comment === null ? '' : String(comment).trim();
    }

    if (date !== undefined) {
      const { date: parsedDate, error: dateError } = parseReceiptDate(date);
      if (dateError || !parsedDate) {
        return res.status(400).json({ message: dateError || 'Data da nota inválida.' });
      }
      receipt.date = parsedDate;
      receipt.capturedAt = parsedDate;
    }

    const oldPublicId =
      receipt.imagePublicId || extractPublicIdFromUrl(receipt.imageUrl);
    const shouldRemoveImage =
      removeImage === true ||
      removeImage === 'true' ||
      removeImage === '1' ||
      removeImage === 1;

    let publicIdToDelete = null;

    if (req.file) {
      const uploadResult = await uploadToCloudinary(req.file.buffer);
      receipt.imageUrl = uploadResult.secure_url;
      receipt.imagePublicId = uploadResult.public_id || null;

      if (oldPublicId && oldPublicId !== receipt.imagePublicId) {
        publicIdToDelete = oldPublicId;
      }
    } else if (shouldRemoveImage) {
      receipt.imageUrl = '';
      receipt.imagePublicId = null;

      if (oldPublicId) {
        publicIdToDelete = oldPublicId;
      }
    }

    await receipt.save();

    if (publicIdToDelete) {
      await destroyFromCloudinary(publicIdToDelete);
    }

    return res.status(200).json(receipt);
  } catch (error) {
    return next(error);
  }
}

async function getDashboard(req, res, next) {
  try {
    const { match, dateRange, error } = buildMatchFilter(req);
    if (error) {
      return res.status(400).json({ message: error });
    }

    const pipeline = [
      { $match: match },
      {
        $addFields: {
          effectiveDate: {
            $ifNull: ['$date', { $ifNull: ['$capturedAt', '$createdAt'] }],
          },
        },
      },
    ];

    if (dateRange) {
      pipeline.push({ $match: { effectiveDate: dateRange } });
    }

    pipeline.push(
      { $sort: { effectiveDate: 1, createdAt: 1 } },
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
            { $sort: { effectiveDate: 1, createdAt: 1 } },
            {
              $project: {
                _id: 1,
                userId: 1,
                userName: '$user.name',
                amount: 1,
                date: '$effectiveDate',
                capturedAt: '$effectiveDate',
                imageUrl: 1,
                description: 1,
                comment: 1,
                isPossibleDuplicate: 1,
                status: 1,
                closedAt: 1,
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
      }
    );

    const [result] = await Receipt.aggregate(pipeline);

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
    const { match, dateRange, error } = buildMatchFilter(req);
    if (error) {
      return res.status(400).json({ message: error });
    }

    const pipeline = [
      { $match: match },
      {
        $addFields: {
          effectiveDate: {
            $ifNull: ['$date', { $ifNull: ['$capturedAt', '$createdAt'] }],
          },
        },
      },
    ];

    if (dateRange) {
      pipeline.push({ $match: { effectiveDate: dateRange } });
    }

    pipeline.push(
      { $sort: { effectiveDate: 1, createdAt: 1 } },
      {
        $lookup: {
          from: 'users',
          localField: 'userId',
          foreignField: '_id',
          as: 'user',
          pipeline: [{ $project: { name: 1, company: 1 } }],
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
            { $sort: { effectiveDate: 1, createdAt: 1 } },
            {
              $project: {
                _id: 1,
                amount: 1,
                date: '$effectiveDate',
                capturedAt: '$effectiveDate',
                imageUrl: 1,
                description: 1,
                comment: 1,
                isPossibleDuplicate: 1,
                company: 1,
                userName: '$user.name',
                userCompany: '$user.company',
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
      }
    );

    const [result] = await Receipt.aggregate(pipeline);

    const receipts = result?.receipts || [];
    const summary = result?.summary?.[0] || { totalAmount: 0, count: 0 };
    const totalAmount = Number(summary.totalAmount.toFixed(2));

    const currentDate = new Date();
    const monthName = currentDate.toLocaleString('pt-BR', {
      month: 'long',
      timeZone: 'America/Sao_Paulo',
    });
    const formattedPeriod = `${monthName.charAt(0).toUpperCase() + monthName.slice(1)}/${currentDate.getFullYear()}`;

    const periodLabel =
      req.query.startDate || req.query.endDate
        ? `${req.query.startDate || '...'} até ${req.query.endDate || '...'}`
        : formattedPeriod;

    const userCompany = [
      req.user?.company,
      receipts[0]?.company,
      receipts[0]?.userCompany,
    ]
      .find((value) => typeof value === 'string' && value.trim().length > 0)
      ?.trim() || '';

    const headerLines = ['*Nota Fácil*'];
    if (userCompany) {
      headerLines.push(`Empresa: *${userCompany}*`);
    }
    headerLines.push(`Período: ${periodLabel}`);
    const header = headerLines.join('\n');

    const host = typeof req.get === 'function' ? req.get('host') : '';
    const publicBaseUrl = host ? `${req.protocol || 'https'}://${host}` : '';

    let body;
    if (receipts.length === 0) {
      body = 'Nenhuma nota fiscal registrada neste período.';
    } else {
      const formattedReceipts = receipts.map((item, index) => {
        const dateStr = dateFormatter.format(new Date(item.date));
        const amountStr = currencyFormatter.format(item.amount);
        const desc = item.description || 'Sem descrição';
        const author = item.userName ? ` (${item.userName})` : '';
        const comment = item.comment ? item.comment.trim() : '';

        const itemLines = [
          `${index + 1}. *${dateStr}* - ${desc}${author}`,
          `   💰 *Valor:* ${amountStr}`,
        ];
        if (comment) {
          itemLines.push(`   📝 *Observação:* ${comment}`);
        }
        if (item.imageUrl) {
          const photoLink =
            publicBaseUrl && item._id
              ? `${publicBaseUrl}/f/${item._id}`
              : item.imageUrl;
          itemLines.push(`   📷 *Foto:* ${photoLink}`);
        }
        if (item.isPossibleDuplicate) {
          itemLines.push('   ⚠️ _[Possível duplicata de nota já lançada]_');
        }

        return itemLines.join('\n');
      });

      body = formattedReceipts.join('\n\n\n');
    }

    const footer = [
      `Quantidade de notas: *${summary.count}*`,
      `*Total Geral: ${currencyFormatter.format(totalAmount)}*`,
    ].join('\n');

    const text = `${header}\n\n${body}\n\n${footer}`;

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

async function closeReceipts(req, res, next) {
  try {
    const filter = {
      userId: req.user._id,
      ...OPEN_STATUS_FILTER,
    };

    const result = await Receipt.updateMany(filter, {
      $set: {
        status: 'closed',
        closedAt: new Date(),
      },
    });

    if (result.modifiedCount === 0) {
      return res.status(400).json({
        message: 'Não há notas em aberto para zerar.',
      });
    }

    return res.status(200).json({
      message: 'Caixinha fechado com sucesso.',
      closedCount: result.modifiedCount,
    });
  } catch (error) {
    return next(error);
  }
}

async function deleteOpenReceipts(req, res, next) {
  try {
    const filter = {
      userId: req.user._id,
      ...OPEN_STATUS_FILTER,
    };

    const openReceipts = await Receipt.find(filter).select('_id imagePublicId imageUrl');

    if (openReceipts.length === 0) {
      return res.status(200).json({
        message: 'Notas em aberto apagadas com sucesso.',
        deletedCount: 0,
      });
    }

    const receiptIds = openReceipts.map((item) => item._id);
    const publicIds = [
      ...new Set(
        openReceipts
          .map((item) => item.imagePublicId || extractPublicIdFromUrl(item.imageUrl))
          .filter(Boolean)
      ),
    ];

    const deleteResult = await Receipt.deleteMany({
      _id: { $in: receiptIds },
      userId: req.user._id,
      ...OPEN_STATUS_FILTER,
    });

    if (publicIds.length > 0) {
      await Promise.allSettled(
        publicIds.map((publicId) => destroyFromCloudinary(publicId))
      );
    }

    return res.status(200).json({
      message: 'Notas em aberto apagadas com sucesso.',
      deletedCount: deleteResult.deletedCount,
    });
  } catch (error) {
    return next(error);
  }
}

async function redirectReceiptImage(req, res) {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).send('ID da imagem inválido.');
    }

    const receipt = await Receipt.findById(id).select('imageUrl').lean();

    if (!receipt || !receipt.imageUrl || !String(receipt.imageUrl).trim()) {
      return res.status(404).send('Imagem não encontrada.');
    }

    return res.redirect(receipt.imageUrl);
  } catch (error) {
    console.error('Erro ao redirecionar imagem da nota:', error?.message || error);
    return res.status(404).send('Imagem não encontrada.');
  }
}

module.exports = {
  createReceipt,
  updateReceipt,
  getDashboard,
  getWhatsappSummary,
  closeReceipts,
  deleteOpenReceipts,
  redirectReceiptImage,
};
