const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('../database');
const { requireAdmin } = require('../middleware/auth');

// ─── Multer Config for Product & Gallery Images ────────────────────────────────

const uploadDir = process.env.VERCEL
  ? path.join('/tmp', 'the-cake-station-uploads')
  : path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, file.fieldname + '-' + uniqueSuffix + ext);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|gif|webp/;
    const extOk = allowed.test(path.extname(file.originalname).toLowerCase());
    const mimeOk = allowed.test(file.mimetype);
    if (extOk && mimeOk) return cb(null, true);
    cb(new Error('Only image files (jpg, png, gif, webp) are allowed.'));
  },
});

// ─── Auth Routes ───────────────────────────────────────────────────────────────

// GET /admin/login
router.get('/login', (req, res) => {
  if (req.session.adminId) return res.redirect('/admin');
  res.render('admin/login', {
    title: 'Admin Login — The Cake Station',
    error: null,
  });
});

// POST /admin/login
router.post('/login', (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.render('admin/login', {
        title: 'Admin Login — The Cake Station',
        error: 'Username and password are required.',
      });
    }

    const admin = db.getAdminByUsername(username);
    if (!admin || !bcrypt.compareSync(password, admin.password)) {
      return res.render('admin/login', {
        title: 'Admin Login — The Cake Station',
        error: 'Invalid username or password.',
      });
    }

    req.session.adminId = admin.id;
    req.session.adminUsername = admin.username;
    res.redirect('/admin');
  } catch (err) {
    console.error('Admin login error:', err);
    res.render('admin/login', {
      title: 'Admin Login — The Cake Station',
      error: 'An error occurred. Please try again.',
    });
  }
});

// GET /admin/logout
router.get('/logout', (req, res) => {
  if (req.session) {
    delete req.session.adminId;
    delete req.session.adminUsername;
    if (!req.session.cart || req.session.cart.length === 0) {
      req.session = null;
    }
  }
  res.redirect('/admin/login');
});

// ─── Dashboard ─────────────────────────────────────────────────────────────────

router.get('/', requireAdmin, (req, res, next) => {
  try {
    const stats = db.getDashboardStats();
    res.render('admin/dashboard', {
      title: 'Admin Dashboard — The Cake Station',
      stats,
      adminUsername: req.session.adminUsername,
    });
  } catch (err) {
    next(err);
  }
});

// ─── Product Management ────────────────────────────────────────────────────────

// GET /admin/products
router.get('/products', requireAdmin, (req, res, next) => {
  try {
    const products = db.getAllProducts();
    res.render('admin/products', {
      title: 'Manage Products — The Cake Station',
      products,
      adminUsername: req.session.adminUsername,
    });
  } catch (err) {
    next(err);
  }
});

// POST /admin/products — add product
router.post('/products', requireAdmin, upload.single('image'), (req, res) => {
  try {
    const { name, category, description, price, flavours, weights, featured } = req.body;

    if (!name || !category || !price) {
      return res.status(400).json({ success: false, message: 'Name, category, and price are required.' });
    }

    const image = req.file ? `/uploads/${req.file.filename}` : '';

    const id = db.createProduct({
      name,
      category,
      description,
      price: parseFloat(price),
      flavours: flavours || '[]',
      weights: weights || '[]',
      image,
      featured: featured === 'true' || featured === '1',
    });

    res.status(201).json({ success: true, id, message: 'Product added successfully.' });
  } catch (err) {
    console.error('POST /admin/products error:', err);
    res.status(500).json({ success: false, message: 'Failed to add product.' });
  }
});

// PUT /admin/products/:id — update product
router.put('/products/:id', requireAdmin, upload.single('image'), (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const existing = db.getProductById(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    const data = {};
    const fields = ['name', 'category', 'description', 'flavours', 'weights'];
    for (const f of fields) {
      if (req.body[f] !== undefined) data[f] = req.body[f];
    }
    if (req.body.price !== undefined) data.price = parseFloat(req.body.price);
    if (req.body.featured !== undefined) data.featured = req.body.featured === 'true' || req.body.featured === '1' ? 1 : 0;
    if (req.body.available !== undefined) data.available = req.body.available === 'true' || req.body.available === '1' ? 1 : 0;
    if (req.file) data.image = `/uploads/${req.file.filename}`;

    db.updateProduct(id, data);
    res.json({ success: true, message: 'Product updated successfully.' });
  } catch (err) {
    console.error('PUT /admin/products/:id error:', err);
    res.status(500).json({ success: false, message: 'Failed to update product.' });
  }
});

// DELETE /admin/products/:id — delete product
router.delete('/products/:id', requireAdmin, (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const existing = db.getProductById(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }
    db.deleteProduct(id);
    res.json({ success: true, message: 'Product deleted successfully.' });
  } catch (err) {
    console.error('DELETE /admin/products/:id error:', err);
    res.status(500).json({ success: false, message: 'Failed to delete product.' });
  }
});

// ─── Order Management ──────────────────────────────────────────────────────────

