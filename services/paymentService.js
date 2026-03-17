const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const paypal = require('@paypal/paypal-server-sdk');
const axios = require('axios');

// PayPal client setup
let paypalClient = null;

if (process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET) {
  paypalClient = new paypal.Client({
    clientId: process.env.PAYPAL_CLIENT_ID,
    clientSecret: process.env.PAYPAL_CLIENT_SECRET,
    environment: process.env.PAYPAL_ENVIRONMENT === 'production'
      ? paypal.Environment.Production
      : paypal.Environment.Sandbox
  });
}

class PaymentService {
  constructor() {
    this.providers = {
      stripe: this.processStripePayment.bind(this),
      paypal: this.processPayPalPayment.bind(this),
      airtel: this.processAirtelPayment.bind(this),
      mtn: this.processMTNPayment.bind(this),
      'bank-transfer': this.processBankTransfer.bind(this),
      cod: this.processCashOnDelivery.bind(this)
    };
  }

  // Main payment processing method
  async processPayment(order, paymentMethod, additionalData = {}) {
    if (!this.providers[paymentMethod]) {
      throw new Error(`Payment method ${paymentMethod} not supported`);
    }

    return await this.providers[paymentMethod](order, additionalData);
  }

  // Stripe payment processing
  async processStripePayment(order, { paymentMethodId }) {
    try {
      const paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(order.total * 100), // Convert to cents
        currency: order.payment.currency || 'usd',
        metadata: {
          orderId: order._id.toString(),
          orderNumber: order.orderNumber,
          customerEmail: order.customer?.email || order.guestEmail
        },
        description: `Order ${order.orderNumber} - Lyn's Art Gallery`,
        receipt_email: order.customer?.email || order.guestEmail,
        payment_method: paymentMethodId,
        confirm: true,
        return_url: `${process.env.FRONTEND_URL}/checkout/success`
      });

