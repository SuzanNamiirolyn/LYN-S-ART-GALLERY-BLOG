const express = require('express');
const { body, validationResult } = require('express-validator');
const Order = require('../models/Order');
const paymentService = require('../services/paymentService');
const { auth, optionalAuth } = require('../middleware/auth');

const router = express.Router();

// @route   POST /api/payments/process
// @desc    Process payment with selected method
// @access  Private or Guest
router.post('/process', optionalAuth, [
  body('orderId').isMongoId().withMessage('Valid order ID is required'),
  body('paymentMethod').isIn(['stripe', 'paypal', 'airtel', 'mtn', 'bank-transfer', 'cod'])
    .withMessage('Invalid payment method'),
  body('additionalData').optional().isObject()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { orderId, paymentMethod, additionalData } = req.body;

    // Find order
    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Check if order belongs to user (if authenticated) or is guest order
    if (req.user && order.customer.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Check if payment method is available
    if (!paymentService.isMethodAvailable(paymentMethod)) {
      return res.status(400).json({
        success: false,
        message: `${paymentMethod} is not currently available`
      });
    }

    // Process payment
    const paymentResult = await paymentService.processPayment(order, paymentMethod, additionalData || {});

    if (!paymentResult.success) {
      order.payment.status = 'failed';
      await order.save();

      return res.status(400).json({
        success: false,
        message: 'Payment processing failed',
        error: paymentResult.error
      });
    }

    // Update order with payment info
    order.payment.status = paymentResult.status || 'processing';
    order.payment.transactionId = paymentResult.transactionId;
    order.payment.method = paymentMethod;

    // For Stripe, store the payment intent ID for webhook
    if (paymentMethod === 'stripe' && paymentResult.clientSecret) {
      order.payment.stripePaymentIntentId = paymentResult.clientSecret.split('_secret_')[0];
    }

    await order.save();

    res.json({
      success: true,
      message: 'Payment initiated successfully',
      data: {
        orderId: order._id,
        orderNumber: order.orderNumber,
        paymentMethod: paymentMethod,
        status: paymentResult.status,
        transactionId: paymentResult.transactionId,
        redirectUrl: paymentResult.redirectUrl || null,
        instructions: paymentResult.instructions || null,
        clientSecret: paymentResult.clientSecret || null,
        amount: order.total,
        currency: order.payment.currency
      }
    });
  } catch (error) {
    console.error('Payment processing error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during payment processing'
    });
  }
});

// @route   POST /api/payments/verify
// @desc    Verify payment status
// @access  Private or Guest
router.post('/verify', optionalAuth, [
  body('orderId').isMongoId().withMessage('Valid order ID is required'),
  body('provider').isIn(['stripe', 'paypal', 'airtel', 'mtn']).withMessage('Invalid provider'),
  body('transactionId').trim().notEmpty().withMessage('Transaction ID is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { orderId, provider, transactionId } = req.body;

    // Verify payment
    const verification = await paymentService.verifyPayment(provider, transactionId, orderId);

    if (verification.status === 'completed') {
      // Update order status
      const order = await Order.findById(orderId);
      if (order) {
        order.payment.status = 'completed';
        order.payment.paidAt = new Date();
        order.status = 'confirmed';
        await order.save();
      }
    }

    res.json({
      success: true,
      data: verification
    });
  } catch (error) {
    console.error('Payment verification error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to verify payment'
    });
  }
});

// @route   POST /api/payments/refund
// @desc    Process refund for a payment
// @access  Admin only
router.post('/refund', auth, [
  body('orderId').isMongoId().withMessage('Valid order ID is required'),
  body('amount').isFloat({ min: 0 }).withMessage('Valid amount is required'),
  body('reason').optional().trim().isLength({ max: 500 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { orderId, amount, reason } = req.body;

    // Find order
    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Check if order can be refunded
    if (order.payment.status !== 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Order payment not completed'
      });
    }

    // Process refund
    const refund = await paymentService.processRefund(
      order.payment.method,
      order.payment.transactionId,
      amount,
      reason
    );

    if (!refund.success) {
      return res.status(400).json({
        success: false,
        message: 'Refund processing failed',
        error: refund.error
      });
    }

    // Update order status
    order.payment.status = 'refunded';
    order.status = 'refunded';
    if (order.notes.admin) {
      order.notes.admin += `\nRefund: ${amount} ${order.payment.currency} - ${reason}`;
    } else {
      order.notes.admin = `Refund: ${amount} ${order.payment.currency} - ${reason}`;
    }
    await order.save();

    res.json({
      success: true,
      message: 'Refund processed successfully',
      data: {
        refundId: refund.refundId,
        amount,
        orderId: order._id,
        orderNumber: order.orderNumber
      }
    });
  } catch (error) {
    console.error('Refund processing error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during refund processing'
    });
  }
});

