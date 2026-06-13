const jwt  = require('jsonwebtoken');
const pool = require('../config/db');

const protect = async (req, res, next) => {
  const header = req.headers['authorization'];
  const token  = header && header.startsWith('Bearer ') ? header.split(' ')[1] : null;
  if (!token) return res.status(401).json({ message: 'No token. Access denied.' });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const [rows]  = await pool.query('SELECT * FROM users WHERE id = ?', [decoded.id]);
    if (!rows.length) return res.status(401).json({ message: 'User not found.' });
    const user = rows[0];
    if (user.is_blocked) return res.status(403).json({ message: 'Your account has been suspended.' });
    delete user.password;
    req.user = user;
    next();
  } catch {
    return res.status(403).json({ message: 'Invalid or expired token.' });
  }
};

const adminOnly = async (req, res, next) => {
  await protect(req, res, () => {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Admin access required.' });
    next();
  });
};

module.exports = { protect, adminOnly };
