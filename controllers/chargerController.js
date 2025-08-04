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

exports.getAllChargers = (req, res) => {
  const sql = `SELECT * FROM Charger ORDER BY id DESC`;
  db.all(sql, [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
};

exports.getChargerById = (req, res) => {
  const id = req.params.id;
  const sql = `SELECT * FROM Charger WHERE id = ?`;
  db.get(sql, [id], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: 'ไม่พบข้อมูล' });
    res.json(row);
  });
};

exports.addCharger = (req, res) => {
  const {
    ซีเรียลชาร์จเจอร์,
    ยี่ห้อ,
    ขนาด_A,
    ประเภท,
    วันรับเข้า,
    สถานะ,
    สถานที่,
    วันที่ติดตั้ง,
    ผู้ดำเนินการ,
    หมายเหตุ,
  } = req.body;

  if (!ซีเรียลชาร์จเจอร์) {
    return res.status(400).json({ error: 'ซีเรียลชาร์จเจอร์เป็นข้อมูลจำเป็น' });
  }

  const checkSql = `SELECT COUNT(*) AS count FROM Charger WHERE ซีเรียลชาร์จเจอร์ = ?`;
  db.get(checkSql, [ซีเรียลชาร์จเจอร์], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (row.count > 0) {
      return res.status(409).json({ error: 'ซีเรียลชาร์จเจอร์นี้มีอยู่ในระบบแล้ว' });
    }

    const insertSql = `
      INSERT INTO Charger (
        ซีเรียลชาร์จเจอร์, ยี่ห้อ, ขนาด_A, ประเภท, วันรับเข้า, สถานะ,
        สถานที่, วันที่ติดตั้ง, ผู้ดำเนินการ, หมายเหตุ
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    db.run(
      insertSql,
      [
        ซีเรียลชาร์จเจอร์,
        ยี่ห้อ,
        ขนาด_A,
        ประเภท,
        วันรับเข้า,
        สถานะ,
        สถานที่,
        วันที่ติดตั้ง,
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

exports.updateCharger = (req, res) => {
  const id = req.params.id;
  const {
    ซีเรียลชาร์จเจอร์,
    ยี่ห้อ,
    ขนาด_A,
    ประเภท,
    วันรับเข้า,
    สถานะ,
    สถานที่,
    วันที่ติดตั้ง,
    ผู้ดำเนินการ,
    หมายเหตุ,
  } = req.body;

  const checkExistSql = `SELECT * FROM Charger WHERE id = ?`;
  db.get(checkExistSql, [id], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: 'ไม่พบข้อมูลนี้' });

    if (ซีเรียลชาร์จเจอร์ && ซีเรียลชาร์จเจอร์ !== row.ซีเรียลชาร์จเจอร์) {
      const checkDuplicateSql = `SELECT COUNT(*) AS count FROM Charger WHERE ซีเรียลชาร์จเจอร์ = ? AND id != ?`;
      db.get(checkDuplicateSql, [ซีเรียลชาร์จเจอร์, id], (err2, row2) => {
        if (err2) return res.status(500).json({ error: err2.message });
        if (row2.count > 0) {
          return res.status(409).json({ error: 'ซีเรียลชาร์จเจอร์นี้มีอยู่ในระบบแล้ว' });
        }
        proceedUpdate();
      });
    } else {
      proceedUpdate();
    }

    function proceedUpdate() {
      const updateSql = `
        UPDATE Charger SET
          ซีเรียลชาร์จเจอร์ = ?, ยี่ห้อ = ?, ขนาด_A = ?, ประเภท = ?, วันรับเข้า = ?, สถานะ = ?,
          สถานที่ = ?, วันที่ติดตั้ง = ?, ผู้ดำเนินการ = ?, หมายเหตุ = ?
        WHERE id = ?
      `;

      db.run(
        updateSql,
        [
          ซีเรียลชาร์จเจอร์,
          ยี่ห้อ,
          ขนาด_A,
          ประเภท,
          วันรับเข้า,
          สถานะ,
          สถานที่,
          วันที่ติดตั้ง,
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

exports.deleteCharger = (req, res) => {
  const id = req.params.id;
  const sql = `DELETE FROM Charger WHERE id = ?`;
  db.run(sql, [id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    if (this.changes === 0) return res.status(404).json({ error: 'ไม่พบข้อมูลที่จะลบ' });
    res.json({ message: 'ลบข้อมูลเรียบร้อย' });
  });
};

exports.importCharger = (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'ไม่พบไฟล์ที่อัพโหลด' });
  }

  const filePath = req.file.path;
  const fileExtension = path.extname(req.file.originalname).toLowerCase();
  const overwrite = req.body.overwrite === 'true' || req.body.overwrite === true;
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
    const requiredColumn = 'ซีเรียลชาร์จเจอร์';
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
        errors.push(`แถว ${index + 2}: ไม่มีซีเรียลชาร์จเจอร์`);
        return processRow(index + 1);
      }

      // Check for duplicates
      const checkSql = `SELECT COUNT(*) AS count FROM Charger WHERE ซีเรียลชาร์จเจอร์ = ?`;
      db.get(checkSql, [serialNumber], (err, result) => {
        if (err) {
          errors.push(`แถว ${index + 2}: ${err.message}`);
          return processRow(index + 1);
        }

        if (result.count > 0) {
          if (overwrite) {
            // Update existing charger
            const updateSql = `
              UPDATE Charger SET
                ยี่ห้อ = ?, ขนาด_A = ?, ประเภท = ?, วันรับเข้า = ?, สถานะ = ?,
                สถานที่ = ?, วันที่ติดตั้ง = ?, ผู้ดำเนินการ = ?, หมายเหตุ = ?
              WHERE ซีเรียลชาร์จเจอร์ = ?
            `;

            db.run(
              updateSql,
              [
                row['ยี่ห้อ'] || '',
                row['ขนาด_A'] || '',
                row['ประเภท'] || '',
                row['วันรับเข้า'] || '',
                row['สถานะ'] || '',
                row['สถานที่'] || '',
                row['วันที่ติดตั้ง'] || '',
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
            errors.push(`แถว ${index + 2}: ซีเรียลชาร์จเจอร์ "${serialNumber}" มีอยู่ในระบบแล้ว`);
            return processRow(index + 1);
          }
        } else {
          // Insert new charger
          const insertSql = `
            INSERT INTO Charger (
              ซีเรียลชาร์จเจอร์, ยี่ห้อ, ขนาด_A, ประเภท, วันรับเข้า, สถานะ,
              สถานที่, วันที่ติดตั้ง, ผู้ดำเนินการ, หมายเหตุ
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `;

          db.run(
            insertSql,
            [
              row['ซีเรียลชาร์จเจอร์'] || '',
              row['ยี่ห้อ'] || '',
              row['ขนาด_A'] || '',
              row['ประเภท'] || '',
              row['วันรับเข้า'] || '',
              row['สถานะ'] || '',
              row['สถานที่'] || '',
              row['วันที่ติดตั้ง'] || '',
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
