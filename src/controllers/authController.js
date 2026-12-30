const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { encryptAES256, decryptAES256, createBlindIndex } = require('../utils/crypto');
const { sendPasswordResetCodeEmail } = require('../utils/sendEmail');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RESET_CODE_EXPIRATION_MS = 15 * 60 * 1000;
const NEUTRAL_FORGOT_PASSWORD_MESSAGE =
  'Se esse e-mail estiver cadastrado, enviaremos um código de 6 dígitos.';

function generateToken(user) {
  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

async function register(req, res, next) {
  try {
    const { name, company, email, login, password, role } = req.body || {};

    if (
      typeof name !== 'string' ||
      typeof company !== 'string' ||
      typeof email !== 'string' ||
      typeof login !== 'string' ||
      typeof password !== 'string'
    ) {
      return res
        .status(400)
        .json({ message: 'Nome, empresa, e-mail, login e senha inválidos.' });
    }

    const cleanName = name.trim();
    const cleanCompany = company.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanLogin = login.trim().toLowerCase();

    if (!cleanName || !cleanCompany || !cleanEmail || !cleanLogin || !password) {
      return res
        .status(400)
        .json({ message: 'Nome, empresa, e-mail, login e senha são obrigatórios.' });
    }

    if (!EMAIL_REGEX.test(cleanEmail)) {
      return res.status(400).json({ message: 'Informe um endereço de e-mail válido.' });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: 'A senha deve ter pelo menos 6 caracteres.' });
    }

    const loginHash = createBlindIndex(cleanLogin);

    const existingUser = await User.findOne({ loginHash });
    if (existingUser) {
      return res.status(409).json({ message: 'Login já cadastrado.' });
    }

    const existingEmail = await User.findOne({ email: cleanEmail });
    if (existingEmail) {
      return res.status(409).json({ message: 'E-mail já cadastrado.' });
    }

    const loginEncrypted = encryptAES256(cleanLogin);
    const allowedRole = typeof role === 'string' && role === 'admin' ? 'admin' : 'user';

    const user = await User.create({
      name: cleanName,
      company: cleanCompany,
      companyNormalized: cleanCompany.toLowerCase(),
      email: cleanEmail,
      loginEncrypted,
      loginHash,
      password,
      role: allowedRole,
    });

    const token = generateToken(user);

    return res.status(201).json({
      token,
      user: {
        id: user._id,
        name: user.name,
        company: user.company,
        email: user.email || '',
        login: cleanLogin,
        role: user.role,
      },
    });
  } catch (error) {
    return next(error);
  }
}

async function login(req, res, next) {
  try {
    const { login: userLogin, password } = req.body || {};

    if (typeof userLogin !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ message: 'Login e senha inválidos.' });
    }

    const cleanLogin = userLogin.trim().toLowerCase();

    if (!cleanLogin || !password) {
      return res.status(400).json({ message: 'Login e senha são obrigatórios.' });
    }

    const loginHash = createBlindIndex(cleanLogin);
    const user = await User.findOne({ loginHash }).select('+password');

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Login ou senha inválidos.' });
    }

    const token = generateToken(user);
    const decryptedLogin = decryptAES256(user.loginEncrypted);

    return res.status(200).json({
      token,
      user: {
        id: user._id,
        name: user.name,
        company: user.company || '',
        email: user.email || '',
        login: decryptedLogin,
        role: user.role,
      },
    });
  } catch (error) {
    return next(error);
  }
}

async function forgotPassword(req, res, next) {
  try {
    const { email } = req.body || {};

    if (typeof email !== 'string' || !email.trim()) {
      return res.status(400).json({ message: 'Informe seu e-mail.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(cleanEmail)) {
      return res.status(400).json({ message: 'Informe um endereço de e-mail válido.' });
    }

    const user = await User.findOne({ email: cleanEmail });
    if (!user) {
      return res.status(200).json({ message: NEUTRAL_FORGOT_PASSWORD_MESSAGE });
    }

    const code = crypto.randomInt(100000, 1000000).toString();
    const expiresAt = new Date(Date.now() + RESET_CODE_EXPIRATION_MS);

    await User.updateOne(
      { _id: user._id },
      {
        $set: {
          resetPasswordCode: code,
          resetPasswordExpires: expiresAt,
        },
      }
    );

    let userLogin = '';
    if (user.loginEncrypted) {
      try {
        userLogin = decryptAES256(user.loginEncrypted);
      } catch (err) {
        console.error(
          'Erro ao descriptografar login para envio de e-mail:',
          err?.message || err
        );
      }
    }

    await sendPasswordResetCodeEmail({
      to: cleanEmail,
      name: user.name,
      login: userLogin,
      code,
    });

    return res.status(200).json({ message: NEUTRAL_FORGOT_PASSWORD_MESSAGE });
  } catch (error) {
    return next(error);
  }
}

async function resetPassword(req, res, next) {
  try {
    const { email, code, newPassword } = req.body || {};

    if (
      typeof email !== 'string' ||
      typeof code !== 'string' ||
      typeof newPassword !== 'string'
    ) {
      return res
        .status(400)
        .json({ message: 'E-mail, código e nova senha são obrigatórios.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanCode = code.trim();

    if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
      return res.status(400).json({ message: 'Informe um endereço de e-mail válido.' });
    }

    if (!/^\d{6}$/.test(cleanCode)) {
      return res.status(400).json({ message: 'Código inválido ou expirado.' });
    }

    if (newPassword.length < 6) {
      return res
        .status(400)
        .json({ message: 'A nova senha deve ter pelo menos 6 caracteres.' });
    }

    const user = await User.findOne({
      email: cleanEmail,
      resetPasswordCode: cleanCode,
      resetPasswordExpires: { $gt: new Date() },
    });

    if (!user) {
      return res.status(400).json({ message: 'Código inválido ou expirado.' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    await User.updateOne(
      { _id: user._id },
      {
        $set: {
          password: hashedPassword,
          resetPasswordCode: null,
          resetPasswordExpires: null,
        },
      }
    );

    return res.status(200).json({ message: 'Senha redefinida com sucesso!' });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  register,
  login,
  forgotPassword,
  resetPassword,
};
