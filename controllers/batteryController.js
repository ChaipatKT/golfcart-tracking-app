const db = require('../database/initDB');

// ฟังก์ชันคำนวณอายุแบตเตอรี่ (ปรับปรุงประสิทธิภาพ)
function calculateBatteryAge(receivedDate) {
  if (!receivedDate) return null;
  
  try {
    // แปลงรูปแบบวันที่ไทย (dd/mm/yyyy) เป็น Date object
    let dateObj;
    if (receivedDate.includes('/')) {
      const [day, month, year] = receivedDate.split('/');
      dateObj = new Date(year, month - 1, day); // month - 1 เพราะ JavaScript เริ่มนับเดือนจาก 0
    } else {
      dateObj = new Date(receivedDate);
    }
    
    // ตรวจสอบว่าวันที่ถูกต้องหรือไม่
    if (isNaN(dateObj.getTime())) return null;
    
    const currentDate = new Date();
    const diffTime = currentDate - dateObj;
    const diffMonths = Math.floor(diffTime / (1000 * 60 * 60 * 24 * 30.44)); // ใช้ 30.44 วันต่อเดือนเฉลี่ย
    
    return diffMonths >= 0 ? `${diffMonths} เดือน` : null;
  } catch (error) {
    console.error('Error calculating battery age:', error);
    return null;
  }
}
const multer = require('multer');
const csv = require('csv-parser');
const xlsx = require('xlsx');
const fs = require('fs');
const path = require('path');

// Configure multer for file uploads (ปรับปรุงประสิทธิภาพ)
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = 'uploads/';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    // ใช้ timestamp และ random string เพื่อป้องกันชื่อไฟล์ซ้ำ
    const timestamp = Date.now();
    const randomString = Math.random().toString(36).substring(2, 8);
    const extension = path.extname(file.originalname);
    cb(null, `${timestamp}-${randomString}${extension}`);
  }
});

const fileFilter = (req, file, cb) => {
  if (file.mimetype === 'text/csv' || 
      file.mimetype === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
      file.mimetype === 'application/vnd.ms-excel') {
    cb(null, true);
  } else {
    cb(new Error('รองรับเฉพาะไฟล์ CSV และ Excel เท่านั้น'), false);
  }
};

exports.upload = multer({ 
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // เพิ่มขนาดไฟล์เป็น 10MB
    files: 1 // จำกัดให้อัปโหลดได้ครั้งละ 1 ไฟล์
  }
});

