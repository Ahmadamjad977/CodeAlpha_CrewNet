require('dotenv').config();
const pool   = require('./config/db');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

const USERS = [
  { name:'Ahmed Malik',   username:'ahmed_malik',   email:'ahmed@crew.net',  password:'pass123',  bio:'Full Stack Developer | Coffee Lover ☕' },
  { name:'Sara Khan',     username:'sara_design',   email:'sara@crew.net',   password:'pass123',  bio:'UI/UX Designer 🎨 | Lahore' },
  { name:'Bilal Hassan',  username:'bilal_codes',   email:'bilal@crew.net',  password:'pass123',  bio:'React & Node.js Dev 💻' },
  { name:'Ayesha Noor',   username:'ayesha_writes', email:'ayesha@crew.net', password:'pass123',  bio:'Content Writer ✍️ | Digital Storyteller' },
  { name:'Usman Raza',    username:'usman_photo',   email:'usman@crew.net',  password:'pass123',  bio:'Photographer 📷 | Capturing Moments' },
  { name:'Zara Ali',      username:'zara_travels',  email:'zara@crew.net',   password:'pass123',  bio:'Travel Blogger ✈️ | 20 Countries Visited' },
  { name:'Hamza Sheikh',  username:'hamza_dev',     email:'hamza@crew.net',  password:'pass123',  bio:'Backend Engineer | Python & Django' },
  { name:'Nadia Mirza',   username:'nadia_fit',     email:'nadia@crew.net',  password:'pass123',  bio:'Fitness Coach 💪 | Healthy Lifestyle' },
  { name:'Omar Farooq',   username:'omar_music',    email:'omar@crew.net',   password:'pass123',  bio:'Musician 🎸 | Composer | Music Producer' },
  { name:'Hina Baig',     username:'hina_chef',     email:'hina@crew.net',   password:'pass123',  bio:'Food Blogger 🍜 | Home Chef | Recipes Daily' },
  { name:'CrewNet Admin', username:'admin',         email:'admin@crew.net',  password:'admin123', bio:'Platform Administrator', role:'admin' },
];

const CAPTIONS = [
  'Just shipped a new feature! 🚀','Morning coffee + coding ☕💻','Building REST APIs with Node.js','Lahore tech meetup was 🔥','New side project alert 👀',
  'Clean code is rewritten code 📝','Finally fixed that bug 😅','Weekend hackathon winner 🏆','Open source contribution merged ✅','Grateful for this community 🙏',
  'New UI design for a fintech app 💙','Color theory basics 🎨','Figma shortcut changed my workflow ⚡','Design portfolio updated!','Dark mode vs Light mode?',
  'Typography makes or breaks design.','Client feedback day survived 😅','Minimalism — less is more.','New branding project — loving it!','Motion design exploration 🎬',
  'Auth system done in 2 hours 🔐','React hooks explained 🧵','My dev setup 2024 🖥️','DB optimization — 70% faster','First npm package published 🎉',
  'Debugging at 2am 😵','New portfolio live! Next.js + Tailwind','GraphQL vs REST — honest take','Tech interview prep resources 📚','Built a real-time chat app ⚡',
  'New blog post is live ✍️','5 storytelling techniques','Reading challenge — book 12 done 📖','Client brief to final copy workflow','Sunset from my workspace 🌅',
  'SEO tips that tripled traffic 📈','Morning journaling — 6 months 📔','Freelance income report 💰','New brand collab 🛍️','Words have power.',
  'Golden hour Badshahi Mosque 🕌','Street photography 📷','Sony A7IV review after 6 months','Portrait session done 🎯','Lightroom presets available!',
  'Night photography tips 🌙','Northern Pakistan trip 🏔️','Composition rules workshop','First photo book in the works 😍','Macro photography — tiny world 🔍',
  'Istanbul 3-day guide 🕌✈️','Southeast Asia packing list','Sunset at Santorini 🌅','Budget travel: fly on Tuesdays!','Solo travel changed my life',
  'Hunza Valley hidden gem 🏔️','Travel journaling ✍️','Country 20: Japan 🇯🇵','Best flight apps review','Next stop: Morocco! 🇲🇦',
  'Python generators tip','Django REST Framework guide','First ML model deployed 🤖','Redis reduced API time 85% ⚡','Home office setup 🖥️',
  'Docker + Kubernetes beginner guide','Microservices — when to use','AWS certified! 🎓','PostgreSQL 10 tuning tips','Added dark mode to Python lib!',
  'Morning workout done ✅','High protein meal prep 🍗','Myth: you don\'t need heavy lifting','30-day squat challenge done 🔥','0 to certified coach 🏅',
  'Best pre-workout foods 🍌','Recovery > training. Rest well.','Gym 6-month transformation 📸','Online coaching launching soon!','Mindset is 80% of fitness 🧠',
  'New EP out! 🎶','Studio session vibes 🎹','Music theory basics 🎵','Lahore Music Festival was magical 🎸','Budget home recording setup',
  'Album art collab done!','Pakistani classical + electronic music','Teaching guitar to 10 students 🎸','Best DAWs 2024','Grateful for 10K followers 🙏',
  'Biryani recipe that changes lives 🍚','Desi chai recipe ☕','Pakistani + Italian fusion 🍕🥘','Kitchen tour 🏠','Karahi in 30 minutes!',
  'Sourdough bread attempt 🍞','Zero waste cooking 🥕','Street food of Lahore 🍢','Ramadan special desserts 🌙','Cooking live this Sunday 🍳',
];

