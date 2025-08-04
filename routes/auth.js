const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const userController = require('../controllers/userController');

// Login page
router.get('/login', (req, res) => {
  res.render('login', { error: null });
});

// Login submit
router.post('/login', authController.login);

// Logout (ต้องเข้าสู่ระบบก่อนจึงจะออกจากระบบได้)
router.get('/logout', authController.requireLogin, authController.logout);

// หน้าเปลี่ยนรหัสผ่าน (ต้องเข้าสู่ระบบก่อน)
router.get('/change-password', authController.requireLogin, (req, res) => {
  res.render('change-password', { error: null, success: null });
});

// ส่งข้อมูลเปลี่ยนรหัสผ่าน (ต้องเข้าสู่ระบบก่อน)
router.post('/change-password', authController.requireLogin, userController.changePassword);

// หน้าจัดการผู้ใช้ (เฉพาะ Admin เท่านั้น)
router.get('/users', authController.requireLogin, authController.requireRole(['Admin']), (req, res) => {
  res.render('users', { user: req.session.user });
});

module.exports = router;
