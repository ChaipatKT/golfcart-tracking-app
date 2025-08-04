const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./database/golfcart.db');

// ฟังก์ชันสำหรับแสดงหน้า Dashboard พร้อมสถิติ
exports.getDashboard = (req, res) => {
  // รับพารามิเตอร์การกรองจาก query string
  const {
    golfcart_filter,
    battery_filter,
    charger_filter,
    contract_filter,
    tracking_filter,
    cosmetic_filter,
    tracking_period = 'all',
    cosmetic_period = 'all'
  } = req.query;
  // ดึงสถิติรถกอล์ฟ (รองรับการกรอง)
  let golfcartStatsQuery = `
    SELECT 
      COUNT(*) as total,
      SUM(CASE WHEN สถานะ = 'ติดสัญญา' THEN 1 ELSE 0 END) as active,
      SUM(CASE WHEN สถานะ = 'พร้อมใช้' OR สถานะ = 'สแปร์' THEN 1 ELSE 0 END) as available,
      SUM(CASE WHEN สถานะ = 'ใช้งาน' THEN 1 ELSE 0 END) as in_use,
      SUM(CASE WHEN สถานะ = 'รอซ่อม' THEN 1 ELSE 0 END) as maintenance,
      SUM(CASE WHEN สถานะ = 'เสื่อมแล้ว' THEN 1 ELSE 0 END) as deteriorated
    FROM Golfcart
  `;
  if (golfcart_filter) {
    golfcartStatsQuery += ` WHERE สถานะ = '${golfcart_filter}'`;
  }

  // ดึงสถิติแบตเตอรี่ (รองรับการกรอง)
  let batteryStatsQuery = `
    SELECT 
      COUNT(*) as total,
      SUM(CASE WHEN สถานะ = 'อยู่ในรถ' THEN 1 ELSE 0 END) as in_use,
      SUM(CASE WHEN สถานะ = 'สแปร์' OR สถานะ = 'พร้อมใช้' THEN 1 ELSE 0 END) as available,
      SUM(CASE WHEN สถานะ = 'เสื่อมแล้ว' THEN 1 ELSE 0 END) as damaged
    FROM Battery
  `;
  if (battery_filter) {
    batteryStatsQuery += ` WHERE สถานะ = '${battery_filter}'`;
  }

  // ดึงสถิติชาร์จเจอร์ (รองรับการกรอง)
  let chargerStatsQuery = `
    SELECT 
      COUNT(*) as total,
      SUM(CASE WHEN สถานะ = 'ใช้งาน' THEN 1 ELSE 0 END) as in_use,
      SUM(CASE WHEN สถานะ = 'สแปร์' OR สถานะ = 'พร้อมใช้' THEN 1 ELSE 0 END) as available
    FROM Charger
  `;
  if (charger_filter) {
    chargerStatsQuery += ` WHERE สถานะ = '${charger_filter}'`;
  }

  // ดึงข้อมูลการเคลื่อนย้ายล่าสุด 5 รายการ (รองรับการกรอง)
  let recentTrackingQuery = `
    SELECT 
      วันที่บันทึก,
      ประเภท,
      ซีเรียล,
      จากสถานที่_ต้นทาง,
      ไปยังสถานที่_ปลายทาง,
      สถานะ,
      ผู้ดำเนินการ
    FROM Tracking
  `;
  if (tracking_filter) {
    recentTrackingQuery += ` WHERE ประเภท = '${tracking_filter}'`;
  }
  recentTrackingQuery += ` ORDER BY วันที่บันทึก DESC LIMIT 5`;

  // ดึงสถิติสัญญา (รองรับการกรอง)
  let contractStatsQuery = `
    SELECT 
      COUNT(*) as total,
      SUM(CASE WHEN date('now') BETWEEN วันที่เริ่ม AND วันที่สิ้นสุด THEN 1 ELSE 0 END) as active,
      SUM(CASE WHEN date('now') > วันที่สิ้นสุด THEN 1 ELSE 0 END) as expired
    FROM Contract
  `;
  if (contract_filter === 'active') {
    contractStatsQuery += ` WHERE date('now') BETWEEN วันที่เริ่ม AND วันที่สิ้นสุด`;
  } else if (contract_filter === 'expired') {
    contractStatsQuery += ` WHERE date('now') > วันที่สิ้นสุด`;
  }

  // ดึงสถิติสถานที่
  const locationStatsQuery = `
    SELECT COUNT(*) as total FROM Location
  `;

  // ดึงสถิติ Cosmetic (รองรับการกรอง)
  let cosmeticStatsQuery = `
    SELECT 
      COUNT(*) as total,
      SUM(CASE WHEN รายการ = 'บอดี้หน้า-หลัง' THEN 1 ELSE 0 END) as body_work,
      SUM(CASE WHEN รายการ = 'หลังคา' THEN 1 ELSE 0 END) as roof_work,
      SUM(CASE WHEN รายการ = 'เบาะนั่ง-พิง' THEN 1 ELSE 0 END) as seat_work,
      SUM(CASE WHEN เหตุผล = 'ปรับสภาพ' THEN 1 ELSE 0 END) as maintenance_reason,
      SUM(CASE WHEN เหตุผล = 'อุบัติเหตุ' THEN 1 ELSE 0 END) as accident_reason,
      SUM(CASE WHEN เหตุผล = 'ลูกค้าร้องขอ' THEN 1 ELSE 0 END) as customer_request
    FROM CosmeticLog
  `;
  if (cosmetic_filter) {
    if (['บอดี้หน้า-หลัง', 'หลังคา', 'เบาะนั่ง-พิง'].includes(cosmetic_filter)) {
      cosmeticStatsQuery += ` WHERE รายการ = '${cosmetic_filter}'`;
    } else if (['ปรับสภาพ', 'อุบัติเหตุ', 'ลูกค้าร้องขอ'].includes(cosmetic_filter)) {
      cosmeticStatsQuery += ` WHERE เหตุผล = '${cosmetic_filter}'`;
    }
  }

  // ดึงข้อมูลอายุแบตเตอรี่สำหรับกราฟ
  const batteryAgeQuery = `
    SELECT 
      SUM(CASE WHEN CAST(REPLACE(REPLACE(อายุแบต, ' เดือน', ''), ' ปี', '') AS INTEGER) BETWEEN 0 AND 12 THEN 1 ELSE 0 END) as age_0_12,
      SUM(CASE WHEN CAST(REPLACE(REPLACE(อายุแบต, ' เดือน', ''), ' ปี', '') AS INTEGER) BETWEEN 13 AND 24 THEN 1 ELSE 0 END) as age_13_24,
      SUM(CASE WHEN CAST(REPLACE(REPLACE(อายุแบต, ' เดือน', ''), ' ปี', '') AS INTEGER) BETWEEN 25 AND 36 THEN 1 ELSE 0 END) as age_25_36,
      SUM(CASE WHEN CAST(REPLACE(REPLACE(อายุแบต, ' เดือน', ''), ' ปี', '') AS INTEGER) BETWEEN 37 AND 48 THEN 1 ELSE 0 END) as age_37_48,
      SUM(CASE WHEN CAST(REPLACE(REPLACE(อายุแบต, ' เดือน', ''), ' ปี', '') AS INTEGER) BETWEEN 49 AND 60 THEN 1 ELSE 0 END) as age_49_60,
      SUM(CASE WHEN CAST(REPLACE(REPLACE(อายุแบต, ' เดือน', ''), ' ปี', '') AS INTEGER) > 60 THEN 1 ELSE 0 END) as age_60_plus
    FROM Battery
    WHERE อายุแบต IS NOT NULL AND อายุแบต != ''
  `;

  // ดึงข้อมูลรถกอล์ฟตามภาค
  const golfcartByRegionQuery = `
    SELECT 
      l.ภาค,
      COUNT(g.ซีเรียลรถ) as count
    FROM Location l
    LEFT JOIN Golfcart g ON l.ชื่อสถานที่ = g.สถานที่
    GROUP BY l.ภาค
    ORDER BY count DESC
  `;

  // ดึงข้อมูลสัญญาที่จะหมดอายุ
  const contractExpiryQuery = `
    SELECT 
      SUM(CASE WHEN julianday(วันที่สิ้นสุด) - julianday('now') BETWEEN 0 AND 365 THEN 1 ELSE 0 END) as months_12,
      SUM(CASE WHEN julianday(วันที่สิ้นสุด) - julianday('now') BETWEEN 0 AND 180 THEN 1 ELSE 0 END) as months_6,
      SUM(CASE WHEN julianday(วันที่สิ้นสุด) - julianday('now') BETWEEN 0 AND 90 THEN 1 ELSE 0 END) as months_3
    FROM Contract
    WHERE วันที่สิ้นสุด > date('now')
  `;

  // ดึงรายละเอียดสัญญาที่จะหมดอายุ
  const contractExpiryDetailsQuery = `
    SELECT 
      รหัสลูกค้า,
      ลูกค้า,
      เลขที่สัญญา,
      ประเภทสัญญา,
      วันที่เริ่ม,
      วันที่สิ้นสุด,
      CAST((julianday(วันที่สิ้นสุด) - julianday('now')) / 30.44 AS INTEGER) as เดือนคงเหลือ,
      CASE 
        WHEN julianday(วันที่สิ้นสุด) - julianday('now') BETWEEN 0 AND 90 THEN '3 เดือน'
        WHEN julianday(วันที่สิ้นสุด) - julianday('now') BETWEEN 0 AND 180 THEN '6 เดือน'
        WHEN julianday(วันที่สิ้นสุด) - julianday('now') BETWEEN 0 AND 365 THEN '12 เดือน'
        ELSE 'อื่นๆ'
      END as ช่วงเวลา
    FROM Contract
    WHERE วันที่สิ้นสุด > date('now') 
      AND julianday(วันที่สิ้นสุด) - julianday('now') <= 365
    ORDER BY วันที่สิ้นสุด ASC
  `;

  // ดึงข้อมูล tracking สำหรับตาราง (รองรับตัวกรองวัน/เดือน/ปี)
  let trackingTableQuery = `
    SELECT 
      DATE(วันที่บันทึก) as date,
      ประเภท,
      COUNT(*) as count
    FROM Tracking
    WHERE 1=1
  `;
  
  if (tracking_period === 'day') {
    trackingTableQuery += ` AND DATE(วันที่บันทึก) = DATE('now')`;
  } else if (tracking_period === 'month') {
    trackingTableQuery += ` AND strftime('%Y-%m', วันที่บันทึก) = strftime('%Y-%m', 'now')`;
  } else if (tracking_period === 'year') {
    trackingTableQuery += ` AND strftime('%Y', วันที่บันทึก) = strftime('%Y', 'now')`;
  }
  // สำหรับ 'all' ไม่ต้องเพิ่มเงื่อนไขเวลา
  
  if (tracking_filter) {
    trackingTableQuery += ` AND ประเภท = '${tracking_filter}'`;
  }
  
  trackingTableQuery += ` GROUP BY DATE(วันที่บันทึก), ประเภท ORDER BY date DESC`;

  // ดึงข้อมูล cosmetic log สำหรับตาราง (รองรับตัวกรองวัน/เดือน/ปี)
  let cosmeticTableQuery = `
    SELECT 
      DATE(วันที่บันทึก) as date,
      รายการ,
      เหตุผล,
      COUNT(*) as count
    FROM CosmeticLog
    WHERE 1=1
  `;
  
  if (cosmetic_period === 'day') {
    cosmeticTableQuery += ` AND DATE(วันที่บันทึก) = DATE('now')`;
  } else if (cosmetic_period === 'month') {
    cosmeticTableQuery += ` AND strftime('%Y-%m', วันที่บันทึก) = strftime('%Y-%m', 'now')`;
  } else if (cosmetic_period === 'year') {
    cosmeticTableQuery += ` AND strftime('%Y', วันที่บันทึก) = strftime('%Y', 'now')`;
  }
  // สำหรับ 'all' ไม่ต้องเพิ่มเงื่อนไขเวลา
  
  if (cosmetic_filter) {
    if (['บอดี้หน้า-หลัง', 'หลังคา', 'เบาะนั่ง-พิง'].includes(cosmetic_filter)) {
      cosmeticTableQuery += ` AND รายการ = '${cosmetic_filter}'`;
    } else if (['ปรับสภาพ', 'อุบัติเหตุ', 'ลูกค้าร้องขอ'].includes(cosmetic_filter)) {
      cosmeticTableQuery += ` AND เหตุผล = '${cosmetic_filter}'`;
    }
  }
  
  cosmeticTableQuery += ` GROUP BY DATE(วันที่บันทึก), รายการ, เหตุผล ORDER BY date DESC`;

  // รันคำสั่ง SQL ทั้งหมดแบบ parallel
  Promise.all([
    new Promise((resolve, reject) => {
      db.get(golfcartStatsQuery, (err, row) => {
        if (err) reject(err);
        else resolve(row || { total: 0, active: 0, available: 0, maintenance: 0 });
      });
    }),
    new Promise((resolve, reject) => {
      db.get(batteryStatsQuery, (err, row) => {
        if (err) reject(err);
        else resolve(row || { total: 0, in_use: 0, available: 0, damaged: 0 });
      });
    }),
    new Promise((resolve, reject) => {
      db.get(chargerStatsQuery, (err, row) => {
        if (err) reject(err);
        else resolve(row || { total: 0, in_use: 0, available: 0 });
      });
    }),
    new Promise((resolve, reject) => {
      db.all(recentTrackingQuery, (err, rows) => {
        if (err) reject(err);
        else resolve(rows || []);
      });
    }),
    new Promise((resolve, reject) => {
      db.get(contractStatsQuery, (err, row) => {
        if (err) reject(err);
        else resolve(row || { total: 0, active: 0, expired: 0 });
      });
    }),
    new Promise((resolve, reject) => {
      db.get(locationStatsQuery, (err, row) => {
        if (err) reject(err);
        else resolve(row || { total: 0 });
      });
    }),
    new Promise((resolve, reject) => {
      db.get(cosmeticStatsQuery, (err, row) => {
        if (err) reject(err);
        else resolve(row || { total: 0, body_work: 0, roof_work: 0, seat_work: 0, maintenance_reason: 0, accident_reason: 0, customer_request: 0 });
      });
    }),
    new Promise((resolve, reject) => {
      db.get(batteryAgeQuery, (err, row) => {
        if (err) reject(err);
        else resolve(row || { age_0_12: 0, age_13_24: 0, age_25_36: 0, age_37_48: 0, age_49_60: 0, age_60_plus: 0 });
      });
    }),
    new Promise((resolve, reject) => {
      db.all(golfcartByRegionQuery, (err, rows) => {
        if (err) reject(err);
        else resolve(rows || []);
      });
    }),
    new Promise((resolve, reject) => {
      db.all(trackingTableQuery, (err, rows) => {
        if (err) reject(err);
        else resolve(rows || []);
      });
    }),
    new Promise((resolve, reject) => {
      db.all(cosmeticTableQuery, (err, rows) => {
        if (err) reject(err);
        else resolve(rows || []);
      });
    }),
    new Promise((resolve, reject) => {
      db.get(contractExpiryQuery, (err, row) => {
        if (err) reject(err);
        else resolve(row || { months_12: 0, months_6: 0, months_3: 0 });
      });
    }),
    new Promise((resolve, reject) => {
      db.all(contractExpiryDetailsQuery, (err, rows) => {
        if (err) reject(err);
        else resolve(rows || []);
      });
    })
  ])
  .then(([golfcartStats, batteryStats, chargerStats, recentTracking, contractStats, locationStats, cosmeticStats, batteryAgeStats, golfcartByRegion, trackingTable, cosmeticTable, contractExpiryStats, contractExpiryDetails]) => {
    res.render('dashboard', {
      user: req.session.user,
      golfcartStats,
      batteryStats,
      chargerStats,
      recentTracking,
      contractStats,
      locationStats,
      cosmeticStats,
      batteryAgeStats,
      golfcartByRegion,
      trackingTable,
      cosmeticTable,
      contractExpiryStats,
      contractExpiryDetails,
      // ส่งข้อมูลการกรองปัจจุบัน
      filters: {
        golfcart_filter,
        battery_filter,
        charger_filter,
        contract_filter,
        tracking_filter,
        cosmetic_filter,
        tracking_period,
        cosmetic_period
      }
    });
  })
  .catch(err => {
    console.error('Error fetching dashboard data:', err);
    res.render('dashboard', {
      user: req.session.user,
      golfcartStats: { total: 0, active: 0, available: 0, in_use: 0, maintenance: 0, deteriorated: 0 },
      batteryStats: { total: 0, in_use: 0, available: 0, damaged: 0 },
      chargerStats: { total: 0, in_use: 0, available: 0 },
      recentTracking: [],
      contractStats: { total: 0, active: 0, expired: 0 },
      locationStats: { total: 0 },
      cosmeticStats: { total: 0, body_work: 0, roof_work: 0, seat_work: 0, maintenance_reason: 0, accident_reason: 0, customer_request: 0 },
      batteryAgeStats: { age_0_12: 0, age_13_24: 0, age_25_36: 0, age_37_48: 0, age_49_60: 0, age_60_plus: 0 },
      golfcartByRegion: [],
      trackingTable: [],
      cosmeticTable: [],
      contractExpiryStats: { months_12: 0, months_6: 0, months_3: 0 },
      contractExpiryDetails: [],
      filters: {
        golfcart_filter,
        battery_filter,
        charger_filter,
        contract_filter,
        tracking_filter,
        cosmetic_filter,
        tracking_period,
        cosmetic_period
      }
    });
  });
};