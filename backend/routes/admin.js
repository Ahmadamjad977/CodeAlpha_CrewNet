const router = require('express').Router();
const pool   = require('../config/db');
const { adminOnly } = require('../middleware/auth');

// GET /api/admin/stats
router.get('/stats', adminOnly, async (req, res) => {
  try {
    const [[{ totalUsers }]]    = await pool.query('SELECT COUNT(*) AS totalUsers FROM users WHERE role="user"');
    const [[{ totalPosts }]]    = await pool.query('SELECT COUNT(*) AS totalPosts FROM posts');
    const [[{ removedPosts }]]  = await pool.query('SELECT COUNT(*) AS removedPosts FROM posts WHERE is_removed=1');
    const [[{ blockedUsers }]]  = await pool.query('SELECT COUNT(*) AS blockedUsers FROM users WHERE is_blocked=1');
    const [[{ totalLikes }]]    = await pool.query('SELECT COUNT(*) AS totalLikes FROM likes');
    const [[{ totalComments }]] = await pool.query('SELECT COUNT(*) AS totalComments FROM comments');
    res.json({ totalUsers, totalPosts, removedPosts, blockedUsers, totalLikes, totalComments });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// GET /api/admin/users
router.get('/users', adminOnly, async (req, res) => {
  try {
    const [users] = await pool.query('SELECT id,name,username,email,bio,avatar,role,is_blocked AS isBlocked,created_at AS createdAt FROM users WHERE role="user"');
    for (const u of users) {
      const [[{ cnt }]] = await pool.query('SELECT COUNT(*) AS cnt FROM posts WHERE user_id=?', [u.id]);
      const [[{ fc }]]  = await pool.query('SELECT COUNT(*) AS fc FROM followers WHERE following_id=?', [u.id]);
      u.postsCount     = cnt;
      u.followersCount = fc;
      u.isBlocked      = !!u.isBlocked;
    }
    res.json(users);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// GET /api/admin/posts
router.get('/posts', adminOnly, async (req, res) => {
  try {
    const [posts] = await pool.query(`
      SELECT p.id, p.caption, p.media_url AS mediaUrl, p.media_type AS mediaType,
        p.shares, p.is_removed AS isRemoved, p.created_at AS createdAt,
        u.id AS user_id, u.name, u.username, u.avatar,
        (SELECT COUNT(*) FROM likes    WHERE post_id=p.id) AS likesCount,
        (SELECT COUNT(*) FROM comments WHERE post_id=p.id) AS commentsCount
      FROM posts p JOIN users u ON u.id=p.user_id
      ORDER BY p.created_at DESC
    `);
    res.json(posts);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// PUT /api/admin/users/:id  — edit user
router.put('/users/:id', adminOnly, async (req, res) => {
  try {
    const { name, username, email, bio, role } = req.body;
    if (!name || !username || !email)
      return res.status(400).json({ message: 'Name, username aur email zaruri hain.' });

    const [[user]] = await pool.query('SELECT id FROM users WHERE id=?', [req.params.id]);
    if (!user) return res.status(404).json({ message: 'User not found.' });

    const [[dupUser]] = await pool.query('SELECT id FROM users WHERE username=? AND id!=?', [username, req.params.id]);
    if (dupUser) return res.status(400).json({ message: 'Yeh username pehle se use ho raha hai.' });

    const [[dupEmail]] = await pool.query('SELECT id FROM users WHERE email=? AND id!=?', [email, req.params.id]);
    if (dupEmail) return res.status(400).json({ message: 'Yeh email pehle se registered hai.' });

    await pool.query(
      'UPDATE users SET name=?, username=?, email=?, bio=?, role=? WHERE id=?',
      [name, username.toLowerCase(), email.toLowerCase(), bio || '', role || 'user', req.params.id]
    );
    res.json({ message: 'User updated successfully.' });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// PUT /api/admin/posts/:id  — edit post caption
router.put('/posts/:id', adminOnly, async (req, res) => {
  try {
    const { caption } = req.body;
    const [[post]] = await pool.query('SELECT id FROM posts WHERE id=?', [req.params.id]);
    if (!post) return res.status(404).json({ message: 'Post not found.' });
    await pool.query('UPDATE posts SET caption=? WHERE id=?', [caption || '', req.params.id]);
    res.json({ message: 'Post updated successfully.' });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// PUT /api/admin/users/:id/block
router.put('/users/:id/block', adminOnly, async (req, res) => {
  try {
    const [[user]] = await pool.query('SELECT id,is_blocked FROM users WHERE id=? AND role="user"', [req.params.id]);
    if (!user) return res.status(404).json({ message: 'User not found.' });
    const newVal = user.is_blocked ? 0 : 1;
    await pool.query('UPDATE users SET is_blocked=? WHERE id=?', [newVal, req.params.id]);
    res.json({ message: newVal ? 'User blocked.' : 'User unblocked.', isBlocked: !!newVal });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// DELETE /api/admin/users/:id
router.delete('/users/:id', adminOnly, async (req, res) => {
  try {
    const [[user]] = await pool.query('SELECT id FROM users WHERE id=? AND role="user"', [req.params.id]);
    if (!user) return res.status(404).json({ message: 'User not found.' });
    await pool.query('DELETE FROM users WHERE id=?', [req.params.id]);
    res.json({ message: 'User deleted.' });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// PUT /api/admin/posts/:id/remove
router.put('/posts/:id/remove', adminOnly, async (req, res) => {
  try {
    await pool.query('UPDATE posts SET is_removed=1 WHERE id=?', [req.params.id]);
    res.json({ message: 'Post removed from platform.' });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// PUT /api/admin/posts/:id/restore
router.put('/posts/:id/restore', adminOnly, async (req, res) => {
  try {
    await pool.query('UPDATE posts SET is_removed=0 WHERE id=?', [req.params.id]);
    res.json({ message: 'Post restored.' });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// DELETE /api/admin/posts/:id
router.delete('/posts/:id', adminOnly, async (req, res) => {
  try {
    await pool.query('DELETE FROM posts WHERE id=?', [req.params.id]);
    res.json({ message: 'Post permanently deleted.' });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

module.exports = router;