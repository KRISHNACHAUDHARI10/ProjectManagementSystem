const bcrypt = require('bcryptjs');
const path = require('path');
const { body, validationResult } = require('express-validator');
const User = require('../models/user');

// Validation rules for register
exports.validateRegister = [
  body('name')
    .trim()
    .isLength({ min: 3, max: 20 })
    .withMessage('Name must be between 3 and 20 characters.'),
  body('email')
    .trim()
    .matches(/^(?=(?:.*\d){2,})[A-Za-z0-9._%+-]{3,}@gmail\.com$/)
    .withMessage(
      'Email must be at least 3 characters, contain at least 2 numbers, and end with @gmail.com.'
    ),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters.')
    .matches(/^(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z0-9]).{6,}$/)
    .withMessage('Password must include letters, numbers, and symbols.'),
  body('confirmPassword')
    .custom((value, { req }) => value === req.body.password)
    .withMessage('Passwords do not match.'),
  body('role')
    .isIn(['admin', 'member', 'project_manager'])
    .withMessage('Invalid role selected.'),
  body('organization')
    .custom((value, { req }) => {

      if (req.body.role === 'admin') {
        return true;
      }
      if (!value) {
        throw new Error('Organization is required for this role.');
      }
      return true;
    })
    .withMessage('Organization is required for this role.'),

];

// GET /register - show register page
exports.getRegister = (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'views', 'auth', 'register.html'));
};

// POST /register - handle registration
exports.postRegister = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, email, password, role, organization } = req.body;

    // Ensure only one admin in the whole system
    if (role === 'admin') {
      const existingAdmin = await User.findOne({ role: 'admin' });
      if (existingAdmin) {
        return res.status(409).json({
          errors: [{ msg: 'An admin already exists. Only one admin is allowed.', param: 'role' }],
        });
      }
    }

    // If admin, ignore organization
    const orgValue = role === 'admin' ? null : organization || null;

    // Determine approval status
    const status = role === 'admin' ? 'APPROVED' : 'PENDING';

    // Check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res
        .status(409)
        .json({ errors: [{ msg: 'User with this email already exists.', param: 'email' }] });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const user = new User({
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
      role,
      organization: orgValue,
      status,
    });

    await user.save();

    if (role === 'admin') {
      return res.status(201).json({
        message: 'Admin registered successfully. You can now login.',
        redirect: '/login',
      });
    }

    return res.status(201).json({
      message: 'Registration request sent. Please wait for admin approval.',
      pendingApproval: true,
    });
  } catch (err) {
    console.error('Registration error:', err);
    return res.status(500).json({ errors: [{ msg: 'Internal server error.' }] });
  }
};

// GET /login - show login page
exports.getLogin = (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'views', 'auth', 'login.html'));
};

// Validation rules for login
exports.validateLogin = [
  body('email').trim().isEmail().withMessage('Please enter a valid email.'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters.'),
];

// POST /login - handle login with role-based redirects and approval
exports.postLogin = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password } = req.body;

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(401).json({
        errors: [{ msg: 'Invalid email or password.', param: 'email' }],
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({
        errors: [{ msg: 'Invalid email or password.', param: 'password' }],
      });
    }

    // Block login if not approved (except for legacy users without status)
    if (user.role !== 'admin' && user.status && user.status !== 'APPROVED') {
      return res.status(403).json({
        errors: [
          {
            msg: 'Your registration is pending admin approval.',
            param: 'status',
          },
        ],
      });
    }

    // Save minimal user info in session
    req.session.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
    };

    // Admin redirect to dashboard
    if (user.role === 'admin') {
      return res.status(200).json({
        message: 'Login successful. Redirecting to admin dashboard.',
        redirect: '/admin/dashboard',
        user: {
          name: user.name,
          email: user.email,
          role: user.role,
        },
      });
    }

    // Project manager redirect to PM dashboard
    if (user.role === 'project_manager') {
      return res.status(200).json({
        message: 'Login successful. Redirecting to dashboard.',
        redirect: '/project-manager/dashboard',
        user: {
          name: user.name,
          email: user.email,
          role: user.role,
        },
      });
    }

    // Member redirect to member dashboard
    if (user.role === 'member') {
      return res.status(200).json({
        message: 'Login successful. Redirecting to dashboard.',
        redirect: '/member/dashboard',
        user: {
          name: user.name,
          email: user.email,
          role: user.role,
        },
      });
    }

    return res.status(200).json({
      message: 'Login successful.',
      user: {
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ errors: [{ msg: 'Internal server error.' }] });
  }
};

// POST /logout - destroy session
exports.postLogout = (req, res) => {
  if (!req.session) {
    return res.status(200).json({ message: 'Logged out.' });
  }

  req.session.destroy((err) => {
    if (err) {
      console.error('Logout error:', err);
      return res.status(500).json({ message: 'Failed to logout.' });
    }
    res.clearCookie('connect.sid');
    return res.status(200).json({ message: 'Logged out.' });
  });
};

