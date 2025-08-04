const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// เชื่อมต่อกับฐานข้อมูล
const dbPath = path.join(__dirname, 'golfcart.db');
const db = new sqlite3.Database(dbPath);

console.log('🔄 เริ่มอัปเดตโครงสร้างฐานข้อมูล CosmeticLog...');

// ตรวจสอบว่ามีคอลัมน์ 'รายละเอียดใหม่' อยู่หรือไม่
db.all("PRAGMA table_info(CosmeticLog)", (err, columns) => {
  if (err) {
    console.error('❌ เกิดข้อผิดพลาดในการตรวจสอบโครงสร้างตาราง:', err.message);
    db.close();
    return;
  }

  const hasOldColumn = columns.some(col => col.name === 'รายละเอียดใหม่');
  const hasNewColumn = columns.some(col => col.name === 'สีปัจจุบัน');

  if (hasOldColumn && !hasNewColumn) {
    console.log('📝 พบคอลัมน์เก่า "รายละเอียดใหม่" - กำลังเปลี่ยนชื่อเป็น "สีปัจจุบัน"...');
    
    // เปลี่ยนชื่อคอลัมน์
    db.run(`ALTER TABLE CosmeticLog RENAME COLUMN รายละเอียดใหม่ TO สีปัจจุบัน`, (err) => {
      if (err) {
        console.error('❌ เกิดข้อผิดพลาดในการเปลี่ยนชื่อคอลัมน์:', err.message);
      } else {
        console.log('✅ เปลี่ยนชื่อคอลัมน์สำเร็จ: "รายละเอียดใหม่" → "สีปัจจุบัน"');
      }
      db.close();
    });
  } else if (hasNewColumn) {
    console.log('✅ คอลัมน์ "สีปัจจุบัน" มีอยู่แล้ว - ไม่จำเป็นต้องอัปเดต');
    db.close();
  } else {
    console.log('➕ เพิ่มคอลัมน์ "สีปัจจุบัน" ใหม่...');
    
    db.run(`ALTER TABLE CosmeticLog ADD COLUMN สีปัจจุบัน TEXT`, (err) => {
      if (err) {
        console.error('❌ เกิดข้อผิดพลาดในการเพิ่มคอลัมน์:', err.message);
      } else {
        console.log('✅ เพิ่มคอลัมน์ "สีปัจจุบัน" สำเร็จ');
      }
      db.close();
    });
  }
});