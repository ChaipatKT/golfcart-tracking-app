const express = require('express');
const app = express();
const authRoutes = require('./routes/auth');

app.use('/', authRoutes);

app.get('/', (req, res) => {
  res.render('index', { user: req.session.user || null });
});

// ...existing code...