# Payment Methods Configuration Guide

This e-commerce platform supports multiple payment methods: Stripe, PayPal, Airtel Money, MTN Money, Bank Transfer, and Cash on Delivery.

## Payment Methods Overview

### 1. **Stripe** (Credit/Debit Cards)
- **Type**: Online payment gateway
- **Supported In**: Worldwide (with some restrictions)
- **Best For**: International customers, card payments
- **Fees**: Typically 2.9% + $0.30 per transaction

#### Setup Steps:
1. Create account at https://stripe.com
2. Get your API keys from the dashboard
3. Add to `.env`:
   ```
   STRIPE_PUBLISHABLE_KEY=pk_test_your_key
   STRIPE_SECRET_KEY=sk_test_your_key
   STRIPE_WEBHOOK_SECRET=whsec_your_secret
   ```
4. Set up webhook endpoint in Stripe dashboard:
   - URL: `https://yourdomain.com/api/payments/webhook`
   - Events: `payment_intent.succeeded`, `payment_intent.payment_failed`

---

### 2. **PayPal**
- **Type**: Digital wallet & payment processor
- **Supported In**: 200+ countries
- **Best For**: Global customers, alternative to cards
- **Fees**: 2.9% + $0.30 USD for transactions

#### Setup Steps:
1. Go to https://developer.paypal.com
2. Create a sandbox account for testing
3. Get your API credentials from the app dashboard
4. Add to `.env`:
   ```
   PAYPAL_CLIENT_ID=your_client_id
   PAYPAL_CLIENT_SECRET=your_client_secret
   PAYPAL_ENVIRONMENT=sandbox  # Use 'production' for live
   ```

#### How It Works:
- Customer clicks "Pay with PayPal"
- Redirected to PayPal to enter credentials
- Returns to your site after approval
- Payment is captured server-side

---

### 3. **Airtel Money**
- **Type**: Mobile money service
- **Supported In**: Africa (Uganda, Tanzania, Kenya, Congo, etc.)
- **Best For**: African customers without traditional banking
- **Fees**: Typically 1-3% depending on country

#### Setup Steps:
1. Register at https://airtel.africa
2. Create merchant account and get API credentials
3. Add to `.env`:
   ```
   AIRTEL_API_KEY=your_api_key
   AIRTEL_API_SECRET=your_api_secret
   AIRTEL_BASE_URL=https://api.airtel.africa
   ```

#### How It Works:
- Customer provides phone number
- System sends payment request to their Airtel Money wallet
- Customer confirms on their phone
- Payment is verified via callback/webhook

#### Integration Example:
```javascript
// Airtel Money payment
const response = await paymentService.processAirtelPayment(order, {
  phoneNumber: '+256701234567'  // Airtel subscriber number
});
```

---

### 4. **MTN Money**
- **Type**: Mobile money service
- **Supported In**: Africa (Uganda, Ghana, Cameroon, Nigeria, etc.)
- **Best For**: African customers, widespread coverage
- **Fees**: Typically 1-2% depending on transaction size

#### Setup Steps:
1. Register at https://www.mtn.co.ug (or your country's MTN)
2. Create merchant account and get API credentials
3. Add to `.env`:
   ```
   MTN_API_KEY=your_api_key
   MTN_API_SECRET=your_api_secret
   MTN_BASE_URL=https://api.mtn.com
   ```

#### How It Works:
- Customer provides phone number
- System sends payment request to MTN Money wallet
- Customer confirms via USSD or MTN app
- Transaction is verified through webhook

#### Integration Example:
```javascript
// MTN Money payment
const response = await paymentService.processMTNPayment(order, {
  phoneNumber: '+256701234567'  // MTN subscriber number
});
```

---

### 5. **Bank Transfer**
- **Type**: Direct bank-to-bank transfer
- **Supported In**: Worldwide
- **Best For**: Large orders, B2B transactions
- **Fees**: Varies by bank (typically $5-25)

#### Setup Steps:
1. Provide your bank details in the system
2. Update bank information in `processBankTransfer()` method
3. Set up email notifications to payments@yourdomain.com

#### How It Works:
- System generates order reference number
- Customer shown your bank details and reference
- Customer transfers amount to your account
- You verify payment and update order manually

