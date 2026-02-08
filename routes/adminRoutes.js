const express = require('express');
const path = require('path');
const router = express.Router();
const { requireAdmin } = require('../middleware/authMiddleware');
const adminUserController = require('../controllers/adminUserController');

// Admin dashboard main route - /admin/dashboard
router.get('/dashboard', requireAdmin, (req, res) => {
  // Make sure browser treats this as HTML, not a file download
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.sendFile(path.join(__dirname, '..', 'views', 'admin', 'dashboard.html'));
});

// Admin APIs for approval workflow
router.get('/api/pending-users', requireAdmin, adminUserController.getPendingUsers);
router.get('/api/approved-users', requireAdmin, adminUserController.getApprovedUsers);
router.get('/api/dashboard-stats', requireAdmin, adminUserController.getDashboardStats);
router.post('/api/users/:id/approve', requireAdmin, adminUserController.approveUser);
router.post('/api/users/:id/deny', requireAdmin, adminUserController.denyUser);

// Redirect bare /admin to /admin/dashboard
router.get('/', (req, res) => {
  res.redirect('/admin/dashboard');
});

module.exports = router;

