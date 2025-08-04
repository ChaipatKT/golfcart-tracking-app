const db = require('../database/initDB');

exports.getAllCosmeticLogs = (req, res) => {
  const sql = `SELECT * FROM CosmeticLog ORDER BY วันที่บันทึก DESC`;
  db.all(sql, [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
};

exports.addCosmeticLog = (req, res) => {
  const {
    วันที่บันทึก,
    ซีเรียลรถ,
    เบอร์รถ,
    สถานที่,
    รายการ,
    สีปัจจุบัน,
    เลขที่ใบเบิก,
    เหตุผล,
    ผู้ดำเนินการ,
    หมายเหตุ,
  } = req.body;

  if (!ซีเรียลรถ || !วันที่บันทึก || !รายการ) {
    return res.status(400).json({ error: 'ข้อมูล ซีเรียลรถ, วันที่บันทึก, รายการ เป็นจำเป็น' });
  }

  const insertSql = `
    INSERT INTO CosmeticLog (
      วันที่บันทึก, ซีเรียลรถ, เบอร์รถ, สถานที่, รายการ, สีปัจจุบัน, เลขที่ใบเบิก, เหตุผล, ผู้ดำเนินการ, หมายเหตุ
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  db.run(
    insertSql,
    [
      วันที่บันทึก,
      ซีเรียลรถ,
      เบอร์รถ,
      สถานที่,
      รายการ,
      สีปัจจุบัน,
      เลขที่ใบเบิก,
      เหตุผล,
      ผู้ดำเนินการ,
      หมายเหตุ,
    ],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });

      const colMap = {
        'บอดี้หน้า-หลัง': 'บอดี้หน้า_หลัง',
        'หลังคา': 'หลังคา',
        'เบาะนั่ง-พิง': 'เบาะนั่ง_พิง',
      };

      const colToUpdate = colMap[รายการ];
      if (!colToUpdate) {
        return res.json({ message: 'บันทึก CosmeticLog เรียบร้อย (ไม่ต้องอัปเดต Golfcart)' });
      }

      const updateSql = `
        UPDATE Golfcart
        SET ${colToUpdate} = ?
        WHERE ซีเรียลรถ = ?
      `;

      db.run(updateSql, [วันที่บันทึก, ซีเรียลรถ], (updateErr) => {
        if (updateErr) {
          return res.status(500).json({ error: 'อัปเดตวันที่ CosmeticLog ใน Golfcart ล้มเหลว' });
        }
        res.json({ message: 'บันทึก CosmeticLog และอัปเดต Golfcart เรียบร้อย' });
      });
    }
  );
};

// ดึงข้อมูล CosmeticLog ตาม ID
exports.getCosmeticLogById = (req, res) => {
  const { id } = req.params;
  const sql = `SELECT * FROM CosmeticLog WHERE id = ?`;
  db.get(sql, [id], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: 'ไม่พบข้อมูล CosmeticLog' });
    res.json(row);
  });
};

// อัปเดตข้อมูล CosmeticLog
exports.updateCosmeticLog = (req, res) => {
  const { id } = req.params;
  const {
    วันที่บันทึก,
    ซีเรียลรถ,
    เบอร์รถ,
    สถานที่,
    รายการ,
    สีปัจจุบัน,
    เลขที่ใบเบิก,
    เหตุผล,
    ผู้ดำเนินการ,
    หมายเหตุ,
  } = req.body;

  if (!ซีเรียลรถ || !วันที่บันทึก) {
    return res.status(400).json({ error: 'ข้อมูล ซีเรียลรถ และ วันที่บันทึก เป็นจำเป็น' });
  }

  const updateSql = `UPDATE CosmeticLog SET 
    วันที่บันทึก = ?, ซีเรียลรถ = ?, เบอร์รถ = ?, สถานที่ = ?, รายการ = ?, 
    สีปัจจุบัน = ?, เลขที่ใบเบิก = ?, เหตุผล = ?, ผู้ดำเนินการ = ?, หมายเหตุ = ?
    WHERE id = ?`;

  db.run(
    updateSql,
    [
      วันที่บันทึก,
      ซีเรียลรถ,
      เบอร์รถ,
      สถานที่,
      รายการ,
      สีปัจจุบัน,
      เลขที่ใบเบิก,
      เหตุผล,
      ผู้ดำเนินการ,
      หมายเหตุ,
      id,
    ],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      if (this.changes === 0) {
        return res.status(404).json({ error: 'ไม่พบข้อมูล CosmeticLog ที่ต้องการอัปเดต' });
      }
      res.json({ message: 'อัปเดตข้อมูล CosmeticLog เรียบร้อย' });
    }
  );
};

// ลบข้อมูล CosmeticLog
exports.deleteCosmeticLog = (req, res) => {
  const { id } = req.params;
  const sql = `DELETE FROM CosmeticLog WHERE id = ?`;
  db.run(sql, [id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    if (this.changes === 0) {
      return res.status(404).json({ error: 'ไม่พบข้อมูล CosmeticLog ที่ต้องการลบ' });
    }
    res.json({ message: 'ลบข้อมูล CosmeticLog เรียบร้อย' });
  });
};
