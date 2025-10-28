const jwt = require('jsonwebtoken');
const User = require('../models/User');
require('dotenv')
// Generate JWT Token
const generateToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_SECRET_TOKEN, {
    expiresIn: '7d'
  });
};

// Register User
exports.register = async (req, res) => {
  try {
    const { username, password } = req.body;

    // Check if user exists
    const existingUser = await User.findOne({
        username 
    });

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User already exists with this '
      });
    }

    // Create user (password will be hashed by pre-save hook)
    const user = await User.create({
      username,
      password
    });

    // Generate token
    const token = generateToken(user._id);

    // Store user info in session
    req.session.user = {
      id: user._id.toString(),
      username: user.username,
    };

    // Ensure session is saved
    await new Promise((resolve, reject) => {
      req.session.save((err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      user: {
        id: user._id,
        username: user.username,
      },
      token
    });

  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        message: messages.join(', ')
      });
    }

    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      return res.status(400).json({
        success: false,
        message: 'User already exists with this '
      });
    }

    res.status(500).json({
      success: false,
      message: 'Server error during registration'
    });
  }
};

// Login User
exports.login = async (req, res) => {
  try {
    const { username, password } = req.body;

    // Find user
    const user = await User.findOne({ username})
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Verify password
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Generate token
    const token = generateToken(user._id);

    // Store user info in session
    req.session.user = {
      id: user._id.toString(),
      username: user.username,
     
    };

    // Ensure session is saved
    await new Promise((resolve, reject) => {
      req.session.save((err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    res.json({
      success: true,
      message: 'Login successful',
      user: {
        id: user._id,
        username: user.username,
       
      },
      token
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error during login'
    });
  }
};

// Get Current User
exports.getMe = async (req, res) => {
  try {
    // Check session first
    if (req.session.user) {
      return res.json({
        success: true,
        user: req.session.user,
        fromSession: true
      });
    }

    // Fallback to JWT
    const user = await User.findById(req.userId).select('-password');
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      user: {
        id: user._id,
        username: user.username,
      
      },
      fromSession: false
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// Logout User
exports.logout = (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({
        success: false,
        message: 'Logout failed'
      });
    }

    res.clearCookie('connect.sid');
    res.json({
      success: true,
      message: 'Logout successful'
    });
  });
};

// Check username availability
exports.checkUsername = async (req, res) => {
  try {
    const { username } = req.query;

    if (!username) {
      return res.status(400).json({
        success: false,
        message: 'Username is required'
      });
    }

    const usernameRegex = /^[a-zA-Z][a-zA-Z0-9_-]{2,29}$/;
    if (!usernameRegex.test(username)) {
      return res.status(400).json({
        success: false,
        valid: false,
        message: 'Invalid username format'
      });
    }

    const existingUser = await User.findOne({ username });
    
    res.json({
      success: true,
      available: !existingUser,
      valid: true
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error checking username'
    });
  }
};