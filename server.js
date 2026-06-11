require('dotenv').config();
const express    = require('express');
const nodemailer = require('nodemailer');
const cors       = require('cors');
const helmet     = require('helmet');
const morgan     = require('morgan');
const path       = require('path');
const rateLimit  = require('express-rate-limit');
const { body, validationResult } = require('express-validator');

const app  = express();
const PORT = process.env.PORT || 3000;

// ─── HARDCODED OWNER (guaranteed delivery even if .env is wrong) ─────────────
const OWNER = {
  name:  process.env.OWNER_NAME  || 'Chris Paul',
  email: process.env.OWNER_EMAIL || 'cpaul7856@gmail.com',   // ← YOUR EMAIL
  phone: process.env.OWNER_PHONE || '+254795910510',
};

// ─── MIDDLEWARE ───────────────────────────────────────────────────────────────
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc:   ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc:    ["'self'", "https://fonts.gstatic.com"],
      scriptSrc:  ["'self'", "'unsafe-inline'"],
      imgSrc:     ["'self'", "data:", "https:"],
      connectSrc: ["'self'"],
    },
  },
}));
app.use(cors({ origin: process.env.NODE_ENV === 'production' ? false : '*' }));
app.use(morgan('combined'));
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// ─── RATE LIMITING ────────────────────────────────────────────────────────────
const globalLimiter = rateLimit({ windowMs: 15*60*1000, max: 100 });
const contactLimiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15*60*1000,
  max:      parseInt(process.env.RATE_LIMIT_MAX)        || 10,
  message:  { success: false, message: 'Too many requests. Please wait a few minutes.' },
});
app.use(globalLimiter);

// ─── EMAIL TRANSPORTER ────────────────────────────────────────────────────────
const transporter = nodemailer.createTransport({
  host:   'smtp.gmail.com',
  port:   587,
  secure: false,   // TLS via STARTTLS
  auth: {
    user: process.env.SMTP_USER || OWNER.email,
    pass: process.env.SMTP_PASS,              // Gmail App Password
  },
  tls: { rejectUnauthorized: false },
});

transporter.verify((err) => {
  if (err) {
    console.error('');
    console.error('  ❌  EMAIL NOT CONNECTED');
    console.error('  ────────────────────────────────────────');
    console.error('  Error:', err.message);
    console.error('  Fix: Open .env and set SMTP_PASS to your Gmail App Password');
    console.error('  Guide: https://myaccount.google.com/apppasswords');
    console.error('');
  } else {
    console.log(`  ✅  Email connected — enquiries → ${OWNER.email}`);
  }
});

