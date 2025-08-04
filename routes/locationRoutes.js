const express = require('express');
const router = express.Router();
const locationController = require('../controllers/locationController');
const authController = require('../controllers/authController');

// เส้นทางที่ทุกคนเข้าถึงได้ (อ่านอย่างเดียว)
router.get('/', authController.requireLogin, locationController.getAllLocations);
router.get('/:id', authController.requireLogin, locationController.getLocationById);

// เส้นทางที่ต้องการสิทธิ์ Officer หรือ Admin (แก้ไข)
router.post('/', authController.requireLogin, authController.requireRole(['Officer', 'Admin']), locationController.addLocation);
router.put('/:id', authController.requireLogin, authController.requireRole(['Officer', 'Admin']), locationController.updateLocation);
router.post('/import', authController.requireLogin, authController.requireRole(['Officer', 'Admin']), locationController.upload.single('file'), locationController.importLocation);

// เส้นทางที่ต้องการสิทธิ์ Admin เท่านั้น
router.delete('/:id', authController.requireLogin, authController.requireRole(['Admin']), locationController.deleteLocation);

module.exports = router;
