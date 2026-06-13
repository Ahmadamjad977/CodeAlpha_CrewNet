const router = require('express').Router();
const { v4: uuidv4 } = require('uuid');
const pool   = require('../config/db');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');

// GET /api/users
router.get('/', protect, async (req, res) => {
  const { search } = req.query;
  try {
    let query = 'SELECT id,name,username,bio,avatar,role,is_blocked,created_at FROM users WHERE role="user" AND is_blocked=0';
    const params = [];
    if (search) { query += ' AND (name LIKE ? OR username LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }
    const [users] = await pool.query(query, params);
    // attach follower counts
    for (const u of users) {
      const [[{ fc }]] = await pool.query('SELECT COUNT(*) AS fc FROM followers WHERE following_id=?', [u.id]);
      const [[{ fg }]] = await pool.query('SELECT COUNT(*) AS fg FROM followers WHERE follower_id=?', [u.id]);
      u.followers_count = fc;
      u.following_count = fg;
    }
    res.json(users);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// GET /api/users/notifications/me
router.get('/notifications/me', protect, async (req, res) => {
  try {
    const [notifs] = await pool.query(`
      SELECT n.*, u.name AS from_name, u.username AS from_username, u.avatar AS from_avatar
      FROM notifications n
      JOIN users u ON u.id=n.from_user_id
      WHERE n.to_user_id=?
      ORDER BY n.created_at DESC LIMIT 30
    `, [req.user.id]);
    res.json(notifs);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// PUT /api/users/notifications/read
router.put('/notifications/read', protect, async (req, res) => {
  try {
    await pool.query('UPDATE notifications SET is_read=1 WHERE to_user_id=?', [req.user.id]);
    res.json({ message: 'Marked as read.' });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// GET /api/users/profile/:username
router.get('/profile/:username', protect, async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id,name,username,bio,avatar,role,is_blocked,created_at FROM users WHERE username=?',
      [req.params.username]
    );
    if (!rows.length) return res.status(404).json({ message: 'User not found.' });
    const user = rows[0];
    const [[{ posts_count }]] = await pool.query('SELECT COUNT(*) AS posts_count FROM posts WHERE user_id=? AND is_removed=0', [user.id]);
    const [[{ followers_count }]] = await pool.query('SELECT COUNT(*) AS followers_count FROM followers WHERE following_id=?', [user.id]);
    const [[{ following_count }]] = await pool.query('SELECT COUNT(*) AS following_count FROM followers WHERE follower_id=?', [user.id]);
    const [[isFollowRow]] = await pool.query('SELECT id FROM followers WHERE follower_id=? AND following_id=?', [req.user.id, user.id]);
    res.json({ ...user, posts_count, followers_count, following_count, is_following: !!isFollowRow });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// PUT /api/users/profile/update
router.put('/profile/update', protect, upload.single('avatar'), async (req, res) => {
  try {
    const { name, bio } = req.body;
    const updates = []; const params = [];
    if (name) { updates.push('name=?'); params.push(name); }
    if (bio !== undefined) { updates.push('bio=?'); params.push(bio); }
    if (req.file) { updates.push('avatar=?'); params.push(`/uploads/${req.file.filename}`); }
    if (updates.length) {
      params.push(req.user.id);
      await pool.query(`UPDATE users SET ${updates.join(',')} WHERE id=?`, params);
    }
    const [rows] = await pool.query('SELECT id,name,username,email,bio,avatar,role,is_blocked,created_at FROM users WHERE id=?', [req.user.id]);
    res.json({ message: 'Profile updated!', user: rows[0] });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// GET /api/users/:id
router.get('/:id', protect, async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT id,name,username,bio,avatar,role,is_blocked,created_at FROM users WHERE id=?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: 'User not found.' });
    res.json(rows[0]);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// POST /api/users/:id/follow
router.post('/:id/follow', protect, async (req, res) => {
  if (req.params.id === req.user.id) return res.status(400).json({ message: 'Cannot follow yourself.' });
  try {
    const [[target]] = await pool.query('SELECT id FROM users WHERE id=?', [req.params.id]);
    if (!target) return res.status(404).json({ message: 'User not found.' });
    const [[existing]] = await pool.query('SELECT id FROM followers WHERE follower_id=? AND following_id=?', [req.user.id, req.params.id]);
    if (existing) {
      await pool.query('DELETE FROM followers WHERE follower_id=? AND following_id=?', [req.user.id, req.params.id]);
      const [[{ cnt }]] = await pool.query('SELECT COUNT(*) AS cnt FROM followers WHERE following_id=?', [req.params.id]);
      return res.json({ following: false, followersCount: cnt });
    } else {
      await pool.query('INSERT INTO followers (id,follower_id,following_id) VALUES (?,?,?)', [uuidv4(), req.user.id, req.params.id]);
      await pool.query('INSERT INTO notifications (id,to_user_id,from_user_id,type) VALUES (?,?,?,?)', [uuidv4(), req.params.id, req.user.id, 'follow']);
      const [[{ cnt }]] = await pool.query('SELECT COUNT(*) AS cnt FROM followers WHERE following_id=?', [req.params.id]);
      return res.json({ following: true, followersCount: cnt });
    }
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// GET /api/users/:id/followers
router.get('/:id/followers', protect, async (req, res) => {
  try {
    const [users] = await pool.query(`
      SELECT u.id,u.name,u.username,u.avatar FROM followers f
      JOIN users u ON u.id=f.follower_id WHERE f.following_id=?`, [req.params.id]);
    res.json(users);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// GET /api/users/:id/following
router.get('/:id/following', protect, async (req, res) => {
  try {
    const [users] = await pool.query(`
      SELECT u.id,u.name,u.username,u.avatar FROM followers f
      JOIN users u ON u.id=f.following_id WHERE f.follower_id=?`, [req.params.id]);
    res.json(users);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

module.exports = router;