// ─── HTML: EMAIL TO CHRIS (OWNER NOTIFICATION) ───────────────────────────────
function buildOwnerEmail({ name, business, email, phone, service, message }) {
  const timestamp = new Date().toLocaleString('en-KE', {
    timeZone: 'Africa/Nairobi', dateStyle: 'full', timeStyle: 'short'
  });
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>
  *{margin:0;padding:0;box-sizing:border-box}
  body{font-family:'Segoe UI',Arial,sans-serif;background:#f0ebe0;padding:20px}
  .wrap{max-width:620px;margin:0 auto;background:#0a0a0a;border-radius:16px;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,.3)}
  .header{background:linear-gradient(135deg,#1a3d2b 0%,#2d6a4f 100%);padding:2rem;text-align:center}
  .logo{font-size:2rem;font-weight:800;color:#f5f2ec;letter-spacing:-.03em}
  .logo span{color:#c8a96e}
  .alert-badge{display:inline-block;background:rgba(200,169,110,.2);border:1px solid rgba(200,169,110,.5);color:#c8a96e;font-size:.75rem;font-weight:700;letter-spacing:.1em;text-transform:uppercase;padding:.35rem 1rem;border-radius:100px;margin-top:.75rem}
  .body{padding:2rem}
  .headline{font-size:1.3rem;font-weight:700;color:#f5f2ec;margin-bottom:.4rem}
  .sub{font-size:.85rem;color:rgba(245,242,236,.4);margin-bottom:2rem}
  .field{margin-bottom:1.1rem}
  .label{font-size:.68rem;font-weight:700;text-transform:uppercase;letter-spacing:.1em;color:#c8a96e;margin-bottom:.35rem}
  .value{background:rgba(255,255,255,.06);border:1px solid rgba(200,169,110,.15);border-radius:9px;padding:.75rem 1rem;color:#f5f2ec;font-size:.92rem;word-break:break-word}
  .value a{color:#c8a96e;text-decoration:none}
  .msg-box{background:rgba(255,255,255,.05);border-left:3px solid #c8a96e;border-radius:0 9px 9px 0;padding:1rem 1.25rem;color:rgba(245,242,236,.85);font-size:.92rem;line-height:1.75;white-space:pre-wrap;word-break:break-word}
  .actions{margin-top:2rem;display:flex;gap:.75rem;flex-wrap:wrap}
  .btn{display:inline-block;padding:.8rem 1.75rem;border-radius:100px;font-weight:700;font-size:.875rem;text-decoration:none}
  .btn-gold{background:#c8a96e;color:#0a0a0a}
  .btn-ghost{background:transparent;border:1px solid rgba(200,169,110,.4);color:#c8a96e}
  .divider{height:1px;background:rgba(200,169,110,.1);margin:1.75rem 0}
  .footer{padding:1.25rem 2rem;text-align:center;background:rgba(255,255,255,.02);border-top:1px solid rgba(200,169,110,.1)}
  .footer p{font-size:.75rem;color:rgba(245,242,236,.25);line-height:1.8}
  .footer a{color:rgba(200,169,110,.7);text-decoration:none}
</style>
</head>
<body>
<div class="wrap">
  <div class="header">
    <div class="logo">Zuri<span>.</span>Digital</div>
    <div class="alert-badge">🔔 New Client Enquiry</div>
  </div>
  <div class="body">
    <div class="headline">You have a new enquiry, Chris!</div>
    <div class="sub">Received ${timestamp} (EAT)</div>

    <div class="field">
      <div class="label">Full Name</div>
      <div class="value">${name}</div>
    </div>

    ${business ? `<div class="field">
      <div class="label">Business Name</div>
      <div class="value">${business}</div>
    </div>` : ''}

    <div class="field">
      <div class="label">Email Address</div>
      <div class="value"><a href="mailto:${email}">${email}</a></div>
    </div>

    ${phone ? `<div class="field">
      <div class="label">Phone / WhatsApp</div>
      <div class="value"><a href="https://wa.me/${phone.replace(/\D/g,'')}">${phone}</a></div>
    </div>` : ''}

    ${service ? `<div class="field">
      <div class="label">Service Interested In</div>
      <div class="value">${service}</div>
    </div>` : ''}

    <div class="field">
      <div class="label">Their Message</div>
      <div class="msg-box">${message}</div>
    </div>

    <div class="divider"></div>
    <div class="actions">
      <a href="mailto:${email}?subject=Re: Your Zuri Digital Enquiry&body=Hi ${encodeURIComponent(name)},%0A%0AThanks for reaching out to Zuri Digital!" class="btn btn-gold">Reply via Email →</a>
      ${phone ? `<a href="https://wa.me/${phone.replace(/\D/g,'')}?text=Hi ${encodeURIComponent(name)}, this is Chris from Zuri Digital!" class="btn btn-ghost">WhatsApp →</a>` : ''}
    </div>
  </div>
  <div class="footer">
    <p>This notification was sent to <a href="mailto:${OWNER.email}">${OWNER.email}</a><br>
    Zuri Digital · Westlands, Nairobi · <a href="tel:${OWNER.phone}">${OWNER.phone}</a></p>
  </div>
</div>
</body>
</html>`;
}

// ─── HTML: AUTO-REPLY TO CLIENT ───────────────────────────────────────────────
function buildClientEmail({ name, service }) {
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>
  *{margin:0;padding:0;box-sizing:border-box}
  body{font-family:'Segoe UI',Arial,sans-serif;background:#f0ebe0;padding:20px}
  .wrap{max-width:620px;margin:0 auto;background:#0a0a0a;border-radius:16px;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,.3)}
  .header{background:linear-gradient(135deg,#1a3d2b 0%,#2d6a4f 100%);padding:2.5rem 2rem;text-align:center}
  .logo{font-size:2rem;font-weight:800;color:#f5f2ec;letter-spacing:-.03em}
  .logo span{color:#c8a96e}
  .tagline{font-size:.85rem;color:rgba(245,242,236,.5);margin-top:.4rem}
  .body{padding:2.5rem 2rem}
  .hi{font-size:1.5rem;font-weight:700;color:#f5f2ec;margin-bottom:1rem}
  .hi em{color:#c8a96e;font-style:normal}
  p{color:rgba(245,242,236,.7);line-height:1.8;font-size:.93rem;margin-bottom:1rem}
  .confirm-box{background:rgba(200,169,110,.1);border:1px solid rgba(200,169,110,.3);border-radius:12px;padding:1.25rem 1.5rem;margin:1.5rem 0}
  .confirm-box p{margin:0;color:rgba(245,242,236,.9)}
  .steps{margin:1.5rem 0;display:flex;flex-direction:column;gap:1rem}
  .step{display:flex;gap:.875rem;align-items:flex-start}
  .num{min-width:30px;height:30px;background:#c8a96e;color:#0a0a0a;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:.8rem;flex-shrink:0;margin-top:2px}
  .step-body strong{display:block;color:#f5f2ec;font-size:.9rem;margin-bottom:.2rem}
  .step-body span{color:rgba(245,242,236,.6);font-size:.875rem;line-height:1.6}
  .contact-row{background:rgba(255,255,255,.04);border:1px solid rgba(200,169,110,.12);border-radius:10px;padding:1rem 1.25rem;margin:1.5rem 0;display:flex;flex-direction:column;gap:.5rem}
  .contact-row a{color:#c8a96e;text-decoration:none;font-size:.9rem}
  .cta-wrap{text-align:center;margin-top:2rem}
  .cta{background:#c8a96e;color:#0a0a0a;text-decoration:none;display:inline-block;padding:.9rem 2.25rem;border-radius:100px;font-weight:700;font-size:.9rem}
  .divider{height:1px;background:rgba(200,169,110,.1);margin:2rem 0}
  .sign{color:rgba(245,242,236,.8);font-size:.9rem}
  .sign strong{color:#f5f2ec}
  .footer{padding:1.25rem 2rem;text-align:center;background:rgba(255,255,255,.02);border-top:1px solid rgba(200,169,110,.1)}
  .footer p{font-size:.75rem;color:rgba(245,242,236,.25);line-height:1.8}
  .footer a{color:rgba(200,169,110,.7);text-decoration:none}
</style>
</head>
<body>
<div class="wrap">
  <div class="header">
    <div class="logo">Zuri<span>.</span>Digital</div>
    <div class="tagline">Nairobi's SME Digital Agency</div>
  </div>
  <div class="body">
    <div class="hi">Hi <em>${name}</em> 👋 — we got your message!</div>
    <p>Thank you for reaching out to Zuri Digital. We're excited to learn about your business and explore how we can help you grow online.</p>

    <div class="confirm-box">
      <p>✅ Your enquiry${service ? ` about <strong style="color:#c8a96e">${service}</strong>` : ''} has been received. <strong style="color:#c8a96e">We reply within 24 hours</strong> — usually much sooner.</p>
    </div>

    <p>Here's exactly what happens next:</p>
    <div class="steps">
      <div class="step">
        <div class="num">1</div>
        <div class="step-body">
          <strong>We review your message</strong>
          <span>Chris personally reads every enquiry and checks your current online presence before responding.</span>
        </div>
      </div>
      <div class="step">
        <div class="num">2</div>
        <div class="step-body">
          <strong>You get a personalised reply</strong>
          <span>Not a template — a real assessment of your situation with concrete suggestions.</span>
        </div>
      </div>
      <div class="step">
        <div class="num">3</div>
        <div class="step-body">
          <strong>Free 30-minute discovery call</strong>
          <span>We map out your goals and build a digital plan that actually fits your budget.</span>
        </div>
      </div>
    </div>

    <p>Need to reach us directly right now?</p>
    <div class="contact-row">
      <a href="https://wa.me/254795910510">💬 WhatsApp: +254 795 910 510</a>
      <a href="mailto:cpaul7856@gmail.com">✉️ cpaul7856@gmail.com</a>
    </div>

    <div class="cta-wrap">
      <a href="https://wa.me/254795910510?text=Hi Chris, I just submitted the Zuri Digital contact form. My name is ${encodeURIComponent(name)}." class="cta">Chat with Chris on WhatsApp →</a>
    </div>

    <div class="divider"></div>
    <p class="sign">
      Warm regards,<br>
      <strong>Chris Paul</strong><br>
      Founder, Zuri Digital<br>
      <a href="tel:+254795910510" style="color:#c8a96e">+254 795 910 510</a> · <a href="mailto:cpaul7856@gmail.com" style="color:#c8a96e">cpaul7856@gmail.com</a>
    </p>
  </div>
  <div class="footer">
    <p>You're receiving this because you submitted a form at Zuri Digital.<br>
    Zuri Digital · Westlands, Nairobi, Kenya<br>
    <a href="mailto:cpaul7856@gmail.com">cpaul7856@gmail.com</a></p>
  </div>
</div>
</body>
</html>`;
}

// ─── STATIC FILES (serves index.html) ────────────────────────────────────────
app.use(express.static(path.join(__dirname, 'public'), { maxAge: '1d', etag: true }));

// ─── ROUTES ───────────────────────────────────────────────────────────────────

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    owner: OWNER.name,
    deliveryEmail: OWNER.email,
    time: new Date().toLocaleString('en-KE', { timeZone: 'Africa/Nairobi' }),
  });
});

// ── CONTACT FORM ─────────────────────────────────────────────────────────────
app.post('/api/contact',
  contactLimiter,
  [
    body('name').trim().notEmpty().withMessage('Please enter your name.').isLength({ max: 100 }),
    body('email').trim().isEmail().withMessage('Please enter a valid email address.').normalizeEmail(),
    body('message').trim().notEmpty().withMessage('Please write a message.').isLength({ min: 10, max: 2000 }).withMessage('Message must be at least 10 characters.'),
    body('phone').optional().trim().isLength({ max: 20 }),
    body('business').optional().trim().isLength({ max: 100 }),
    body('service').optional().trim().isLength({ max: 100 }),
  ],
  async (req, res) => {
    // Input validation
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ success: false, message: errors.array()[0].msg });
    }

    const { name, email, phone = '', business = '', service = '', message } = req.body;

    // ── Email 1: Notification to Chris ──────────────────────────────────────
    const toOwner = {
      from:    `"Zuri Digital Website" <${process.env.SMTP_USER || OWNER.email}>`,
      to:      OWNER.email,                       // ← ALWAYS cpaul7856@gmail.com
      replyTo: email,                             // Replying opens client's email
      subject: `🔔 New Enquiry — ${name}${business ? ' · ' + business : ''}`,
      html:    buildOwnerEmail({ name, business, email, phone, service, message }),
      text:    [
        `NEW ENQUIRY — Zuri Digital`,
        `──────────────────────────`,
        `Name:     ${name}`,
        `Email:    ${email}`,
        `Phone:    ${phone || 'Not provided'}`,
        `Business: ${business || 'Not provided'}`,
        `Service:  ${service || 'Not specified'}`,
        ``,
        `Message:`,
        message,
        `──────────────────────────`,
        `Reply to: ${email}`,
      ].join('\n'),
    };

    // ── Email 2: Auto-reply to the person who submitted ─────────────────────
    const toClient = {
      from:    `"Chris Paul — Zuri Digital" <${process.env.SMTP_USER || OWNER.email}>`,
      to:      email,
      subject: `We got your message, ${name}! You'll hear from us soon.`,
      html:    buildClientEmail({ name, service }),
      text:    [
        `Hi ${name},`,
        ``,
        `Thank you for contacting Zuri Digital!`,
        `We've received your message and Chris will reply within 24 hours.`,
        ``,
        `In the meantime, feel free to WhatsApp us:`,
        `+254 795 910 510`,
        ``,
        `Warm regards,`,
        `Chris Paul`,
        `Zuri Digital`,
        `cpaul7856@gmail.com`,
        `+254 795 910 510`,
      ].join('\n'),
    };

    try {
      // Send both simultaneously
      const [ownerResult, clientResult] = await Promise.all([
        transporter.sendMail(toOwner),
        transporter.sendMail(toClient),
      ]);

      console.log(`✅ [CONTACT] Owner notified: ${ownerResult.messageId}`);
      console.log(`✅ [CONTACT] Client replied: ${clientResult.messageId}`);

      return res.json({
        success: true,
        message: `Perfect, ${name}! Your message is on its way. Check your inbox — we've also sent you a confirmation at ${email}.`,
      });

    } catch (err) {
      console.error(`❌ [CONTACT] Email failed for ${name} <${email}>:`, err.message);

      // Inform user gracefully — enquiry is logged in server output
      return res.status(500).json({
        success: false,
        message: `Something went wrong sending your email. Please contact Chris directly at cpaul7856@gmail.com or WhatsApp +254 795 910 510.`,
      });
    }
  }
);

// ── TEST ENDPOINT — send a test email to yourself ─────────────────────────────
// Visit: http://localhost:3000/api/test-email
app.get('/api/test-email', async (req, res) => {
  try {
    const result = await transporter.sendMail({
      from:    `"Zuri Digital Test" <${process.env.SMTP_USER || OWNER.email}>`,
      to:      OWNER.email,
      subject: '✅ Test Email — Zuri Digital is connected!',
      html:    `<div style="font-family:Arial;padding:2rem;background:#0a0a0a;color:#f5f2ec;border-radius:12px;max-width:500px">
        <h2 style="color:#c8a96e">✅ Email is working!</h2>
        <p>Hi Chris — this confirms your Zuri Digital server is correctly configured to send emails to <strong>${OWNER.email}</strong>.</p>
        <p style="color:rgba(245,242,236,.6);font-size:.875rem">Server time: ${new Date().toLocaleString('en-KE',{timeZone:'Africa/Nairobi'})}</p>
      </div>`,
      text: `Hi Chris — email is working! Sent to ${OWNER.email} at ${new Date().toLocaleString()}`,
    });
    res.json({ success: true, message: `Test email sent to ${OWNER.email}!`, id: result.messageId });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message, hint: 'Check your SMTP_PASS in .env' });
  }
});

// ── NEWSLETTER ────────────────────────────────────────────────────────────────
app.post('/api/newsletter', contactLimiter,
  [body('email').trim().isEmail().withMessage('Valid email required').normalizeEmail()],
  (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(422).json({ success: false, message: errors.array()[0].msg });
    console.log(`📧 [NEWSLETTER] New signup: ${req.body.email}`);
    res.json({ success: true, message: "You're subscribed! Welcome to the Zuri Digital community." });
  }
);

// SPA fallback
app.get('*', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

// Error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err.stack);
  res.status(500).json({ success: false, message: 'Server error. Please try again.' });
});

// ─── START ────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log('');
  console.log('  ╔══════════════════════════════════════════╗');
  console.log('  ║       Zuri Digital — Server Ready        ║');
  console.log('  ╠══════════════════════════════════════════╣');
  console.log(`  ║  🌍  http://localhost:${PORT}               ║`);
  console.log(`  ║  👤  Owner : ${OWNER.name}                  ║`);
  console.log(`  ║  📧  Email : ${OWNER.email}  ║`);
  console.log(`  ║  📱  Phone : ${OWNER.phone}        ║`);
  console.log('  ╠══════════════════════════════════════════╣');
  console.log(`  ║  🧪  Test email → /api/test-email        ║`);
  console.log(`  ║  ❤️  Health   → /api/health              ║`);
  console.log('  ╚══════════════════════════════════════════╝');
  console.log('');
});

module.exports = app;
