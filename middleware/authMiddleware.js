// middleware/auth.js

const requireAuth = (req, res, next) => {
  if (!req.session || !req.session.user) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized: Please login"
    });
  }
  next();
};

const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    try {
      if (!req.session || !req.session.user) {
        return res.status(401).json({
          success: false,
          message: "Unauthorized: Please login"
        });
      }

      const userRole = req.session.user.role;

      if (!allowedRoles.includes(userRole)) {
        return res.status(403).json({
          success: false,
          message: "Forbidden: Access denied"
        });
      }

      next();
    } catch (error) {
      console.error("Auth Middleware Error:", error);
      return res.status(500).json({
        success: false,
        message: "Server error"
      });
    }
  };
};

module.exports = {
  requireAuth,
  requireRole
};
