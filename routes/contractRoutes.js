const express = require('express');
const router = express.Router();
const contractController = require('../controllers/contractController');
const authController = require('../controllers/authController');

// เส้นทางที่ทุกคนเข้าถึงได้ (อ่านอย่างเดียว)
router.get('/', authController.requireLogin, contractController.getAllContracts);
router.get('/search', authController.requireLogin, contractController.searchAllContracts);
router.get('/location/:location', contractController.getContractsByLocation); // ไม่ต้องการ authentication สำหรับ AJAX call
router.get('/:id', authController.requireLogin, contractController.getContractById);

// เส้นทางที่ต้องการสิทธิ์ Officer หรือ Admin (แก้ไข)
router.post('/', authController.requireLogin, authController.requireRole(['Officer', 'Admin']), contractController.addContract);
router.put('/:id', authController.requireLogin, authController.requireRole(['Officer', 'Admin']), contractController.updateContract);
router.post('/generate-number', authController.requireLogin, authController.requireRole(['Officer', 'Admin']), contractController.generateContractNumber);
router.post('/import', authController.requireLogin, authController.requireRole(['Officer', 'Admin']), contractController.upload.single('file'), contractController.importContract);

// เส้นทางที่ต้องการสิทธิ์ Admin เท่านั้น
router.delete('/:id', authController.requireLogin, authController.requireRole(['Admin']), contractController.deleteContract);

module.exports = router;
