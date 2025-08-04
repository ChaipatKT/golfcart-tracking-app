const db = require('../database/initDB');
const multer = require('multer');
const csv = require('csv-parser');
const xlsx = require('xlsx');
const fs = require('fs');
const path = require('path');

// กำหนดการตั้งค่า multer สำหรับการอัปโหลดไฟล์
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = 'uploads/';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + '-' + file.originalname);
  }
});

const upload = multer({ 
  storage: storage,
  fileFilter: function (req, file, cb) {
    const allowedTypes = ['.csv', '.xlsx', '.xls'];
    const fileExt = path.extname(file.originalname).toLowerCase();
    if (allowedTypes.includes(fileExt)) {
      cb(null, true);
    } else {
      cb(new Error('รองรับเฉพาะไฟล์ .csv, .xlsx, .xls เท่านั้น'));
    }
  }
});

exports.upload = upload;

exports.getAllGolfcarts = (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const search = req.query.search || '';
  const status = req.query.status || '';
  const offset = (page - 1) * limit;

  // สร้าง WHERE clause สำหรับการค้นหา
  let whereClause = '';
  let params = [];
  
  if (search || status) {
    let conditions = [];
    
    if (search) {
      conditions.push(`(
        g.ซีเรียลรถ LIKE ? OR 
        g.เบอร์รถ LIKE ? OR 
        g.ยี่ห้อ LIKE ? OR 
        g.รุ่น LIKE ? OR 
        g.สถานะ LIKE ? OR 
        g.สถานที่ LIKE ? OR 
        g.แบตเตอรี่ LIKE ? OR 
        g.ชาร์จเจอร์ LIKE ? OR 
        g.ผู้ดำเนินการ LIKE ? OR 
        g.หมายเหตุ LIKE ?
      )`);
      const searchParam = `%${search}%`;
      for (let i = 0; i < 10; i++) {
        params.push(searchParam);
      }
    }
    
    if (status) {
      conditions.push('g.สถานะ = ?');
      params.push(status);
    }
    
    whereClause = 'WHERE ' + conditions.join(' AND ');
  }

  const sql = `
    SELECT 
      g.*,
      (
        SELECT t.อ้างอิงสัญญา 
        FROM Tracking t 
        WHERE t.ซีเรียล = g.ซีเรียลรถ 
          AND t.ประเภท = 'รถกอล์ฟ' 
          AND t.อ้างอิงสัญญา IS NOT NULL 
          AND t.อ้างอิงสัญญา != ''
        ORDER BY t.วันที่บันทึก DESC 
        LIMIT 1
      ) as เลขที่สัญญา,
      (
        SELECT 
          CASE 
            WHEN c.วันที่สิ้นสุด IS NULL OR c.วันที่สิ้นสุด = '' THEN '0'
            WHEN date(c.วันที่สิ้นสุด) <= date('now') THEN '0'
            ELSE 
              CAST(
                (julianday(c.วันที่สิ้นสุด) - julianday('now')) / 30.44 AS INTEGER
              )
          END
        FROM Contract c 
        WHERE c.เลขที่สัญญา = (
          SELECT t.อ้างอิงสัญญา 
          FROM Tracking t 
          WHERE t.ซีเรียล = g.ซีเรียลรถ 
            AND t.ประเภท = 'รถกอล์ฟ' 
            AND t.อ้างอิงสัญญา IS NOT NULL 
            AND t.อ้างอิงสัญญา != ''
          ORDER BY t.วันที่บันทึก DESC 
          LIMIT 1
        )
      ) as สัญญาคงเหลือ
    FROM Golfcart g 
    ${whereClause}
    ORDER BY g.id DESC
    LIMIT ? OFFSET ?
  `;
  
  // เพิ่ม limit และ offset ใน params
  params.push(limit, offset);
  
  db.all(sql, params, (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
};

// ฟังก์ชันสำหรับค้นหาข้อมูลทั้งหมด (สำหรับ client-side search)
exports.searchAllGolfcarts = (req, res) => {
  const search = req.query.search || '';
  const status = req.query.status || '';
  
  let whereClause = '';
  let params = [];
  
  if (search || status) {
    let conditions = [];
    
    if (search) {
      conditions.push(`(
        g.ซีเรียลรถ LIKE ? OR 
        g.เบอร์รถ LIKE ? OR 
        g.ยี่ห้อ LIKE ? OR 
        g.รุ่น LIKE ? OR 
        g.สถานะ LIKE ? OR 
        g.สถานที่ LIKE ? OR 
        g.แบตเตอรี่ LIKE ? OR 
        g.ชาร์จเจอร์ LIKE ? OR 
        g.ผู้ดำเนินการ LIKE ? OR 
        g.หมายเหตุ LIKE ?
      )`);
      const searchParam = `%${search}%`;
      for (let i = 0; i < 10; i++) {
        params.push(searchParam);
      }
    }
    
    if (status) {
      conditions.push('g.สถานะ = ?');
      params.push(status);
    }
    
    whereClause = 'WHERE ' + conditions.join(' AND ');
  }

  const sql = `
    SELECT 
      g.*,
      (
        SELECT t.อ้างอิงสัญญา 
        FROM Tracking t 
        WHERE t.ซีเรียล = g.ซีเรียลรถ 
          AND t.ประเภท = 'รถกอล์ฟ' 
          AND t.อ้างอิงสัญญา IS NOT NULL 
          AND t.อ้างอิงสัญญา != ''
        ORDER BY t.วันที่บันทึก DESC 
        LIMIT 1
      ) as เลขที่สัญญา,
      (
        SELECT 
          CASE 
            WHEN c.วันที่สิ้นสุด IS NULL OR c.วันที่สิ้นสุด = '' THEN '0'
            WHEN date(c.วันที่สิ้นสุด) <= date('now') THEN '0'
            ELSE 
              CAST(
                (julianday(c.วันที่สิ้นสุด) - julianday('now')) / 30.44 AS INTEGER
              )
          END
        FROM Contract c 
        WHERE c.เลขที่สัญญา = (
          SELECT t.อ้างอิงสัญญา 
          FROM Tracking t 
          WHERE t.ซีเรียล = g.ซีเรียลรถ 
            AND t.ประเภท = 'รถกอล์ฟ' 
            AND t.อ้างอิงสัญญา IS NOT NULL 
            AND t.อ้างอิงสัญญา != ''
          ORDER BY t.วันที่บันทึก DESC 
          LIMIT 1
        )
      ) as สัญญาคงเหลือ
    FROM Golfcart g 
    ${whereClause}
    ORDER BY g.id DESC
  `;
  
  db.all(sql, params, (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
};

exports.getGolfcartById = (req, res) => {
  const id = req.params.id;
  const sql = `SELECT * FROM Golfcart WHERE id = ?`;
  db.get(sql, [id], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: 'ไม่พบข้อมูล' });
    res.json(row);
  });
};

exports.addGolfcart = (req, res) => {
  const {
    ซีเรียลรถ,
    เบอร์รถ,
    ยี่ห้อ,
    รุ่น,
    บอดี้หน้า_หลัง,
    หลังคา,
    เบาะนั่ง_พิง,
    มอเตอร์,
    ระบบจอด,
    ช่วงล่าง,
    กระจกหน้า,
    สถานะ,
    สถานที่,
    แบตเตอรี่,
    ชาร์จเจอร์,
    ผู้ดำเนินการ,
    หมายเหตุ,
  } = req.body;

  if (!ซีเรียลรถ) {
    return res.status(400).json({ error: 'ซีเรียลรถเป็นข้อมูลจำเป็น' });
  }

  const checkSql = `SELECT COUNT(*) AS count FROM Golfcart WHERE ซีเรียลรถ = ?`;
  db.get(checkSql, [ซีเรียลรถ], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (row.count > 0) {
      return res.status(409).json({ error: 'ซีเรียลรถนี้มีอยู่ในระบบแล้ว' });
    }

    const insertSql = `
      INSERT INTO Golfcart (
        ซีเรียลรถ, เบอร์รถ, ยี่ห้อ, รุ่น, บอดี้หน้า_หลัง, หลังคา, เบาะนั่ง_พิง, มอเตอร์, ระบบจอด,
        ช่วงล่าง, กระจกหน้า, สถานะ, สถานที่, แบตเตอรี่, ชาร์จเจอร์, ผู้ดำเนินการ, หมายเหตุ
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    db.run(
      insertSql,
      [
        ซีเรียลรถ,
        เบอร์รถ,
        ยี่ห้อ,
        รุ่น,
        บอดี้หน้า_หลัง,
        หลังคา,
        เบาะนั่ง_พิง,
        มอเตอร์,
        ระบบจอด,
        ช่วงล่าง,
        กระจกหน้า,
        สถานะ,
        สถานที่,
        แบตเตอรี่,
        ชาร์จเจอร์,
        ผู้ดำเนินการ,
        หมายเหตุ,
      ],
      function (err) {
        if (err) return res.status(500).json({ error: err.message });
        res.status(201).json({ message: 'เพิ่มข้อมูลเรียบร้อย', id: this.lastID });
      }
    );
  });
};

exports.updateGolfcart = (req, res) => {
  const id = req.params.id;
  const {
    ซีเรียลรถ,
    เบอร์รถ,
    ยี่ห้อ,
    รุ่น,
    บอดี้หน้า_หลัง,
    หลังคา,
    เบาะนั่ง_พิง,
    มอเตอร์,
    ระบบจอด,
    ช่วงล่าง,
    กระจกหน้า,
    สถานะ,
    สถานที่,
    แบตเตอรี่,
    ชาร์จเจอร์,
    ผู้ดำเนินการ,
    หมายเหตุ,
  } = req.body;

  const checkExistSql = `SELECT * FROM Golfcart WHERE id = ?`;
  db.get(checkExistSql, [id], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: 'ไม่พบข้อมูลนี้' });

    if (ซีเรียลรถ && ซีเรียลรถ !== row.ซีเรียลรถ) {
      const checkDuplicateSql = `SELECT COUNT(*) AS count FROM Golfcart WHERE ซีเรียลรถ = ? AND id != ?`;
      db.get(checkDuplicateSql, [ซีเรียลรถ, id], (err2, row2) => {
        if (err2) return res.status(500).json({ error: err2.message });
        if (row2.count > 0) {
          return res.status(409).json({ error: 'ซีเรียลรถนี้มีอยู่ในระบบแล้ว' });
        }
        proceedUpdate();
      });
    } else {
      proceedUpdate();
    }

    function proceedUpdate() {
      const updateSql = `
        UPDATE Golfcart SET
          ซีเรียลรถ = ?, เบอร์รถ = ?, ยี่ห้อ = ?, รุ่น = ?, บอดี้หน้า_หลัง = ?, หลังคา = ?,
          เบาะนั่ง_พิง = ?, มอเตอร์ = ?, ระบบจอด = ?, ช่วงล่าง = ?, กระจกหน้า = ?,
          สถานะ = ?, สถานที่ = ?, แบตเตอรี่ = ?, ชาร์จเจอร์ = ?, ผู้ดำเนินการ = ?, หมายเหตุ = ?
        WHERE id = ?
      `;
      db.run(
        updateSql,
        [
          ซีเรียลรถ,
          เบอร์รถ,
          ยี่ห้อ,
          รุ่น,
          บอดี้หน้า_หลัง,
          หลังคา,
          เบาะนั่ง_พิง,
          มอเตอร์,
          ระบบจอด,
          ช่วงล่าง,
          กระจกหน้า,
          สถานะ,
          สถานที่,
          แบตเตอรี่,
          ชาร์จเจอร์,
          ผู้ดำเนินการ,
          หมายเหตุ,
          id,
        ],
        function (err) {
          if (err) return res.status(500).json({ error: err.message });
          res.json({ message: 'อัพเดตข้อมูลเรียบร้อย' });
        }
      );
    }
  });
};

exports.deleteGolfcart = (req, res) => {
  const id = req.params.id;
  const sql = `DELETE FROM Golfcart WHERE id = ?`;
  db.run(sql, [id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    if (this.changes === 0) return res.status(404).json({ error: 'ไม่พบข้อมูลที่จะลบ' });
    res.json({ message: 'ลบข้อมูลเรียบร้อย' });
  });
};

// ฟังก์ชันสำหรับการใช้ซีเรียลรถเป็นคีย์หลัก
exports.getGolfcartBySerial = (req, res) => {
  const serialNumber = req.params.serialNumber;
  const sql = `SELECT * FROM Golfcart WHERE ซีเรียลรถ = ?`;
  db.get(sql, [serialNumber], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: 'ไม่พบข้อมูล' });
    res.json(row);
  });
};

exports.updateGolfcartBySerial = (req, res) => {
  const serialNumber = req.params.serialNumber;
  const {
    ซีเรียลรถ,
    เบอร์รถ,
    ยี่ห้อ,
    รุ่น,
    บอดี้หน้า_หลัง,
    หลังคา,
    เบาะนั่ง_พิง,
    มอเตอร์,
    ระบบจอด,
    ช่วงล่าง,
    กระจกหน้า,
    สถานะ,
    สถานที่,
    แบตเตอรี่,
    ชาร์จเจอร์,
    ผู้ดำเนินการ,
    หมายเหตุ,
  } = req.body;

  const checkExistSql = `SELECT * FROM Golfcart WHERE ซีเรียลรถ = ?`;
  db.get(checkExistSql, [serialNumber], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: 'ไม่พบข้อมูลนี้' });

    if (ซีเรียลรถ && ซีเรียลรถ !== serialNumber) {
      const checkDuplicateSql = `SELECT COUNT(*) AS count FROM Golfcart WHERE ซีเรียลรถ = ? AND ซีเรียลรถ != ?`;
      db.get(checkDuplicateSql, [ซีเรียลรถ, serialNumber], (err2, row2) => {
        if (err2) return res.status(500).json({ error: err2.message });
        if (row2.count > 0) {
          return res.status(409).json({ error: 'ซีเรียลรถนี้มีอยู่ในระบบแล้ว' });
        }
        proceedUpdate();
      });
    } else {
      proceedUpdate();
    }

    function proceedUpdate() {
      const updateSql = `
        UPDATE Golfcart SET
          ซีเรียลรถ = ?, เบอร์รถ = ?, ยี่ห้อ = ?, รุ่น = ?, บอดี้หน้า_หลัง = ?, หลังคา = ?,
          เบาะนั่ง_พิง = ?, มอเตอร์ = ?, ระบบจอด = ?, ช่วงล่าง = ?, กระจกหน้า = ?,
          สถานะ = ?, สถานที่ = ?, แบตเตอรี่ = ?, ชาร์จเจอร์ = ?, ผู้ดำเนินการ = ?, หมายเหตุ = ?
        WHERE ซีเรียลรถ = ?
      `;
      db.run(
        updateSql,
        [
          ซีเรียลรถ || serialNumber,
          เบอร์รถ,
          ยี่ห้อ,
          รุ่น,
          บอดี้หน้า_หลัง,
          หลังคา,
          เบาะนั่ง_พิง,
          มอเตอร์,
          ระบบจอด,
          ช่วงล่าง,
          กระจกหน้า,
          สถานะ,
          สถานที่,
          แบตเตอรี่,
          ชาร์จเจอร์,
          ผู้ดำเนินการ,
          หมายเหตุ,
          serialNumber,
        ],
        function (err) {
          if (err) return res.status(500).json({ error: err.message });
          res.json({ message: 'อัพเดตข้อมูลเรียบร้อย' });
        }
      );
    }
  });
};

exports.deleteGolfcartBySerial = (req, res) => {
  const serialNumber = req.params.serialNumber;
  const sql = `DELETE FROM Golfcart WHERE ซีเรียลรถ = ?`;
  db.run(sql, [serialNumber], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    if (this.changes === 0) return res.status(404).json({ error: 'ไม่พบข้อมูลที่จะลบ' });
    res.json({ message: 'ลบข้อมูลเรียบร้อย' });
  });
};

// ฟังก์ชัน Import ข้อมูลจากไฟล์
exports.importGolfcart = (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'กรุณาเลือกไฟล์' });
  }

  const filePath = req.file.path;
  const fileExt = path.extname(req.file.originalname).toLowerCase();
  const overwrite = req.body.overwrite === 'true' || req.body.overwrite === true;
  let data = [];

  try {
    if (fileExt === '.csv') {
      // อ่านไฟล์ CSV
      const results = [];
      fs.createReadStream(filePath)
        .pipe(csv())
        .on('data', (row) => {
          results.push(row);
        })
        .on('end', () => {
          processImportData(results, res, filePath);
        })
        .on('error', (error) => {
          fs.unlinkSync(filePath); // ลบไฟล์ชั่วคราว
          res.status(500).json({ error: 'เกิดข้อผิดพลาดในการอ่านไฟล์ CSV' });
        });
    } else if (fileExt === '.xlsx' || fileExt === '.xls') {
      // อ่านไฟล์ Excel
      const workbook = xlsx.readFile(filePath);
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      data = xlsx.utils.sheet_to_json(worksheet);
      processImportData(data, res, filePath);
    }
  } catch (error) {
    fs.unlinkSync(filePath); // ลบไฟล์ชั่วคราว
    res.status(500).json({ error: 'เกิดข้อผิดพลาดในการอ่านไฟล์' });
  }
};

// ฟังก์ชันประมวลผลข้อมูลที่ import
function processImportData(data, res, filePath) {
  if (!data || data.length === 0) {
    fs.unlinkSync(filePath);
    return res.status(400).json({ error: 'ไฟล์ว่างเปล่าหรือไม่มีข้อมูล' });
  }

  let successCount = 0;
  let updatedCount = 0;
  let errorCount = 0;
  const errors = [];

  // ตรวจสอบคอลัมน์ที่จำเป็น
  const requiredColumns = ['ซีเรียลรถ'];
  const firstRow = data[0];
  const missingColumns = requiredColumns.filter(col => !(col in firstRow));
  
  if (missingColumns.length > 0) {
    fs.unlinkSync(filePath);
    return res.status(400).json({ 
      error: `ไฟล์ขาดคอลัมน์ที่จำเป็น: ${missingColumns.join(', ')}` 
    });
  }

  // ประมวลผลข้อมูลแต่ละแถว
  const processRow = (index) => {
    if (index >= data.length) {
      // เสร็จสิ้นการประมวลผล
      fs.unlinkSync(filePath); // ลบไฟล์ชั่วคราว
      
      if (successCount === 0) {
        return res.status(400).json({ 
          error: 'ไม่สามารถ import ข้อมูลได้',
          details: errors
        });
      }
      
      return res.json({ 
        message: 'Import เสร็จสิ้น',
        imported: successCount,
        updated: updatedCount,
        errors: errorCount,
        details: errors.length > 0 ? errors : undefined
      });
    }

    const row = data[index];
    const ซีเรียลรถ = row['ซีเรียลรถ'] || row['ซีเรียลรถ'] || '';
    
    if (!ซีเรียลรถ.trim()) {
      errors.push(`แถว ${index + 2}: ซีเรียลรถเป็นข้อมูลจำเป็น`);
      errorCount++;
      return processRow(index + 1);
    }

    // ตรวจสอบว่ามีซีเรียลรถนี้อยู่แล้วหรือไม่
    const checkSql = `SELECT COUNT(*) AS count FROM Golfcart WHERE ซีเรียลรถ = ?`;
    db.get(checkSql, [ซีเรียลรถ], (err, result) => {
      if (err) {
        errors.push(`แถว ${index + 2}: เกิดข้อผิดพลาดในการตรวจสอบข้อมูล`);
        errorCount++;
        return processRow(index + 1);
      }

      if (result.count > 0) {
        if (overwrite) {
          // Update existing golfcart
          const updateSql = `
            UPDATE Golfcart SET
              เบอร์รถ = ?, ยี่ห้อ = ?, รุ่น = ?, บอดี้หน้า_หลัง = ?, หลังคา = ?, เบาะนั่ง_พิง = ?, มอเตอร์ = ?, ระบบจอด = ?,
              ช่วงล่าง = ?, กระจกหน้า = ?, สถานะ = ?, สถานที่ = ?, แบตเตอรี่ = ?, ชาร์จเจอร์ = ?, ผู้ดำเนินการ = ?, หมายเหตุ = ?
            WHERE ซีเรียลรถ = ?
          `;

          const updateValues = [
            row['เบอร์รถ'] || '',
            row['ยี่ห้อ'] || '',
            row['รุ่น'] || '',
            row['บอดี้หน้า_หลัง'] || row['บอดี้หน้า-หลัง'] || '',
            row['หลังคา'] || '',
            row['เบาะนั่ง_พิง'] || row['เบาะนั่ง-พิง'] || '',
            row['มอเตอร์'] || '',
            row['ระบบจอด'] || '',
            row['ช่วงล่าง'] || '',
            row['กระจกหน้า'] || '',
            row['สถานะ'] || '',
            row['สถานที่'] || '',
            row['แบตเตอรี่'] || '',
            row['ชาร์จเจอร์'] || '',
            row['ผู้ดำเนินการ'] || '',
            row['หมายเหตุ'] || '',
            ซีเรียลรถ
          ];

          db.run(updateSql, updateValues, function (err) {
            if (err) {
              errors.push(`แถว ${index + 2}: เกิดข้อผิดพลาดในการอัปเดตข้อมูล - ${err.message}`);
              errorCount++;
            } else {
              updatedCount++;
            }
            processRow(index + 1);
          });
        } else {
          errors.push(`แถว ${index + 2}: ซีเรียลรถ "${ซีเรียลรถ}" มีอยู่ในระบบแล้ว`);
          errorCount++;
          return processRow(index + 1);
        }
      } else {
        // เพิ่มข้อมูลใหม่
        const insertSql = `
          INSERT INTO Golfcart (
            ซีเรียลรถ, เบอร์รถ, ยี่ห้อ, รุ่น, บอดี้หน้า_หลัง, หลังคา, เบาะนั่ง_พิง, มอเตอร์, ระบบจอด,
            ช่วงล่าง, กระจกหน้า, สถานะ, สถานที่, แบตเตอรี่, ชาร์จเจอร์, ผู้ดำเนินการ, หมายเหตุ
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;

        const values = [
          ซีเรียลรถ,
          row['เบอร์รถ'] || '',
          row['ยี่ห้อ'] || '',
          row['รุ่น'] || '',
          row['บอดี้หน้า_หลัง'] || row['บอดี้หน้า-หลัง'] || '',
          row['หลังคา'] || '',
          row['เบาะนั่ง_พิง'] || row['เบาะนั่ง-พิง'] || '',
          row['มอเตอร์'] || '',
          row['ระบบจอด'] || '',
          row['ช่วงล่าง'] || '',
          row['กระจกหน้า'] || '',
          row['สถานะ'] || '',
          row['สถานที่'] || '',
          row['แบตเตอรี่'] || '',
          row['ชาร์จเจอร์'] || '',
          row['ผู้ดำเนินการ'] || '',
          row['หมายเหตุ'] || ''
        ];

        db.run(insertSql, values, function (err) {
          if (err) {
            errors.push(`แถว ${index + 2}: เกิดข้อผิดพลาดในการเพิ่มข้อมูล - ${err.message}`);
            errorCount++;
          } else {
            successCount++;
          }
          processRow(index + 1);
        });
      }
    });
  };

  // เริ่มประมวลผลจากแถวแรก
  processRow(0);
}
