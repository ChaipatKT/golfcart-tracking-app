const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'golfcart.db');
const db = new sqlite3.Database(dbPath);

console.log('🔄 เริ่มอัปเดตโครงสร้างฐานข้อมูล Tracking...');

// ตรวจสอบว่ามีคอลัมน์ 'รายการ' อยู่หรือไม่
db.all('PRAGMA table_info(Tracking)', (err, columns) => {
    if (err) {
        console.error('❌ เกิดข้อผิดพลาดในการตรวจสอบโครงสร้างตาราง:', err.message);
        db.close();
        return;
    }

    const hasItemColumn = columns.some(col => col.name === 'รายการ');

    if (!hasItemColumn) {
        console.log('📝 เพิ่มคอลัมน์ "รายการ" ในตาราง Tracking...');
        
        db.run(`ALTER TABLE Tracking ADD COLUMN รายการ TEXT`, (err) => {
            if (err) {
                console.error('❌ เกิดข้อผิดพลาดในการเพิ่มคอลัมน์:', err.message);
            } else {
                console.log('✅ เพิ่มคอลัมน์ "รายการ" สำเร็จ');
            }
            
            db.close((err) => {
                if (err) {
                    console.error('❌ ปิดฐานข้อมูลไม่สำเร็จ:', err.message);
                } else {
                    console.log('✅ ปิดฐานข้อมูลเรียบร้อย');
                }
            });
        });
    } else {
        console.log('✅ คอลัมน์ "รายการ" มีอยู่แล้ว');
        db.close((err) => {
            if (err) {
                console.error('❌ ปิดฐานข้อมูลไม่สำเร็จ:', err.message);
            } else {
                console.log('✅ ปิดฐานข้อมูลเรียบร้อย');
            }
        });
    }
});