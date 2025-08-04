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

exports.getAllLocations = (req, res) => {
  const sql = `SELECT * FROM Location ORDER BY id DESC`;
  db.all(sql, [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
};

exports.getLocationById = (req, res) => {
  const id = req.params.id;
  const sql = `SELECT * FROM Location WHERE id = ?`;
  db.get(sql, [id], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: 'ไม่พบข้อมูล' });
    res.json(row);
  });
};

exports.addLocation = (req, res) => {
  const {
    รหัสสถานที่,
    ชื่อสถานที่,
    ประเภท,
    ที่อยู่,
    ภาค,
    สถานะ,
    ผู้ดำเนินการ,
    หมายเหตุ,
  } = req.body;

  if (!รหัสสถานที่) {
    return res.status(400).json({ error: 'รหัสสถานที่เป็นข้อมูลจำเป็น' });
  }

  const checkSql = `SELECT COUNT(*) AS count FROM Location WHERE รหัสสถานที่ = ?`;
  db.get(checkSql, [รหัสสถานที่], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (row.count > 0) {
      return res.status(409).json({ error: 'รหัสสถานที่นี้มีอยู่ในระบบแล้ว' });
    }

    const insertSql = `
      INSERT INTO Location (
        รหัสสถานที่, ชื่อสถานที่, ประเภท, ที่อยู่, ภาค, สถานะ, ผู้ดำเนินการ, หมายเหตุ
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;

    db.run(
      insertSql,
      [
        รหัสสถานที่,
        ชื่อสถานที่,
        ประเภท,
        ที่อยู่,
        ภาค,
        สถานะ,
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

exports.updateLocation = (req, res) => {
  const id = req.params.id;
  const {
    รหัสสถานที่,
    ชื่อสถานที่,
    ประเภท,
    ที่อยู่,
    ภาค,
    สถานะ,
    ผู้ดำเนินการ,
    หมายเหตุ,
  } = req.body;

  const checkExistSql = `SELECT * FROM Location WHERE id = ?`;
  db.get(checkExistSql, [id], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: 'ไม่พบข้อมูลนี้' });

    if (รหัสสถานที่ && รหัสสถานที่ !== row.รหัสสถานที่) {
      const checkDuplicateSql = `SELECT COUNT(*) AS count FROM Location WHERE รหัสสถานที่ = ? AND id != ?`;
      db.get(checkDuplicateSql, [รหัสสถานที่, id], (err2, row2) => {
        if (err2) return res.status(500).json({ error: err2.message });
        if (row2.count > 0) {
          return res.status(409).json({ error: 'รหัสสถานที่นี้มีอยู่ในระบบแล้ว' });
        }
        proceedUpdate();
      });
    } else {
      proceedUpdate();
    }

    function proceedUpdate() {
      const updateSql = `
        UPDATE Location SET
          รหัสสถานที่ = ?, ชื่อสถานที่ = ?, ประเภท = ?, ที่อยู่ = ?, ภาค = ?, สถานะ = ?, ผู้ดำเนินการ = ?, หมายเหตุ = ?
        WHERE id = ?
      `;

      db.run(
        updateSql,
        [
          รหัสสถานที่,
          ชื่อสถานที่,
          ประเภท,
          ที่อยู่,
          ภาค,
          สถานะ,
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

exports.deleteLocation = (req, res) => {
  const id = req.params.id;
  const sql = `DELETE FROM Location WHERE id = ?`;
  db.run(sql, [id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    if (this.changes === 0) return res.status(404).json({ error: 'ไม่พบข้อมูลที่จะลบ' });
    res.json({ message: 'ลบข้อมูลเรียบร้อย' });
  });
};

exports.importLocation = (req, res) => {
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
    const requiredColumn = 'รหัสสถานที่';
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
      const locationCode = row[requiredColumn];

      if (!locationCode) {
        skipped++;
        errors.push(`แถว ${index + 2}: ไม่มีรหัสสถานที่`);
        return processRow(index + 1);
      }

      // Check for duplicates
      const checkSql = `SELECT COUNT(*) AS count FROM Location WHERE รหัสสถานที่ = ?`;
      db.get(checkSql, [locationCode], (err, result) => {
        if (err) {
          errors.push(`แถว ${index + 2}: ${err.message}`);
          return processRow(index + 1);
        }

        if (result.count > 0) {
          skipped++;
          errors.push(`แถว ${index + 2}: รหัสสถานที่ "${locationCode}" มีอยู่ในระบบแล้ว`);
          return processRow(index + 1);
        }

        // Insert new location
        const insertSql = `
          INSERT INTO Location (
            รหัสสถานที่, ชื่อสถานที่, ประเภท, ที่อยู่, ภาค, สถานะ, ผู้ดำเนินการ, หมายเหตุ
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `;

        db.run(
          insertSql,
          [
            row['รหัสสถานที่'] || '',
            row['ชื่อสถานที่'] || '',
            row['ประเภท'] || '',
            row['ที่อยู่'] || '',
            row['ภาค'] || '',
            row['สถานะ'] || '',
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
