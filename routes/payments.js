const express = require('express');
const { body, validationResult } = require('express-validator');
const Order = require('../models/Order');
const { auth } = require('../middleware/auth');
const PaymentService = require('../services/paymentService');

const router = express.Router();

// @route   POST /api/payments/process-payment
// @desc    Process payment using specified method
// @access  Private
router.post('/process-payment', auth, [
  body('orderId').isMongoId().withMessage('Valid order ID is required'),
  body('paymentMethod').isIn(['stripe', 'paypal', 'airtel', 'mtn', 'bank_transfer', 'cod']).withMessage('Valid payment method is required'),
  body('paymentDetails').optional()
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

    const { orderId, paymentMethod, paymentDetails = {} } = req.body;

    // Find the order
    const order = await Order.findById(orderId);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Check if user owns this order
    if (order.customer.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Check if order is already paid
    if (order.payment.status === 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Order is already paid'
      });
    }

    // Update order with payment method
    order.payment.method = paymentMethod;
    await order.save();

    // Process payment based on method
    const paymentService = new PaymentService();
    const result = await paymentService.processPayment(order, paymentMethod, paymentDetails);

    if (result.success) {
      // Update order with payment result
      order.payment.status = 'completed';
      order.payment.transactionId = result.transactionId;
      order.payment.paidAt = new Date();
      order.status = 'confirmed';

      // Add provider-specific data
      if (paymentMethod === 'paypal' && result.paypalOrderId) {
        order.payment.paypalOrderId = result.paypalOrderId;
      }
      if ((paymentMethod === 'airtel' || paymentMethod === 'mtn') && paymentDetails.phone) {
        order.payment.mobileMoneyPhone = paymentDetails.phone;
      }

      await order.save();

      res.json({
        success: true,
        message: 'Payment processed successfully',
        data: result
      });
    } else {
      // Update order with failed payment
      order.payment.status = 'failed';
      await order.save();

      res.status(400).json({
        success: false,
        message: result.message || 'Payment failed'
      });
    }
  } catch (error) {
    console.error('Process payment error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to process payment'
    });
  }
});

// @route   POST /api/payments/create-paypal-order
// @desc    Create PayPal order
// @access  Private
router.post('/create-paypal-order', auth, [
  body('orderId').isMongoId().withMessage('Valid order ID is required')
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

    const { orderId } = req.body;
    const order = await Order.findById(orderId);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    if (order.customer.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    const paymentService = new PaymentService();
    const result = await paymentService.createPayPalOrder(order);

    if (result.success) {
      res.json({
        success: true,
        data: result
      });
    } else {
      res.status(400).json({
        success: false,
        message: result.message
      });
    }
  } catch (error) {
    console.error('Create PayPal order error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create PayPal order'
    });
  }
});

// @route   POST /api/payments/capture-paypal-order
// @desc    Capture PayPal order
// @access  Private
router.post('/capture-paypal-order', auth, [
  body('orderId').isMongoId().withMessage('Valid order ID is required'),
  body('paypalOrderId').trim().notEmpty().withMessage('PayPal order ID is required')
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

    const { orderId, paypalOrderId } = req.body;
    const order = await Order.findById(orderId);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    if (order.customer.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    const paymentService = new PaymentService();
    const result = await paymentService.capturePayPalOrder(paypalOrderId);

    if (result.success) {
      // Update order
      order.payment.status = 'completed';
      order.payment.transactionId = result.transactionId;
      order.payment.paypalOrderId = paypalOrderId;
      order.payment.paidAt = new Date();
      order.status = 'confirmed';

      await order.save();

      res.json({
        success: true,
        message: 'PayPal payment captured successfully',
        data: result
      });
    } else {
      res.status(400).json({
        success: false,
        message: result.message
      });
    }
  } catch (error) {
    console.error('Capture PayPal order error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to capture PayPal payment'
    });
  }
});

// @route   POST /api/payments/initiate-mobile-money
// @desc    Initiate mobile money payment (Airtel/MTN)
// @access  Private
router.post('/initiate-mobile-money', auth, [
  body('orderId').isMongoId().withMessage('Valid order ID is required'),
  body('provider').isIn(['airtel', 'mtn']).withMessage('Valid mobile money provider is required'),
  body('phoneNumber').trim().notEmpty().withMessage('Phone number is required')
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

    const { orderId, provider, phoneNumber } = req.body;
    const order = await Order.findById(orderId);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    if (order.customer.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    const paymentService = new PaymentService();
    const result = await paymentService.initiateMobileMoneyPayment(order, provider, phoneNumber);

    if (result.success) {
      // Update order with mobile money details
      order.payment.method = provider;
      order.payment.mobileMoneyPhone = phoneNumber;
      order.payment.transactionId = result.transactionId;
      order.payment.status = 'pending'; // Mobile money payments are usually asynchronous

      await order.save();

      res.json({
        success: true,
        message: 'Mobile money payment initiated',
        data: result
      });
    } else {
      res.status(400).json({
        success: false,
        message: result.message
      });
    }
  } catch (error) {
    console.error('Initiate mobile money payment error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to initiate mobile money payment'
    });
  }
});

