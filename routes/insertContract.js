const express = require('express');
const router = express.Router();
const db = require('../database/initDB');
const authController = require('../controllers/authController');

// POST /api/tracking (ต้องการสิทธิ์ Officer หรือ Admin)
router.post('/', authController.requireLogin, authController.requireRole(['Officer', 'Admin']), (req, res) => {
  const {
    วันที่บันทึก,
    วันที่เคลื่อนย้าย_ติดตั้ง,
    ประเภท,
    ซีเรียล,
    จากสถานที่_ต้นทาง,
    ไปยังสถานที่_ปลายทาง,
    สถานะ,
    สาเหตุการย้าย,
    อ้างอิงสัญญา,
    ผู้ดำเนินการ,
    หมายเหตุ,
  } = req.body;

  // เช็คข้อมูลจำเป็น
  if (!ซีเรียล || !วันที่บันทึก) {
    return res.status(400).json({ error: 'ซีเรียลและวันที่บันทึกเป็นข้อมูลจำเป็น' });
  }

  const insertSql = `
    INSERT INTO Tracking (
      วันที่บันทึก,
      วันที่เคลื่อนย้าย_ติดตั้ง,
      ประเภท,
      ซีเรียล,
      จากสถานที่_ต้นทาง,
      ไปยังสถานที่_ปลายทาง,
      สถานะ,
      สาเหตุการย้าย,
      อ้างอิงสัญญา,
      ผู้ดำเนินการ,
      หมายเหตุ
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  db.run(
    insertSql,
    [
      วันที่บันทึก,
      วันที่เคลื่อนย้าย_ติดตั้ง,
      ประเภท,
      ซีเรียล,
      จากสถานที่_ต้นทาง,
      ไปยังสถานที่_ปลายทาง,
      สถานะ,
      สาเหตุการย้าย,
      อ้างอิงสัญญา,
      ผู้ดำเนินการ,
      หมายเหตุ,
    ],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });

      // อัปเดตสถานะใน Golfcart ตามเลขที่สัญญา และ สาเหตุการย้าย
      let newStatus = '';
      if (!อ้างอิงสัญญา || อ้างอิงสัญญา.trim() === '') {
        // ถ้าไม่มีเลขที่สัญญา = หมดสัญญา
        newStatus = 'จอด';
      } else {
        // ถ้ามีเลขที่สัญญา
        newStatus = สถานะ || 'ติดสัญญา';
      }

      // กรณีสาเหตุเป็น "ต่อสัญญา" แต่ที่อยู่เหมือนเดิม
      // ตรงนี้ไม่ต้องย้ายสถานที่ แต่เปลี่ยนเลขที่สัญญาและสถานะ

      const updateSql = `
        UPDATE Golfcart
        SET สถานะ = ?, สถานที่ = ?
        WHERE ซีเรียลรถ = ?
      `;

      // ถ้าเป็นต่อสัญญา สถานที่จะเหมือนเดิม (ไปยังสถานที่_ปลายทาง)
      // แต่ถ้าสาเหตุไม่ใช่ต่อสัญญา ก็เปลี่ยนตามไปยังสถานที่ปลายทาง
      const newLocation =
        สาเหตุการย้าย === 'ต่อสัญญา' && ไปยังสถานที่_ปลายทาง
          ? ไปยังสถานที่_ปลายทาง
          : ไปยังสถานที่_ปลายทาง;

      db.run(updateSql, [newStatus, newLocation, ซีเรียล], (updateErr) => {
        if (updateErr) {
          return res.status(500).json({ error: 'อัปเดตสถานะ Golfcart ล้มเหลว' });
        }
        res.json({ message: 'เพิ่มข้อมูล Tracking และอัปเดตสถานะเรียบร้อย', trackingId: this.lastID });
      });
    }
  );
});

module.exports = router;
