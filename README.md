# The Cake Station — Bakery E-Commerce Website

A full-stack bakery storefront and admin management web application built with **Node.js**, **Express**, **EJS**, and **SQLite** (`better-sqlite3`).

---

## Setup & Running

1. **Install dependencies:**
   ```bash
   npm install
   ```
   *(If you upgrade Node.js and encounter a native binding error for `better-sqlite3`, run `npm rebuild better-sqlite3`.)*

2. **Start the server:**
   ```bash
   npm start
   ```
   The app will start on `http://localhost:3000` (or `process.env.PORT`).

3. **Database initialization & seeding:**
   - On first startup, `database.js` automatically creates `data/bakery.db` and seeds it with sample products across **8 categories** (`birthday`, `wedding`, `anniversary`, `chocolate`, `designer`, `photo`, `theme`, `cupcakes-pastries`), sample reviews, gallery entries, and the default admin account.
   - To reset and re-seed the database, delete `data/bakery.db` and restart the server.

---

## Admin Credentials

- **Admin Login URL:** `http://localhost:3000/admin/login`
- **Username:** `admin`
- **Password:** `cakestation2024`

> **Security Note:** Change the default admin password and set a strong `SESSION_SECRET` environment variable before deploying to production.

---

## Features

- **Storefront & Catalog:**
  - Home page with featured cakes, category showcase, and customer testimonials
  - Full cake catalog (`/cakes`) and category-filtered pages (`/cakes/:category`) across 8 categories
  - Product detail pages (`/cake/:id`) with flavour and weight selection
- **Custom Cake Orders (`/custom-order`):**
  - Custom order form supporting flavour, weight, design, cake message, delivery details, and reference image upload (`multer`)
- **Cart & Checkout (`/cart`, `/checkout`):**
  - Session-based shopping cart with add, update quantity, and remove actions
  - Checkout supporting Cash on Delivery (COD) and UPI Payment, followed by an order confirmation page (`/order-confirmation/:orderNumber`)
- **Gallery, Reviews, About & Contact:**
  - Photo gallery (`/gallery`), customer reviews (`/reviews`) with submission and admin approval, `/about`, and `/contact`
- **Admin Dashboard (`/admin`):**
  - Protected routes (`middleware/auth.js`) for managing products, orders, custom orders, review approvals, and gallery images

---

## Folder Structure

```text
Bakery Shop/
├── server.js                  # Express app entry point, middleware, and route mounting
├── database.js                # SQLite schema initialization and sample data seeding
├── package.json               # Project metadata and dependencies
├── middleware/
│   └── auth.js                # Admin session authentication middleware
├── routes/
│   ├── pages.js               # Storefront EJS page routes
│   ├── api.js                 # JSON API routes (products, cart, orders, custom orders, reviews)
│   └── admin.js               # Admin panel routes (CRUD for products, orders, reviews, gallery)
├── views/
│   ├── partials/
│   │   ├── header.ejs         # Shared storefront header & navigation
│   │   └── footer.ejs         # Shared storefront footer & floating WhatsApp button
│   ├── admin/
│   │   ├── partials/
│   │   │   ├── admin-header.ejs
│   │   │   └── admin-footer.ejs
│   │   ├── login.ejs
│   │   ├── dashboard.ejs
│   │   ├── products.ejs
│   │   ├── orders.ejs
│   │   ├── custom-orders.ejs
│   │   ├── reviews.ejs
│   │   └── gallery.ejs
│   ├── index.ejs
│   ├── cakes.ejs
│   ├── category.ejs
│   ├── product.ejs
│   ├── custom-order.ejs
│   ├── cart.ejs
│   ├── checkout.ejs
│   ├── order-confirmation.ejs
│   ├── about.ejs
│   ├── gallery.ejs
│   ├── reviews.ejs
│   ├── contact.ejs
│   └── error.ejs
├── public/
│   ├── css/
│   │   └── style.css          # Main stylesheet
│   ├── js/
│   │   ├── main.js            # Navigation, UI helpers, and cart badge updates
│   │   ├── product.js         # Product page flavour/weight & add-to-cart logic
│   │   ├── cart.js            # Cart quantity updates and item removal
│   │   ├── checkout.js        # Checkout form submission
│   │   ├── custom-order.js    # Custom cake order form submission
│   │   └── reviews.js         # Review submission handling
│   └── images/
│       ├── products/          # Product images
│       └── gallery/           # Gallery images
├── data/                      # Auto-created SQLite database directory (bakery.db)
└── uploads/                   # Auto-created directory for uploaded images
```

---

## Owner Checklist: Placeholder Details to Update

Before going live, review and replace the following placeholder details:

- [ ] **Shop Address:** Update the placeholder address (`Main Market, Wazirabad, India`) in `views/partials/footer.ejs` and `views/contact.ejs`.
- [ ] **Phone & WhatsApp Number:** Replace the placeholder phone/WhatsApp number and `wa.me` link in `views/partials/footer.ejs` and `views/contact.ejs`.
- [ ] **Contact Email:** Replace `hello@thecakestation.in` in `views/partials/footer.ejs` and `views/contact.ejs`.
- [ ] **UPI ID:** Replace `thecakestation@upi` in `views/checkout.ejs` with your actual merchant/personal UPI ID.
- [ ] **Product Photos, Prices & Descriptions:** Replace the seeded sample products in the Admin Panel (`/admin/products`) or in `database.js`, and upload real product photos to `public/images/products/` (and gallery photos to `public/images/gallery/`).
- [ ] **Admin Password & Session Secret:** Update the default admin password (`cakestation2024` in `database.js` / database `admin_users` table) and set a production `SESSION_SECRET` environment variable (used in `server.js`).
