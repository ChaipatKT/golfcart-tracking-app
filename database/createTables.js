const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./database/golfcart.db');

// Tracking
db.run(`
  CREATE TABLE IF NOT EXISTS Tracking (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    วันที่บันทึก TEXT,
    วันที่เคลื่อนย้าย_ติดตั้ง TEXT,
    ประเภท TEXT,
    ซีเรียล TEXT,
    จากสถานที่_ต้นทาง TEXT,
    ไปยังสถานที่_ปลายทาง TEXT,
    สถานะ TEXT,
    สาเหตุการย้าย TEXT,
    อ้างอิงสัญญา TEXT,
    ผู้ดำเนินการ TEXT,
    หมายเหตุ TEXT,
    รายการ TEXT
  )
`, () => console.log('✅ ตาราง Tracking พร้อมใช้งาน'));

// Golfcart
db.run(`
  CREATE TABLE IF NOT EXISTS Golfcart (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ซีเรียลรถ TEXT UNIQUE,
    เบอร์รถ TEXT,
    ยี่ห้อ TEXT,
    รุ่น TEXT,
    บอดี้หน้า_หลัง TEXT,
    หลังคา TEXT,
    เบาะนั่ง_พิง TEXT,
    มอเตอร์ TEXT,
    ระบบจอด TEXT,
    ช่วงล่าง TEXT,
    กระจกหน้า TEXT,
    สถานะ TEXT,
    สถานที่ TEXT,
    แบตเตอรี่ TEXT,
    ชาร์จเจอร์ TEXT,
    ผู้ดำเนินการ TEXT,
    หมายเหตุ TEXT
  )
`, () => console.log('✅ ตาราง Golfcart พร้อมใช้งาน'));

// Battery
db.run(`
  CREATE TABLE IF NOT EXISTS Battery (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ซีเรียลแบตเตอรี่ TEXT UNIQUE,
    ยี่ห้อ TEXT,
    ขนาด_Ah INTEGER,
    BMS TEXT,
    วันรับเข้า TEXT,
    อายุแบต TEXT,
    สถานะ TEXT,
    สถานที่ TEXT,
    วันที่ติดตั้ง TEXT,
    ซีเรียลรถ TEXT,
    ผู้ดำเนินการ TEXT,
    หมายเหตุ TEXT
  )
`, () => console.log('✅ ตาราง Battery พร้อมใช้งาน'));

// Charger
db.run(`
  CREATE TABLE IF NOT EXISTS Charger (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ซีเรียลชาร์จเจอร์ TEXT UNIQUE,
    ยี่ห้อ TEXT,
    ขนาด_A INTEGER,
    ประเภท TEXT,
    วันรับเข้า TEXT,
    สถานะ TEXT,
    สถานที่ TEXT,
    วันที่ติดตั้ง TEXT,
    ผู้ดำเนินการ TEXT,
    หมายเหตุ TEXT
  )
`, () => console.log('✅ ตาราง Charger พร้อมใช้งาน'));

// Location
db.run(`
  CREATE TABLE IF NOT EXISTS Location (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    รหัสสถานที่ TEXT UNIQUE,
    ชื่อสถานที่ TEXT,
    ประเภท TEXT,
    ที่อยู่ TEXT,
    ภาค TEXT,
    สถานะ TEXT,
    ผู้ดำเนินการ TEXT,
    หมายเหตุ TEXT
  )
`, () => console.log('✅ ตาราง Location พร้อมใช้งาน'));

// Contract
db.run(`
  CREATE TABLE IF NOT EXISTS Contract (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    รหัสลูกค้า TEXT,
    ลูกค้า TEXT,
    ประเภทสัญญา TEXT,
    ที่อยู่ TEXT,
    เลขประจำตัวผู้เสียภาษี TEXT,
    ผู้ติดต่อ TEXT,
    เบอร์โทร TEXT,
    วันที่เริ่ม TEXT,
    วันที่สิ้นสุด TEXT,
    ผู้ดำเนินการ TEXT,
    หมายเหตุ TEXT,
    เลขที่สัญญา TEXT UNIQUE NOT NULL
  )
`, () => console.log('✅ ตาราง Contract พร้อมใช้งาน'));

// CosmeticLog
db.run(`
  CREATE TABLE IF NOT EXISTS CosmeticLog (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    วันที่บันทึก TEXT,
    ซีเรียลรถ TEXT,
    เบอร์รถ TEXT,
    สถานที่ TEXT,
    รายการ TEXT,
    สีปัจจุบัน TEXT,
    เลขที่ใบเบิก TEXT,
    เหตุผล TEXT,
    ผู้ดำเนินการ TEXT,
    หมายเหตุ TEXT
  )
`, () => console.log('✅ ตาราง CosmeticLog พร้อมใช้งาน'));

db.close();
