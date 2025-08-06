const bcrypt = require('bcrypt');
const db = require('./models/user');

async function updateAllPasswords() {
  try {
    // เข้ารหัสรหัสผ่าน 'admin123'
    const hashedPassword = await bcrypt.hash('admin123', 10);
    console.log('Hashed password:', hashedPassword);
    
    // อัปเดตรหัสผ่านของผู้ใช้ทั้งหมด
    const updateQuery = `UPDATE users SET password = ? WHERE username IN ('ชัยภัทร', 'อานนท์', 'ภิเษก', 'มณฑล')`;
    
    db.run(updateQuery, [hashedPassword], function(err) {
      if (err) {
        console.error('Error updating passwords:', err);
      } else {
        console.log(`Updated ${this.changes} user passwords`);
        
        // ตรวจสอบผลลัพธ์
        db.all('SELECT id, username, role FROM users', [], (err, users) => {
          if (err) {
            console.error('Error fetching users:', err);
          } else {
            console.log('All users:');
            users.forEach(user => {
              console.log(`- ${user.username} (${user.role})`);
            });
          }
          db.close();
        });
      }
    });
  } catch (error) {
    console.error('Error:', error);
  }
}

updateAllPasswords();