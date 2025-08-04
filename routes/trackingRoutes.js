const express = require('express');
const router = express.Router();
const trackingController = require('../controllers/trackingController');
const authController = require('../controllers/authController');

// ดึงข้อมูล Tracking ทั้งหมด (ทุกคนเข้าถึงได้ แต่ต้อง login)
router.get('/', authController.requireLogin, trackingController.getAllTrackings);

// ดึงสถานที่ล่าสุดของอุปกรณ์ (ไม่ต้อง login สำหรับ AJAX call)
router.get('/last-location', trackingController.getLastLocation);

// เพิ่ม route สำหรับดึงสถานที่จากตารางหลักโดยตรง (ไม่ต้อง login สำหรับ AJAX call)
router.get('/main-location', trackingController.getMainTableLocation);

// เพิ่มข้อมูล Tracking ใหม่ (ต้องการสิทธิ์ Officer หรือ Admin)
router.post('/', authController.requireLogin, authController.requireRole(['Officer', 'Admin']), trackingController.addTracking);

// ดึงข้อมูล Tracking ตาม ID (ทุกคนเข้าถึงได้ แต่ต้อง login)
router.get('/:id', authController.requireLogin, trackingController.getTrackingById);

// อัปเดตข้อมูล Tracking (ต้องการสิทธิ์ Officer หรือ Admin)
router.put('/:id', authController.requireLogin, authController.requireRole(['Officer', 'Admin']), trackingController.updateTracking);

// ลบข้อมูล Tracking (ต้องการสิทธิ์ Admin เท่านั้น)
router.delete('/:id', authController.requireLogin, authController.requireRole(['Admin']), trackingController.deleteTracking);

module.exports = router;
