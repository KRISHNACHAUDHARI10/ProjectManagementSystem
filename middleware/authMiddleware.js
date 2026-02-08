exports.requireAdmin = (req, res, next) => {
  if (!req.session || !req.session.user || req.session.user.role !== 'admin') {
    return res.redirect('/login');
  }
  next();
};


exports.requireProjectManager = (req, res, next) => {
  if (!req.session || !req.session.user || req.session.user.role !== 'project_manager') {
    return res.redirect('/login');
  }
  next();
};

exports.requireMember = (req, res, next) => {
  if (!req.session || !req.session.user || req.session.user.role !== 'member') {
    return res.redirect('/login');
  }
  next();
};