// GET /admin/orders
router.get('/orders', requireAdmin, (req, res, next) => {
  try {
    const status = req.query.status || null;
    const orders = db.getOrders(status ? { status } : {});
    // Parse items JSON for display
    for (const order of orders) {
      order.itemsList = JSON.parse(order.items || '[]');
    }
    res.render('admin/orders', {
      title: 'Manage Orders — The Cake Station',
      orders,
      currentStatus: status,
      adminUsername: req.session.adminUsername,
    });
  } catch (err) {
    next(err);
  }
});

// PUT /admin/orders/:id/status — update order status
router.put('/orders/:id/status', requireAdmin, (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { status } = req.body;

    const validStatuses = ['pending', 'confirmed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status.' });
    }

    db.updateOrderStatus(id, status);
    res.json({ success: true, message: `Order status updated to "${status}".` });
  } catch (err) {
    console.error('PUT /admin/orders/:id/status error:', err);
    res.status(500).json({ success: false, message: 'Failed to update order status.' });
  }
});

// ─── Custom Order Management ───────────────────────────────────────────────────

// GET /admin/custom-orders
router.get('/custom-orders', requireAdmin, (req, res, next) => {
  try {
    const status = req.query.status || null;
    const customOrders = db.getCustomOrders(status ? { status } : {});
    res.render('admin/custom-orders', {
      title: 'Manage Custom Orders — The Cake Station',
      customOrders,
      currentStatus: status,
      adminUsername: req.session.adminUsername,
    });
  } catch (err) {
    next(err);
  }
});

// PUT /admin/custom-orders/:id/status
router.put('/custom-orders/:id/status', requireAdmin, (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { status } = req.body;

    const validStatuses = ['pending', 'confirmed', 'in_progress', 'ready', 'delivered', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status.' });
    }

    db.updateCustomOrderStatus(id, status);
    res.json({ success: true, message: `Custom order status updated to "${status}".` });
  } catch (err) {
    console.error('PUT /admin/custom-orders/:id/status error:', err);
    res.status(500).json({ success: false, message: 'Failed to update custom order status.' });
  }
});

// ─── Review Management ─────────────────────────────────────────────────────────

// GET /admin/reviews
router.get('/reviews', requireAdmin, (req, res, next) => {
  try {
    const reviews = db.getAllReviews();
    res.render('admin/reviews', {
      title: 'Manage Reviews — The Cake Station',
      reviews,
      adminUsername: req.session.adminUsername,
    });
  } catch (err) {
    next(err);
  }
});

// PUT /admin/reviews/:id/approve — approve or reject review
router.put('/reviews/:id/approve', requireAdmin, (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { approved } = req.body;
    db.approveReview(id, approved);
    res.json({ success: true, message: approved ? 'Review approved.' : 'Review rejected.' });
  } catch (err) {
    console.error('PUT /admin/reviews/:id/approve error:', err);
    res.status(500).json({ success: false, message: 'Failed to update review.' });
  }
});

// DELETE /admin/reviews/:id — delete review
router.delete('/reviews/:id', requireAdmin, (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    db.deleteReview(id);
    res.json({ success: true, message: 'Review deleted.' });
  } catch (err) {
    console.error('DELETE /admin/reviews/:id error:', err);
    res.status(500).json({ success: false, message: 'Failed to delete review.' });
  }
});

// ─── Gallery Management ────────────────────────────────────────────────────────

// GET /admin/gallery
router.get('/gallery', requireAdmin, (req, res, next) => {
  try {
    const images = db.getGalleryImages();
    res.render('admin/gallery', {
      title: 'Manage Gallery — The Cake Station',
      images,
      adminUsername: req.session.adminUsername,
    });
  } catch (err) {
    next(err);
  }
});

// POST /admin/gallery — add gallery image
router.post('/gallery', requireAdmin, upload.single('image'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Image file is required.' });
    }

    const { category, caption } = req.body;
    const image = `/uploads/${req.file.filename}`;

    db.addGalleryImage({ image, category, caption });
    res.status(201).json({ success: true, message: 'Gallery image added.' });
  } catch (err) {
    console.error('POST /admin/gallery error:', err);
    res.status(500).json({ success: false, message: 'Failed to add gallery image.' });
  }
});

// DELETE /admin/gallery/:id — delete gallery image
router.delete('/gallery/:id', requireAdmin, (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    db.deleteGalleryImage(id);
    res.json({ success: true, message: 'Gallery image deleted.' });
  } catch (err) {
    console.error('DELETE /admin/gallery/:id error:', err);
    res.status(500).json({ success: false, message: 'Failed to delete gallery image.' });
  }
});

// ─── Multer Error Handler ──────────────────────────────────────────────────────

router.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ success: false, message: 'File too large. Maximum size is 5 MB.' });
    }
    return res.status(400).json({ success: false, message: err.message });
  }
  if (err) {
    return res.status(400).json({ success: false, message: err.message });
  }
  next();
});

module.exports = router;
