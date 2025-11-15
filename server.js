
/**
 * Hazione Technologies - Backend
 * Features:
 * - POST /api/contact  => stores message in MongoDB and sends email via Nodemailer
 * - Admin panel at /admin (login required)
 * - Simple admin auth using ADMIN_USER and ADMIN_PASS from .env (password compared via bcrypt)
 *
 * Required environment variables (see .env.example):
 * - MONGO_URI
 * - SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS
 * - CONTACT_RECEIVER
 * - SESSION_SECRET
 * - ADMIN_USER
 * - ADMIN_PASS
 *
 */

const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const nodemailer = require('nodemailer');
const mongoose = require('mongoose');
const session = require('express-session');
const bcrypt = require('bcrypt');
const path = require('path');
require('dotenv').config();

const Message = require('./models/Message');

const app = express();
app.use(cors());
app.use(bodyParser.json());
app.use(express.static('public'));

// Session setup
app.use(session({
  secret: process.env.SESSION_SECRET || 'change_this_secret',
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false } // set true if using HTTPS behind proxy
}));

// Connect to MongoDB
if (!process.env.MONGO_URI) {
  console.warn("MONGO_URI not set. Messages will NOT be saved to DB.");
} else {
  mongoose.connect(process.env.MONGO_URI, {
    useNewUrlParser: true, useUnifiedTopology: true
  }).then(()=>console.log('Connected to MongoDB'))
    .catch(err=>console.error('MongoDB connection error:', err));
}

// Nodemailer transporter
let transporter = null;
if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT || 587,
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });
} else {
  console.warn("SMTP not configured. Emails will NOT be sent.");
}

// API: Contact form
app.post('/api/contact', async (req, res) => {
  const { name, email, service, message, phone } = req.body || {};
  if (!name || !email || !message) return res.status(400).json({ message: 'Missing required fields.' });

  try {
    // Save to DB if connected
    let saved = null;
    try {
      if (mongoose.connection.readyState === 1) {
        saved = await Message.create({ name, email, service, message, phone });
      }
    } catch (e) {
      console.error('DB save error:', e);
    }

    // Send email if transporter available
    if (transporter) {
      const mail = {
        from: `${process.env.SMTP_USER}`,
        to: process.env.CONTACT_RECEIVER || process.env.SMTP_USER,
        subject: `New Contact — ${name} (${service})`,
        text: `Name: ${name}\nEmail: ${email}\nPhone: ${phone || 'N/A'}\nService: ${service}\n\nMessage:\n${message}`
      };
      await transporter.sendMail(mail);
    }

    res.json({ ok: true, saved: !!saved });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to process contact form' });
  }
});

// Helper: require login
function requireLogin(req, res, next) {
  if (req.session && req.session.admin === true) return next();
  return res.redirect('/admin');
}

// Admin routes: serve admin HTML
app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'admin.html'));
});

// Admin login (POST)
app.post('/admin/login', express.urlencoded({ extended: true }), async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) return res.redirect('/admin?error=missing');

  const ADMIN_USER = process.env.ADMIN_USER || 'admin';
  const ADMIN_PASS = process.env.ADMIN_PASS || 'password';

  // For security, we'll hash the ADMIN_PASS from env on server start and compare using bcrypt.
  // Note: hashing at startup means the hash changes each run — compare with bcrypt.compareSync works because we hash env pass now.
  if (!global.__ADMIN_PASS_HASH) {
    const salt = await bcrypt.genSalt(10);
    global.__ADMIN_PASS_HASH = await bcrypt.hash(ADMIN_PASS, salt);
  }

  if (username === ADMIN_USER) {
    const ok = await bcrypt.compare(password, global.__ADMIN_PASS_HASH);
    if (ok) {
      req.session.admin = true;
      return res.redirect('/admin/messages');
    }
  }
  return res.redirect('/admin?error=invalid');
});

// Admin logout
app.post('/admin/logout', (req, res) => {
  req.session.destroy(()=>res.redirect('/admin'));
});

// Admin messages view (protected)
app.get('/admin/messages', requireLogin, async (req, res) => {
  // Serve a simple admin UI page
  res.sendFile(path.join(__dirname, 'views', 'messages.html'));
});

// API for fetching messages (JSON) — protected
app.get('/api/admin/messages', requireLogin, async (req, res) => {
  try {
    const messages = await Message.find().sort({ createdAt: -1 }).lean();
    res.json({ ok: true, messages });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load messages' });
  }
});

// API to delete a message
app.delete('/api/admin/messages/:id', requireLogin, async (req, res) => {
  try {
    await Message.findByIdAndDelete(req.params.id);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ message: 'Delete failed' });
  }
});

// Serve frontend if present
app.get('/', (req, res) => {
  const indexPath = path.join(__dirname, 'public', 'index.html');
  if (require('fs').existsSync(indexPath)) {
    res.sendFile(indexPath);
  } else {
    res.send('Hazione backend is running. Place frontend files in /public.');
  }
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, ()=>console.log('Server listening on port', PORT));
