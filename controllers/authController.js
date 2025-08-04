// controllers/authController.js
const bcrypt = require('bcrypt');
const db = require('../models/user');

// Login Handler
exports.login = (req, res) => {
  const { username, password } = req.body;

  const query = `SELECT * FROM users WHERE username = ?`;
  db.get(query, [username], async (err, user) => {
    if (err) {
      console.error('DB Error:', err);
      return res.status(500).send('Internal server error');
    }

    if (!user) {
      return res.status(401).render('login', { error: 'User not found' });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(401).render('login', { error: 'Incorrect password' });
    }

    // Set session
    req.session.user = {
      id: user.id,
      username: user.username,
      role: user.role
    };

    res.redirect('/');
  });
};

// Logout Handler
exports.logout = (req, res) => {
  req.session.destroy(() => {
    res.redirect('/login');
  });
};

// Middleware: Require login
exports.requireLogin = (req, res, next) => {
  if (!req.session.user) {
    return res.redirect('/login');
  }
  next();
};

// Middleware: Require role(s)
exports.requireRole = (roles) => {
  return (req, res, next) => {
    if (!req.session.user || !roles.includes(req.session.user.role)) {
      return res.status(403).send('Access Denied');
    }
    next();
  };
};
