const express = require('express');
const fs = require('fs');
const multer = require('multer');
const path = require('path');
const http = require('http');
const WebSocket = require('ws');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });
const PORT = 3000;

app.use(express.static('public'));
app.use(express.json());

// アップロード設定
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'public/uploads'),
  filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage });

// ===== ユーザー登録 =====
app.post('/register', (req, res) => {
  const users = JSON.parse(fs.readFileSync('users.json', 'utf8'));
  if (users.find(u => u.name === req.body.name)) {
    return res.json({ success: false, msg: '名前が使われています' });
  }
  users.push({ name: req.body.name, blocked: [], points: 0 });
  fs.writeFileSync('users.json', JSON.stringify(users, null, 2));
  res.json({ success: true });
});

// ===== 投稿取得 =====
app.get('/posts', (req, res) => {
  const posts = JSON.parse(fs.readFileSync('posts.json', 'utf8'));
  res.json(posts);
});

// ===== 投稿作成 =====
app.post('/posts', upload.single('file'), (req, res) => {
  const posts = JSON.parse(fs.readFileSync('posts.json', 'utf8'));
  const newPost = {
    id: Date.now(),
    user: req.body.user,
    text: req.body.text,
    file: req.file ? '/uploads/' + req.file.filename : null,
    type: req.body.type, // image / video
    location: req.body.location || null
  };
  posts.unshift(newPost);
  fs.writeFileSync('posts.json', JSON.stringify(posts, null, 2));
  res.json({ success: true });
});

// ===== ブロック機能 =====
app.post('/block', (req, res) => {
  const users = JSON.parse(fs.readFileSync('users.json', 'utf8'));
  const user = users.find(u => u.name === req.body.user);
  if (user && !user.blocked.includes(req.body.target)) {
    user.blocked.push(req.body.target);
  }
  fs.writeFileSync('users.json', JSON.stringify(users, null, 2));
  res.json({ success: true });
});

// ===== DM機能（WebSocket） =====
let clients = {};
wss.on('connection', ws => {
  ws.on('message', msg => {
    const data = JSON.parse(msg);
    if (data.type === 'login') {
      clients[data.user] = ws;
    } else if (data.type === 'dm') {
      if (clients[data.to]) {
        clients[data.to].send(JSON.stringify({ from: data.from, msg: data.msg }));
      }
      const dms = JSON.parse(fs.readFileSync('dms.json', 'utf8'));
      dms.push({ from: data.from, to: data.to, msg: data.msg, time: Date.now() });
      fs.writeFileSync('dms.json', JSON.stringify(dms, null, 2));
    }
  });
});

// ===== ポイント加算 =====
app.post('/points', (req, res) => {
  const users = JSON.parse(fs.readFileSync('users.json', 'utf8'));
  const user = users.find(u => u.name === req.body.user);
  if (user) {
    user.points += Number(req.body.amount);
    fs.writeFileSync('users.json', JSON.stringify(users, null, 2));
  }
  res.json({ success: true, points: user.points });
});

server.listen(PORT, () => console.log(`Noogi SNS running at http://localhost:${PORT}`));
