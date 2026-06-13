const router = require('express').Router();
const { v4: uuidv4 } = require('uuid');
const pool   = require('../config/db');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');

// helper: get post with author + counts
async function getPostById(postId, userId) {
  const [rows] = await pool.query(`
    SELECT p.*,
      u.name, u.username, u.avatar,
      (SELECT COUNT(*) FROM likes    WHERE post_id=p.id) AS likes_count,
      (SELECT COUNT(*) FROM comments WHERE post_id=p.id) AS comments_count,
      (SELECT COUNT(*) FROM likes    WHERE post_id=p.id AND user_id=?) AS is_liked,
      (SELECT COUNT(*) FROM saves    WHERE post_id=p.id AND user_id=?) AS is_saved
    FROM posts p
    JOIN users u ON u.id = p.user_id
    WHERE p.id=? AND p.is_removed=0
  `, [userId, userId, postId]);
  return rows[0] || null;
}

// GET /api/posts — paginated feed
router.get('/', protect, async (req, res) => {
  const page  = parseInt(req.query.page)  || 1;
  const limit = parseInt(req.query.limit) || 10;
  const offset = (page - 1) * limit;
  try {
    const [[{ total }]] = await pool.query('SELECT COUNT(*) AS total FROM posts WHERE is_removed=0');
    const [posts] = await pool.query(`
      SELECT p.*,
        u.name, u.username, u.avatar,
        (SELECT COUNT(*) FROM likes    WHERE post_id=p.id) AS likes_count,
        (SELECT COUNT(*) FROM comments WHERE post_id=p.id) AS comments_count,
        (SELECT COUNT(*) FROM likes    WHERE post_id=p.id AND user_id=?) AS is_liked,
        (SELECT COUNT(*) FROM saves    WHERE post_id=p.id AND user_id=?) AS is_saved
      FROM posts p
      JOIN users u ON u.id = p.user_id
      WHERE p.is_removed=0
      ORDER BY p.created_at DESC
      LIMIT ? OFFSET ?
    `, [req.user.id, req.user.id, limit, offset]);

    res.json({ posts, total, page, totalPages: Math.ceil(total / limit) });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// GET /api/posts/saved/me
router.get('/saved/me', protect, async (req, res) => {
  try {
    const [posts] = await pool.query(`
      SELECT p.*, u.name, u.username, u.avatar,
        (SELECT COUNT(*) FROM likes WHERE post_id=p.id) AS likes_count,
        (SELECT COUNT(*) FROM likes WHERE post_id=p.id AND user_id=?) AS is_liked,
        1 AS is_saved
      FROM saves s
      JOIN posts p ON p.id=s.post_id
      JOIN users u ON u.id=p.user_id
      WHERE s.user_id=? AND p.is_removed=0
      ORDER BY s.created_at DESC
    `, [req.user.id, req.user.id]);
    res.json(posts);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// GET /api/posts/user/:userId
router.get('/user/:userId', protect, async (req, res) => {
  try {
    const [posts] = await pool.query(`
      SELECT p.*, u.name, u.username, u.avatar,
        (SELECT COUNT(*) FROM likes    WHERE post_id=p.id) AS likes_count,
        (SELECT COUNT(*) FROM comments WHERE post_id=p.id) AS comments_count,
        (SELECT COUNT(*) FROM likes    WHERE post_id=p.id AND user_id=?) AS is_liked,
        (SELECT COUNT(*) FROM saves    WHERE post_id=p.id AND user_id=?) AS is_saved
      FROM posts p JOIN users u ON u.id=p.user_id
      WHERE p.user_id=? AND p.is_removed=0
      ORDER BY p.created_at DESC
    `, [req.user.id, req.user.id, req.params.userId]);
    res.json(posts);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// GET /api/posts/:id
router.get('/:id', protect, async (req, res) => {
  try {
    const post = await getPostById(req.params.id, req.user.id);
    if (!post) return res.status(404).json({ message: 'Post not found.' });
    // get comments
    const [comments] = await pool.query(`
      SELECT c.*, u.name, u.username, u.avatar
      FROM comments c JOIN users u ON u.id=c.user_id
      WHERE c.post_id=? ORDER BY c.created_at ASC
    `, [req.params.id]);
    res.json({ ...post, comments });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// POST /api/posts
router.post('/', protect, upload.single('media'), async (req, res) => {
  const { caption } = req.body;
  if (!caption && !req.file) return res.status(400).json({ message: 'Caption or media required.' });
  try {
    let mediaUrl = null, mediaType = 'text';
    if (req.file) {
      mediaUrl  = `/uploads/${req.file.filename}`;
      mediaType = req.file.mimetype.startsWith('video') ? 'video' : 'image';
    }
    const id = uuidv4();
    await pool.query(
      'INSERT INTO posts (id,user_id,caption,media_url,media_type) VALUES (?,?,?,?,?)',
      [id, req.user.id, caption || '', mediaUrl, mediaType]
    );
    const post = await getPostById(id, req.user.id);
    res.status(201).json(post);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// DELETE /api/posts/:id
router.delete('/:id', protect, async (req, res) => {
  try {
    const [[post]] = await pool.query('SELECT * FROM posts WHERE id=?', [req.params.id]);
    if (!post) return res.status(404).json({ message: 'Post not found.' });
    if (post.user_id !== req.user.id && req.user.role !== 'admin')
      return res.status(403).json({ message: 'Not authorized.' });
    await pool.query('DELETE FROM posts WHERE id=?', [req.params.id]);
    res.json({ message: 'Post deleted.' });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// POST /api/posts/:id/like
router.post('/:id/like', protect, async (req, res) => {
  try {
    const [[post]] = await pool.query('SELECT * FROM posts WHERE id=? AND is_removed=0', [req.params.id]);
    if (!post) return res.status(404).json({ message: 'Post not found.' });
    const [[existing]] = await pool.query('SELECT id FROM likes WHERE user_id=? AND post_id=?', [req.user.id, req.params.id]);
    if (existing) {
      await pool.query('DELETE FROM likes WHERE user_id=? AND post_id=?', [req.user.id, req.params.id]);
      const [[{ cnt }]] = await pool.query('SELECT COUNT(*) AS cnt FROM likes WHERE post_id=?', [req.params.id]);
      return res.json({ liked: false, likesCount: cnt });
    } else {
      await pool.query('INSERT INTO likes (id,user_id,post_id) VALUES (?,?,?)', [uuidv4(), req.user.id, req.params.id]);
      if (post.user_id !== req.user.id) {
        await pool.query('INSERT INTO notifications (id,to_user_id,from_user_id,type,post_id) VALUES (?,?,?,?,?)',
          [uuidv4(), post.user_id, req.user.id, 'like', req.params.id]);
      }
      const [[{ cnt }]] = await pool.query('SELECT COUNT(*) AS cnt FROM likes WHERE post_id=?', [req.params.id]);
      return res.json({ liked: true, likesCount: cnt });
    }
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// POST /api/posts/:id/comment
router.post('/:id/comment', protect, async (req, res) => {
  const { text } = req.body;
  if (!text?.trim()) return res.status(400).json({ message: 'Comment text required.' });
  try {
    const [[post]] = await pool.query('SELECT * FROM posts WHERE id=? AND is_removed=0', [req.params.id]);
    if (!post) return res.status(404).json({ message: 'Post not found.' });
    const id = uuidv4();
    await pool.query('INSERT INTO comments (id,user_id,post_id,text) VALUES (?,?,?,?)',
      [id, req.user.id, req.params.id, text.trim()]);
    const [[comment]] = await pool.query(
      'SELECT c.*, u.name, u.username, u.avatar FROM comments c JOIN users u ON u.id=c.user_id WHERE c.id=?', [id]);
    if (post.user_id !== req.user.id) {
      await pool.query('INSERT INTO notifications (id,to_user_id,from_user_id,type,post_id,text) VALUES (?,?,?,?,?,?)',
        [uuidv4(), post.user_id, req.user.id, 'comment', req.params.id, text.trim().slice(0,80)]);
    }
    res.status(201).json({ comment });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// DELETE /api/posts/:postId/comment/:commentId
router.delete('/:postId/comment/:commentId', protect, async (req, res) => {
  try {
    const [[c]] = await pool.query('SELECT * FROM comments WHERE id=?', [req.params.commentId]);
    if (!c) return res.status(404).json({ message: 'Comment not found.' });
    if (c.user_id !== req.user.id && req.user.role !== 'admin')
      return res.status(403).json({ message: 'Not authorized.' });
    await pool.query('DELETE FROM comments WHERE id=?', [req.params.commentId]);
    res.json({ message: 'Comment deleted.' });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// POST /api/posts/:id/save
router.post('/:id/save', protect, async (req, res) => {
  try {
    const [[existing]] = await pool.query('SELECT id FROM saves WHERE user_id=? AND post_id=?', [req.user.id, req.params.id]);
    if (existing) {
      await pool.query('DELETE FROM saves WHERE user_id=? AND post_id=?', [req.user.id, req.params.id]);
      return res.json({ saved: false });
    } else {
      await pool.query('INSERT INTO saves (id,user_id,post_id) VALUES (?,?,?)', [uuidv4(), req.user.id, req.params.id]);
      return res.json({ saved: true });
    }
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// POST /api/posts/:id/share
router.post('/:id/share', protect, async (req, res) => {
  try {
    await pool.query('UPDATE posts SET shares=shares+1 WHERE id=?', [req.params.id]);
    const [[post]] = await pool.query('SELECT shares FROM posts WHERE id=?', [req.params.id]);
    res.json({ shares: post.shares });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

module.exports = router;
