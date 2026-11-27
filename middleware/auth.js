/**
 * Authentication middleware for The Cake Station
 */

/**
 * Require admin login for protected routes.
 * Redirects to /admin/login if not authenticated.
 */
function requireAdmin(req, res, next) {
  if (req.session && req.session.adminId) {
    return next();
  }
  // For AJAX / JSON requests, return 401
  if (req.xhr || (req.headers.accept && req.headers.accept.includes('application/json'))) {
    return res.status(401).json({ success: false, message: 'Authentication required' });
  }
  return res.redirect('/admin/login');
}

/**
 * Require authentication for API routes.
 * Returns 401 JSON response if not authenticated.
 */
function requireApiAuth(req, res, next) {
  if (req.session && req.session.adminId) {
    return next();
  }
  return res.status(401).json({ success: false, message: 'Authentication required' });
}

module.exports = { requireAdmin, requireApiAuth };
