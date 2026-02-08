const path = require('path');
const { body, validationResult } = require('express-validator');
const multer = require('multer');
const Organization = require('../models/organization');
const User = require('../models/user');
const { uploadOrganizationLogo } = require('../config/cloudinary');

// Multer in-memory storage for logo file upload
const storage = multer.memoryStorage();
exports.uploadLogoMiddleware = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) {
      return cb(new Error('Only image files are allowed'), false);
    }
    cb(null, true);
  },
}).single('logo');

// Validation rules for create / update
exports.validateOrganization = [
  body('name').trim().isLength({ min: 2 }).withMessage('Name is required.'),
  body('description').optional().trim().isLength({ max: 500 }).withMessage('Description is too long.'),
  body('status')
    .optional()
    .isIn(['ACTIVE', 'INACTIVE'])
    .withMessage('Status must be ACTIVE or INACTIVE.'),
];

// GET /admin/organizations (HTML page)
exports.getOrganizationsPage = (req, res) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.sendFile(path.join(__dirname, '..', 'views', 'admin', 'organizations.html'));
};

// GET /api/organizations - list all organizations (JSON)
exports.getAll = async (req, res) => {
  try {
    const organizations = await Organization.find().sort({ createdAt: -1 });
    res.json(organizations);
  } catch (err) {
    console.error('Error fetching organizations:', err);
    res.status(500).json({ message: 'Failed to fetch organizations.' });
  }
};

// GET /api/organizations/:id - get single organization (JSON)
exports.getById = async (req, res) => {
  try {
    const org = await Organization.findById(req.params.id);
    if (!org) {
      return res.status(404).json({ message: 'Organization not found.' });
    }
    res.json(org);
  } catch (err) {
    console.error('Error fetching organization:', err);
    res.status(500).json({ message: 'Failed to fetch organization.' });
  }
};

// POST /api/organizations - create organization
exports.create = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, description, status } = req.body;

    let logoUrl = null;
    let logoPublicId = null;

    if (req.file && req.file.buffer) {
      try {
        const uploaded = await uploadOrganizationLogo(req.file.buffer, 'organizations/logos');
        logoUrl = uploaded.url;
        logoPublicId = uploaded.public_id;
      } catch (uploadErr) {
        console.error('Error uploading logo to Cloudinary:', uploadErr);
      }
    }

    // Try to attach the single admin as createdBy, if present
    let createdBy = null;
    try {
      const adminUser = await User.findOne({ role: 'admin' });
      if (adminUser) {
        createdBy = adminUser._id;
      }
    } catch (innerErr) {
      console.error('Error finding admin user for createdBy:', innerErr);
    }

    const organization = new Organization({
      name,
      description: description || '',
      status: status || 'ACTIVE',
      logoUrl,
      logoPublicId,
      createdBy,
    });

    await organization.save();

    res.status(201).json({
      message: 'Organization created successfully.',
      organization,
    });
  } catch (err) {
    console.error('Error creating organization:', err);
    res.status(500).json({ message: 'Failed to create organization.' });
  }
};

// PUT /api/organizations/:id - update organization
exports.update = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, description, status } = req.body;

    const updateData = {
      name,
      description: description || '',
      status: status || 'ACTIVE',
    };

    if (req.file && req.file.buffer) {
      try {
        const uploaded = await uploadOrganizationLogo(req.file.buffer, 'organizations/logos');
        updateData.logoUrl = uploaded.url;
        updateData.logoPublicId = uploaded.public_id;
      } catch (uploadErr) {
        console.error('Error uploading new logo to Cloudinary:', uploadErr);
      }
    }  

    const organization = await Organization.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
    });

    if (!organization) {
      return res.status(404).json({ message: 'Organization not found.' });
    }

    res.json({
      message: 'Organization updated successfully.',
      organization,
    });
  } catch (err) {
    console.error('Error updating organization:', err);
    res.status(500).json({ message: 'Failed to update organization.' });
  }
};

// DELETE /api/organizations/:id - delete organization
exports.remove = async (req, res) => {
  try {
  
    const organization = await Organization.findByIdAndDelete(req.params.id);
  
    if (!organization) {
      return res.status(404).json({ message: 'Organization not found.' });
    }
    res.json({ message: 'Organization deleted successfully.' });
  
  }
  
  catch (err) {
  
    console.error('Error deleting organization:', err);
    res.status(500).json({ message: 'Failed to delete organization.' });
  
  }

};