#### Configuration:
```javascript
// Update bank details in the processPayment method
instructions: `
Bank Transfer Instructions:
Amount: ${order.total} ${order.payment.currency}
Reference: ${transactionRef}
Bank Name: Your Bank Name
Account Number: 1234567890
Account Name: Lyn's Art Gallery
```

---

### 6. **Cash on Delivery (COD)**
- **Type**: Pay on delivery
- **Supported In**: Local delivery only
- **Best For**: Local customers, building trust
- **Fees**: 0%

#### Setup Steps:
- No setup required
- Enable in `.env` (always available)

#### How It Works:
- Order is created with "pending" payment status
- Delivery confirmation triggers payment collection
- Receipt is given to customer at delivery

---

## How to Use Multiple Payment Methods

### 1. **In Your Backend Routes**
```javascript
// routes/payments.js
router.post('/process-payment', auth, async (req, res) => {
  const { orderId, paymentMethod, additionalData } = req.body;

  const order = await Order.findById(orderId);

  try {
    const result = await paymentService.processPayment(
      order,
      paymentMethod,  // 'stripe', 'paypal', 'airtel', 'mtn', 'bank-transfer', 'cod'
      additionalData  // payment method specific data
    );

    if (result.success) {
      order.payment.status = 'processing';
      order.payment.transactionId = result.transactionId;
      await order.save();
      res.json({ success: true, data: result });
    } else {
      res.status(400).json({ success: false, error: result.error });
    }
  } catch (error) {
    console.error('Payment error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});
```

### 2. **In Your Frontend**
```javascript
// Get available payment methods
fetch('/api/payments/available-methods')
  .then(res => res.json())
  .then(data => {
    // Display payment options: data.methods
    // Example: ['stripe', 'paypal', 'airtel', 'mtn', 'bank-transfer', 'cod']
  });

// Process payment
const processPayment = async (method, extraData) => {
  const response = await fetch('/api/payments/process', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      orderId: currentOrder.id,
      paymentMethod: method,
      additionalData: extraData  // e.g., { phoneNumber: '+256...' } for mobile money
    })
  });

  const result = await response.json();

  if (result.success) {
    if (result.data.redirectUrl) {
      // Redirect to provider (Stripe, PayPal)
      window.location.href = result.data.redirectUrl;
    } else if (result.data.instructions) {
      // Show instructions (Bank transfer, Mobile money)
      showInstructions(result.data.instructions);
    }
  }
};
```

### 3. **HTML Payment Forms**
```html
<div class="payment-methods">
  <h3>Select Payment Method</h3>

  <!-- Stripe -->
  <button onclick="selectPayment('stripe')">
    💳 Stripe (Cards)
  </button>

  <!-- PayPal -->
  <button onclick="selectPayment('paypal')">
    <i class="fab fa-paypal"></i> PayPal
  </button>

  <!-- Mobile Money for East Africa -->
  <div id="airtel-option" style="display: none;">
    <button onclick="selectPayment('airtel')">
      📱 Airtel Money
    </button>
    <input type="tel" placeholder="Enter Airtel number" id="airtel-number">
  </div>

  <div id="mtn-option" style="display: none;">
    <button onclick="selectPayment('mtn')">
      📱 MTN Money
    </button>
    <input type="tel" placeholder="Enter MTN number" id="mtn-number">
  </div>

  <!-- Bank Transfer -->
  <button onclick="selectPayment('bank-transfer')">
    🏦 Bank Transfer
  </button>

  <!-- Cash on Delivery -->
  <button onclick="selectPayment('cod')">
    💵 Pay on Delivery
  </button>
</div>
```

---

## Verifying Payments

### Check Payment Status
```javascript
const verification = await paymentService.verifyPayment(
  'stripe',  // provider
  'pi_1234567890',  // transaction ID
  orderId
);

// Returns: { status: 'completed', amount: 299.99, currency: 'usd' }
```

### Handle Webhooks

#### Stripe Webhook
```javascript
// Automatically handled in routes/payments.js
POST /api/payments/webhook
- Verifies payment intent status
- Updates order status
- Sends confirmation email
```

#### Mobile Money Webhooks
Set up in your provider dashboard:
```
Airtel: https://yourdomain.com/webhooks/airtel
MTN: https://yourdomain.com/webhooks/mtn
```

---

## Processing Refunds

```javascript
const refund = await paymentService.processRefund(
  'stripe',  // provider
  'pi_1234567890',  // transaction ID
  299.99,  // refund amount
  'Customer requested cancellation'  // reason
);

// Returns: { success: true, refundId: 're_1234567890' }
```

**Supported for refunds**: Stripe, PayPal
**Manual refund required**: Airtel Money, MTN Money, Bank Transfer
**Not refundable**: Cash on Delivery (reversed at delivery)

---

## Currency Support

### Stripe
- Supports 135+ currencies
- Set in payment intent creation

### PayPal
- Supports 100+ currencies
- Automatically handles conversion

### Mobile Money (Airtel/MTN)
- Local currencies only:
  - Airtel: UGX, TZS, KES
  - MTN: UGX, GHS, XAF, NGN, etc.

### Bank Transfer
- Any customer bank currency
- You handle conversion manually

---

## Best Practices

1. **Display Available Methods**: Show only methods available in customer's country
2. **Provide Clear Instructions**: Especially for manual methods (bank transfer, COD)
3. **Error Handling**: Always show clear error messages
4. **Security**: Never store sensitive payment data locally
5. **Testing**: Use sandbox credentials before going live
6. **Monitoring**: Log all payment transactions
7. **Customer Support**: Have contact info ready for payment issues

---

## Testing Payment Methods

### Stripe Test Cards
- Success: `4242 4242 4242 4242`
- Declined: `4000 0000 0000 0002`
- Any 3-digit CVC, any future expiry

### PayPal Sandbox
- Use sandbox account credentials
- No real money involved

### Mobile Money
- Contact provider for test credentials
- Usually have sandbox environment

### Bank Transfer
- Test with small amounts first

### Cash on Delivery
- Test end-to-end order flow

---

## Troubleshooting

| Issue | Solution |
|-------|----------|
| Payment method not showing | Check `.env` for API keys |
| PayPal redirect failing | Verify `PAYPAL_ENVIRONMENT` setting |
| Mobile money not working | Check phone number format, ensure internet connection |
| Webhook not receiving | Verify endpoint URL, check firewall settings |
| Refund failing | Check provider balance, verify transaction ID |

---

## Support

For payment integration questions:
- Stripe: https://stripe.com/docs
- PayPal: https://developer.paypal.com/docs
- Airtel: https://airtel.africa/business/airtel-money
- MTN: https://www.mtn.com

For platform support, contact: support@lyngallery.com