// @route   POST /api/payments/verify-mobile-money
// @desc    Verify mobile money payment status
// @access  Private
router.post('/verify-mobile-money', auth, [
  body('orderId').isMongoId().withMessage('Valid order ID is required'),
  body('transactionId').trim().notEmpty().withMessage('Transaction ID is required')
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

    const { orderId, transactionId } = req.body;
    const order = await Order.findById(orderId);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    if (order.customer.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    const paymentService = new PaymentService();
    const result = await paymentService.verifyMobileMoneyPayment(transactionId);

    if (result.success && result.status === 'completed') {
      // Update order status
      order.payment.status = 'completed';
      order.payment.paidAt = new Date();

      await order.save();

      res.json({
        success: true,
        message: 'Payment verified successfully',
        data: result
      });
    } else {
      res.json({
        success: true,
        message: 'Payment verification completed',
        data: result
      });
    }
  } catch (error) {
    console.error('Verify mobile money payment error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to verify mobile money payment'
    });
  }
});

// @route   POST /api/payments/process-bank-transfer
// @desc    Process bank transfer payment
// @access  Private
router.post('/process-bank-transfer', auth, [
  body('orderId').isMongoId().withMessage('Valid order ID is required'),
  body('reference').optional().trim()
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

    const { orderId, reference } = req.body;
    const order = await Order.findById(orderId);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    if (order.customer.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    const paymentService = new PaymentService();
    const result = await paymentService.processBankTransfer(order, reference);

    if (result.success) {
      // Update order
      order.payment.method = 'bank_transfer';
      order.payment.status = 'pending'; // Bank transfers need manual verification
      order.payment.transactionId = result.transactionId;
      order.payment.paymentInstructions = result.instructions;

      await order.save();

      res.json({
        success: true,
        message: 'Bank transfer payment initiated',
        data: result
      });
    } else {
      res.status(400).json({
        success: false,
        message: result.message
      });
    }
  } catch (error) {
    console.error('Process bank transfer error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to process bank transfer'
    });
  }
});

// @route   POST /api/payments/process-cod
// @desc    Process cash on delivery
// @access  Private
router.post('/process-cod', auth, [
  body('orderId').isMongoId().withMessage('Valid order ID is required')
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

    const { orderId } = req.body;
    const order = await Order.findById(orderId);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    if (order.customer.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    const paymentService = new PaymentService();
    const result = await paymentService.processCashOnDelivery(order);

    if (result.success) {
      // Update order
      order.payment.method = 'cod';
      order.payment.status = 'pending'; // COD payments are completed on delivery
      order.payment.transactionId = result.transactionId;
      order.payment.paymentInstructions = result.instructions;

      await order.save();

      res.json({
        success: true,
        message: 'Cash on delivery order placed successfully',
        data: result
      });
    } else {
      res.status(400).json({
        success: false,
        message: result.message
      });
    }
  } catch (error) {
    console.error('Process COD error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to process cash on delivery'
    });
  }
});

// @route   GET /api/payments/config
// @desc    Get payment configuration
// @access  Public
router.get('/config', (req, res) => {
  res.json({
    success: true,
    data: {
      stripePublishableKey: process.env.STRIPE_PUBLISHABLE_KEY,
      paypalClientId: process.env.PAYPAL_CLIENT_ID,
      paypalEnvironment: process.env.PAYPAL_ENVIRONMENT || 'sandbox',
      supportedMethods: ['stripe', 'paypal', 'airtel', 'mtn', 'bank_transfer', 'cod']
    }
  });
});

// @route   POST /api/payments/webhook/stripe
// @desc    Handle Stripe webhooks
// @access  Public (Stripe webhook)
router.post('/webhook/stripe', express.raw({ type: 'application/json' }), async (req, res) => {
  const sig = req.headers['stripe-signature'];
  let event;

  try {
    const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    console.error('Stripe webhook signature verification failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  try {
    switch (event.type) {
      case 'payment_intent.succeeded':
        const paymentIntent = event.data.object;
        await handleStripePaymentSucceeded(paymentIntent);
        break;

      case 'payment_intent.payment_failed':
        const failedPaymentIntent = event.data.object;
        await handleStripePaymentFailed(failedPaymentIntent);
        break;

      default:
        console.log(`Unhandled Stripe event type ${event.type}`);
    }

    res.json({ received: true });
  } catch (error) {
    console.error('Stripe webhook processing error:', error);
    res.status(500).json({ error: 'Stripe webhook processing failed' });
  }
});

// Helper function to handle successful Stripe payments
async function handleStripePaymentSucceeded(paymentIntent) {
  const orderId = paymentIntent.metadata.orderId;

  if (!orderId) return;

  const order = await Order.findById(orderId);
  if (!order) return;

  // Update order status
  order.payment.status = 'completed';
  order.payment.transactionId = paymentIntent.id;
  order.payment.paidAt = new Date();
  order.status = 'confirmed';

  await order.save();

  console.log(`Order ${order.orderNumber} Stripe payment completed`);
}

// Helper function to handle failed Stripe payments
async function handleStripePaymentFailed(paymentIntent) {
  const orderId = paymentIntent.metadata.orderId;

  if (!orderId) return;

  const order = await Order.findById(orderId);
  if (!order) return;

  // Update order status
  order.payment.status = 'failed';

  await order.save();

  console.log(`Order ${order.orderNumber} Stripe payment failed`);
}

module.exports = router;