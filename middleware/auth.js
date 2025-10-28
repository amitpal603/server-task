const jwt = require('jsonwebtoken');
require('dotenv')
exports.authenticateToken = (req, res, next) => {
  // Check session first
  if (req.session.user) {
    req.userId = req.session.user.id;
    return next();
  }

  // Fallback to JWT token
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Access token required'
    });
  }

  jwt.verify(token, process.env.JWT_SECRET_TOKEN, (err, decoded) => {
    if (err) {
      return res.status(403).json({
        success: false,
        message: 'Invalid or expired token'
      });
    }

    req.userId = decoded.userId;
    next();
  });
};

exports.requireAuth = (req, res, next) => {
  if (!req.session.user && !req.userId) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required'
    });
  }
  next();
};