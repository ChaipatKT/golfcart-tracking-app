const express = require('express');
const router = express.Router();
const chargerController = require('../controllers/chargerController');
const authController = require('../controllers/authController');

// เส้นทางที่ทุกคนเข้าถึงได้ (อ่านอย่างเดียว)
router.get('/', authController.requireLogin, chargerController.getAllChargers);
router.get('/:id', authController.requireLogin, chargerController.getChargerById);

// เส้นทางที่ต้องการสิทธิ์ Officer หรือ Admin (แก้ไข)
router.post('/', authController.requireLogin, authController.requireRole(['Officer', 'Admin']), chargerController.addCharger);
router.put('/:id', authController.requireLogin, authController.requireRole(['Officer', 'Admin']), chargerController.updateCharger);
router.post('/import', authController.requireLogin, authController.requireRole(['Officer', 'Admin']), chargerController.upload.single('file'), chargerController.importCharger);

// เส้นทางที่ต้องการสิทธิ์ Admin เท่านั้น
router.delete('/:id', authController.requireLogin, authController.requireRole(['Admin']), chargerController.deleteCharger);

module.exports = router;
