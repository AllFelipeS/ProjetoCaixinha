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
    const { name, login, password, role } = req.body;

    if (!name || !login || !password) {
      return res.status(400).json({ message: 'Nome, login e senha são obrigatórios.' });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: 'A senha deve ter pelo menos 6 caracteres.' });
    }

    const normalizedLogin = String(login).trim().toLowerCase();
    const loginHash = createBlindIndex(normalizedLogin);

    const existingUser = await User.findOne({ loginHash });
    if (existingUser) {
      return res.status(409).json({ message: 'Login já cadastrado.' });
    }

    const loginEncrypted = encryptAES256(normalizedLogin);
    const allowedRole = role === 'admin' ? 'admin' : 'user';

    const user = await User.create({
      name: String(name).trim(),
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
        login: normalizedLogin,
        role: user.role,
      },
    });
  } catch (error) {
    return next(error);
  }
}

async function login(req, res, next) {
  try {
    const { login: userLogin, password } = req.body;

    if (!userLogin || !password) {
      return res.status(400).json({ message: 'Login e senha são obrigatórios.' });
    }

    const loginHash = createBlindIndex(String(userLogin));
    const user = await User.findOne({ loginHash }).select('+password');

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Credenciais inválidas.' });
    }

    const token = generateToken(user);
    const decryptedLogin = decryptAES256(user.loginEncrypted);

    return res.status(200).json({
      token,
      user: {
        id: user._id,
        name: user.name,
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
