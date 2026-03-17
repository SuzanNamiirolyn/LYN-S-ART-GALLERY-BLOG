const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { auth } = require('../middleware/auth');
const { body, validationResult } = require('express-validator');
const bcrypt = require('bcryptjs');

// Get user profile
router.get('/', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) {
      return res.status(404).render('error', { message: 'User not found' });
    }

    res.render('profile', {
      user,
      title: 'My Profile'
    });
  } catch (error) {
    res.status(500).render('error', { message: 'Server error' });
  }
});

// Update user profile
router.post('/', [
  auth,
  body('name').trim().isLength({ min: 1, max: 50 }),
  body('email').isEmail(),
  body('phone').optional().isMobilePhone()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const user = await User.findById(req.user.id).select('-password');
      return res.render('profile', {
        user,
        error: 'Please check your input',
        errors: errors.array()
      });
    }

    const { name, email, phone } = req.body;

    // Check if email is already taken
    if (email !== req.user.email) {
      const existingUser = await User.findOne({ email });
      if (existingUser) {
        const user = await User.findById(req.user.id).select('-password');
        return res.render('profile', {
          user,
          error: 'Email is already in use'
        });
      }
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user.id,
      { name, email, phone },
      { new: true }
    ).select('-password');

    res.render('profile', {
      user: updatedUser,
      success: 'Profile updated successfully'
    });
  } catch (error) {
    const user = await User.findById(req.user.id).select('-password');
    res.render('profile', {
      user,
      error: 'Failed to update profile'
    });
  }
});

// Update shipping address
router.post('/address', auth, async (req, res) => {
  try {
    const { street, city, state, zipCode, country } = req.body;

    const updatedUser = await User.findByIdAndUpdate(
      req.user.id,
      {
        shippingAddress: { street, city, state, zipCode, country }
      },
      { new: true }
    ).select('-password');

    res.render('profile', {
      user: updatedUser,
      success: 'Shipping address updated successfully'
    });
  } catch (error) {
    const user = await User.findById(req.user.id).select('-password');
    res.render('profile', {
      user,
      error: 'Failed to update address'
    });
  }
});

// Change password
router.post('/password', [
  auth,
  body('currentPassword').exists(),
  body('newPassword').isLength({ min: 6 }),
  body('confirmPassword').custom((value, { req }) => {
    if (value !== req.body.newPassword) {
      throw new Error('Password confirmation does not match');
    }
    return true;
  })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const user = await User.findById(req.user.id).select('-password');
      return res.render('profile', {
        user,
        error: 'Please check your input'
      });
    }

    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.render('profile', {
        user: null,
        error: 'User not found'
      });
    }

    // Check current password
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.render('profile', {
        user: user.toObject(),
        error: 'Current password is incorrect'
      });
    }

    // Hash new password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    await User.findByIdAndUpdate(req.user.id, { password: hashedPassword });

    res.render('profile', {
      user: user.toObject(),
      success: 'Password changed successfully'
    });
  } catch (error) {
    const user = await User.findById(req.user.id).select('-password');
    res.render('profile', {
      user,
      error: 'Failed to change password'
    });
  }
});

// Delete account
router.post('/delete', auth, async (req, res) => {
  try {
    const { confirmDelete } = req.body;

    if (confirmDelete !== 'DELETE') {
      const user = await User.findById(req.user.id).select('-password');
      return res.render('profile', {
        user,
        error: 'Please type "DELETE" to confirm'
      });
    }

    await User.findByIdAndDelete(req.user.id);

    res.redirect('/auth/logout');
  } catch (error) {
    const user = await User.findById(req.user.id).select('-password');
    res.render('profile', {
      user,
      error: 'Failed to delete account'
    });
  }
});

module.exports = router;