const db = require('./database/initDB');

// ตรวจสอบตารางทั้งหมด
db.all("SELECT name FROM sqlite_master WHERE type='table'", [], (err, rows) => {
  if (err) {
    console.error('Error getting tables:', err);
  } else {
    console.log('Tables in database:', rows);
    
    // ตรวจสอบตาราง users (อาจจะเป็นชื่ออื่น)
    const userTables = rows.filter(row => row.name.toLowerCase().includes('user'));
    if (userTables.length > 0) {
      console.log('\nUser-related tables:', userTables);
      
      // ดูข้อมูลในตารางแรกที่เกี่ยวกับ user
      const tableName = userTables[0].name;
      db.all(`SELECT * FROM ${tableName}`, [], (err, users) => {
        if (err) {
          console.error(`Error getting data from ${tableName}:`, err);
        } else {
          console.log(`\nData in ${tableName}:`, JSON.stringify(users, null, 2));
        }
        db.close();
      });
    } else {
      console.log('\nNo user-related tables found');
      db.close();
    }
  }
});