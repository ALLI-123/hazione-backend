# Hazione Technologies - Backend

This repository contains a Node.js + Express backend for Hazione Technologies.

Features:
- Contact form endpoint: POST /api/contact
  - Saves messages to MongoDB (if MONGO_URI is configured)
  - Sends email notifications via Nodemailer (if SMTP settings are configured)
- Simple admin dashboard
  - /admin -> login page
  - /admin/messages -> view/delete messages (requires login)
- Simple admin authentication using ADMIN_USER and ADMIN_PASS environment variables.

## Quick start (locally)

1. Copy `.env.example` to `.env` and fill values.
2. Install dependencies:
   ```
   npm install
   ```
3. Run:
   ```
   npm run dev
   ```
   or
   ```
   npm start
   ```

## Deploy to Render

1. Create a new Web Service on Render.
2. Connect your GitHub repo.
3. Build command: `npm install`
4. Start command: `node server.js`
5. Add environment variables in the Render dashboard (MONGO_URI, SMTP_*, CONTACT_RECEIVER, SESSION_SECRET, ADMIN_USER, ADMIN_PASS).

## Notes
- For Gmail SMTP support, use an App Password (with 2FA enabled) or use a transactional email service like SendGrid.
- Admin password is read from the environment and hashed at runtime for comparison. Keep your SESSION_SECRET and ADMIN_PASS secure.