# CrewNet 🌐
### Full Stack Social Media Platform
**CodeAlpha Internship — Task 2 | Full Stack Development**

---

## 📋 Project Overview

CrewNet ek complete social media platform hai jisme users posts share kar sakte hain, doosron ko follow kar sakte hain, aur admin platform ko manage kar sakta hai. Yeh project CodeAlpha Full Stack Development Internship ke Task 2 ke tor par banaya gaya hai.

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | HTML5, CSS3, Vanilla JavaScript |
| **Backend** | Node.js, Express.js |
| **Database** | MySQL (XAMPP) |
| **Auth** | JWT (JSON Web Tokens) |
| **File Upload** | Multer |
| **Password Hashing** | bcryptjs |

---

## 📁 Project Structure

```
crewnet2/
│
├── backend/
│   ├── config/
│   │   └── db.js               ← MySQL connection pool
│   ├── middleware/
│   │   ├── auth.js             ← JWT protect & adminOnly
│   │   └── upload.js           ← Multer image/video upload
│   ├── models/
│   │   ├── User.js
│   │   ├── Post.js
│   │   └── Notification.js
│   ├── routes/
│   │   ├── auth.js             ← Register / Login / Me
│   │   ├── posts.js            ← CRUD, Like, Comment, Save, Share
│   │   ├── users.js            ← Profile, Follow, Notifications
│   │   └── admin.js            ← Admin Dashboard APIs
│   ├── uploads/                ← Uploaded images & videos
│   ├── .env                    ← Environment variables
│   ├── package.json
│   ├── seed.js                 ← Database seed (10 users + 100 posts)
│   └── server.js               ← Express server entry point
│
└── frontend/
    ├── css/
    │   └── style.css           ← Dark theme styling
    ├── js/
    │   └── api.js              ← API helper functions
    ├── login.html              ← Login page
    ├── register.html           ← Register page
    ├── index.html              ← Main feed
    ├── profile.html            ← User profile
    ├── explore.html            ← Discover users
    ├── notifications.html      ← Notifications
    ├── saved.html              ← Saved posts
    └── admin.html              ← Admin dashboard
```

---

## ✅ Features

### 👤 User Features
- Register & Login with JWT authentication
- Upload posts with **images** or **videos**
- Like, Comment, Share, Save posts
- Follow / Unfollow users
- View user profiles with post grid
- Edit profile (name, bio, avatar)
- Notifications (likes, comments, follows)
- Saved posts collection
- Explore & search users

### 🛡️ Admin Features
- Dashboard stats (users, posts, likes, comments)
- View & Edit all users (name, email, bio, role)
- Block / Unblock users
- View & Edit all posts (caption, status)
- Remove illegal/inappropriate posts
- Restore removed posts
- Permanently delete users & posts

---

## 🚀 How to Run

### Prerequisites
- ✅ Node.js installed (https://nodejs.org)
- ✅ XAMPP installed with MySQL running

### Step 1 — XAMPP Setup
1. XAMPP Control Panel kholo
2. **MySQL** Start karo
3. Browser mein jao: `http://localhost/phpmyadmin`
4. New database banao: **`crewnet`**

### Step 2 — Backend Setup
```bash
cd crewnet2/backend

# Install packages
npm install

# Database tables + seed data (sirf ek baar)
node seed.js

# Server start karo
node server.js
```

**Expected output:**
```
✅ MySQL Connected!
🚀 CrewNet backend running on http://localhost:5000
```

### Step 3 — Frontend
VS Code mein `frontend/login.html` kholo → **Go Live** button click karo

---

## 🔑 Demo Accounts

| Role | Email | Password |
|------|-------|----------|
| 👤 User | `ahmed@crew.net` | `pass123` |
| 🛡️ Admin | `admin@crew.net` | `admin123` |

---

## 🌐 API Endpoints

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | New account banao |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Current user info |

### Posts
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/posts` | Feed (paginated) |
| POST | `/api/posts` | Post create karo |
| DELETE | `/api/posts/:id` | Post delete karo |
| POST | `/api/posts/:id/like` | Like / Unlike |
| POST | `/api/posts/:id/comment` | Comment karo |
| POST | `/api/posts/:id/save` | Save / Unsave |
| POST | `/api/posts/:id/share` | Share count |
| GET | `/api/posts/saved/me` | Saved posts |

### Users
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/users` | All users / search |
| GET | `/api/users/profile/:username` | Profile dekho |
| PUT | `/api/users/profile/update` | Profile update |
| POST | `/api/users/:id/follow` | Follow / Unfollow |
| GET | `/api/users/notifications/me` | Notifications |

### Admin
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/admin/stats` | Dashboard stats |
| GET | `/api/admin/users` | All users |
| PUT | `/api/admin/users/:id` | User edit karo |
| PUT | `/api/admin/users/:id/block` | Block / Unblock |
| DELETE | `/api/admin/users/:id` | User delete |
| GET | `/api/admin/posts` | All posts |
| PUT | `/api/admin/posts/:id` | Post edit karo |
| PUT | `/api/admin/posts/:id/remove` | Post remove |
| PUT | `/api/admin/posts/:id/restore` | Post restore |
| DELETE | `/api/admin/posts/:id` | Post delete |

---

## 🗄️ Database Schema

```sql
users         — id, name, username, email, password, bio, avatar, role, is_blocked
posts         — id, user_id, caption, media_url, media_type, shares, is_removed
likes         — id, user_id, post_id
comments      — id, user_id, post_id, text
saves         — id, user_id, post_id
followers     — id, follower_id, following_id
notifications — id, to_user_id, from_user_id, type, post_id, text, is_read
```

---

## 👨‍💻 Developer

**Muhammad Ahmad**
- GitHub: https://github.com/Ahmadamjad977
- University: The Superior University, Lahore

---

## 📌 GitHub Repository Name
`CodeAlpha_CrewNet`

---

*Built with ❤️ for CodeAlpha Full Stack Development Internship*