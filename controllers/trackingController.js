const db = require('../database/initDB');

// ดึงข้อมูล Tracking ทั้งหมด
exports.getAllTrackings = (req, res) => {
  const sql = `SELECT * FROM Tracking ORDER BY วันที่บันทึก DESC`;
  db.all(sql, [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
};

// เพิ่มข้อมูล Tracking ใหม่ พร้อมอัปเดตข้อมูลในตารางที่เกี่ยวข้อง
exports.addTracking = (req, res) => {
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
    รายการ,
  } = req.body;

  // ตรวจสอบข้อมูลเบื้องต้น
  if (!ซีเรียล || !วันที่บันทึก) {
    return res.status(400).json({ error: 'ซีเรียลและวันที่บันทึกเป็นข้อมูลจำเป็น' });
  }

  // ตรวจสอบประเภทข้อมูลเบื้องต้น
  if (typeof วันที่บันทึก !== 'string' || วันที่บันทึก.length < 8) {
    return res.status(400).json({ error: 'รูปแบบวันที่บันทึกไม่ถูกต้อง' });
  }

  const insertSql = `INSERT INTO Tracking (
    วันที่บันทึก, วันที่เคลื่อนย้าย_ติดตั้ง, ประเภท, ซีเรียล, จากสถานที่_ต้นทาง, ไปยังสถานที่_ปลายทาง, สถานะ, สาเหตุการย้าย, อ้างอิงสัญญา, ผู้ดำเนินการ, หมายเหตุ, รายการ
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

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
      รายการ,
    ],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });

      // อัปเดตข้อมูลในตารางที่เกี่ยวข้องตามประเภท
      updateRelatedTable(ประเภท, ซีเรียล, ไปยังสถานที่_ปลายทาง, สถานะ, อ้างอิงสัญญา, ผู้ดำเนินการ, รายการ, วันที่บันทึก, (updateErr) => {
        if (updateErr) {
          return res.status(500).json({ error: `อัปเดตข้อมูล${ประเภท}ล้มเหลว: ${updateErr}` });
        }

        console.log(`[Tracking] เพิ่มข้อมูลเรียบร้อย: ประเภท ${ประเภท}, ซีเรียล ${ซีเรียล}`);
        res.json({
          message: 'เพิ่มข้อมูล Tracking และอัปเดตข้อมูลที่เกี่ยวข้องเรียบร้อย',
          trackingId: this.lastID,
        });
      });
    }
  );
};

// ฟังก์ชันอัปเดตข้อมูลในตารางที่เกี่ยวข้อง
function updateRelatedTable(ประเภท, ซีเรียล, สถานที่ใหม่, สถานะใหม่, อ้างอิงสัญญา, ผู้ดำเนินการ, รายการ, วันที่บันทึก, callback) {
  let updateSql = '';
  let params = [];
  let tableName = '';
  let serialField = '';

  switch (ประเภท) {
    case 'รถกอล์ฟ':
      tableName = 'Golfcart';
      serialField = 'ซีเรียลรถ';
      
      // ตรวจสอบว่าเป็นการอัปเดตรายการพิเศษหรือไม่
      if (รายการ && ['บอดี้หน้า-หลัง', 'หลังคา', 'เบาะนั่ง-พิง'].includes(รายการ)) {
        // อัปเดตวันที่ในฟิลด์ที่สอดคล้องกัน
        let dateField = '';
        switch (รายการ) {
          case 'บอดี้หน้า-หลัง':
            dateField = 'บอดี้หน้า_หลัง';
            break;
          case 'หลังคา':
            dateField = 'หลังคา';
            break;
          case 'เบาะนั่ง-พิง':
            dateField = 'เบาะนั่ง_พิง';
            break;
        }
        
        updateSql = `UPDATE Golfcart SET สถานะ = ?, สถานที่ = ?, ผู้ดำเนินการ = ?, ${dateField} = ? WHERE ซีเรียลรถ = ?`;
        params = [สถานะใหม่, สถานที่ใหม่, ผู้ดำเนินการ, วันที่บันทึก, ซีเรียล];
      } else {
        // อัปเดตปกติ
        updateSql = `UPDATE Golfcart SET สถานะ = ?, สถานที่ = ?, ผู้ดำเนินการ = ? WHERE ซีเรียลรถ = ?`;
        params = [สถานะใหม่, สถานที่ใหม่, ผู้ดำเนินการ, ซีเรียล];
      }
      break;

    case 'แบตเตอรี่':
      tableName = 'Battery';
      serialField = 'ซีเรียลแบตเตอรี่';
      updateSql = `UPDATE Battery SET สถานะ = ?, สถานที่ = ?, ผู้ดำเนินการ = ? WHERE ซีเรียลแบตเตอรี่ = ?`;
      params = [สถานะใหม่ || 'ใช้งาน', สถานที่ใหม่, ผู้ดำเนินการ, ซีเรียล];
      break;

    case 'ชาร์จเจอร์':
      tableName = 'Charger';
      serialField = 'ซีเรียลชาร์จเจอร์';
      updateSql = `UPDATE Charger SET สถานะ = ?, สถานที่ = ?, ผู้ดำเนินการ = ? WHERE ซีเรียลชาร์จเจอร์ = ?`;
      params = [สถานะใหม่ || 'ใช้งาน', สถานที่ใหม่, ผู้ดำเนินการ, ซีเรียล];
      break;

    default:
      return callback(null); // ไม่มีการอัปเดตสำหรับประเภทอื่น
  }

  // ตรวจสอบว่ามีข้อมูลในตารางหรือไม่
  const checkSql = `SELECT id FROM ${tableName} WHERE ${serialField} = ?`;
  console.log(`[Tracking Debug] กำลังตรวจสอบ: ${tableName}, ${serialField} = ${ซีเรียล}`);
  
  db.get(checkSql, [ซีเรียล], (err, row) => {
    if (err) {
      console.log(`[Tracking Debug] Error ในการตรวจสอบ: ${err.message}`);
      return callback(err.message);
    }
    
    console.log(`[Tracking Debug] ผลการตรวจสอบ:`, row);
    
    if (!row) {
      console.log(`[Tracking] ไม่พบข้อมูล${ประเภท}ที่มีซีเรียล ${ซีเรียล} - ข้ามการอัปเดต`);
      return callback(null); // ไม่ถือเป็น error เพื่อให้ tracking ยังคงบันทึกได้
    }

    // อัปเดตข้อมูล
    console.log(`[Tracking Debug] กำลังอัปเดตด้วย SQL: ${updateSql}`);
    console.log(`[Tracking Debug] พารามิเตอร์:`, params);
    
    db.run(updateSql, params, function (updateErr) {
      if (updateErr) {
        console.log(`[Tracking Debug] Error ในการอัปเดต: ${updateErr.message}`);
        return callback(updateErr.message);
      }
      
      console.log(`[Tracking Debug] จำนวนแถวที่อัปเดต: ${this.changes}`);
      console.log(`[Tracking] อัปเดต${ประเภท}เรียบร้อย: ซีเรียล ${ซีเรียล}, สถานที่ใหม่: ${สถานที่ใหม่}`);
      callback(null);
    });
  });
}

// ดึงข้อมูล Tracking ตาม ID
exports.getTrackingById = (req, res) => {
  const { id } = req.params;
  const sql = `SELECT * FROM Tracking WHERE id = ?`;
  db.get(sql, [id], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: 'ไม่พบข้อมูล Tracking' });
    res.json(row);
  });
};

// อัปเดตข้อมูล Tracking พร้อมอัปเดตข้อมูลในตารางที่เกี่ยวข้อง
exports.updateTracking = (req, res) => {
  const { id } = req.params;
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
    รายการ,
  } = req.body;

  // ตรวจสอบข้อมูลเบื้องต้น
  if (!ซีเรียล || !วันที่บันทึก) {
    return res.status(400).json({ error: 'ซีเรียลและวันที่บันทึกเป็นข้อมูลจำเป็น' });
  }

  const updateSql = `UPDATE Tracking SET 
    วันที่บันทึก = ?, วันที่เคลื่อนย้าย_ติดตั้ง = ?, ประเภท = ?, ซีเรียล = ?, 
    จากสถานที่_ต้นทาง = ?, ไปยังสถานที่_ปลายทาง = ?, สถานะ = ?, สาเหตุการย้าย = ?, 
    อ้างอิงสัญญา = ?, ผู้ดำเนินการ = ?, หมายเหตุ = ?, รายการ = ?
    WHERE id = ?`;

  db.run(
    updateSql,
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
      รายการ,
      id,
    ],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      if (this.changes === 0) {
        return res.status(404).json({ error: 'ไม่พบข้อมูล Tracking ที่ต้องการอัปเดต' });
      }

      // อัปเดตข้อมูลในตารางที่เกี่ยวข้องตามประเภท
      updateRelatedTable(ประเภท, ซีเรียล, ไปยังสถานที่_ปลายทาง, สถานะ, อ้างอิงสัญญา, ผู้ดำเนินการ, รายการ, วันที่บันทึก, (updateErr) => {
        if (updateErr) {
          return res.status(500).json({ error: `อัปเดตข้อมูล${ประเภท}ล้มเหลว: ${updateErr}` });
        }

        console.log(`[Tracking] อัปเดตข้อมูลเรียบร้อย: ประเภท ${ประเภท}, ซีเรียล ${ซีเรียล}`);
        res.json({ message: 'อัปเดตข้อมูล Tracking และข้อมูลที่เกี่ยวข้องเรียบร้อย' });
      });
    }
  );
};

// ลบข้อมูล Tracking
exports.deleteTracking = (req, res) => {
  const { id } = req.params;
  const sql = `DELETE FROM Tracking WHERE id = ?`;
  db.run(sql, [id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    if (this.changes === 0) {
      return res.status(404).json({ error: 'ไม่พบข้อมูล Tracking ที่ต้องการลบ' });
    }
    res.json({ message: 'ลบข้อมูล Tracking เรียบร้อย' });
  });
};

// ดึงสถานที่ล่าสุดของอุปกรณ์
exports.getLastLocation = (req, res) => {
  const { serial, type } = req.query;
  
  if (!serial || !type) {
    return res.status(400).json({ error: 'ต้องระบุซีเรียลและประเภทอุปกรณ์' });
  }

  // ดึงสถานที่ล่าสุดจากตาราง Tracking
  const trackingSql = `
    SELECT ไปยังสถานที่_ปลายทาง as location 
    FROM Tracking 
    WHERE ซีเรียล = ? AND ประเภท = ? AND ไปยังสถานที่_ปลายทาง IS NOT NULL AND ไปยังสถานที่_ปลายทาง != ''
    ORDER BY วันที่บันทึก DESC, id DESC 
    LIMIT 1
  `;
  
  db.get(trackingSql, [serial, type], (err, trackingRow) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    
    if (trackingRow && trackingRow.location) {
      return res.json({ location: trackingRow.location });
    }
    
    // ถ้าไม่พบในตาราง Tracking ให้ดึงจากตารางหลักตามประเภท
    let mainTableSql = '';
    let locationField = '';
    let serialField = '';
    
    switch (type) {
      case 'รถกอล์ฟ':
        mainTableSql = 'SELECT สถานที่ as location FROM Golfcart WHERE ซีเรียลรถ = ?';
        break;
      case 'แบตเตอรี่':
        mainTableSql = 'SELECT สถานที่ as location FROM Battery WHERE ซีเรียลแบตเตอรี่ = ?';
        break;
      case 'ชาร์จเจอร์':
        mainTableSql = 'SELECT สถานที่ as location FROM Charger WHERE ซีเรียลชาร์จเจอร์ = ?';
        break;
      default:
        return res.json({ location: null });
    }
    
    db.get(mainTableSql, [serial], (err, mainRow) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      
      res.json({ location: mainRow ? mainRow.location : null });
    });
  });
};

// ดึงสถานที่จากตารางหลักโดยตรง (ไม่ค้นหาจาก Tracking)
exports.getMainTableLocation = (req, res) => {
  const { serial, type } = req.query;
  
  if (!serial || !type) {
    return res.status(400).json({ error: 'ต้องระบุซีเรียลและประเภทอุปกรณ์' });
  }

  // ดึงสถานที่จากตารางหลักตามประเภทโดยตรง
  let mainTableSql = '';
  let tableName = '';
  
  switch (type) {
    case 'รถกอล์ฟ':
      mainTableSql = 'SELECT สถานที่ as location FROM Golfcart WHERE ซีเรียลรถ = ?';
      tableName = 'Golfcart';
      break;
    case 'แบตเตอรี่':
      mainTableSql = 'SELECT สถานที่ as location FROM Battery WHERE ซีเรียลแบตเตอรี่ = ?';
      tableName = 'Battery';
      break;
    case 'ชาร์จเจอร์':
      mainTableSql = 'SELECT สถานที่ as location FROM Charger WHERE ซีเรียลชาร์จเจอร์ = ?';
      tableName = 'Charger';
      break;
    default:
      return res.json({ 
        location: null, 
        found: false, 
        message: 'ประเภทอุปกรณ์ไม่ถูกต้อง' 
      });
  }
  
  console.log(`[getMainTableLocation] ค้นหาซีเรียล: ${serial}, ประเภท: ${type} ในตาราง: ${tableName}`);
  
  db.get(mainTableSql, [serial], (err, mainRow) => {
    if (err) {
      console.log(`[getMainTableLocation] Database Error: ${err.message}`);
      return res.status(500).json({ error: err.message });
    }
    
    if (mainRow && mainRow.location) {
      console.log(`[getMainTableLocation] พบข้อมูล: ซีเรียล ${serial} อยู่ที่ ${mainRow.location}`);
      res.json({ 
        location: mainRow.location, 
        found: true, 
        message: 'พบข้อมูลสถานที่ปัจจุบัน' 
      });
    } else {
      console.log(`[getMainTableLocation] ไม่พบข้อมูล: ซีเรียล ${serial} ในตาราง ${tableName}`);
      res.json({ 
        location: null, 
        found: false, 
        message: `ไม่พบซีเรียล ${serial} ในระบบ${type}` 
      });
    }
  });
};
