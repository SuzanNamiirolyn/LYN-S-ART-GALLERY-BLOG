# Lyn's Art Gallery E-Commerce Platform

A full-stack e-commerce platform built for an art gallery blog, featuring product management, user authentication, payment processing, and admin dashboard.

## Features

- 🖼️ **Art Gallery Showcase**: Display paintings, prints, photography, and sculptures
- 🛒 **E-Commerce Functionality**: Complete shopping cart and checkout system
- 💳 **Payment Integration**: Stripe payment processing
- 👤 **User Authentication**: Registration, login, and profile management
- 📊 **Admin Dashboard**: Product and order management
- 📱 **Responsive Design**: Mobile-friendly interface
- 🎨 **Theme Support**: Light/dark mode toggle
- 📧 **Email Notifications**: Order confirmations and updates
- 🔍 **Search & Filtering**: Advanced product search and filtering

## User Authentication System

The application includes a complete user authentication system with the following features:

### User Registration & Login
- User registration with email verification
- Secure login with JWT tokens
- Password hashing with bcrypt
- Session management

### User Roles
- **User**: Regular customers who can browse, purchase, and manage their profiles
- **Admin**: Super users with access to the admin dashboard for managing products, orders, and users

### Default Admin Account
- **Email**: admin@lyngallery.com
- **Password**: AdminPass123!
- **Role**: admin

### Authentication Features
- JWT-based authentication
- Protected routes for admin functionality
- User profile management
- Secure logout functionality

## Tech Stack

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MongoDB** - Database
- **Mongoose** - ODM for MongoDB
- **JWT** - Authentication
- **Stripe** - Payment processing
- **Nodemailer** - Email sending

### Frontend
- **HTML5/CSS3** - Structure and styling
- **JavaScript (ES6+)** - Client-side logic
- **EJS** - Admin panel templates
- **Chart.js** - Data visualization

## Prerequisites

- Node.js (v16 or higher)
- MongoDB (local or cloud instance)
- Stripe account for payments
- SMTP service for emails (Gmail, SendGrid, etc.)

## Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd lyn-art-gallery-ecommerce
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Setup**
   ```bash
   cp .env.example .env
   ```

   Edit `.env` with your configuration:
   ```env
   NODE_ENV=development
   PORT=3000
   MONGODB_URI=mongodb://localhost:27017/artgallery
   JWT_SECRET=your-super-secret-jwt-key
   SESSION_SECRET=your-super-secret-session-key
   STRIPE_PUBLISHABLE_KEY=pk_test_your_key
   STRIPE_SECRET_KEY=sk_test_your_key
   EMAIL_USER=your-email@gmail.com
   EMAIL_PASS=your-app-password
   ```

4. **Database Setup**
   ```bash
   # Start MongoDB (if running locally)
   mongod

   # Seed the database
   npm run seed
   ```

5. **Start the server**
   ```bash
   # Development mode
   npm run dev

   # Production mode
   npm start
   ```

6. **Access the application**
   - Frontend: http://localhost:3000
   - Admin Panel: http://localhost:3000/admin

## Admin Access

After seeding the database, use these credentials to access the admin panel:

- **Email**: admin@lyngallery.com
- **Password**: AdminPass123!

## User Authentication System

The application includes a complete frontend login system with the following features:

### Frontend Authentication
- **Login Modal**: Click "Login" in the navigation to access login/register forms
- **User Registration**: New users can create accounts
- **Persistent Sessions**: Users stay logged in across browser sessions
- **User Profile**: Logged-in users see their name in the navigation
- **Logout**: Secure logout functionality

### How to Use the Login System

1. **For New Users**:
   - Click "Login" in the navigation bar
   - Click "Register" tab
   - Fill in name, email, and password
   - Click "Register"

2. **For Existing Users**:
   - Click "Login" in the navigation bar
   - Enter email and password
   - Click "Login"

3. **For Admin Access**:
   - Use the default admin credentials above
   - Access admin dashboard at `/admin`

### Authentication Features
- JWT token-based authentication
- Form validation
- Error handling and user feedback
- Responsive design (works on mobile)
- Dark/light theme support
- Secure password requirements (minimum 6 characters)

## API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/profile` - Update profile

### Products
- `GET /api/products` - Get all products (with filtering)
- `GET /api/products/:id` - Get single product
- `POST /api/products` - Create product (admin)
- `PUT /api/products/:id` - Update product (admin)
- `DELETE /api/products/:id` - Delete product (admin)

### Orders
- `POST /api/orders` - Create order
- `GET /api/orders` - Get user orders
- `GET /api/orders/:id` - Get single order

### Payments
- `POST /api/payments/create-payment-intent` - Create Stripe payment intent
- `POST /api/payments/confirm-payment` - Confirm payment

### Admin
- `GET /admin/dashboard` - Dashboard statistics
- `GET /admin/products` - All products (admin)
- `GET /admin/orders` - All orders (admin)
- `GET /admin/customers` - All customers (admin)

## Project Structure

```
lyn-art-gallery-ecommerce/
├── models/                 # Database models
│   ├── User.js
│   ├── Product.js
│   └── Order.js
├── routes/                 # API routes
│   ├── auth.js
│   ├── products.js
│   ├── orders.js
│   ├── payments.js
│   └── admin.js
├── middleware/             # Custom middleware
│   └── auth.js
├── views/                  # EJS templates
│   └── admin-dashboard.ejs
├── scripts/                # Utility scripts
│   └── seed.js
├── images/                 # Static images
├── index.html             # Main HTML file
├── server.js              # Express server
├── package.json
├── .env.example
└── README.md
```

## Payment Setup

1. **Create a Stripe account** at https://stripe.com
2. **Get your API keys** from the Stripe dashboard
3. **Add webhook endpoint** (optional for production):
   - URL: `https://yourdomain.com/api/payments/webhook`
   - Events: `payment_intent.succeeded`, `payment_intent.payment_failed`

## Email Configuration

For email notifications, configure SMTP settings in `.env`:

```env
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_SECURE=false
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
```

## Deployment

### Environment Variables for Production
```env
NODE_ENV=production
MONGODB_URI=mongodb+srv://...
STRIPE_PUBLISHABLE_KEY=pk_live_...
STRIPE_SECRET_KEY=sk_live_...
FRONTEND_URL=https://yourdomain.com
```

### Deployment Steps
1. Set up a MongoDB database (MongoDB Atlas recommended)
2. Configure environment variables
3. Set up Stripe webhook endpoint
4. Deploy to hosting service (Heroku, DigitalOcean, AWS, etc.)
5. Configure domain and SSL certificate

## Development

### Available Scripts
- `npm start` - Start production server
- `npm run dev` - Start development server with nodemon
- `npm run seed` - Seed database with sample data
- `npm test` - Run tests

### Code Style
- Use ESLint for JavaScript linting
- Follow standard naming conventions
- Add JSDoc comments for functions
- Use async/await for asynchronous operations

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License.

## Support

For support or questions, please contact the development team or create an issue in the repository.

---

**Built with ❤️ for art lovers everywhere**