exports.getAllBatteries = (req, res) => {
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
        ซีเรียลแบตเตอรี่ LIKE ? OR 
        ยี่ห้อ LIKE ? OR 
        ขนาด_Ah LIKE ? OR 
        BMS LIKE ? OR 
        วันรับเข้า LIKE ? OR 
        สถานะ LIKE ? OR 
        สถานที่ LIKE ? OR 
        วันที่ติดตั้ง LIKE ? OR 
        ซีเรียลรถ LIKE ? OR 
        ผู้ดำเนินการ LIKE ? OR 
        หมายเหตุ LIKE ?
      )`);
      const searchParam = `%${search}%`;
      for (let i = 0; i < 11; i++) {
        params.push(searchParam);
      }
    }
    
    if (status) {
      conditions.push('สถานะ = ?');
      params.push(status);
    }
    
    whereClause = 'WHERE ' + conditions.join(' AND ');
  }

  // นับจำนวนรายการทั้งหมดที่ตรงกับเงื่อนไข
  const countSql = `SELECT COUNT(*) as total FROM Battery ${whereClause}`;
  db.get(countSql, params, (err, countResult) => {
    if (err) return res.status(500).json({ error: err.message });
    
    const total = countResult.total;
    const totalPages = Math.ceil(total / limit);
    
    // ดึงข้อมูลแบตเตอรี่ตามหน้าที่ร้องขอ
    const sql = `SELECT * FROM Battery ${whereClause} ORDER BY id DESC LIMIT ? OFFSET ?`;
    const queryParams = [...params, limit, offset];
    
    db.all(sql, queryParams, (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });
      
      res.json({
        data: rows,
        pagination: {
          currentPage: page,
          totalPages: totalPages,
          totalItems: total,
          itemsPerPage: limit,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1
        }
      });
    });
  });
};

exports.getBatteryById = (req, res) => {
  const id = req.params.id;
  const sql = `SELECT * FROM Battery WHERE id = ?`;
  db.get(sql, [id], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: 'ไม่พบข้อมูล' });
    res.json(row);
  });
};

exports.getBatteryBySerial = (req, res) => {
  const serial = req.params.serial;
  const sql = `SELECT * FROM Battery WHERE ซีเรียลแบตเตอรี่ = ?`;
  db.get(sql, [serial], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: 'ไม่พบข้อมูล' });
    res.json(row);
  });
};

// API สำหรับการค้นหาข้อมูลทั้งหมด (ใช้สำหรับฟังก์ชันค้นหา client-side)
exports.searchAllBatteries = (req, res) => {
  const search = req.query.search || '';
  const status = req.query.status || '';
  
  // สร้าง WHERE clause สำหรับการค้นหา
  let whereClause = '';
  let params = [];
  
  if (search || status) {
    let conditions = [];
    
    if (search) {
      conditions.push(`(
        ซีเรียลแบตเตอรี่ LIKE ? OR 
        ยี่ห้อ LIKE ? OR 
        ขนาด_Ah LIKE ? OR 
        BMS LIKE ? OR 
        วันรับเข้า LIKE ? OR 
        สถานะ LIKE ? OR 
        สถานที่ LIKE ? OR 
        วันที่ติดตั้ง LIKE ? OR 
        ซีเรียลรถ LIKE ? OR 
        ผู้ดำเนินการ LIKE ? OR 
        หมายเหตุ LIKE ?
      )`);
      const searchParam = `%${search}%`;
      for (let i = 0; i < 11; i++) {
        params.push(searchParam);
      }
    }
    
    if (status) {
      conditions.push('สถานะ = ?');
      params.push(status);
    }
    
    whereClause = 'WHERE ' + conditions.join(' AND ');
  }

  // ดึงข้อมูลทั้งหมดที่ตรงกับเงื่อนไขการค้นหา
  const sql = `SELECT * FROM Battery ${whereClause} ORDER BY id DESC`;
  db.all(sql, params, (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    
    res.json({
      data: rows,
      total: rows.length
    });
  });
};

exports.addBattery = (req, res) => {
  const {
    ซีเรียลแบตเตอรี่,
    ยี่ห้อ,
    ขนาด_Ah,
    BMS,
    วันรับเข้า,
    อายุแบต,
    สถานะ,
    สถานที่,
    วันที่ติดตั้ง,
    ซีเรียลรถ,
    ผู้ดำเนินการ,
    หมายเหตุ,
  } = req.body;

  if (!ซีเรียลแบตเตอรี่) {
    return res.status(400).json({ error: 'ซีเรียลแบตเตอรี่เป็นข้อมูลจำเป็น' });
  }

  const checkSql = `SELECT COUNT(*) AS count FROM Battery WHERE ซีเรียลแบตเตอรี่ = ?`;
  db.get(checkSql, [ซีเรียลแบตเตอรี่], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (row.count > 0) {
      return res.status(409).json({ error: 'ซีเรียลแบตเตอรี่นี้มีอยู่ในระบบแล้ว' });
    }

    const insertSql = `
      INSERT INTO Battery (
        ซีเรียลแบตเตอรี่, ยี่ห้อ, ขนาด_Ah, BMS, วันรับเข้า, อายุแบต, สถานะ, สถานที่,
        วันที่ติดตั้ง, ซีเรียลรถ, ผู้ดำเนินการ, หมายเหตุ
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    // คำนวณอายุแบตเตอรี่อัตโนมัติหากมีวันรับเข้า
    const calculatedAge = วันรับเข้า ? calculateBatteryAge(วันรับเข้า) : null;
    const finalAge = อายุแบต || calculatedAge;

    db.run(
      insertSql,
      [
        ซีเรียลแบตเตอรี่,
        ยี่ห้อ,
        ขนาด_Ah,
        BMS,
        วันรับเข้า,
        finalAge,
        สถานะ,
        สถานที่,
        วันที่ติดตั้ง,
        ซีเรียลรถ,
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

exports.updateBattery = (req, res) => {
  const id = req.params.id;
  const {
    ซีเรียลแบตเตอรี่,
    ยี่ห้อ,
    ขนาด_Ah,
    BMS,
    วันรับเข้า,
    อายุแบต,
    สถานะ,
    สถานที่,
    วันที่ติดตั้ง,
    ซีเรียลรถ,
    ผู้ดำเนินการ,
    หมายเหตุ,
  } = req.body;

  const checkExistSql = `SELECT * FROM Battery WHERE id = ?`;
  db.get(checkExistSql, [id], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: 'ไม่พบข้อมูลนี้' });

    if (ซีเรียลแบตเตอรี่ && ซีเรียลแบตเตอรี่ !== row.ซีเรียลแบตเตอรี่) {
      const checkDuplicateSql = `SELECT COUNT(*) AS count FROM Battery WHERE ซีเรียลแบตเตอรี่ = ? AND id != ?`;
      db.get(checkDuplicateSql, [ซีเรียลแบตเตอรี่, id], (err2, row2) => {
        if (err2) return res.status(500).json({ error: err2.message });
        if (row2.count > 0) {
          return res.status(409).json({ error: 'ซีเรียลแบตเตอรี่นี้มีอยู่ในระบบแล้ว' });
        }
        proceedUpdate();
      });
    } else {
      proceedUpdate();
    }

    function proceedUpdate() {
      // คำนวณอายุแบตเตอรี่อัตโนมัติหากมีวันรับเข้า
      const calculatedAge = วันรับเข้า ? calculateBatteryAge(วันรับเข้า) : null;
      const finalAge = อายุแบต || calculatedAge;

      const updateSql = `
        UPDATE Battery SET
          ซีเรียลแบตเตอรี่ = ?, ยี่ห้อ = ?, ขนาด_Ah = ?, BMS = ?, วันรับเข้า = ?, อายุแบต = ?,
          สถานะ = ?, สถานที่ = ?, วันที่ติดตั้ง = ?, ซีเรียลรถ = ?, ผู้ดำเนินการ = ?, หมายเหตุ = ?
        WHERE id = ?
      `;

      db.run(
        updateSql,
        [
          ซีเรียลแบตเตอรี่,
          ยี่ห้อ,
          ขนาด_Ah,
          BMS,
          วันรับเข้า,
          finalAge,
          สถานะ,
          สถานที่,
          วันที่ติดตั้ง,
          ซีเรียลรถ,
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

exports.deleteBattery = (req, res) => {
  const id = req.params.id;
  const sql = `DELETE FROM Battery WHERE id = ?`;
  db.run(sql, [id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    if (this.changes === 0) return res.status(404).json({ error: 'ไม่พบข้อมูลที่จะลบ' });
    res.json({ message: 'ลบข้อมูลเรียบร้อย' });
  });
};

exports.updateBatteryBySerial = (req, res) => {
  const serial = req.params.serial;
  const {
    ซีเรียลแบตเตอรี่,
    ยี่ห้อ,
    ขนาด_Ah,
    BMS,
    วันรับเข้า,
    อายุแบต,
    สถานะ,
    สถานที่,
    วันที่ติดตั้ง,
    ซีเรียลรถ,
    ผู้ดำเนินการ,
    หมายเหตุ,
  } = req.body;

  const checkExistSql = `SELECT * FROM Battery WHERE ซีเรียลแบตเตอรี่ = ?`;
  db.get(checkExistSql, [serial], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: 'ไม่พบข้อมูลนี้' });

    if (ซีเรียลแบตเตอรี่ && ซีเรียลแบตเตอรี่ !== row.ซีเรียลแบตเตอรี่) {
      const checkDuplicateSql = `SELECT COUNT(*) AS count FROM Battery WHERE ซีเรียลแบตเตอรี่ = ? AND ซีเรียลแบตเตอรี่ != ?`;
      db.get(checkDuplicateSql, [ซีเรียลแบตเตอรี่, serial], (err2, row2) => {
        if (err2) return res.status(500).json({ error: err2.message });
        if (row2.count > 0) {
          return res.status(409).json({ error: 'ซีเรียลแบตเตอรี่นี้มีอยู่ในระบบแล้ว' });
        }
        proceedUpdate();
      });
    } else {
      proceedUpdate();
    }

    function proceedUpdate() {
      // คำนวณอายุแบตเตอรี่อัตโนมัติหากมีวันรับเข้า
      const calculatedAge = วันรับเข้า ? calculateBatteryAge(วันรับเข้า) : null;
      const finalAge = อายุแบต || calculatedAge;

      const updateSql = `
        UPDATE Battery SET
          ซีเรียลแบตเตอรี่ = ?, ยี่ห้อ = ?, ขนาด_Ah = ?, BMS = ?, วันรับเข้า = ?, อายุแบต = ?,
          สถานะ = ?, สถานที่ = ?, วันที่ติดตั้ง = ?, ซีเรียลรถ = ?, ผู้ดำเนินการ = ?, หมายเหตุ = ?
        WHERE ซีเรียลแบตเตอรี่ = ?
      `;

      db.run(
        updateSql,
        [
          ซีเรียลแบตเตอรี่,
          ยี่ห้อ,
          ขนาด_Ah,
          BMS,
          วันรับเข้า,
          finalAge,
          สถานะ,
          สถานที่,
          วันที่ติดตั้ง,
          ซีเรียลรถ,
          ผู้ดำเนินการ,
          หมายเหตุ,
          serial,
        ],
        function (err) {
          if (err) return res.status(500).json({ error: err.message });
          res.json({ message: 'อัพเดตข้อมูลเรียบร้อย' });
        }
      );
    }
  });
};

exports.deleteBatteryBySerial = (req, res) => {
  const serial = req.params.serial;
  const sql = `DELETE FROM Battery WHERE ซีเรียลแบตเตอรี่ = ?`;
  db.run(sql, [serial], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    if (this.changes === 0) return res.status(404).json({ error: 'ไม่พบข้อมูลที่จะลบ' });
    res.json({ message: 'ลบข้อมูลเรียบร้อย' });
  });
};

exports.importBattery = (req, res) => {
  console.log('\n=== BATTERY IMPORT STARTED ===');
  console.log('Timestamp:', new Date().toISOString());
  
  if (!req.file) {
    console.log('ERROR: No file uploaded');
    return res.status(400).json({ error: 'ไม่พบไฟล์ที่อัปโหลด' });
  }

  const filePath = req.file.path;
  const fileExtension = path.extname(req.file.originalname).toLowerCase();
  const overwrite = req.body.overwrite === 'true'; // รับค่าจาก form data
  
  // Debug log
  console.log('Import request received:');
  console.log('- File:', req.file.originalname);
  console.log('- File path:', filePath);
  console.log('- File extension:', fileExtension);
  console.log('- Overwrite value from body:', req.body.overwrite);
  console.log('- Overwrite parsed:', overwrite);
  console.log('- File size:', req.file.size, 'bytes');
  
  let data = [];

  try {
    if (fileExtension === '.csv') {
      // Parse CSV file
      try {
        const csvData = fs.readFileSync(filePath, 'utf8');
        const lines = csvData.split('\n');
        
        if (lines.length < 2) {
          throw new Error('ไฟล์ CSV ต้องมีอย่างน้อย 2 บรรทัด (header และข้อมูล)');
        }
        
        const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
        
        for (let i = 1; i < lines.length; i++) {
          if (lines[i].trim()) {
            const values = lines[i].split(',').map(v => v.trim().replace(/"/g, ''));
            const row = {};
            headers.forEach((header, index) => {
              row[header] = values[index] || '';
            });
            data.push(row);
          }
        }
      } catch (csvError) {
        fs.unlinkSync(filePath);
        return res.status(400).json({ 
          error: 'ไฟล์ CSV เสียหายหรือไม่สามารถอ่านได้: ' + csvError.message 
        });
      }
    } else if (fileExtension === '.xlsx' || fileExtension === '.xls') {
      // Parse Excel file
      try {
        // ตรวจสอบขนาดไฟล์ก่อน
        const stats = fs.statSync(filePath);
        if (stats.size === 0) {
          throw new Error('ไฟล์ Excel ว่างเปล่า');
        }
        if (stats.size < 100) {
          throw new Error('ไฟล์ Excel มีขนาดเล็กเกินไป อาจเสียหาย');
        }
        
        // อ่านไฟล์ Excel ด้วยการจัดการข้อผิดพลาดที่ดีขึ้น
        const workbook = xlsx.readFile(filePath, { 
          cellDates: true, 
          cellNF: false,
          bookVBA: false,
          bookSheets: true,
          bookProps: false
        });
        
        if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
          throw new Error('ไฟล์ Excel ไม่มี worksheet');
        }
        
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        
        if (!worksheet) {
          throw new Error('ไม่สามารถอ่าน worksheet ได้');
        }
        
        data = xlsx.utils.sheet_to_json(worksheet, { defval: '' });
        
        if (!data || data.length === 0) {
          throw new Error('ไฟล์ Excel ไม่มีข้อมูล');
        }
        
      } catch (excelError) {
        fs.unlinkSync(filePath);
        
        // จัดการข้อผิดพลาดเฉพาะ
        let errorMessage = 'ไฟล์ Excel เสียหายหรือไม่สามารถอ่านได้';
        
        if (excelError.message.includes('Bad compressed size') || 
            excelError.message.includes('compressed') ||
            excelError.message.includes('zip')) {
          errorMessage = 'ไฟล์ Excel เสียหาย กรุณาตรวจสอบไฟล์และลองใหม่อีกครั้ง หรือบันทึกเป็นไฟล์ CSV แทน';
        } else if (excelError.message.includes('ENOENT')) {
          errorMessage = 'ไม่พบไฟล์ที่อัปโหลด';
        } else if (excelError.message.includes('EMFILE') || excelError.message.includes('ENFILE')) {
          errorMessage = 'ระบบไฟล์ไม่สามารถเปิดไฟล์ได้ กรุณาลองใหม่อีกครั้ง';
        }
        
        return res.status(400).json({ 
          error: errorMessage + ' (รายละเอียด: ' + excelError.message + ')'
        });
      }
    } else {
      fs.unlinkSync(filePath);
      return res.status(400).json({ 
        error: 'รองรับเฉพาะไฟล์ .csv, .xlsx และ .xls เท่านั้น' 
      });
    }

    // Validate required column
    if (data.length === 0) {
      fs.unlinkSync(filePath); // Clean up uploaded file
      return res.status(400).json({ error: 'ไฟล์ว่างเปล่าหรือไม่มีข้อมูล' });
    }

    // Check if required column exists
    const requiredColumn = 'ซีเรียลแบตเตอรี่';
    if (!data[0].hasOwnProperty(requiredColumn)) {
      fs.unlinkSync(filePath);
      return res.status(400).json({ 
        error: `ไม่พบคอลัมน์ "${requiredColumn}" ในไฟล์` 
      });
    }

    let imported = 0;
    let updated = 0;
    let skipped = 0;
    let errors = [];

    // Process each row
    const processRow = (index) => {
      if (index >= data.length) {
        // Clean up uploaded file
        fs.unlinkSync(filePath);
        
        return res.json({
          message: 'Import เสร็จสิ้น',
          imported: imported,
          updated: updated,
          skipped: skipped,
          errors: errors
        });
      }

      const row = data[index];
      const serialNumber = row[requiredColumn];

      if (!serialNumber) {
        skipped++;
        errors.push(`แถว ${index + 2}: ไม่มีซีเรียลแบตเตอรี่`);
        return processRow(index + 1);
      }

      // Check for duplicates
      const checkSql = `SELECT COUNT(*) AS count FROM Battery WHERE ซีเรียลแบตเตอรี่ = ?`;
      db.get(checkSql, [serialNumber], (err, result) => {
        if (err) {
          errors.push(`แถว ${index + 2}: ${err.message}`);
          return processRow(index + 1);
        }

        if (result.count > 0) {
          console.log(`DEBUG: overwrite value = ${overwrite}, type = ${typeof overwrite}`);
          if (overwrite) {
            // Update existing battery
            // คำนวณอายุแบตเตอรี่อัตโนมัติหากไม่มีข้อมูล
            let batteryAge = row['อายุแบต'] || '';
            if (!batteryAge && row['วันรับเข้า']) {
              batteryAge = calculateBatteryAge(row['วันรับเข้า']);
            }
            
            const updateSql = `
              UPDATE Battery SET
                ยี่ห้อ = ?, ขนาด_Ah = ?, BMS = ?, วันรับเข้า = ?, อายุแบต = ?,
                สถานะ = ?, สถานที่ = ?, วันที่ติดตั้ง = ?, ซีเรียลรถ = ?, ผู้ดำเนินการ = ?, หมายเหตุ = ?
              WHERE ซีเรียลแบตเตอรี่ = ?
            `;

            db.run(
              updateSql,
              [
                row['ยี่ห้อ'] || '',
                row['ขนาด_Ah'] || row['ขนาด Ah.'] || '',
                row['BMS'] || '',
                row['วันรับเข้า'] || '',
                batteryAge,
                row['สถานะ'] || '',
                row['สถานที่'] || '',
                row['วันที่ติดตั้ง'] || '',
                row['ซีเรียลรถ'] || '',
                row['ผู้ดำเนินการ'] || '',
                row['หมายเหตุ'] || '',
                serialNumber
              ],
              function (err) {
                if (err) {
                  errors.push(`แถว ${index + 2}: ${err.message}`);
                } else {
                  updated++;
                }
                processRow(index + 1);
              }
            );
          } else {
            skipped++;
            errors.push(`แถว ${index + 2}: ซีเรียลแบตเตอรี่ "${serialNumber}" มีอยู่ในระบบแล้ว`);
            return processRow(index + 1);
          }
        } else {
          // Insert new battery
          // คำนวณอายุแบตเตอรี่อัตโนมัติหากไม่มีข้อมูล
          let batteryAge = row['อายุแบต'] || '';
          if (!batteryAge && row['วันรับเข้า']) {
            batteryAge = calculateBatteryAge(row['วันรับเข้า']);
          }
          
          const insertSql = `
            INSERT INTO Battery (
              ซีเรียลแบตเตอรี่, ยี่ห้อ, ขนาด_Ah, BMS, วันรับเข้า, อายุแบต, สถานะ, สถานที่,
              วันที่ติดตั้ง, ซีเรียลรถ, ผู้ดำเนินการ, หมายเหตุ
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `;

          db.run(
            insertSql,
            [
              row['ซีเรียลแบตเตอรี่'] || '',
              row['ยี่ห้อ'] || '',
              row['ขนาด_Ah'] || row['ขนาด Ah.'] || '',
              row['BMS'] || '',
              row['วันรับเข้า'] || '',
              batteryAge,
              row['สถานะ'] || '',
              row['สถานที่'] || '',
              row['วันที่ติดตั้ง'] || '',
              row['ซีเรียลรถ'] || '',
              row['ผู้ดำเนินการ'] || '',
              row['หมายเหตุ'] || ''
            ],
            function (err) {
              if (err) {
                errors.push(`แถว ${index + 2}: ${err.message}`);
              } else {
                imported++;
              }
              processRow(index + 1);
            }
          );
        }
      });
    };

    processRow(0);

  } catch (error) {
    // Clean up uploaded file
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    res.status(500).json({ error: 'เกิดข้อผิดพลาดในการประมวลผลไฟล์: ' + error.message });
  }
};
