const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./database/golfcart.db');

// เพิ่มคอลัมน์ใหม่ในตาราง Golfcart
db.serialize(() => {
  // เพิ่มคอลัมน์ เลขที่สัญญา
  db.run(`ALTER TABLE Golfcart ADD COLUMN เลขที่สัญญา TEXT`, (err) => {
    if (err && !err.message.includes('duplicate column name')) {
      console.error('Error adding เลขที่สัญญา column:', err.message);
    } else {
      console.log('✅ เพิ่มคอลัมน์ เลขที่สัญญา เรียบร้อย');
    }
  });

  // เพิ่มคอลัมน์ สัญญาคงเหลือ
  db.run(`ALTER TABLE Golfcart ADD COLUMN สัญญาคงเหลือ TEXT`, (err) => {
    if (err && !err.message.includes('duplicate column name')) {
      console.error('Error adding สัญญาคงเหลือ column:', err.message);
    } else {
      console.log('✅ เพิ่มคอลัมน์ สัญญาคงเหลือ เรียบร้อย');
    }
  });
});

db.close();
console.log('✅ การเพิ่มคอลัมน์เสร็จสิ้น');