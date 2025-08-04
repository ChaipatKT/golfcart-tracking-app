const express = require('express');
const router = express.Router();
const cosmeticController = require('../controllers/cosmeticController');
const authController = require('../controllers/authController');

// ดึงข้อมูล CosmeticLog ทั้งหมด (ทุกคนเข้าถึงได้ แต่ต้อง login)
router.get('/', authController.requireLogin, cosmeticController.getAllCosmeticLogs);

// เพิ่มข้อมูล CosmeticLog ใหม่ (ต้องการสิทธิ์ Officer หรือ Admin)
router.post('/', authController.requireLogin, authController.requireRole(['Officer', 'Admin']), cosmeticController.addCosmeticLog);

// ดึงข้อมูล CosmeticLog ตาม ID (ทุกคนเข้าถึงได้ แต่ต้อง login)
router.get('/:id', authController.requireLogin, cosmeticController.getCosmeticLogById);

// อัปเดตข้อมูล CosmeticLog (ต้องการสิทธิ์ Officer หรือ Admin)
router.put('/:id', authController.requireLogin, authController.requireRole(['Officer', 'Admin']), cosmeticController.updateCosmeticLog);

// ลบข้อมูล CosmeticLog (ต้องการสิทธิ์ Admin เท่านั้น)
router.delete('/:id', authController.requireLogin, authController.requireRole(['Admin']), cosmeticController.deleteCosmeticLog);

module.exports = router;
