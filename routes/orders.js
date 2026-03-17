const express = require('express');
const { body, validationResult } = require('express-validator');
const Order = require('../models/Order');
const Product = require('../models/Product');
const { auth, adminAuth } = require('../middleware/auth');
const emailService = require('../services/emailService');

const router = express.Router();

// @route   POST /api/orders
// @desc    Create a new order
// @access  Private (or allow guest orders)
router.post('/', [
  body('items').isArray({ min: 1 }).withMessage('At least one item is required'),
  body('items.*.product').isMongoId().withMessage('Valid product ID is required'),
  body('items.*.quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
  body('shippingAddress').isObject().withMessage('Shipping address is required'),
  body('shippingAddress.name').trim().notEmpty().withMessage('Shipping name is required'),
  body('shippingAddress.street').trim().notEmpty().withMessage('Shipping street is required'),
  body('shippingAddress.city').trim().notEmpty().withMessage('Shipping city is required'),
  body('shippingAddress.state').trim().notEmpty().withMessage('Shipping state is required'),
  body('shippingAddress.zipCode').trim().notEmpty().withMessage('Shipping ZIP code is required'),
  body('billingAddress').optional().isObject(),
  body('shipping.method').isIn(['standard', 'express', 'pickup']).withMessage('Invalid shipping method'),
  body('payment.method').isIn(['stripe', 'paypal', 'bank-transfer', 'cod']).withMessage('Invalid payment method')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const {
      items,
      shippingAddress,
      billingAddress,
      shipping,
      payment,
      notes
    } = req.body;

    // Validate and get product details
    const orderItems = [];
    let subtotal = 0;

    for (const item of items) {
      const product = await Product.findById(item.product);

      if (!product || product.status !== 'active') {
        return res.status(400).json({
          success: false,
          message: `Product ${item.product} not found or unavailable`
        });
      }

      if (product.inventory.trackInventory && product.inventory.quantity < item.quantity) {
        return res.status(400).json({
          success: false,
          message: `Insufficient inventory for ${product.title}`
        });
      }

      orderItems.push({
        product: product._id,
        quantity: item.quantity,
        price: product.price,
        title: product.title,
        image: product.primaryImage?.url
      });

      subtotal += product.price * item.quantity;
    }

    // Calculate shipping cost
    let shippingCost = 0;
    switch (shipping.method) {
      case 'standard':
        shippingCost = 8.99;
        break;
      case 'express':
        shippingCost = 15.99;
        break;
      case 'pickup':
        shippingCost = 0;
        break;
    }

    // Calculate tax (simplified - you may want to implement proper tax calculation)
    const tax = 0; // For now, no tax calculation

    const total = subtotal + shippingCost + tax;

    // Create order
    const orderData = {
      customer: req.user ? req.user.id : null,
      guestEmail: req.body.guestEmail,
      items: orderItems,
      shippingAddress,
      billingAddress: billingAddress || shippingAddress,
      shipping: {
        method: shipping.method,
        cost: shippingCost
      },
      payment: {
        method: payment.method,
        amount: total,
        currency: 'USD'
      },
      subtotal,
      tax,
      total,
      notes: notes || {}
    };

    const order = new Order(orderData);
    await order.save();

    // Populate product details for response
    await order.populate('items.product', 'title images');

    // Update product inventory and sales count
    for (const item of orderItems) {
      await Product.findByIdAndUpdate(item.product, {
        $inc: {
          'inventory.quantity': -item.quantity,
          salesCount: item.quantity
        }
      });
    }

    // Send order confirmation email
    const customerEmail = req.user ? req.user.email : req.body.guestEmail;
    if (customerEmail) {
      emailService.sendOrderConfirmation(order, customerEmail).catch(err => {
        console.error('Order confirmation email failed:', err);
      });
    }

    res.status(201).json({
      success: true,
      message: 'Order created successfully',
      data: order
    });
  } catch (error) {
    console.error('Create order error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/orders
// @desc    Get user's orders
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const status = req.query.status;

    let query = { customer: req.user.id };
    if (status) query.status = status;

    const orders = await Order.find(query)
      .populate('items.product', 'title images price')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    const total = await Order.countDocuments(query);

    res.json({
      success: true,
      data: {
        orders,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get orders error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/orders/:id
// @desc    Get single order
// @access  Private
router.get('/:id', auth, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('items.product', 'title images price category')
      .populate('customer', 'name email');

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Check if user owns this order or is admin
    if (order.customer._id.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    res.json({
      success: true,
      data: order
    });
  } catch (error) {
    console.error('Get order error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   PUT /api/orders/:id/status
// @desc    Update order status
// @access  Admin only
router.put('/:id/status', adminAuth, [
  body('status').isIn(['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded']).withMessage('Invalid status'),
  body('notes').optional().trim().isLength({ max: 500 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    const { status, notes } = req.body;
    order.updateStatus(status, notes);
    await order.save();

    res.json({
      success: true,
      message: 'Order status updated successfully',
      data: order
    });
  } catch (error) {
    console.error('Update order status error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   PUT /api/orders/:id/shipping
// @desc    Update shipping information
// @access  Admin only
router.put('/:id/shipping', adminAuth, [
  body('trackingNumber').optional().trim(),
  body('carrier').optional().trim(),
  body('estimatedDelivery').optional().isISO8601()
], async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    const { trackingNumber, carrier, estimatedDelivery } = req.body;

    if (trackingNumber) order.shipping.trackingNumber = trackingNumber;
    if (carrier) order.shipping.carrier = carrier;
    if (estimatedDelivery) order.shipping.estimatedDelivery = new Date(estimatedDelivery);

    await order.save();

    res.json({
      success: true,
      message: 'Shipping information updated successfully',
      data: order
    });
  } catch (error) {
    console.error('Update shipping error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/orders/admin/all
// @desc    Get all orders (admin)
// @access  Admin only
router.get('/admin/all', adminAuth, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const status = req.query.status;
    const search = req.query.search;

    let query = {};
    if (status) query.status = status;
    if (search) {
      query.$or = [
        { orderNumber: new RegExp(search, 'i') },
        { 'shippingAddress.email': new RegExp(search, 'i') },
        { 'shippingAddress.name': new RegExp(search, 'i') }
      ];
    }

    const orders = await Order.find(query)
      .populate('customer', 'name email')
      .populate('items.product', 'title price')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    const total = await Order.countDocuments(query);

    res.json({
      success: true,
      data: {
        orders,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get all orders error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

module.exports = router;