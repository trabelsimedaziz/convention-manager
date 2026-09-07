function requireAuth(req, res, next) {
  if (!req.session || !req.session.userId) {
    return res.status(401).json({ success: false, data: null, error: 'Not authenticated' });
  }
  next();
}

module.exports = requireAuth;