async function run() {
  let conn;
  try {
    conn = await pool.getConnection();
    console.log('🔗 Got DB connection');

    // Drop & recreate tables
    await conn.query('SET FOREIGN_KEY_CHECKS = 0');
    await conn.query('DROP TABLE IF EXISTS notifications');
    await conn.query('DROP TABLE IF EXISTS saves');
    await conn.query('DROP TABLE IF EXISTS likes');
    await conn.query('DROP TABLE IF EXISTS comments');
    await conn.query('DROP TABLE IF EXISTS followers');
    await conn.query('DROP TABLE IF EXISTS posts');
    await conn.query('DROP TABLE IF EXISTS users');
    await conn.query('SET FOREIGN_KEY_CHECKS = 1');
    console.log('🗑️  Old tables dropped');

    await conn.query(`CREATE TABLE users (
      id VARCHAR(36) PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      username VARCHAR(50) NOT NULL UNIQUE,
      email VARCHAR(100) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,
      bio TEXT DEFAULT '',
      avatar VARCHAR(255) DEFAULT NULL,
      role ENUM('user','admin') DEFAULT 'user',
      is_blocked TINYINT(1) DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`);

    await conn.query(`CREATE TABLE posts (
      id VARCHAR(36) PRIMARY KEY,
      user_id VARCHAR(36) NOT NULL,
      caption TEXT DEFAULT '',
      media_url VARCHAR(255) DEFAULT NULL,
      media_type ENUM('image','video','text') DEFAULT 'text',
      shares INT DEFAULT 0,
      is_removed TINYINT(1) DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )`);

    await conn.query(`CREATE TABLE likes (
      id VARCHAR(36) PRIMARY KEY,
      user_id VARCHAR(36) NOT NULL,
      post_id VARCHAR(36) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY unique_like (user_id, post_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE
    )`);

    await conn.query(`CREATE TABLE comments (
      id VARCHAR(36) PRIMARY KEY,
      user_id VARCHAR(36) NOT NULL,
      post_id VARCHAR(36) NOT NULL,
      text TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE
    )`);

    await conn.query(`CREATE TABLE saves (
      id VARCHAR(36) PRIMARY KEY,
      user_id VARCHAR(36) NOT NULL,
      post_id VARCHAR(36) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY unique_save (user_id, post_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE
    )`);

    await conn.query(`CREATE TABLE followers (
      id VARCHAR(36) PRIMARY KEY,
      follower_id VARCHAR(36) NOT NULL,
      following_id VARCHAR(36) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY unique_follow (follower_id, following_id),
      FOREIGN KEY (follower_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (following_id) REFERENCES users(id) ON DELETE CASCADE
    )`);

    await conn.query(`CREATE TABLE notifications (
      id VARCHAR(36) PRIMARY KEY,
      to_user_id VARCHAR(36) NOT NULL,
      from_user_id VARCHAR(36) NOT NULL,
      type ENUM('like','comment','follow') NOT NULL,
      post_id VARCHAR(36) DEFAULT NULL,
      text TEXT DEFAULT '',
      is_read TINYINT(1) DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (to_user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (from_user_id) REFERENCES users(id) ON DELETE CASCADE
    )`);

    console.log('✅ Tables created');

    // Insert users
    const userIds = [];
    for (const u of USERS) {
      const id = uuidv4();
      const hashed = await bcrypt.hash(u.password, 10);
      await conn.query(
        'INSERT INTO users (id,name,username,email,password,bio,role) VALUES (?,?,?,?,?,?,?)',
        [id, u.name, u.username, u.email, hashed, u.bio, u.role || 'user']
      );
      userIds.push({ id, ...u });
      console.log(`👤 ${u.username}`);
    }

    const normal = userIds.filter(u => u.role !== 'admin');

    // Followers
    for (let i = 0; i < normal.length; i++) {
      for (let j = 1; j <= 3; j++) {
        const idx = (i + j) % normal.length;
        await conn.query(
          'INSERT IGNORE INTO followers (id,follower_id,following_id) VALUES (?,?,?)',
          [uuidv4(), normal[i].id, normal[idx].id]
        );
      }
    }
    console.log('✅ Followers added');

    // Posts
    const commentTexts = ['Great post! 🔥','Love this!','Amazing work 👏','So inspiring!','This is gold 💯'];
    let postCount = 0;
    for (let u = 0; u < 10; u++) {
      for (let p = 0; p < 10; p++) {
        const postId = uuidv4();
        const seed = (u * 10 + p + 1);
        await conn.query(
          'INSERT INTO posts (id,user_id,caption,media_url,media_type,shares) VALUES (?,?,?,?,?,?)',
          [postId, normal[u].id, CAPTIONS[u * 10 + p], `https://picsum.photos/seed/${seed}/600/500`, 'image', Math.floor(Math.random()*12)]
        );

        const likerCount = Math.floor(Math.random() * 4) + 2;
        const likers = normal.filter((_,idx) => idx !== u).slice(0, likerCount);
        for (const liker of likers) {
          await conn.query(
            'INSERT IGNORE INTO likes (id,user_id,post_id) VALUES (?,?,?)',
            [uuidv4(), liker.id, postId]
          );
        }
        if (likers.length > 0) {
          await conn.query(
            'INSERT INTO comments (id,user_id,post_id,text) VALUES (?,?,?,?)',
            [uuidv4(), likers[0].id, postId, commentTexts[Math.floor(Math.random()*5)]]
          );
        }
        postCount++;
      }
    }

    console.log(`✅ ${postCount} posts created`);
    console.log('\n🌱 Seed complete!');
    console.log('   User:  ahmed@crew.net  / pass123');
    console.log('   Admin: admin@crew.net  / admin123\n');

  } catch (err) {
    console.error('❌ Error:', err.message);
  } finally {
    if (conn) conn.release();
    process.exit(0);
  }
}

run();