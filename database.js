const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const path = require('path');
const fs = require('fs');

// Ensure data directory exists (use /tmp on Vercel serverless)
const dataDir = process.env.VERCEL
  ? path.join('/tmp', 'the-cake-station-data')
  : path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new Database(path.join(dataDir, 'bakery.db'));

// Enable WAL mode for better concurrency
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// ─── Table Creation ────────────────────────────────────────────────────────────

function createTables() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT,
      price REAL NOT NULL,
      flavours TEXT DEFAULT '[]',
      weights TEXT DEFAULT '[]',
      image TEXT,
      featured BOOLEAN DEFAULT 0,
      available BOOLEAN DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number TEXT UNIQUE NOT NULL,
      customer_name TEXT NOT NULL,
      customer_email TEXT,
      customer_phone TEXT NOT NULL,
      delivery_address TEXT,
      delivery_date TEXT,
      items TEXT NOT NULL,
      subtotal REAL NOT NULL,
      delivery_fee REAL DEFAULT 0,
      total REAL NOT NULL,
      payment_method TEXT DEFAULT 'cod',
      status TEXT DEFAULT 'pending',
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS custom_orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number TEXT UNIQUE NOT NULL,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      cake_flavour TEXT,
      cake_weight TEXT,
      cake_design TEXT,
      cake_message TEXT,
      delivery_date TEXT,
      delivery_address TEXT,
      reference_image TEXT,
      instructions TEXT,
      status TEXT DEFAULT 'pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_name TEXT NOT NULL,
      rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 5),
      review_text TEXT,
      product_id INTEGER,
      approved BOOLEAN DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS admin_users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS gallery_images (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      image TEXT NOT NULL,
      category TEXT,
      caption TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);
}

// ─── Seed Data ─────────────────────────────────────────────────────────────────

