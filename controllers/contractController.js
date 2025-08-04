const db = require('../database/initDB');
const multer = require('multer');
const csv = require('csv-parser');
const xlsx = require('xlsx');
const fs = require('fs');
const path = require('path');

// Configure multer for file uploads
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
    fileSize: 5 * 1024 * 1024 // 5MB limit
  }
});

exports.getAllContracts = (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const search = req.query.search || '';
  const status = req.query.status || '';
  const offset = (page - 1) * limit;
  
  let whereConditions = [];
  let params = [];
  
  if (search) {
    whereConditions.push(`(
      เลขที่สัญญา LIKE ? OR 
      ลูกค้า LIKE ? OR 
      ที่อยู่ LIKE ? OR 
      เบอร์โทร LIKE ?
    )`);
    const searchParam = `%${search}%`;
    params.push(searchParam, searchParam, searchParam, searchParam);
  }
  
  if (status) {
    whereConditions.push('สถานะ = ?');
    params.push(status);
  }
  
  const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';
  
  const sql = `SELECT * FROM Contract ${whereClause} ORDER BY id DESC LIMIT ? OFFSET ?`;
  params.push(limit, offset);
  
  db.all(sql, params, (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ contracts: rows });
  });
};

exports.searchAllContracts = (req, res) => {
  const search = req.query.search || '';
  const status = req.query.status || '';
  
  let whereConditions = [];
  let params = [];
  
  if (search) {
    whereConditions.push(`(
      เลขที่สัญญา LIKE ? OR 
      ลูกค้า LIKE ? OR 
      ที่อยู่ LIKE ? OR 
      เบอร์โทร LIKE ?
    )`);
    const searchParam = `%${search}%`;
    params.push(searchParam, searchParam, searchParam, searchParam);
  }
  
  if (status) {
    whereConditions.push('สถานะ = ?');
    params.push(status);
  }
  
  const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';
  
  const sql = `SELECT * FROM Contract ${whereClause} ORDER BY id DESC`;
  
  db.all(sql, params, (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
};

exports.getContractById = (req, res) => {
  const id = req.params.id;
  const sql = `SELECT * FROM Contract WHERE id = ?`;
  db.get(sql, [id], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: 'ไม่พบข้อมูลสัญญา' });
    res.json(row);
  });
};

