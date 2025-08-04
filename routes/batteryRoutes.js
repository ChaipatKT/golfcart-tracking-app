const express = require('express');
const router = express.Router();
const batteryController = require('../controllers/batteryController');
const authController = require('../controllers/authController');

// เส้นทางที่ทุกคนเข้าถึงได้ (อ่านอย่างเดียว)
router.get('/', authController.requireLogin, batteryController.getAllBatteries);
router.get('/search', authController.requireLogin, batteryController.searchAllBatteries);
router.get('/:id', authController.requireLogin, batteryController.getBatteryById);
router.get('/serial/:serial', authController.requireLogin, batteryController.getBatteryBySerial);

// เส้นทางที่ต้องการสิทธิ์ Officer หรือ Admin (แก้ไข)
router.post('/', authController.requireLogin, authController.requireRole(['Officer', 'Admin']), batteryController.addBattery);
router.put('/:id', authController.requireLogin, authController.requireRole(['Officer', 'Admin']), batteryController.updateBattery);
router.put('/serial/:serial', authController.requireLogin, authController.requireRole(['Officer', 'Admin']), batteryController.updateBatteryBySerial);
router.post('/import', authController.requireLogin, authController.requireRole(['Officer', 'Admin']), batteryController.upload.single('file'), batteryController.importBattery);

// เส้นทางที่ต้องการสิทธิ์ Admin เท่านั้น
router.delete('/:id', authController.requireLogin, authController.requireRole(['Admin']), batteryController.deleteBattery);
router.delete('/serial/:serial', authController.requireLogin, authController.requireRole(['Admin']), batteryController.deleteBatteryBySerial);

module.exports = router;