function seed() {
  const existingAdmin = db.prepare('SELECT id FROM admin_users LIMIT 1').get();
  if (existingAdmin) return; // Already seeded

  console.log('🌱 Seeding database with sample data...');

  // --- Default admin user ---
  const hashedPassword = bcrypt.hashSync('cakestation2024', 10);
  db.prepare('INSERT INTO admin_users (username, password) VALUES (?, ?)').run('admin', hashedPassword);

  // --- Flavours & weights shared across products ---
  const allFlavours = JSON.stringify(['Vanilla', 'Chocolate', 'Butterscotch', 'Red Velvet', 'Black Forest', 'Pineapple', 'Strawberry', 'Mango']);
  const allWeights = JSON.stringify(['0.5 kg', '1 kg', '1.5 kg', '2 kg', '3 kg']);
  const cakeFlavours = JSON.stringify(['Vanilla', 'Chocolate', 'Butterscotch', 'Red Velvet', 'Black Forest', 'Pineapple', 'Strawberry']);
  const fruitFlavours = JSON.stringify(['Pineapple', 'Strawberry', 'Mango', 'Mixed Fruit']);
  const chocoFlavours = JSON.stringify(['Chocolate', 'Dark Chocolate', 'Chocolate Truffle', 'Ferrero']);
  const basicWeights = JSON.stringify(['0.5 kg', '1 kg', '1.5 kg', '2 kg']);

  // --- Sample products (8 categories, 3+ per category) ---
  const insertProduct = db.prepare(`
    INSERT INTO products (name, category, description, price, flavours, weights, image, featured, available)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
  `);

  const products = [
    // ── Birthday Cakes ──
    ['Unicorn Rainbow Birthday Cake', 'birthday', 'Handcrafted pastel birthday cake topped with a fondant unicorn, rainbow arch, and colourful stars.', 349, cakeFlavours, allWeights, '/images/cakes/unicorn-rainbow-birthday.jpg', 1],
    ['Woodland Fox 1st Birthday Cake', 'birthday', 'Adorable sky-blue theme cake with a sculpted fondant fox, clouds, stars, and golden lettering.', 369, cakeFlavours, allWeights, '/images/cakes/fox-first-birthday.jpg', 1],
    ['Chocolate Oreo Drip Cake', 'birthday', 'Rich chocolate cream cake finished with glossy dark chocolate drip, chocolate rosettes, and golden Oreo cookies.', 349, chocoFlavours, allWeights, '/images/cakes/chocolate-oreo-drip.jpg', 1],

    // ── Wedding Cakes ──
    ['Royal Pistachio & Rose Two-Tier', 'wedding', 'Two-tier cream cake garnished with crushed pistachios, dried rose petals, and edible gold leaf.', 399, cakeFlavours, allWeights, '/images/cakes/rasmalai-pistachio-tier.jpg', 1],
    ['Fresh Fruit & Almond Two-Tier', 'wedding', 'Two-tier whipped cream celebration cake layered with fresh seasonal fruits and toasted almond flakes.', 399, fruitFlavours, allWeights, '/images/cakes/fresh-fruit-tier.jpg', 0],
    ['White Rosette Celebration Cake', 'wedding', 'Classic white buttercream rosette cake finished with celebratory detailing for weddings and milestones.', 389, cakeFlavours, allWeights, '/images/cakes/congratulation-rosette.jpg', 0],

    // ── Anniversary Cakes ──
    ['Red Velvet Berry Romance', 'anniversary', 'Velvety red velvet sponge layered with whipped cream cheese frosting, red crumbs, and chocolate curls.', 359, JSON.stringify(['Red Velvet', 'Vanilla']), allWeights, '/images/cakes/red-velvet-berries.jpg', 1],
    ['Red Velvet Cream Classic', 'anniversary', 'Soft red velvet cake topped with piped cream swirls, silver pearls, and handcrafted chocolate garnishes.', 349, JSON.stringify(['Red Velvet', 'Strawberry']), allWeights, '/images/cakes/red-velvet-celebration.jpg', 0],
    ['Strawberry Swirl Anniversary Cake', 'anniversary', 'Smooth vanilla cream cake finished with glossy strawberry glaze, chocolate marbling, and a fresh berry.', 329, fruitFlavours, allWeights, '/images/cakes/strawberry-swirl.jpg', 0],

    // ── Chocolate Cakes ──
    ['Dark Chocolate Truffle Shavings', 'chocolate', 'Indulgent chocolate sponge coated in rich dark chocolate shavings, nuts, and geometric chocolate shards.', 349, chocoFlavours, allWeights, '/images/cakes/chocolate-truffle-shavings.jpg', 1],
    ['Chocolate Butterscotch Drip', 'chocolate', 'Creamy cake crowned with dark chocolate drip, crunchy butterscotch pearls, and a chocolate butterfly.', 339, chocoFlavours, allWeights, '/images/cakes/chocolate-butterscotch-drip.jpg', 1],
    ['Chocolate Oreo Crunch Cake', 'chocolate', 'Signature Oreo-infused chocolate cake with whipped chocolate frosting and dark ganache drips.', 349, chocoFlavours, allWeights, '/images/cakes/chocolate-oreo-drip.jpg', 0],

    // ── Designer Cakes ──
    ['Pastel Butterfly Drip Cake', 'designer', 'Elegant pastel green & lavender drip cakes adorned with piped cream swirls, silver pearls, and golden butterflies.', 399, cakeFlavours, allWeights, '/images/cakes/butterfly-pastel-drip.jpg', 1],
    ['Rosette Milestone Cake', 'designer', 'Hand-piped ivory buttercream rosettes with custom fondant toppers for graduations and special achievements.', 379, cakeFlavours, allWeights, '/images/cakes/congratulation-rosette.jpg', 0],
    ['Pistachio Rose Designer Tier', 'designer', 'Artisanal two-tier designer cake finished with saffron-kissed cream, pistachios, and rose petals.', 399, cakeFlavours, allWeights, '/images/cakes/rasmalai-pistachio-tier.jpg', 0],

    // ── Photo Cakes ──
    ['Festive Edible Photo Cake', 'photo', 'Customisable celebration cake featuring an edible photo print centrepiece and piped cream borders.', 349, cakeFlavours, allWeights, '/images/cakes/christmas-santa-theme.jpg', 1],
    ['Red Velvet Photo Celebration', 'photo', 'Red velvet sponge cake ready for your personalised edible photo print and cream border.', 359, JSON.stringify(['Red Velvet', 'Vanilla']), allWeights, '/images/cakes/red-velvet-berries.jpg', 0],
    ['Strawberry Glaze Photo Cake', 'photo', 'Fresh strawberry cream cake customisable with your favourite photo print on edible sugar sheet.', 329, fruitFlavours, allWeights, '/images/cakes/strawberry-swirl.jpg', 0],

    // ── Theme Cakes ──
    ['Doraemon Cartoon Theme Cake', 'theme', 'Vibrant blue & white cream-piped Doraemon theme cake, a favourite for kids birthdays.', 369, cakeFlavours, allWeights, '/images/cakes/doraemon-theme.jpg', 1],
    ['Christmas Santa Theme Cake', 'theme', 'Festive holiday theme cake decorated with piped Christmas trees, reindeer motifs, and a Santa centrepiece.', 349, cakeFlavours, allWeights, '/images/cakes/christmas-santa-theme.jpg', 0],
    ['Unicorn Rainbow Theme Cake', 'theme', 'Magical unicorn & rainbow theme cake customised with name and age.', 379, cakeFlavours, allWeights, '/images/cakes/unicorn-rainbow-birthday.jpg', 0],

    // ── Cupcakes and Pastries ──
    ['Chocolate Butterscotch Pastry Box', 'cupcakes-pastries', 'Freshly baked chocolate & butterscotch cream pastries with rich ganache finish.', 229, chocoFlavours, JSON.stringify(['Pack of 2', 'Pack of 4', 'Pack of 6']), '/images/cakes/chocolate-butterscotch-drip.jpg', 0],
    ['Strawberry Swirl Pastry Box', 'cupcakes-pastries', 'Light vanilla sponge pastries layered with strawberry glaze and whipped cream.', 209, fruitFlavours, JSON.stringify(['Pack of 2', 'Pack of 4', 'Pack of 6']), '/images/cakes/strawberry-swirl.jpg', 0],
    ['Red Velvet Cream Pastry Box', 'cupcakes-pastries', 'Classic red velvet pastry slices topped with smooth cream frosting and red velvet crumbs.', 239, JSON.stringify(['Red Velvet', 'Vanilla']), JSON.stringify(['Pack of 2', 'Pack of 4', 'Pack of 6']), '/images/cakes/red-velvet-celebration.jpg', 0],
  ];

  const insertMany = db.transaction((items) => {
    for (const p of items) {
      insertProduct.run(...p);
    }
  });
  insertMany(products);

  // --- Note on Reviews ---
  // No fabricated testimonials are seeded. Verified customer reviews can be
  // submitted via the Reviews page and approved by the owner in Admin Dashboard.

  // --- Real Shop Gallery Images ---
  const insertGallery = db.prepare(`
    INSERT INTO gallery_images (image, category, caption) VALUES (?, ?, ?)
  `);
  const galleryItems = [
    ['/images/cakes/unicorn-rainbow-birthday.jpg', 'birthday', 'Custom Unicorn & Rainbow 4th Birthday Cake'],
    ['/images/cakes/fox-first-birthday.jpg', 'birthday', 'Woodland Fox 1st Birthday Theme Cake'],
    ['/images/cakes/butterfly-pastel-drip.jpg', 'designer', 'Pastel Green & Lavender Butterfly Drip Cakes'],
    ['/images/cakes/rasmalai-pistachio-tier.jpg', 'wedding', 'Two-Tier Pistachio, Rose Petal & Gold Leaf Cake'],
    ['/images/cakes/fresh-fruit-tier.jpg', 'wedding', 'Two-Tier Fresh Fruit & Almond Celebration Cake'],
    ['/images/cakes/chocolate-oreo-drip.jpg', 'customized', 'Chocolate Oreo Drip Cake — The Cake Station'],
    ['/images/cakes/doraemon-theme.jpg', 'customized', 'Doraemon Cartoon Theme Birthday Cake'],
    ['/images/cakes/chocolate-truffle-shavings.jpg', 'celebration', 'Dark Chocolate Truffle & Nut Crunch Cake'],
    ['/images/cakes/red-velvet-berries.jpg', 'celebration', 'Red Velvet Cream & Chocolate Garnish Cake'],
    ['/images/cakes/chocolate-butterscotch-drip.jpg', 'designer', 'Chocolate Drip & Butterscotch Crunch Cake'],
    ['/images/cakes/strawberry-swirl.jpg', 'celebration', 'Strawberry Glaze Swirl Cake — The Cake Station'],
    ['/images/cakes/congratulation-rosette.jpg', 'designer', 'White Buttercream Rosette Congratulation Cake'],
  ];
  for (const g of galleryItems) {
    insertGallery.run(...g);
  }

  console.log('✅ Database seeded successfully.');
}