exports.getContractsByLocation = (req, res) => {
  const location = req.params.location;
  const sql = `SELECT * FROM Contract WHERE ลูกค้า LIKE ? ORDER BY วันที่เริ่ม DESC`;
  db.all(sql, [`%${location}%`], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
};

exports.addContract = (req, res) => {
  const {
    เลขที่สัญญา,
    รหัสลูกค้า,
    ลูกค้า,
    ประเภทสัญญา,
    ที่อยู่,
    เลขประจำตัวผู้เสียภาษี,
    ผู้ติดต่อ,
    เบอร์โทร,
    วันที่เริ่ม,
    วันที่สิ้นสุด,
    ผู้ดำเนินการ,
    หมายเหตุ,
  } = req.body;

  if (!เลขที่สัญญา) {
    return res.status(400).json({ error: 'เลขที่สัญญาเป็นข้อมูลจำเป็น' });
  }

  const checkSql = `SELECT COUNT(*) AS count FROM Contract WHERE เลขที่สัญญา = ?`;
  db.get(checkSql, [เลขที่สัญญา], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (row.count > 0) {
      return res.status(409).json({ error: 'เลขที่สัญญานี้มีอยู่ในระบบแล้ว' });
    }

    const insertSql = `
      INSERT INTO Contract (
        เลขที่สัญญา, รหัสลูกค้า, ลูกค้า, ประเภทสัญญา, ที่อยู่, เลขประจำตัวผู้เสียภาษี,
        ผู้ติดต่อ, เบอร์โทร, วันที่เริ่ม, วันที่สิ้นสุด, ผู้ดำเนินการ, หมายเหตุ
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    db.run(
      insertSql,
      [
        เลขที่สัญญา,
        รหัสลูกค้า,
        ลูกค้า,
        ประเภทสัญญา,
        ที่อยู่,
        เลขประจำตัวผู้เสียภาษี,
        ผู้ติดต่อ,
        เบอร์โทร,
        วันที่เริ่ม,
        วันที่สิ้นสุด,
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

exports.updateContract = (req, res) => {
  const id = req.params.id;
  const {
    เลขที่สัญญา,
    รหัสลูกค้า,
    ลูกค้า,
    ประเภทสัญญา,
    ที่อยู่,
    เลขประจำตัวผู้เสียภาษี,
    ผู้ติดต่อ,
    เบอร์โทร,
    วันที่เริ่ม,
    วันที่สิ้นสุด,
    ผู้ดำเนินการ,
    หมายเหตุ,
  } = req.body;

  const checkExistSql = `SELECT * FROM Contract WHERE id = ?`;
  db.get(checkExistSql, [id], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: 'ไม่พบข้อมูลนี้' });

    if (เลขที่สัญญา && เลขที่สัญญา !== row.เลขที่สัญญา) {
      const checkDuplicateSql = `SELECT COUNT(*) AS count FROM Contract WHERE เลขที่สัญญา = ? AND id != ?`;
      db.get(checkDuplicateSql, [เลขที่สัญญา, id], (err2, row2) => {
        if (err2) return res.status(500).json({ error: err2.message });
        if (row2.count > 0) {
          return res.status(409).json({ error: 'เลขที่สัญญานี้มีอยู่ในระบบแล้ว' });
        }
        proceedUpdate();
      });
    } else {
      proceedUpdate();
    }

    function proceedUpdate() {
      const updateSql = `
        UPDATE Contract SET
          เลขที่สัญญา = ?, รหัสลูกค้า = ?, ลูกค้า = ?, ประเภทสัญญา = ?, ที่อยู่ = ?, เลขประจำตัวผู้เสียภาษี = ?,
          ผู้ติดต่อ = ?, เบอร์โทร = ?, วันที่เริ่ม = ?, วันที่สิ้นสุด = ?, ผู้ดำเนินการ = ?, หมายเหตุ = ?
        WHERE id = ?
      `;

      db.run(
        updateSql,
        [
          เลขที่สัญญา,
          รหัสลูกค้า,
          ลูกค้า,
          ประเภทสัญญา,
          ที่อยู่,
          เลขประจำตัวผู้เสียภาษี,
          ผู้ติดต่อ,
          เบอร์โทร,
          วันที่เริ่ม,
          วันที่สิ้นสุด,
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

exports.deleteContract = (req, res) => {
  const id = req.params.id;
  const sql = `DELETE FROM Contract WHERE id = ?`;
  db.run(sql, [id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    if (this.changes === 0) return res.status(404).json({ error: 'ไม่พบข้อมูลที่จะลบ' });
    res.json({ message: 'ลบข้อมูลเรียบร้อย' });
  });
};

// ฟังก์ชันสร้างเลขที่สัญญาอัตโนมัติ
exports.generateContractNumber = (req, res) => {
  const { contractType } = req.body;
  
  if (!contractType) {
    return res.status(400).json({ error: 'ประเภทสัญญาเป็นข้อมูลจำเป็น' });
  }
  
  const currentYear = new Date().getFullYear();
  const prefix = contractType === 'เช่า' ? 'R' : 'S';
  
  // หาเลขที่สัญญาล่าสุดของปีนี้และประเภทนี้
  const sql = `
    SELECT เลขที่สัญญา 
    FROM Contract 
    WHERE เลขที่สัญญา LIKE ? 
    ORDER BY เลขที่สัญญา DESC 
    LIMIT 1
  `;
  
  const pattern = `${prefix}${currentYear}/%`;
  
  db.get(sql, [pattern], (err, row) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    
    let nextNumber = 1;
    
    if (row && row.เลขที่สัญญา) {
      // แยกเลขที่ออกจากรูปแบบ Ryyyy/xx หรือ Syyyy/xx
      const match = row.เลขที่สัญญา.match(/\/(\d+)$/);
      if (match) {
        nextNumber = parseInt(match[1]) + 1;
      }
    }
    
    // สร้างเลขที่สัญญาใหม่
    const contractNumber = `${prefix}${currentYear}/${String(nextNumber).padStart(2, '0')}`;
    
    res.json({ contractNumber });
  });
};

exports.importContract = (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'ไม่พบไฟล์ที่อัพโหลด' });
  }

  const filePath = req.file.path;
  const fileExtension = path.extname(req.file.originalname).toLowerCase();
  let data = [];

  try {
    if (fileExtension === '.csv') {
      // Parse CSV file
      const csvData = fs.readFileSync(filePath, 'utf8');
      const lines = csvData.split('\n');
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
    } else if (fileExtension === '.xlsx' || fileExtension === '.xls') {
      // Parse Excel file
      const workbook = xlsx.readFile(filePath);
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      data = xlsx.utils.sheet_to_json(worksheet);
    }

    // Validate required column
    if (data.length === 0) {
      fs.unlinkSync(filePath); // Clean up uploaded file
      return res.status(400).json({ error: 'ไฟล์ว่างเปล่าหรือไม่มีข้อมูล' });
    }

    // Check if required column exists
    const requiredColumn = 'เลขที่สัญญา';
    if (!data[0].hasOwnProperty(requiredColumn)) {
      fs.unlinkSync(filePath);
      return res.status(400).json({ 
        error: `ไม่พบคอลัมน์ "${requiredColumn}" ในไฟล์` 
      });
    }

    let imported = 0;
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
          skipped: skipped,
          errors: errors
        });
      }

      const row = data[index];
      const contractNumber = row[requiredColumn];

      if (!contractNumber) {
        skipped++;
        errors.push(`แถว ${index + 2}: ไม่มีเลขที่สัญญา`);
        return processRow(index + 1);
      }

      // Check for duplicates
      const checkSql = `SELECT COUNT(*) AS count FROM Contract WHERE เลขที่สัญญา = ?`;
      db.get(checkSql, [contractNumber], (err, result) => {
        if (err) {
          errors.push(`แถว ${index + 2}: ${err.message}`);
          return processRow(index + 1);
        }

        if (result.count > 0) {
          skipped++;
          errors.push(`แถว ${index + 2}: เลขที่สัญญา "${contractNumber}" มีอยู่ในระบบแล้ว`);
          return processRow(index + 1);
        }

        // Insert new contract
        const insertSql = `
          INSERT INTO Contract (
            เลขที่สัญญา, รหัสลูกค้า, ลูกค้า, ประเภทสัญญา, ที่อยู่, เลขประจำตัวผู้เสียภาษี,
            ผู้ติดต่อ, เบอร์โทร, วันที่เริ่ม, วันที่สิ้นสุด, ผู้ดำเนินการ, หมายเหตุ
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;

        db.run(
          insertSql,
          [
            row['เลขที่สัญญา'] || '',
            row['รหัสลูกค้า'] || '',
            row['ลูกค้า'] || '',
            row['ประเภทสัญญา'] || '',
            row['ที่อยู่'] || '',
            row['เลขประจำตัวผู้เสียภาษี'] || '',
            row['ผู้ติดต่อ'] || '',
            row['เบอร์โทร'] || '',
            row['วันที่เริ่ม'] || '',
            row['วันที่สิ้นสุด'] || '',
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