      return {
        success: true,
        provider: 'stripe',
        transactionId: paymentIntent.id,
        status: paymentIntent.status === 'succeeded' ? 'completed' : 'processing',
        clientSecret: paymentIntent.client_secret,
        redirectUrl: null
      };
    } catch (error) {
      console.error('Stripe payment error:', error);
      return {
        success: false,
        provider: 'stripe',
        error: error.message,
        status: 'failed'
      };
    }
  }

  // PayPal payment processing
  async processPayPalPayment(order, additionalData) {
    try {
      if (!paypalClient) {
        throw new Error('PayPal not configured');
      }

      const request = new paypal.orders.OrdersCreateRequest();
      request.prefer("return=representation");
      request.requestBody({
        intent: 'CAPTURE',
        purchase_units: [{
          reference_id: order.orderNumber,
          amount: {
            currency_code: order.payment.currency || 'USD',
            value: order.total.toFixed(2),
            breakdown: {
              item_total: {
                currency_code: order.payment.currency || 'USD',
                value: order.subtotal.toFixed(2)
              },
              shipping: {
                currency_code: order.payment.currency || 'USD',
                value: order.shipping.cost.toFixed(2)
              },
              tax_total: {
                currency_code: order.payment.currency || 'USD',
                value: order.tax.toFixed(2)
              }
            }
          },
          items: order.items.map(item => ({
            name: item.title,
            quantity: item.quantity.toString(),
            unit_amount: {
              currency_code: order.payment.currency || 'USD',
              value: item.price.toFixed(2)
            }
          }))
        }],
        application_context: {
          return_url: `${process.env.FRONTEND_URL}/checkout/success?provider=paypal`,
          cancel_url: `${process.env.FRONTEND_URL}/checkout/cancelled`,
          brand_name: "Lyn's Art Gallery",
          landing_page: 'BILLING',
          shipping_preference: 'SET_PROVIDED_ADDRESS',
          user_action: 'PAY_NOW'
        }
      });

      const response = await paypalClient.execute(request);
      const orderData = response.result;

      return {
        success: true,
        provider: 'paypal',
        transactionId: orderData.id,
        status: 'pending',
        paypalOrderId: orderData.id,
        redirectUrl: orderData.links.find(link => link.rel === 'approve').href
      };
    } catch (error) {
      console.error('PayPal payment error:', error);
      return {
        success: false,
        provider: 'paypal',
        error: error.message,
        status: 'failed'
      };
    }
  }

  // Create PayPal order (for frontend integration)
  async createPayPalOrder(order) {
    try {
      if (!paypalClient) {
        throw new Error('PayPal not configured');
      }

      const request = new paypal.orders.OrdersCreateRequest();
      request.prefer("return=representation");
      request.requestBody({
        intent: 'CAPTURE',
        purchase_units: [{
          reference_id: order.orderNumber,
          amount: {
            currency_code: order.payment.currency || 'USD',
            value: order.total.toFixed(2)
          }
        }]
      });

      const response = await paypalClient.execute(request);
      const orderData = response.result;

      return {
        success: true,
        paypalOrderId: orderData.id,
        redirectUrl: orderData.links.find(link => link.rel === 'approve').href
      };
    } catch (error) {
      console.error('Create PayPal order error:', error);
      return {
        success: false,
        message: error.message
      };
    }
  }

  // Capture PayPal order
  async capturePayPalOrder(paypalOrderId) {
    try {
      if (!paypalClient) {
        throw new Error('PayPal not configured');
      }

      const request = new paypal.orders.OrdersCaptureRequest(paypalOrderId);
      const response = await paypalClient.execute(request);
      const captureData = response.result;

      return {
        success: true,
        transactionId: captureData.id,
        status: 'completed'
      };
    } catch (error) {
      console.error('Capture PayPal order error:', error);
      return {
        success: false,
        message: error.message
      };
    }
  }

  // Airtel Money payment processing
  async processAirtelPayment(order, { phoneNumber }) {
    try {
      // Airtel Money API integration
      // This is a simplified implementation - in production, you'd integrate with Airtel's API
      const airtelConfig = {
        apiKey: process.env.AIRTEL_API_KEY,
        apiSecret: process.env.AIRTEL_API_SECRET,
        baseUrl: process.env.AIRTEL_BASE_URL || 'https://api.airtel.africa'
      };

      if (!airtelConfig.apiKey) {
        throw new Error('Airtel Money not configured');
      }

      // Generate transaction reference
      const transactionRef = `ART${Date.now()}${Math.random().toString(36).substr(2, 5)}`;

      // In a real implementation, you would:
      // 1. Authenticate with Airtel API
      // 2. Initiate payment request
      // 3. Handle callback/webhook for payment confirmation

      // For now, simulate the payment process
      const paymentData = {
        reference: transactionRef,
        amount: order.total,
        currency: order.payment.currency || 'UGX',
        phoneNumber: phoneNumber,
        description: `Payment for order ${order.orderNumber}`
      };

      // Simulate API call
      console.log('Processing Airtel Money payment:', paymentData);

      return {
        success: true,
        provider: 'airtel',
        transactionId: transactionRef,
        status: 'processing',
        redirectUrl: null,
        instructions: `Please complete payment of ${order.total} ${order.payment.currency} to ${phoneNumber} using Airtel Money. Reference: ${transactionRef}`
      };
    } catch (error) {
      console.error('Airtel Money payment error:', error);
      return {
        success: false,
        provider: 'airtel',
        error: error.message,
        status: 'failed'
      };
    }
  }

  // MTN Money payment processing
  async processMTNPayment(order, { phoneNumber }) {
    try {
      // MTN Money API integration
      const mtnConfig = {
        apiKey: process.env.MTN_API_KEY,
        apiSecret: process.env.MTN_API_SECRET,
        baseUrl: process.env.MTN_BASE_URL || 'https://api.mtn.com'
      };

      if (!mtnConfig.apiKey) {
        throw new Error('MTN Money not configured');
      }

      // Generate transaction reference
      const transactionRef = `MTN${Date.now()}${Math.random().toString(36).substr(2, 5)}`;

      // In a real implementation, you would:
      // 1. Get access token from MTN
      // 2. Request to pay (collect payment)
      // 3. Handle callback for payment confirmation

      const paymentData = {
        reference: transactionRef,
        amount: order.total,
        currency: order.payment.currency || 'UGX',
        phoneNumber: phoneNumber,
        description: `Payment for order ${order.orderNumber}`
      };

      // Simulate API call
      console.log('Processing MTN Money payment:', paymentData);

      return {
        success: true,
        provider: 'mtn',
        transactionId: transactionRef,
        status: 'processing',
        redirectUrl: null,
        instructions: `Please complete payment of ${order.total} ${order.payment.currency} to ${phoneNumber} using MTN Money. Reference: ${transactionRef}`
      };
    } catch (error) {
      console.error('MTN Money payment error:', error);
      return {
        success: false,
        provider: 'mtn',
        error: error.message,
        status: 'failed'
      };
    }
  }

  // Bank Transfer processing
  async processBankTransfer(order, additionalData) {
    try {
      const transactionRef = `BT${Date.now()}${Math.random().toString(36).substr(2, 5)}`;

      return {
        success: true,
        provider: 'bank-transfer',
        transactionId: transactionRef,
        status: 'pending',
        redirectUrl: null,
        instructions: `
Bank Transfer Instructions:
Amount: ${order.total} ${order.payment.currency}
Reference: ${transactionRef}
Bank: [Your Bank Name]
Account: [Your Account Number]
Account Name: Lyn's Art Gallery

Please send proof of payment to: payments@lyngallery.com
        `.trim()
      };
    } catch (error) {
      console.error('Bank transfer error:', error);
      return {
        success: false,
        provider: 'bank-transfer',
        error: error.message,
        status: 'failed'
      };
    }
  }

  // Cash on Delivery processing
  async processCashOnDelivery(order, additionalData) {
    try {
      return {
        success: true,
        provider: 'cod',
        transactionId: `COD${order.orderNumber}`,
        status: 'pending',
        redirectUrl: null,
        instructions: 'Payment will be collected upon delivery. Please have exact change ready.'
      };
    } catch (error) {
      console.error('Cash on delivery error:', error);
      return {
        success: false,
        provider: 'cod',
        error: error.message,
        status: 'failed'
      };
    }
  }

  // Verify payment status
  async verifyPayment(provider, transactionId, orderId) {
    try {
      switch (provider) {
        case 'stripe':
          const paymentIntent = await stripe.paymentIntents.retrieve(transactionId);
          return {
            status: paymentIntent.status === 'succeeded' ? 'completed' : paymentIntent.status,
            amount: paymentIntent.amount / 100,
            currency: paymentIntent.currency
          };

        case 'paypal':
          if (!paypalClient) return { status: 'unknown' };
          const request = new paypal.orders.OrdersGetRequest(transactionId);
          const paypalOrder = await paypalClient.execute(request);
          return {
            status: paypalOrder.result.status === 'COMPLETED' ? 'completed' : 'pending',
            amount: parseFloat(paypalOrder.result.purchase_units[0].amount.value),
            currency: paypalOrder.result.purchase_units[0].amount.currency_code
          };

        case 'airtel':
        case 'mtn':
          // For mobile money, you'd check with their API or webhook
          return { status: 'processing' };

        case 'bank-transfer':
        case 'cod':
          return { status: 'pending' };

        default:
          return { status: 'unknown' };
      }
    } catch (error) {
      console.error('Payment verification error:', error);
      return { status: 'failed', error: error.message };
    }
  }

  // Process refunds
  async processRefund(provider, transactionId, amount, reason = '') {
    try {
      switch (provider) {
        case 'stripe':
          const refund = await stripe.refunds.create({
            payment_intent: transactionId,
            amount: Math.round(amount * 100),
            reason: 'requested_by_customer'
          });
          return { success: true, refundId: refund.id };

        case 'paypal':
          if (!paypalClient) throw new Error('PayPal not configured');
          const refundRequest = new payments.CapturesRefundRequest(transactionId);
          refundRequest.requestBody({
            amount: {
              value: amount.toFixed(2),
              currency_code: 'USD'
            }
          });
          const refundResponse = await paypalClient.execute(refundRequest);
          return { success: true, refundId: refundResponse.result.id };

        case 'airtel':
        case 'mtn':
          // Mobile money refunds would require integration with their APIs
          return { success: false, error: 'Refunds for this method require manual processing' };

        case 'bank-transfer':
          // Bank transfers require manual refund process
          return { success: false, error: 'Please contact support for bank transfer refunds' };

        case 'cod':
          // Cash on delivery refunds are processed at delivery
          return { success: false, error: 'Refunds for COD are processed upon delivery cancellation' };

        default:
          throw new Error(`Refunds not supported for ${provider}`);
      }
    } catch (error) {
      console.error('Refund error:', error);
      return { success: false, error: error.message };
    }
  }

  // Get supported payment methods
  getSupportedMethods() {
    return Object.keys(this.providers);
  }

  // Check if payment method is available
  isMethodAvailable(method) {
    switch (method) {
      case 'stripe':
        return !!process.env.STRIPE_SECRET_KEY;
      case 'paypal':
        return !!paypalClient;
      case 'airtel':
        return !!process.env.AIRTEL_API_KEY;
      case 'mtn':
        return !!process.env.MTN_API_KEY;
      case 'bank-transfer':
      case 'cod':
        return true; // Always available
      default:
        return false;
    }
  }
}

module.exports = new PaymentService();