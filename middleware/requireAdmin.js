function requireAdmin(req, res, next) {
  if (!req.session || req.session.role !== 'admin') {
    return res.status(403).json({ success: false, data: null, error: 'Admin access required' });
  }
  next();
}

module.exports = requireAdmin;