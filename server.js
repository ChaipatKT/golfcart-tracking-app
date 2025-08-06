const express = require('express');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const session = require('express-session');

const app = express();
const PORT = 3000;

// นำเข้า route ระบบ Tracking และ Cosmetic
const trackingRoutes = require('./routes/trackingRoutes');
const cosmeticRoutes = require('./routes/cosmeticRoutes');
const golfcartRoutes = require('./routes/golfcartRoutes');
const batteryRoutes = require('./routes/batteryRoutes');
const chargerRoutes = require('./routes/chargerRoutes');
const locationRoutes = require('./routes/locationRoutes');
const contractRoutes = require('./routes/contractRoutes');
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/userRoutes');


// เชื่อม SQLite Database
const db = new sqlite3.Database(path.join(__dirname, 'database', 'golfcart.db'), (err) => {
  if (err) {
    console.error('ไม่สามารถเชื่อมต่อฐานข้อมูลได้:', err.message);
  } else {
    console.log('เชื่อมต่อฐานข้อมูล SQLite เรียบร้อย');
  }
});

// ใช้ json parsing เฉพาะกับ POST/PUT/PATCH เท่านั้น
app.use((req, res, next) => {
  if (['POST', 'PUT', 'PATCH'].includes(req.method)) {
    express.json()(req, res, next);
  } else {
    next();
  }
});

// ใช้ urlencoded สำหรับการรับข้อมูลจากฟอร์ม
app.use(express.urlencoded({ extended: true }));

// ตั้งค่าโฟลเดอร์ static สำหรับไฟล์ CSS, JS
app.use(express.static(path.join(__dirname, 'public')));

// ตั้งค่า session middleware
app.use(session({
  secret: 'golfcart-tracking-secret-key',
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false } // ตั้งเป็น true ถ้าใช้ HTTPS
}));

// ตั้งค่า view engine เป็น ejs (หรือจะเปลี่ยนเป็น pug, handlebars ก็ได้)
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'ejs');

// เชื่อม route tracking (เปลี่ยนจาก /tracking เป็น /api/tracking)
app.use('/api/tracking', trackingRoutes);

// เชื่อม route cosmetic
app.use('/api/cosmeticlog', cosmeticRoutes);

// เชื่อม route golfcart
app.use('/api/golfcart', golfcartRoutes);

// เชื่อม route battery
app.use('/api/battery', batteryRoutes);

// เชื่อม route charger
app.use('/api/charger', chargerRoutes);

// เชื่อม route location
app.use('/api/location', locationRoutes);

// เชื่อม route contract
app.use('/api/contract', contractRoutes);

// เชื่อม route user
app.use('/api/users', userRoutes);

// เชื่อม route auth
app.use('/', authRoutes);

// route หลัก แสดงหน้า index.ejs (ต้องเข้าสู่ระบบก่อน)
const authController = require('./controllers/authController');
app.get('/', authController.requireLogin, (req, res) => {
  // ส่งข้อมูลผู้ใช้ไปยังหน้า index
  res.render('index', { user: req.session.user }); // ใช้ EJS แสดงหน้า UI
});

// route สำหรับหน้าจัดการรถกอล์ฟ
app.get('/golfcart', authController.requireLogin, (req, res) => {
  res.render('golfcart', { user: req.session.user });
});

// route สำหรับหน้าจัดการแบตเตอรี่
app.get('/battery', authController.requireLogin, (req, res) => {
  res.render('battery', { user: req.session.user });
});

// route สำหรับหน้าจัดการชาร์จเจอร์
app.get('/charger', authController.requireLogin, (req, res) => {
  res.render('charger', { user: req.session.user });
});

// route สำหรับหน้าจัดการสถานที่
app.get('/location', authController.requireLogin, (req, res) => {
  res.render('location', { user: req.session.user });
});

// route สำหรับหน้าจัดการสัญญา
app.get('/contract', authController.requireLogin, (req, res) => {
  res.render('contract', { user: req.session.user });
});

// route สำหรับหน้าการเคลื่อนย้าย
app.get('/tracking', authController.requireLogin, (req, res) => {
  res.render('tracking', { user: req.session.user });
});

// route สำหรับหน้า Cosmetic Log
app.get('/cosmeticlog', authController.requireLogin, (req, res) => {
  res.render('cosmeticlog', { user: req.session.user });
});

// route สำหรับหน้าจัดการผู้ใช้ (เฉพาะ Admin เท่านั้น)
app.get('/users', authController.requireLogin, authController.requireRole(['Admin']), (req, res) => {
  res.render('users', { user: req.session.user });
});

// route สำหรับหน้า Dashboard
const dashboardController = require('./controllers/dashboardController');
app.get('/dashboard', authController.requireLogin, dashboardController.getDashboard);

