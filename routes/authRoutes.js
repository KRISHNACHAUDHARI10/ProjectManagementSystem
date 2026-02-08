const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

// Register
router.get('/register', authController.getRegister);
router.post('/register', authController.validateRegister, authController.postRegister);

// Login
router.get('/login', authController.getLogin);
router.post('/login', authController.validateLogin, authController.postLogin);

// Logout
router.post('/logout', authController.postLogout);

module.exports = router;

