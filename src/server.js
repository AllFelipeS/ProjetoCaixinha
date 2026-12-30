require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const mongoSanitize = require('express-mongo-sanitize');
const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const receiptRoutes = require('./routes/receiptRoutes');
const adminRoutes = require('./routes/adminRoutes');
const { redirectReceiptImage } = require('./controllers/receiptController');

const app = express();

app.set('trust proxy', 1);
app.use(helmet());
app.use(
  cors({
    origin: '*',
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
  })
);
app.use(express.json());
app.use(mongoSanitize());

const healthCheckHandler = (_req, res) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
};

app.get('/health', healthCheckHandler);
app.get('/api/health', healthCheckHandler);
app.get('/f/:id', redirectReceiptImage);

app.use('/api/auth', authRoutes);
app.use('/api/receipts', receiptRoutes);
app.use('/api/admin', adminRoutes);

app.use((err, _req, res, _next) => {
  if (err && err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({
      message: 'A imagem ultrapassa o limite máximo de 5 MB.',
    });
  }

  if (err && err.name === 'MulterError') {
    return res.status(400).json({
      message: err.message || 'Erro no upload do arquivo.',
    });
  }

  console.error(err);
  const status = err.statusCode || 500;
  return res.status(status).json({
    message: err.message || 'Erro interno no servidor.',
  });
});

const PORT = process.env.PORT || 3000;

connectDB()
  .then(() => {
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Servidor rodando na porta ${PORT}`);
    });
  })
  .catch((error) => {
    console.error(`Erro ao iniciar o servidor: ${error.message}`);
    process.exit(1);
  });
