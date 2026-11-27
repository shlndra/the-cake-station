const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('../database');

// ─── Multer Config for Custom Order Reference Images ───────────────────────────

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
    cb(null, 'ref-' + uniqueSuffix + ext);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|gif|webp/;
    const extOk = allowed.test(path.extname(file.originalname).toLowerCase());
    const mimeOk = allowed.test(file.mimetype);
    if (extOk && mimeOk) return cb(null, true);
    cb(new Error('Only image files (jpg, png, gif, webp) are allowed.'));
  },
});

// ─── Products ──────────────────────────────────────────────────────────────────

// GET /api/products — list all (with optional ?category= filter)
router.get('/products', (req, res) => {
  try {
    const filters = {};
    if (req.query.category) filters.category = req.query.category;
    if (req.query.featured) filters.featured = true;
    if (req.query.search) filters.search = req.query.search;
    if (req.query.limit) filters.limit = parseInt(req.query.limit, 10);

    const products = db.getProducts(filters);
    res.json({ success: true, data: products });
  } catch (err) {
    console.error('GET /api/products error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch products' });
  }
});

// GET /api/products/:id — single product
router.get('/products/:id', (req, res) => {
  try {
    const product = db.getProductById(parseInt(req.params.id, 10));
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    product.flavoursList = JSON.parse(product.flavours || '[]');
    product.weightsList = JSON.parse(product.weights || '[]');
    res.json({ success: true, data: product });
  } catch (err) {
    console.error('GET /api/products/:id error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch product' });
  }
});

// ─── Orders ────────────────────────────────────────────────────────────────────

// POST /api/orders — create a new order
router.post('/orders', (req, res) => {
  try {
    const { customer_name, customer_email, customer_phone, delivery_address, delivery_date, items, subtotal, delivery_fee, total, payment_method, notes } = req.body;

    // Validation
    if (!customer_name || !customer_phone || !items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: 'Name, phone, and at least one item are required.' });
    }
    if (!total || total <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid order total.' });
    }

    const orderNumber = db.createOrder({
      customer_name,
      customer_email,
      customer_phone,
      delivery_address,
      delivery_date,
      items,
      subtotal: subtotal || total,
      delivery_fee: delivery_fee || 0,
      total,
      payment_method,
      notes,
    });

    // Clear cart after successful order
    req.session.cart = [];

    res.status(201).json({ success: true, orderNumber, message: 'Order placed successfully!' });
  } catch (err) {
    console.error('POST /api/orders error:', err);
    res.status(500).json({ success: false, message: 'Failed to place order. Please try again.' });
  }
});

// ─── Custom Orders ─────────────────────────────────────────────────────────────

// POST /api/custom-orders — create a custom order (with optional reference image)
router.post('/custom-orders', upload.single('reference_image'), (req, res) => {
  try {
    const { customer_name, customer_phone, cake_flavour, cake_weight, cake_design, cake_message, delivery_date, delivery_address, instructions } = req.body;

    if (!customer_name || !customer_phone) {
      return res.status(400).json({ success: false, message: 'Name and phone are required.' });
    }

    const reference_image = req.file ? `/uploads/${req.file.filename}` : '';

    const orderNumber = db.createCustomOrder({
      customer_name,
      customer_phone,
      cake_flavour,
      cake_weight,
      cake_design,
      cake_message,
      delivery_date,
      delivery_address,
      reference_image,
      instructions,
    });

    res.status(201).json({ success: true, orderNumber, message: 'Custom order submitted successfully!' });
  } catch (err) {
    console.error('POST /api/custom-orders error:', err);
    res.status(500).json({ success: false, message: 'Failed to submit custom order.' });
  }
});

// ─── Reviews ───────────────────────────────────────────────────────────────────

