const nodemailer = require('nodemailer');
const ejs = require('ejs');
const path = require('path');

class EmailService {
  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST || 'smtp.gmail.com',
      port: process.env.EMAIL_PORT || 587,
      secure: process.env.EMAIL_SECURE === 'true',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      }
    });
  }

  // Render EJS template
  async renderTemplate(templateName, data) {
    const templatePath = path.join(__dirname, '../views', `${templateName}.ejs`);
    return await ejs.renderFile(templatePath, data);
  }

  // Send email
  async sendEmail(to, subject, html, text = null) {
    try {
      const mailOptions = {
        from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
        to,
        subject,
        html,
        ...(text && { text })
      };

      const info = await this.transporter.sendMail(mailOptions);
      console.log('Email sent:', info.messageId);
      return { success: true, messageId: info.messageId };
    } catch (error) {
      console.error('Email sending failed:', error);
      return { success: false, error: error.message };
    }
  }

  // Send order confirmation
  async sendOrderConfirmation(order, customerEmail) {
    try {
      const html = await this.renderTemplate('order-confirmation', {
        customerName: order.customer?.name || order.guestEmail?.split('@')[0] || 'Valued Customer',
        orderNumber: order.orderNumber,
        orderDate: new Date(order.createdAt).toLocaleDateString(),
        items: order.items,
        subtotal: order.subtotal || 0,
        shipping: order.shipping?.cost || 0,
        total: order.total,
        shippingAddress: order.shippingAddress || order.customer
      });

      return await this.sendEmail(
        customerEmail,
        `Order Confirmation - ${order.orderNumber}`,
        html
      );
    } catch (error) {
      console.error('Order confirmation email failed:', error);
      return { success: false, error: error.message };
    }
  }

  // Send welcome email
  async sendWelcomeEmail(user) {
    try {
      const html = await this.renderTemplate('welcome-email', {
        name: user.name,
        galleryUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
        unsubscribeUrl: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/unsubscribe?email=${encodeURIComponent(user.email)}`
      });

      return await this.sendEmail(
        user.email,
        'Welcome to Lyn\'s Art Gallery!',
        html
      );
    } catch (error) {
      console.error('Welcome email failed:', error);
      return { success: false, error: error.message };
    }
  }

  // Send password reset email
  async sendPasswordResetEmail(user, resetToken) {
    try {
      const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/reset-password?token=${resetToken}`;

      const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Password Reset Request</h2>
          <p>Hello ${user.name},</p>
          <p>You requested a password reset for your Lyn's Art Gallery account.</p>
          <p>Click the link below to reset your password:</p>
          <a href="${resetUrl}" style="background: #3498db; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block; margin: 20px 0;">Reset Password</a>
          <p>This link will expire in 1 hour.</p>
          <p>If you didn't request this, please ignore this email.</p>
          <p>Best regards,<br>Lyn's Art Gallery Team</p>
        </div>
      `;

      return await this.sendEmail(
        user.email,
        'Password Reset Request',
        html
      );
    } catch (error) {
      console.error('Password reset email failed:', error);
      return { success: false, error: error.message };
    }
  }
}

module.exports = new EmailService();