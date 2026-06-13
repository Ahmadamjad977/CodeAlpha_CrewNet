require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const path    = require('path');
const fs      = require('fs');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
app.use('/uploads', express.static(uploadsDir));

// ── API Routes ──────────────────────────────────────────────
app.use('/api/auth',  require('./routes/auth'));
app.use('/api/posts', require('./routes/posts'));
app.use('/api/users', require('./routes/users'));
app.use('/api/admin', require('./routes/admin'));

app.get('/api/health', (req, res) => res.json({ status: '✅ CrewNet API running', db: 'MySQL' }));

// ── Serve Frontend HTML files ───────────────────────────────
app.use(express.static(path.join(__dirname, '../frontend')));

// Fallback — serve login.html for unknown routes
app.get('/{*splat}', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/login.html'));
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`\n🚀 CrewNet running on http://localhost:${PORT}`);
  console.log(`📱 Open: http://localhost:${PORT}/login.html`);
  console.log(`🛡️  Admin: http://localhost:${PORT}/admin.html\n`);
});
