exports.initializeSession = (req, res, next) => {
  // Ensure session user is available
  if (req.session.user) {
    req.userId = req.session.user.id;
  }
  next();
};

exports.checkSession = (req, res, next) => {
  if (!req.session.user) {
    return res.status(401).json({
      success: false,
      message: 'Session expired. Please log in again.'
    });
  }
  next();
};