// POST /api/reviews — submit a review (pending approval)
router.post('/reviews', (req, res) => {
  try {
    const { customer_name, rating, review_text, product_id } = req.body;

    if (!customer_name || !rating) {
      return res.status(400).json({ success: false, message: 'Name and rating are required.' });
    }
    if (rating < 1 || rating > 5) {
      return res.status(400).json({ success: false, message: 'Rating must be between 1 and 5.' });
    }

    db.createReview({ customer_name, rating: parseInt(rating, 10), review_text, product_id: product_id || null });

    res.status(201).json({ success: true, message: 'Thank you! Your review has been submitted and will appear after approval.' });
  } catch (err) {
    console.error('POST /api/reviews error:', err);
    res.status(500).json({ success: false, message: 'Failed to submit review.' });
  }
});

// ─── Cart (Session-Based) ──────────────────────────────────────────────────────

// GET /api/cart — get current cart
router.get('/cart', (req, res) => {
  try {
    const cart = req.session.cart || [];
    const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    res.json({ success: true, data: { items: cart, subtotal, itemCount: cart.reduce((s, i) => s + i.quantity, 0) } });
  } catch (err) {
    console.error('GET /api/cart error:', err);
    res.status(500).json({ success: false, message: 'Failed to get cart.' });
  }
});

// POST /api/cart/add — add item to cart
router.post('/cart/add', (req, res) => {
  try {
    const { productId, name, price, quantity, flavour, weight, image } = req.body;

    if (!productId || !name || !price || !quantity) {
      return res.status(400).json({ success: false, message: 'Product ID, name, price, and quantity are required.' });
    }

    if (!req.session.cart) {
      req.session.cart = [];
    }

    // Check if same product with same options already in cart
    const existingIndex = req.session.cart.findIndex(
      (item) => item.productId === productId && item.flavour === (flavour || '') && item.weight === (weight || '')
    );

    if (existingIndex > -1) {
      req.session.cart[existingIndex].quantity += parseInt(quantity, 10);
    } else {
      req.session.cart.push({
        productId,
        name,
        price: parseFloat(price),
        quantity: parseInt(quantity, 10),
        flavour: flavour || '',
        weight: weight || '',
        image: image || '',
      });
    }

    const cartCount = req.session.cart.reduce((sum, item) => sum + item.quantity, 0);
    res.json({ success: true, message: 'Item added to cart!', cartCount });
  } catch (err) {
    console.error('POST /api/cart/add error:', err);
    res.status(500).json({ success: false, message: 'Failed to add item to cart.' });
  }
});

// PUT /api/cart/update — update cart item quantity
router.put('/cart/update', (req, res) => {
  try {
    const { productId, quantity, flavour, weight } = req.body;

    if (!req.session.cart) {
      return res.status(400).json({ success: false, message: 'Cart is empty.' });
    }

    const index = req.session.cart.findIndex(
      (item) => item.productId === productId && item.flavour === (flavour || '') && item.weight === (weight || '')
    );

    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Item not found in cart.' });
    }

    const qty = parseInt(quantity, 10);
    if (qty <= 0) {
      req.session.cart.splice(index, 1);
    } else {
      req.session.cart[index].quantity = qty;
    }

    const cartCount = req.session.cart.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = req.session.cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    res.json({ success: true, message: 'Cart updated.', cartCount, subtotal, cart: req.session.cart });
  } catch (err) {
    console.error('PUT /api/cart/update error:', err);
    res.status(500).json({ success: false, message: 'Failed to update cart.' });
  }
});

// DELETE /api/cart/remove/:productId — remove item from cart
router.delete('/cart/remove/:productId', (req, res) => {
  try {
    if (!req.session.cart) {
      return res.status(400).json({ success: false, message: 'Cart is empty.' });
    }

    const productId = parseInt(req.params.productId, 10) || req.params.productId;
    const flavour = req.query.flavour || '';
    const weight = req.query.weight || '';

    req.session.cart = req.session.cart.filter(
      (item) => !(item.productId === productId && item.flavour === flavour && item.weight === weight)
    );

    const cartCount = req.session.cart.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = req.session.cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    res.json({ success: true, message: 'Item removed from cart.', cartCount, subtotal, cart: req.session.cart });
  } catch (err) {
    console.error('DELETE /api/cart/remove error:', err);
    res.status(500).json({ success: false, message: 'Failed to remove item from cart.' });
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
