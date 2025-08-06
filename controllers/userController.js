// controllers/userController.js
const bcrypt = require('bcrypt');
const db = require('../models/user');

// ดึงข้อมูลผู้ใช้ทั้งหมด
exports.getAllUsers = (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const search = req.query.search || '';
  const role = req.query.role || '';
  const offset = (page - 1) * limit;
  
  let whereConditions = [];
  let params = [];
  
  if (search) {
    whereConditions.push('(username LIKE ? OR role LIKE ?)');
    const searchParam = `%${search}%`;
    params.push(searchParam, searchParam);
  }
  
  if (role) {
    whereConditions.push('role = ?');
    params.push(role);
  }
  
  const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';
  
  const sql = `SELECT id, username, role FROM users ${whereClause} ORDER BY id ASC LIMIT ? OFFSET ?`;
  params.push(limit, offset);
  
  db.all(sql, params, (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ users: rows });
  });
};

exports.searchAllUsers = (req, res) => {
  const search = req.query.search || '';
  const role = req.query.role || '';
  
  let whereConditions = [];
  let params = [];
  
  if (search) {
    whereConditions.push('(username LIKE ? OR role LIKE ?)');
    const searchParam = `%${search}%`;
    params.push(searchParam, searchParam);
  }
  
  if (role) {
    whereConditions.push('role = ?');
    params.push(role);
  }
  
  const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';
  
  const sql = `SELECT id, username, role FROM users ${whereClause} ORDER BY id ASC`;
  
  db.all(sql, params, (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
};

// ดึงข้อมูลผู้ใช้ตาม ID
exports.getUserById = (req, res) => {
  const id = req.params.id;
  const sql = `SELECT id, username, role FROM users WHERE id = ?`;
  db.get(sql, [id], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: 'ไม่พบผู้ใช้' });
    res.json(row);
  });
};

// เพิ่มผู้ใช้ใหม่
exports.addUser = async (req, res) => {
  const { username, password, role } = req.body;

  // ตรวจสอบข้อมูลเบื้องต้น
  if (!username || !password || !role) {
    return res.status(400).json({ error: 'กรุณากรอกข้อมูลให้ครบถ้วน' });
  }

  // ตรวจสอบว่า role ถูกต้องหรือไม่
  const validRoles = ['Admin', 'Officer', 'User'];
  if (!validRoles.includes(role)) {
    return res.status(400).json({ error: 'บทบาทไม่ถูกต้อง' });
  }

  // ตรวจสอบว่ามี username ซ้ำหรือไม่
  const checkSql = `SELECT COUNT(*) AS count FROM users WHERE username = ?`;
  db.get(checkSql, [username], async (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (row.count > 0) {
      return res.status(400).json({ error: 'ชื่อผู้ใช้นี้มีอยู่ในระบบแล้ว' });
    }

    try {
      // เข้ารหัสรหัสผ่าน
      const hashedPassword = await bcrypt.hash(password, 10);

      // เพิ่มผู้ใช้ใหม่
      const insertSql = `INSERT INTO users (username, password, role) VALUES (?, ?, ?)`;
      db.run(insertSql, [username, hashedPassword, role], function (err) {
        if (err) return res.status(500).json({ error: err.message });
        res.status(201).json({ message: 'เพิ่มผู้ใช้เรียบร้อย', id: this.lastID });
      });
    } catch (error) {
      return res.status(500).json({ error: error.message });
    }
  });
};

