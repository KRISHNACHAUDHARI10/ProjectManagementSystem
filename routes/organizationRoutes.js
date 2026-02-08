const express = require('express');
const router = express.Router();
const organizationController = require('../controllers/organizationController');
const { requireAdmin } = require('../middleware/authMiddleware');

// HTML page for organizations under admin
router.get('/admin/organization', requireAdmin, organizationController.getOrganizationsPage);
// Also support old path if used anywhere
router.get('/admin/organizations', requireAdmin, organizationController.getOrganizationsPage);

// JSON API for organizations
router.get('/api/organizations', organizationController.getAll);
router.get('/api/organizations/:id', organizationController.getById);
router.post(
  '/api/organizations',
  organizationController.uploadLogoMiddleware,
  organizationController.validateOrganization,
  organizationController.create
);
router.put(
  '/api/organizations/:id',
  organizationController.uploadLogoMiddleware,
  organizationController.validateOrganization,
  organizationController.update
);
router.delete('/api/organizations/:id', organizationController.remove);

module.exports = router;