// @route   GET /api/payments/methods
// @desc    Get available payment methods
// @access  Public
router.get('/methods', (req, res) => {
  try {
    const methods = paymentService.getSupportedMethods();
    const availableMethods = methods.filter(method => paymentService.isMethodAvailable(method));

    res.json({
      success: true,
      data: {
        available: availableMethods,
        all: methods,
        details: {
          stripe: {
            name: 'Stripe',
            icon: 'fab fa-stripe',
            description: 'Credit/Debit Cards',
            enabled: paymentService.isMethodAvailable('stripe')
          },
          paypal: {
            name: 'PayPal',
            icon: 'fab fa-paypal',
            description: 'PayPal Digital Wallet',
            enabled: paymentService.isMethodAvailable('paypal')
          },
          airtel: {
            name: 'Airtel Money',
            icon: 'fas fa-mobile-alt',
            description: 'Mobile Money (Airtel)',
            enabled: paymentService.isMethodAvailable('airtel'),
            regions: ['Uganda', 'Tanzania', 'Kenya', 'Congo']
          },
          mtn: {
            name: 'MTN Money',
            icon: 'fas fa-mobile-alt',
            description: 'Mobile Money (MTN)',
            enabled: paymentService.isMethodAvailable('mtn'),
            regions: ['Uganda', 'Ghana', 'Nigeria', 'Cameroon']
          },
          'bank-transfer': {
            name: 'Bank Transfer',
            icon: 'fas fa-university',
            description: 'Direct Bank Transfer',
            enabled: true
          },
          cod: {
            name: 'Cash on Delivery',
            icon: 'fas fa-money-bill',
            description: 'Pay Upon Delivery',
            enabled: true
          }
        }
      }
    });
  } catch (error) {
    console.error('Get methods error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get payment methods'
    });
  }
});

// @route   GET /api/payments/config
// @desc    Get payment configuration (Stripe public key only)
// @access  Public
router.get('/config', (req, res) => {
  res.json({
    success: true,
    data: {
      stripePublishableKey: process.env.STRIPE_PUBLISHABLE_KEY,
      paypalClientId: process.env.PAYPAL_CLIENT_ID,
      environment: process.env.NODE_ENV
    }
  });
});

// @route   POST /api/payments/webhook/stripe
// @desc    Handle Stripe webhooks
// @access  Public (Stripe signature verified)
router.post('/webhook/stripe', express.raw({ type: 'application/json' }), async (req, res) => {
  const sig = req.headers['stripe-signature'];
  let event;

  try {
    const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    console.error('Webhook signature verification failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  try {
    if (event.type === 'payment_intent.succeeded') {
      const paymentIntent = event.data.object;
      const orderId = paymentIntent.metadata.orderId;

      if (orderId) {
        const order = await Order.findById(orderId);
        if (order) {
          order.payment.status = 'completed';
          order.payment.transactionId = paymentIntent.id;
          order.payment.paidAt = new Date();
          order.status = 'confirmed';
          await order.save();
          console.log(`Order ${order.orderNumber} payment confirmed`);
        }
      }
    } else if (event.type === 'payment_intent.payment_failed') {
      const paymentIntent = event.data.object;
      const orderId = paymentIntent.metadata.orderId;

      if (orderId) {
        const order = await Order.findById(orderId);
        if (order) {
          order.payment.status = 'failed';
          await order.save();
          console.log(`Order ${order.orderNumber} payment failed`);
        }
      }
    }

    res.json({ received: true });
  } catch (error) {
    console.error('Webhook processing error:', error);
    res.status(400).json({ error: 'Webhook processing failed' });
  }
});

// @route   POST /api/payments/webhook/paypal
// @desc    Handle PayPal webhooks
// @access  Public
router.post('/webhook/paypal', async (req, res) => {
  try {
    const event = req.body;

    if (event.event_type === 'CHECKOUT.ORDER.COMPLETED') {
      const orderId = event.resource.purchase_units[0].reference_id;

      if (orderId) {
        const order = await Order.findOne({ orderNumber: orderId });
        if (order) {
          order.payment.status = 'completed';
          order.payment.transactionId = event.resource.id;
          order.payment.paidAt = new Date();
          order.status = 'confirmed';
          await order.save();
          console.log(`Order ${order.orderNumber} PayPal payment confirmed`);
        }
      }
    }

    res.json({ acknowledged: true });
  } catch (error) {
    console.error('PayPal webhook error:', error);
    res.status(400).json({ error: 'Webhook processing failed' });
  }
});

// @route   POST /api/payments/webhook/airtel
// @desc    Handle Airtel Money webhooks
// @access  Public
router.post('/webhook/airtel', async (req, res) => {
  try {
    const { reference, status } = req.body;

    // Find order by transaction reference
    const order = await Order.findOne({
      'payment.transactionId': reference
    });

    if (order && status === 'SUCCESS') {
      order.payment.status = 'completed';
      order.payment.paidAt = new Date();
      order.status = 'confirmed';
      await order.save();
      console.log(`Order ${order.orderNumber} Airtel Money payment confirmed`);
    }

    res.json({ success: true });
  } catch (error) {
    console.error('Airtel webhook error:', error);
    res.status(400).json({ success: false });
  }
});

// @route   POST /api/payments/webhook/mtn
// @desc    Handle MTN Money webhooks
// @access  Public
router.post('/webhook/mtn', async (req, res) => {
  try {
    const { reference, status } = req.body;

    // Find order by transaction reference
    const order = await Order.findOne({
      'payment.transactionId': reference
    });

    if (order && status === 'SUCCESS') {
      order.payment.status = 'completed';
      order.payment.paidAt = new Date();
      order.status = 'confirmed';
      await order.save();
      console.log(`Order ${order.orderNumber} MTN Money payment confirmed`);
    }

    res.json({ success: true });
  } catch (error) {
    console.error('MTN webhook error:', error);
    res.status(400).json({ success: false });
  }
});

module.exports = router;