// แก้ไขข้อมูลผู้ใช้
exports.updateUser = async (req, res) => {
  const id = req.params.id;
  const { username, password, role } = req.body;

  // ตรวจสอบว่ามีผู้ใช้นี้หรือไม่
  const checkExistSql = `SELECT * FROM users WHERE id = ?`;
  db.get(checkExistSql, [id], async (err, user) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!user) return res.status(404).json({ error: 'ไม่พบผู้ใช้' });

    // ตรวจสอบว่า username ซ้ำกับผู้ใช้อื่นหรือไม่
    if (username && username !== user.username) {
      const checkDuplicateSql = `SELECT COUNT(*) AS count FROM users WHERE username = ? AND id != ?`;
      db.get(checkDuplicateSql, [username, id], (err2, row) => {
        if (err2) return res.status(500).json({ error: err2.message });
        if (row.count > 0) {
          return res.status(400).json({ error: 'ชื่อผู้ใช้นี้มีอยู่ในระบบแล้ว' });
        }
        updateUserData();
      });
    } else {
      updateUserData();
    }

    async function updateUserData() {
      try {
        let updateFields = [];
        let updateValues = [];

        if (username) {
          updateFields.push('username = ?');
          updateValues.push(username);
        }

        if (password) {
          const hashedPassword = await bcrypt.hash(password, 10);
          updateFields.push('password = ?');
          updateValues.push(hashedPassword);
        }

        if (role) {
          const validRoles = ['Admin', 'Officer', 'User'];
          if (!validRoles.includes(role)) {
            return res.status(400).json({ error: 'บทบาทไม่ถูกต้อง' });
          }
          updateFields.push('role = ?');
          updateValues.push(role);
        }

        if (updateFields.length === 0) {
          return res.status(400).json({ error: 'ไม่มีข้อมูลที่จะอัปเดต' });
        }

        const updateSql = `UPDATE users SET ${updateFields.join(', ')} WHERE id = ?`;
        updateValues.push(id);

        db.run(updateSql, updateValues, function (err) {
          if (err) return res.status(500).json({ error: err.message });
          res.json({ message: 'อัปเดตผู้ใช้เรียบร้อย', changes: this.changes });
        });
      } catch (error) {
        return res.status(500).json({ error: error.message });
      }
    }
  });
};

// ลบผู้ใช้
exports.deleteUser = (req, res) => {
  const id = req.params.id;

  // ตรวจสอบว่ามีผู้ใช้นี้หรือไม่
  const checkExistSql = `SELECT * FROM users WHERE id = ?`;
  db.get(checkExistSql, [id], (err, user) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!user) return res.status(404).json({ error: 'ไม่พบผู้ใช้' });

    // ป้องกันการลบผู้ใช้ที่กำลังใช้งานอยู่
    if (req.session.user && req.session.user.id === parseInt(id)) {
      return res.status(400).json({ error: 'ไม่สามารถลบผู้ใช้ที่กำลังใช้งานอยู่ได้' });
    }

    const deleteSql = `DELETE FROM users WHERE id = ?`;
    db.run(deleteSql, [id], function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ message: 'ลบผู้ใช้เรียบร้อย', changes: this.changes });
    });
  });
};

// เปลี่ยนรหัสผ่าน
exports.changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const userId = req.session.user.id;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'กรุณากรอกรหัสผ่านปัจจุบันและรหัสผ่านใหม่' });
  }

  // ตรวจสอบรหัสผ่านปัจจุบัน
  const getUserSql = `SELECT * FROM users WHERE id = ?`;
  db.get(getUserSql, [userId], async (err, user) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!user) return res.status(404).json({ error: 'ไม่พบผู้ใช้' });

    try {
      const match = await bcrypt.compare(currentPassword, user.password);
      if (!match) {
        return res.status(400).json({ error: 'รหัสผ่านปัจจุบันไม่ถูกต้อง' });
      }

      // เข้ารหัสรหัสผ่านใหม่
      const hashedPassword = await bcrypt.hash(newPassword, 10);

      // อัปเดตรหัสผ่าน
      const updateSql = `UPDATE users SET password = ? WHERE id = ?`;
      db.run(updateSql, [hashedPassword, userId], function (err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'เปลี่ยนรหัสผ่านเรียบร้อย' });
      });
    } catch (error) {
      return res.status(500).json({ error: error.message });
    }
  });
};

// ดึงข้อมูลผู้ใช้ปัจจุบัน
exports.getCurrentUser = (req, res) => {
  if (!req.session.user) {
    return res.status(401).json({ error: 'ไม่ได้เข้าสู่ระบบ' });
  }
  
  const { id, username, role } = req.session.user;
  res.json({ id, username, role });
};