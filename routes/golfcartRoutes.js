const express = require('express');
const router = express.Router();
const golfcartController = require('../controllers/golfcartController');
const authController = require('../controllers/authController');

// เส้นทางที่ทุกคนเข้าถึงได้ (อ่านอย่างเดียว)
router.get('/', authController.requireLogin, golfcartController.getAllGolfcarts);
router.get('/search', authController.requireLogin, golfcartController.searchAllGolfcarts);
router.get('/:id', authController.requireLogin, golfcartController.getGolfcartById);

// เส้นทางใหม่สำหรับการใช้ซีเรียลรถเป็นคีย์หลัก
router.get('/serial/:serialNumber', authController.requireLogin, golfcartController.getGolfcartBySerial);

// เส้นทางที่ต้องการสิทธิ์ Officer หรือ Admin (แก้ไข)
router.post('/', authController.requireLogin, authController.requireRole(['Officer', 'Admin']), golfcartController.addGolfcart);
router.put('/:id', authController.requireLogin, authController.requireRole(['Officer', 'Admin']), golfcartController.updateGolfcart);
router.put('/serial/:serialNumber', authController.requireLogin, authController.requireRole(['Officer', 'Admin']), golfcartController.updateGolfcartBySerial);
router.post('/import', authController.requireLogin, authController.requireRole(['Officer', 'Admin']), golfcartController.upload.single('file'), golfcartController.importGolfcart);

// เส้นทางที่ต้องการสิทธิ์ Admin เท่านั้น
router.delete('/:id', authController.requireLogin, authController.requireRole(['Admin']), golfcartController.deleteGolfcart);
router.delete('/serial/:serialNumber', authController.requireLogin, authController.requireRole(['Admin']), golfcartController.deleteGolfcartBySerial);

module.exports = router;
