const express = require('express');
const router = express.Router();
const db = require('../database');

// Category labels for display
const categoryLabels = {
  birthday: 'Birthday Cakes',
  wedding: 'Wedding Cakes',
  anniversary: 'Anniversary Cakes',
  chocolate: 'Chocolate Cakes',
  designer: 'Designer Cakes',
  photo: 'Photo Cakes',
  theme: 'Theme Cakes',
  'cupcakes-pastries': 'Cupcakes and Pastries',
};

// ─── Homepage ──────────────────────────────────────────────────────────────────
router.get('/', (req, res, next) => {
  try {
    const featuredProducts = db.getProducts({ featured: true, limit: 8 });
    const reviews = db.getReviews({ approved: true });
    const categories = db.getCategories();
    res.render('index', {
      title: 'The Cake Station — Freshly Baked Happiness',
      featuredProducts,
      reviews: reviews.slice(0, 6),
      categories,
      categoryLabels,
    });
  } catch (err) {
    next(err);
  }
});

// ─── All Cakes / Products ──────────────────────────────────────────────────────
router.get('/cakes', (req, res, next) => {
  try {
    const products = db.getProducts();
    const categories = db.getCategories();
    res.render('cakes', {
      title: 'Our Cakes — The Cake Station',
      products,
      categories,
      categoryLabels,
      currentCategory: null,
    });
  } catch (err) {
    next(err);
  }
});

// ─── Category Page ─────────────────────────────────────────────────────────────
router.get('/cakes/:category', (req, res, next) => {
  try {
    const { category } = req.params;
    const products = db.getProductsByCategory(category);
    const categories = db.getCategories();
    const label = categoryLabels[category] || category.charAt(0).toUpperCase() + category.slice(1);
    res.render('category', {
      title: `${label} — The Cake Station`,
      products,
      categories,
      categoryLabels,
      currentCategory: category,
      currentCategoryLabel: label,
    });
  } catch (err) {
    next(err);
  }
});

// ─── Single Product ────────────────────────────────────────────────────────────
router.get('/cake/:id', (req, res, next) => {
  try {
    const product = db.getProductById(parseInt(req.params.id, 10));
    if (!product) {
      return res.status(404).render('error', {
        title: 'Product Not Found — The Cake Station',
        message: 'The product you are looking for does not exist.',
        statusCode: 404,
      });
    }
    // Parse JSON fields for the template
    product.flavoursList = JSON.parse(product.flavours || '[]');
    product.weightsList = JSON.parse(product.weights || '[]');

    const relatedProducts = db.getProductsByCategory(product.category).filter(p => p.id !== product.id).slice(0, 4);
    const reviews = db.getReviews({ approved: true, product_id: product.id });

    res.render('product', {
      title: `${product.name} — The Cake Station`,
      product,
      relatedProducts,
      reviews,
    });
  } catch (err) {
    next(err);
  }
});

// ─── Custom Order ──────────────────────────────────────────────────────────────
router.get('/custom-order', (req, res, next) => {
  try {
    res.render('custom-order', {
      title: 'Custom Order — The Cake Station',
      flavours: ['Vanilla', 'Chocolate', 'Butterscotch', 'Red Velvet', 'Black Forest', 'Pineapple', 'Strawberry', 'Mango'],
      weights: ['0.5 kg', '1 kg', '1.5 kg', '2 kg', '3 kg'],
    });
  } catch (err) {
    next(err);
  }
});

// ─── Cart ──────────────────────────────────────────────────────────────────────
router.get('/cart', (req, res, next) => {
  try {
    const cart = req.session.cart || [];
    res.render('cart', {
      title: 'Your Cart — The Cake Station',
      cart,
    });
  } catch (err) {
    next(err);
  }
});

// ─── Checkout ──────────────────────────────────────────────────────────────────
router.get('/checkout', (req, res, next) => {
  try {
    const cart = req.session.cart || [];
    if (cart.length === 0) {
      return res.redirect('/cart');
    }
    res.render('checkout', {
      title: 'Checkout — The Cake Station',
      cart,
    });
  } catch (err) {
    next(err);
  }
});

// ─── About ─────────────────────────────────────────────────────────────────────
router.get('/about', (req, res, next) => {
  try {
    res.render('about', {
      title: 'About Us — The Cake Station',
    });
  } catch (err) {
    next(err);
  }
});

// ─── Gallery ───────────────────────────────────────────────────────────────────
router.get('/gallery', (req, res, next) => {
  try {
    const images = db.getGalleryImages();
    res.render('gallery', {
      title: 'Gallery — The Cake Station',
      images,
    });
  } catch (err) {
    next(err);
  }
});

// ─── Reviews ───────────────────────────────────────────────────────────────────
router.get('/reviews', (req, res, next) => {
  try {
    const reviews = db.getReviews({ approved: true });
    res.render('reviews', {
      title: 'Customer Reviews — The Cake Station',
      reviews,
    });
  } catch (err) {
    next(err);
  }
});

// ─── Contact ───────────────────────────────────────────────────────────────────
router.get('/contact', (req, res, next) => {
  try {
    res.render('contact', {
      title: 'Contact Us — The Cake Station',
    });
  } catch (err) {
    next(err);
  }
});

// ─── Order Confirmation ────────────────────────────────────────────────────────
router.get('/order-confirmation/:orderNumber', (req, res, next) => {
  try {
    const order = db.getOrderByNumber(req.params.orderNumber);
    if (!order) {
      return res.status(404).render('error', {
        title: 'Order Not Found — The Cake Station',
        message: 'The order you are looking for does not exist.',
        statusCode: 404,
      });
    }
    order.itemsList = JSON.parse(order.items || '[]');
    res.render('order-confirmation', {
      title: `Order ${order.order_number} — The Cake Station`,
      order,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
