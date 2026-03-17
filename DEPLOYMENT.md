# Deployment Guide for Lyn's Art Gallery E-Commerce Platform

## Prerequisites

Before deploying, ensure you have:

1. **MongoDB Database**
   - Local MongoDB instance, or
   - MongoDB Atlas cloud database (recommended for production)

2. **Stripe Account**
   - Sign up at https://stripe.com
   - Get your publishable and secret keys

3. **Email Service**
   - Gmail account, or
   - SendGrid, Mailgun, etc.

4. **Domain Name** (for production)
   - Purchase from any domain registrar

## Local Development Setup

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment
```bash
cp .env.example .env
```

Edit `.env` with your settings:
```env
NODE_ENV=development
PORT=3000
MONGODB_URI=mongodb://localhost:27017/artgallery
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
SESSION_SECRET=your-super-secret-session-key-change-this-in-production
STRIPE_PUBLISHABLE_KEY=pk_test_your_publishable_key_here
STRIPE_SECRET_KEY=sk_test_your_secret_key_here
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret_here
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_SECURE=false
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
EMAIL_FROM=your-email@gmail.com
FRONTEND_URL=http://localhost:3000
ADMIN_EMAIL=admin@lyngallery.com
ADMIN_PASSWORD=change-this-password
```

### 3. Start MongoDB
```bash
# If using local MongoDB
mongod
```

### 4. Seed Database
```bash
npm run seed
```

### 5. Start Development Server
```bash
npm run dev
```

Visit http://localhost:3000

## Production Deployment

### Option 1: Heroku (Easiest)

1. **Create Heroku App**
   ```bash
   heroku create your-app-name
   ```

2. **Set Environment Variables**
   ```bash
   heroku config:set NODE_ENV=production
   heroku config:set MONGODB_URI=your_mongodb_atlas_uri
   heroku config:set JWT_SECRET=your_production_jwt_secret
   heroku config:set SESSION_SECRET=your_production_session_secret
   heroku config:set STRIPE_PUBLISHABLE_KEY=pk_live_your_key
   heroku config:set STRIPE_SECRET_KEY=sk_live_your_key
   heroku config:set EMAIL_USER=your_email@gmail.com
   heroku config:set EMAIL_PASS=your_app_password
   heroku config:set FRONTEND_URL=https://your-app-name.herokuapp.com
   ```

3. **Deploy**
   ```bash
   git push heroku main
   ```

4. **Seed Production Database**
   ```bash
   heroku run npm run seed
   ```

### Option 2: DigitalOcean App Platform

1. **Connect Repository**
   - Go to DigitalOcean App Platform
   - Connect your GitHub repository

2. **Configure Environment**
   - Set all environment variables as above
   - Set MONGODB_URI to your MongoDB Atlas connection string

3. **Deploy**
   - App Platform will automatically build and deploy

### Option 3: VPS (Ubuntu/Debian)

1. **Server Setup**
   ```bash
   # Update system
   sudo apt update && sudo apt upgrade

   # Install Node.js
   curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
   sudo apt-get install -y nodejs

   # Install PM2
   sudo npm install -g pm2

   # Install Nginx
   sudo apt install nginx
   ```

2. **Configure Nginx**
   ```nginx
   # /etc/nginx/sites-available/your-domain
   server {
       listen 80;
       server_name your-domain.com www.your-domain.com;

       location / {
           proxy_pass http://localhost:3000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_set_header X-Real-IP $remote_addr;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
           proxy_set_header X-Forwarded-Proto $scheme;
           proxy_cache_bypass $http_upgrade;
       }
   }
   ```

3. **SSL Certificate (Let's Encrypt)**
   ```bash
   sudo apt install certbot python3-certbot-nginx
   sudo certbot --nginx -d your-domain.com -d www.your-domain.com
   ```

4. **Deploy Application**
   ```bash
   # Clone repository
   git clone your-repo-url
   cd lyn-art-gallery-ecommerce

   # Install dependencies
   npm install --production

   # Create .env file
   nano .env

   # Start with PM2
   pm2 start server.js --name "art-gallery"
   pm2 startup
   pm2 save
   ```

## Stripe Configuration

### 1. Webhook Setup
For production, set up Stripe webhooks:

1. Go to Stripe Dashboard > Webhooks
2. Add endpoint: `https://yourdomain.com/api/payments/webhook`
3. Select events:
   - `payment_intent.succeeded`
   - `payment_intent.payment_failed`
4. Copy webhook secret to `STRIPE_WEBHOOK_SECRET`

### 2. Test Payments
Use Stripe test cards:
- Success: `4242 4242 4242 4242`
- Declined: `4000 0000 0000 0002`

## Database Setup

### MongoDB Atlas (Recommended)

1. **Create Cluster**
   - Go to https://cloud.mongodb.com
   - Create a free cluster

2. **Create Database User**
   - Go to Database Access
   - Add new user with read/write permissions

3. **Whitelist IP**
   - Go to Network Access
   - Add your server IP (0.0.0.0/0 for development)

4. **Get Connection String**
   - Go to Clusters > Connect
   - Copy connection string and update `.env`

## Email Configuration

### Gmail Setup
1. Enable 2-factor authentication
2. Generate App Password
3. Use App Password in `EMAIL_PASS`

### SendGrid (Alternative)
1. Sign up at https://sendgrid.com
2. Create API key
3. Update email configuration in code

## Monitoring & Maintenance

### PM2 Commands
```bash
pm2 list                    # List processes
pm2 restart art-gallery     # Restart app
pm2 stop art-gallery        # Stop app
pm2 logs art-gallery        # View logs
pm2 monit                   # Monitor resources
```

### Backup Strategy
```bash
# Database backup
mongodump --db artgallery --out /path/to/backup

# File backup (if storing uploads locally)
tar -czf backup.tar.gz /path/to/uploads
```

### Security Checklist
- [ ] Change default admin password
- [ ] Use strong JWT secrets
- [ ] Enable HTTPS
- [ ] Set up firewall rules
- [ ] Regular security updates
- [ ] Monitor for vulnerabilities

## Troubleshooting

### Common Issues

1. **Port already in use**
   ```bash
   lsof -i :3000
   kill -9 <PID>
   ```

2. **MongoDB connection failed**
   - Check connection string
   - Verify network access
   - Check credentials

3. **Stripe payments not working**
   - Verify API keys
   - Check webhook endpoint
   - Test with Stripe dashboard

4. **Emails not sending**
   - Check SMTP settings
   - Verify app password
   - Check spam folder

### Logs
```bash
# PM2 logs
pm2 logs art-gallery

# Nginx logs
sudo tail -f /var/log/nginx/error.log
sudo tail -f /var/log/nginx/access.log
```

## Performance Optimization

1. **Enable Compression**
   - Already configured in server.js

2. **Database Indexing**
   - Indexes are created automatically

3. **Caching**
   - Consider Redis for session storage in production

4. **CDN**
   - Use CloudFlare or AWS CloudFront for static assets

## Support

For issues or questions:
1. Check the logs
2. Review environment configuration
3. Test with development setup first
4. Create an issue in the repository

---

**Your e-commerce platform is now ready to accept customers! 🎨🛒**