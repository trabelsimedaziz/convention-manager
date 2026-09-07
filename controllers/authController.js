const bcrypt = require('bcrypt');

const {
  findUserByEmail,
  findUserById,
  createUser
} = require('../models/User');

async function register(req, res) {
  try {
    const {
      name,
      email,
      password,
      role
    } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        data: null,
        error: 'Name, email, and password are required'
      });
    }

    const existingUser = await findUserByEmail(email);

    if (existingUser) {
      return res.status(400).json({
        success: false,
        data: null,
        error: 'Email already registered'
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const userId = await createUser({
      name,
      email,
      password_hash: passwordHash,
      role: role === 'admin' ? 'admin' : 'user'
    });

    return res.status(201).json({
      success: true,
      data: {
        id: userId,
        name,
        email
      },
      error: null
    });
  } catch (error) {
    console.error('Register error:', error);

    return res.status(500).json({
      success: false,
      data: null,
      error: 'Internal server error'
    });
  }
}

async function login(req, res) {
  try {
    const {
      email,
      password
    } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        data: null,
        error: 'Email and password are required'
      });
    }

    const user = await findUserByEmail(email);

    if (!user) {
      return res.status(401).json({
        success: false,
        data: null,
        error: 'Invalid credentials'
      });
    }

    const passwordMatches = await bcrypt.compare(
      password,
      user.password_hash
    );

    if (!passwordMatches) {
      return res.status(401).json({
        success: false,
        data: null,
        error: 'Invalid credentials'
      });
    }

    req.session.userId = user.id;
    req.session.role = user.role;
    req.session.name = user.name;

    return res.status(200).json({
      success: true,
      data: {
        id: user.id,
        name: user.name,
        role: user.role
      },
      error: null
    });
  } catch (error) {
    console.error('Login error:', error);

    return res.status(500).json({
      success: false,
      data: null,
      error: 'Internal server error'
    });
  }
}

async function getCurrentUser(req, res) {
  try {
    const userId = req.session.userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        data: null,
        error: 'Not authenticated'
      });
    }

    const user = await findUserById(userId);

    if (!user) {
      req.session.destroy(() => {});

      return res.status(401).json({
        success: false,
        data: null,
        error: 'Not authenticated'
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      },
      error: null
    });
  } catch (error) {
    console.error('Get current user error:', error);

    return res.status(500).json({
      success: false,
      data: null,
      error: 'Internal server error'
    });
  }
}

function logout(req, res) {
  req.session.destroy((error) => {
    if (error) {
      console.error('Logout error:', error);

      return res.status(500).json({
        success: false,
        data: null,
        error: 'Could not log out'
      });
    }

    res.clearCookie('connect.sid');

    return res.status(200).json({
      success: true,
      data: null,
      error: null
    });
  });
}

module.exports = {
  register,
  login,
  getCurrentUser,
  logout
};