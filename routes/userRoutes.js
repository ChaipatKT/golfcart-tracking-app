const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const userController = require('../controllers/userController');

// ดึงข้อมูลผู้ใช้ปัจจุบัน (ทุกคนที่ล็อกอินแล้วเข้าถึงได้)
router.get('/me', authController.requireLogin, userController.getCurrentUser);

// ดึงข้อมูลผู้ใช้ทั้งหมด (เฉพาะ Admin เท่านั้น)
router.get('/', authController.requireLogin, authController.requireRole(['Admin']), userController.getAllUsers);
router.get('/search', authController.requireLogin, authController.requireRole(['Admin']), userController.searchAllUsers);

// ดึงข้อมูลผู้ใช้ตาม ID (เฉพาะ Admin เท่านั้น)
router.get('/:id', authController.requireLogin, authController.requireRole(['Admin']), userController.getUserById);

// เพิ่มผู้ใช้ใหม่ (เฉพาะ Admin เท่านั้น)
router.post('/', authController.requireLogin, authController.requireRole(['Admin']), userController.addUser);

// แก้ไขข้อมูลผู้ใช้ (เฉพาะ Admin เท่านั้น)
router.put('/:id', authController.requireLogin, authController.requireRole(['Admin']), userController.updateUser);

// ลบผู้ใช้ (เฉพาะ Admin เท่านั้น)
router.delete('/:id', authController.requireLogin, authController.requireRole(['Admin']), userController.deleteUser);

// เปลี่ยนรหัสผ่าน (ผู้ใช้สามารถเปลี่ยนรหัสผ่านของตัวเองได้)
router.post('/change-password', authController.requireLogin, userController.changePassword);

module.exports = router;