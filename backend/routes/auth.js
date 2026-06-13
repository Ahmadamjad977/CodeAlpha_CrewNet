const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt    = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const pool   = require('../config/db');
const { protect } = require('../middleware/auth');

const sign = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });

// POST /api/auth/register
router.post('/register', async (req, res) => {
  const { name, username, email, password } = req.body;
  if (!name || !username || !email || !password)
    return res.status(400).json({ message: 'All fields required.' });
  if (password.length < 6)
    return res.status(400).json({ message: 'Password must be at least 6 characters.' });
  try {
    const [existing] = await pool.query('SELECT id FROM users WHERE email=? OR username=?', [email, username]);
    if (existing.length) {
      const taken = existing[0].email === email ? 'Email already in use.' : 'Username already taken.';
      return res.status(400).json({ message: taken });
    }
    const id     = uuidv4();
    const hashed = await bcrypt.hash(password, 10);
    await pool.query(
      'INSERT INTO users (id,name,username,email,password) VALUES (?,?,?,?,?)',
      [id, name, username.toLowerCase(), email.toLowerCase(), hashed]
    );
    const [rows] = await pool.query('SELECT id,name,username,email,bio,avatar,role,is_blocked,created_at FROM users WHERE id=?', [id]);
    res.status(201).json({ token: sign(id), user: rows[0] });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ message: 'Email and password required.' });
  try {
    const [rows] = await pool.query('SELECT * FROM users WHERE email=?', [email.toLowerCase()]);
    if (!rows.length) return res.status(404).json({ message: 'No account found with this email.' });
    const user = rows[0];
    if (user.is_blocked) return res.status(403).json({ message: 'Your account has been suspended.' });
    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(401).json({ message: 'Incorrect password.' });
    delete user.password;
    res.json({ token: sign(user.id), user });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// GET /api/auth/me
router.get('/me', protect, (req, res) => res.json(req.user));

module.exports = router;
