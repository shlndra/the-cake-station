const express = require('express');
const cookieSession = require('cookie-session');
const compression = require('compression');
const helmet = require('helmet');
const path = require('path');
const fs = require('fs');

const database = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

// ─── Ensure Required Directories ───────────────────────────────────────────────

const uploadDir = process.env.VERCEL
  ? path.join('/tmp', 'the-cake-station-uploads')
  : path.join(__dirname, 'uploads');

const dirs = process.env.VERCEL
  ? [path.join('/tmp', 'the-cake-station-data'), uploadDir]
  : ['data', 'uploads', 'public', 'views'].map((d) => path.join(__dirname, d));

for (const dirPath of dirs) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

// ─── Middleware ─────────────────────────────────────────────────────────────────

// Compression
app.use(compression());

// Security headers (relaxed CSP for inline styles/scripts in an EJS app)
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
  })
);

// View engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Body parsers
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static files
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(uploadDir));

// Trust Vercel / reverse-proxy headers for HTTPS cookies
app.set('trust proxy', 1);

// Sessions (stateless signed cookie so auth & cart persist across Vercel serverless instances)
app.use(
  cookieSession({
    name: 'tcs_session',
    keys: [process.env.SESSION_SECRET || 'thecakestation-secret-key-2024'],
    maxAge: 24 * 60 * 60 * 1000, // 24 hours
    httpOnly: true,
    sameSite: 'lax',
  })
);

// Make session cart & user info available to all views
app.use((req, res, next) => {
  const sess = req.session || {};
  res.locals.cart = sess.cart || [];
  res.locals.cartCount = (sess.cart || []).reduce((sum, item) => sum + item.quantity, 0);
  res.locals.isAdmin = !!sess.adminId;
  next();
});

// ─── Routes ────────────────────────────────────────────────────────────────────

const pageRoutes = require('./routes/pages');
const apiRoutes = require('./routes/api');
const adminRoutes = require('./routes/admin');

app.use('/', pageRoutes);
app.use('/api', apiRoutes);
app.use('/admin', adminRoutes);

// ─── 404 Handler ───────────────────────────────────────────────────────────────

app.use((req, res) => {
  res.status(404).render('error', {
    title: 'Page Not Found — The Cake Station',
    message: 'The page you are looking for does not exist.',
    statusCode: 404,
  });
});

// ─── Error Handler ─────────────────────────────────────────────────────────────

app.use((err, req, res, _next) => {
  console.error('Server error:', err.stack || err.message || err);
  res.status(500).render('error', {
    title: 'Server Error — The Cake Station',
    message: 'Something went wrong on our end. Please try again later.',
    statusCode: 500,
  });
});

// ─── Initialize Database & Start Server ────────────────────────────────────────

database.initialize();

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`\n🎂 The Cake Station is running at http://localhost:${PORT}\n`);
  });
}

module.exports = app;