// ─── Helper Functions ──────────────────────────────────────────────────────────

// Products
function getProducts(filters = {}) {
  let query = 'SELECT * FROM products WHERE available = 1';
  const params = [];

  if (filters.category) {
    query += ' AND category = ?';
    params.push(filters.category);
  }
  if (filters.featured) {
    query += ' AND featured = 1';
  }
  if (filters.search) {
    query += ' AND (name LIKE ? OR description LIKE ?)';
    params.push(`%${filters.search}%`, `%${filters.search}%`);
  }

  query += ' ORDER BY created_at DESC';

  if (filters.limit) {
    query += ' LIMIT ?';
    params.push(filters.limit);
  }

  return db.prepare(query).all(...params);
}

function getAllProducts() {
  return db.prepare('SELECT * FROM products ORDER BY created_at DESC').all();
}

function getProductById(id) {
  return db.prepare('SELECT * FROM products WHERE id = ?').get(id);
}

function getProductsByCategory(category) {
  return db.prepare('SELECT * FROM products WHERE category = ? AND available = 1 ORDER BY created_at DESC').all(category);
}

function createProduct(data) {
  const stmt = db.prepare(`
    INSERT INTO products (name, category, description, price, flavours, weights, image, featured, available)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const result = stmt.run(
    data.name, data.category, data.description || '', data.price,
    data.flavours || '[]', data.weights || '[]', data.image || '',
    data.featured ? 1 : 0, data.available !== false ? 1 : 0
  );
  return result.lastInsertRowid;
}

function updateProduct(id, data) {
  const fields = [];
  const params = [];
  for (const [key, value] of Object.entries(data)) {
    if (key === 'id') continue;
    fields.push(`${key} = ?`);
    params.push(value);
  }
  if (fields.length === 0) return false;
  params.push(id);
  db.prepare(`UPDATE products SET ${fields.join(', ')} WHERE id = ?`).run(...params);
  return true;
}

function deleteProduct(id) {
  return db.prepare('DELETE FROM products WHERE id = ?').run(id);
}

// Categories
function getCategories() {
  return db.prepare('SELECT DISTINCT category FROM products WHERE available = 1 ORDER BY category').all().map(r => r.category);
}

// Orders
function createOrder(data) {
  const orderNumber = 'TCS-' + String(Math.floor(1000 + Math.random() * 9000));
  const stmt = db.prepare(`
    INSERT INTO orders (order_number, customer_name, customer_email, customer_phone, delivery_address, delivery_date, items, subtotal, delivery_fee, total, payment_method, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  stmt.run(
    orderNumber, data.customer_name, data.customer_email || '', data.customer_phone,
    data.delivery_address || '', data.delivery_date || '', JSON.stringify(data.items),
    data.subtotal, data.delivery_fee || 0, data.total, data.payment_method || 'cod', data.notes || ''
  );
  return orderNumber;
}

function getOrders(filters = {}) {
  let query = 'SELECT * FROM orders';
  const params = [];
  const clauses = [];

  if (filters.status) {
    clauses.push('status = ?');
    params.push(filters.status);
  }
  if (filters.order_number) {
    clauses.push('order_number = ?');
    params.push(filters.order_number);
  }
  if (clauses.length) {
    query += ' WHERE ' + clauses.join(' AND ');
  }
  query += ' ORDER BY created_at DESC';
  return db.prepare(query).all(...params);
}

function getOrderByNumber(orderNumber) {
  return db.prepare('SELECT * FROM orders WHERE order_number = ?').get(orderNumber);
}

function updateOrderStatus(id, status) {
  return db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, id);
}

// Custom Orders
function createCustomOrder(data) {
  const orderNumber = 'TCS-C' + String(Math.floor(1000 + Math.random() * 9000));
  const stmt = db.prepare(`
    INSERT INTO custom_orders (order_number, customer_name, customer_phone, cake_flavour, cake_weight, cake_design, cake_message, delivery_date, delivery_address, reference_image, instructions)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  stmt.run(
    orderNumber, data.customer_name, data.customer_phone,
    data.cake_flavour || '', data.cake_weight || '', data.cake_design || '',
    data.cake_message || '', data.delivery_date || '', data.delivery_address || '',
    data.reference_image || '', data.instructions || ''
  );
  return orderNumber;
}

function getCustomOrders(filters = {}) {
  let query = 'SELECT * FROM custom_orders';
  const params = [];
  if (filters.status) {
    query += ' WHERE status = ?';
    params.push(filters.status);
  }
  query += ' ORDER BY created_at DESC';
  return db.prepare(query).all(...params);
}

function updateCustomOrderStatus(id, status) {
  return db.prepare('UPDATE custom_orders SET status = ? WHERE id = ?').run(status, id);
}

// Reviews
function getReviews(filters = {}) {
  let query = 'SELECT * FROM reviews';
  const params = [];
  const clauses = [];

  if (filters.approved !== undefined) {
    clauses.push('approved = ?');
    params.push(filters.approved ? 1 : 0);
  }
  if (filters.product_id) {
    clauses.push('product_id = ?');
    params.push(filters.product_id);
  }
  if (clauses.length) {
    query += ' WHERE ' + clauses.join(' AND ');
  }
  query += ' ORDER BY created_at DESC';
  return db.prepare(query).all(...params);
}

function getAllReviews() {
  return db.prepare('SELECT * FROM reviews ORDER BY created_at DESC').all();
}

function createReview(data) {
  const stmt = db.prepare(`
    INSERT INTO reviews (customer_name, rating, review_text, product_id) VALUES (?, ?, ?, ?)
  `);
  return stmt.run(data.customer_name, data.rating, data.review_text || '', data.product_id || null);
}

function approveReview(id, approved) {
  return db.prepare('UPDATE reviews SET approved = ? WHERE id = ?').run(approved ? 1 : 0, id);
}

function deleteReview(id) {
  return db.prepare('DELETE FROM reviews WHERE id = ?').run(id);
}

// Gallery
function getGalleryImages(category) {
  if (category) {
    return db.prepare('SELECT * FROM gallery_images WHERE category = ? ORDER BY created_at DESC').all(category);
  }
  return db.prepare('SELECT * FROM gallery_images ORDER BY created_at DESC').all();
}

function addGalleryImage(data) {
  const stmt = db.prepare('INSERT INTO gallery_images (image, category, caption) VALUES (?, ?, ?)');
  return stmt.run(data.image, data.category || '', data.caption || '');
}

function deleteGalleryImage(id) {
  return db.prepare('DELETE FROM gallery_images WHERE id = ?').run(id);
}

// Admin
function getAdminByUsername(username) {
  return db.prepare('SELECT * FROM admin_users WHERE username = ?').get(username);
}

// Dashboard stats
function getDashboardStats() {
  const totalProducts = db.prepare('SELECT COUNT(*) as count FROM products').get().count;
  const totalOrders = db.prepare('SELECT COUNT(*) as count FROM orders').get().count;
  const pendingOrders = db.prepare("SELECT COUNT(*) as count FROM orders WHERE status = 'pending'").get().count;
  const totalCustomOrders = db.prepare('SELECT COUNT(*) as count FROM custom_orders').get().count;
  const pendingCustomOrders = db.prepare("SELECT COUNT(*) as count FROM custom_orders WHERE status = 'pending'").get().count;
  const totalRevenue = db.prepare('SELECT COALESCE(SUM(total), 0) as total FROM orders').get().total;
  const pendingReviews = db.prepare('SELECT COUNT(*) as count FROM reviews WHERE approved = 0').get().count;
  const totalReviews = db.prepare('SELECT COUNT(*) as count FROM reviews').get().count;
  const recentOrders = db.prepare('SELECT * FROM orders ORDER BY created_at DESC LIMIT 5').all();

  return {
    totalProducts,
    totalOrders,
    pendingOrders,
    totalCustomOrders,
    pendingCustomOrders,
    totalRevenue,
    pendingReviews,
    totalReviews,
    recentOrders,
  };
}

// ─── Initialize ────────────────────────────────────────────────────────────────

function initialize() {
  createTables();
  seed();
}

// ─── Exports ───────────────────────────────────────────────────────────────────

module.exports = {
  db,
  initialize,
  // Products
  getProducts,
  getAllProducts,
  getProductById,
  getProductsByCategory,
  createProduct,
  updateProduct,
  deleteProduct,
  getCategories,
  // Orders
  createOrder,
  getOrders,
  getOrderByNumber,
  updateOrderStatus,
  // Custom Orders
  createCustomOrder,
  getCustomOrders,
  updateCustomOrderStatus,
  // Reviews
  getReviews,
  getAllReviews,
  createReview,
  approveReview,
  deleteReview,
  // Gallery
  getGalleryImages,
  addGalleryImage,
  deleteGalleryImage,
  // Admin
  getAdminByUsername,
  getDashboardStats,
};
