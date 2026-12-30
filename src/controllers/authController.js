const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { encryptAES256, decryptAES256, createBlindIndex } = require('../utils/crypto');

function generateToken(user) {
  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

async function register(req, res, next) {
  try {
    const { name, company, login, password, role } = req.body || {};

    if (
      typeof name !== 'string' ||
      typeof company !== 'string' ||
      typeof login !== 'string' ||
      typeof password !== 'string'
    ) {
      return res.status(400).json({ message: 'Nome, empresa, login e senha inválidos.' });
    }

    const cleanName = name.trim();
    const cleanCompany = company.trim();
    const cleanLogin = login.trim().toLowerCase();

    if (!cleanName || !cleanCompany || !cleanLogin || !password) {
      return res.status(400).json({ message: 'Nome, empresa, login e senha são obrigatórios.' });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: 'A senha deve ter pelo menos 6 caracteres.' });
    }

    const loginHash = createBlindIndex(cleanLogin);

    const existingUser = await User.findOne({ loginHash });
    if (existingUser) {
      return res.status(409).json({ message: 'Login já cadastrado.' });
    }

    const loginEncrypted = encryptAES256(cleanLogin);
    const allowedRole = typeof role === 'string' && role === 'admin' ? 'admin' : 'user';

    const user = await User.create({
      name: cleanName,
      company: cleanCompany,
      companyNormalized: cleanCompany.toLowerCase(),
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
        login: decryptedLogin,
        role: user.role,
      },
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  register,
  login,
};