// route สำหรับ Export ข้อมูล (ทุกคนสามารถ export ได้)
app.get('/export/:table', authController.requireLogin, (req, res) => {
  console.log('Export route called for table:', req.params.table);
  const table = req.params.table;
  const filename = req.query.filename || table;
  
  // กำหนดชื่อตารางที่อนุญาต
  const allowedTables = ['golfcart', 'battery', 'charger', 'location', 'contract', 'tracking', 'cosmeticlog'];
  
  if (!allowedTables.includes(table)) {
    console.log('Invalid table:', table);
    return res.status(400).json({ error: 'ตารางที่ระบุไม่ถูกต้อง' });
  }
  
  // แปลงชื่อตารางเป็นชื่อตารางจริงในฐานข้อมูล
  const tableMap = {
    'golfcart': 'Golfcart',
    'battery': 'Battery', 
    'charger': 'Charger',
    'location': 'Location',
    'contract': 'Contract',
    'tracking': 'Tracking',
    'cosmeticlog': 'CosmeticLog'
  };
  
  const actualTableName = tableMap[table];
  console.log('Querying table:', actualTableName);
  
  // ดึงข้อมูลจากฐานข้อมูล
  const sql = `SELECT * FROM ${actualTableName} ORDER BY id DESC`;
  
  db.all(sql, [], (err, rows) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: err.message });
    }
    
    console.log('Found rows:', rows.length);
    
    if (rows.length === 0) {
      return res.status(404).json({ error: 'ไม่พบข้อมูลในตาราง' });
    }
    
    let csvContent = '';
    let headers = [];
    
    // สำหรับตาราง contract ให้ใช้ headers ที่ถูกต้องตามหน้าโปรแกรม
    if (table === 'contract') {
      headers = [
        'รหัสลูกค้า',
        'ลูกค้า', 
        'เลขที่สัญญา',
        'ประเภทสัญญา',
        'ที่อยู่',
        'เลขประจำตัวผู้เสียภาษี',
        'ผู้ติดต่อ',
        'เบอร์โทร',
        'วันที่เริ่ม',
        'วันที่สิ้นสุด',
        'สัญญาคงเหลือ (เดือน)',
        'หมายเหตุ'
      ];
      
      csvContent = headers.join(',') + '\n';
      
      // ฟังก์ชันคำนวณสัญญาคงเหลือ
      const calculateRemainingMonths = (startDate, endDate) => {
        if (!startDate || !endDate) return '-';
        
        const start = new Date(startDate);
        const end = new Date(endDate);
        const now = new Date();
        
        // ถ้าสัญญาหมดอายุแล้ว
        if (now > end) return '0';
        
        // คำนวณจำนวนเดือนระหว่างวันที่ปัจจุบันกับวันที่สิ้นสุด
        const yearDiff = end.getFullYear() - now.getFullYear();
        const monthDiff = end.getMonth() - now.getMonth();
        const dayDiff = end.getDate() - now.getDate();
        
        let totalMonths = yearDiff * 12 + monthDiff;
        
        // ถ้าวันที่สิ้นสุดยังไม่ถึงในเดือนนั้น ให้ลบ 1 เดือน
        if (dayDiff < 0) {
          totalMonths -= 1;
        }
        
        return Math.max(0, totalMonths).toString();
      };
      
      rows.forEach(row => {
        const remainingMonths = calculateRemainingMonths(row['วันที่เริ่ม'], row['วันที่สิ้นสุด']);
        
        const values = [
          row['รหัสลูกค้า'] || '',
          row['ลูกค้า'] || '',
          row['เลขที่สัญญา'] || '',
          row['ประเภทสัญญา'] || '',
          row['ที่อยู่'] || '',
          row['เลขประจำตัวผู้เสียภาษี'] || '',
          row['ผู้ติดต่อ'] || '',
          row['เบอร์โทร'] || '',
          row['วันที่เริ่ม'] || '',
          row['วันที่สิ้นสุด'] || '',
          remainingMonths,
          row['หมายเหตุ'] || ''
        ];
        
        const processedValues = values.map(value => {
          // ใส่ quotes ถ้ามี comma หรือ newline
          if (value && (value.toString().includes(',') || value.toString().includes('\n'))) {
            return `"${value.toString().replace(/"/g, '""')}"`;
          }
          return value || '';
        });
        
        csvContent += processedValues.join(',') + '\n';
      });
    } else if (table === 'golfcart') {
      // สำหรับตาราง golfcart ให้ลบคอลัมน์ "ผู้ดำเนินการ" ออก
      headers = Object.keys(rows[0]).filter(header => header !== 'ผู้ดำเนินการ');
      csvContent = headers.join(',') + '\n';
      
      rows.forEach(row => {
        const values = headers.map(header => {
          const value = row[header];
          // ใส่ quotes ถ้ามี comma หรือ newline
          if (value && (value.toString().includes(',') || value.toString().includes('\n'))) {
            return `"${value.toString().replace(/"/g, '""')}"`;
          }
          return value || '';
        });
        csvContent += values.join(',') + '\n';
      });
    } else {
      // สำหรับตารางอื่นๆ ใช้วิธีเดิม
      headers = Object.keys(rows[0]);
      csvContent = headers.join(',') + '\n';
      
      rows.forEach(row => {
        const values = headers.map(header => {
          const value = row[header];
          // ใส่ quotes ถ้ามี comma หรือ newline
          if (value && (value.toString().includes(',') || value.toString().includes('\n'))) {
            return `"${value.toString().replace(/"/g, '""')}"`;
          }
          return value || '';
        });
        csvContent += values.join(',') + '\n';
      });
    }
    
    console.log('Sending CSV file:', filename);
    
    // ตั้งค่า headers สำหรับการดาวน์โหลด
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}.csv"`);
    
    // เพิ่ม BOM สำหรับ UTF-8 เพื่อให้ Excel แสดงภาษาไทยได้ถูกต้อง
    res.write('\uFEFF');
    res.end(csvContent);
  });
});

// เซิร์ฟเวอร์ฟังที่พอร์ต 3000
app.listen(PORT, () => {
  console.log(`Server รันอยู่ที่ http://localhost:${PORT}`);
});

// Export db เพื่อใช้ในไฟล์อื่น ๆ (controller/model)
module.exports = { app, db };

