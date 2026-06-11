# Zuri Digital — Agency Website

**Owner:** Chris Paul  
**Email:** cpaul7856@gmail.com  
**Phone:** +254 795 910 510  

## Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Configure email (Gmail)
Edit `.env` and set your Gmail App Password:
```
SMTP_PASS=your_gmail_app_password_here
```
> **Get an App Password:** Google Account → Security → 2-Step Verification → App Passwords → Generate

### 3. Start the server
```bash
node server.js
```
Visit → http://localhost:3000

---

## API Endpoints

| Method | Route | Description |
|--------|-------|-------------|
| GET | `/api/health` | Server health check |
| POST | `/api/contact` | Contact form — sends email to Chris + auto-reply to client |
| POST | `/api/newsletter` | Newsletter signup |

## Contact Form POST body
```json
{
  "name": "James Mwangi",
  "email": "james@example.com",
  "phone": "+254 700 000 000",
  "business": "Savanna Grill",
  "service": "Website Design",
  "message": "I need a website for my restaurant."
}
```

## Deploy to Production
- **Railway / Render / Fly.io:** Push repo, set environment variables, deploy
- **VPS (Ubuntu):** Use PM2 — `npm install -g pm2 && pm2 start server.js --name zuridigital`
- **Domain:** Point DNS to your server IP, use Nginx as reverse proxy on port 80/443
