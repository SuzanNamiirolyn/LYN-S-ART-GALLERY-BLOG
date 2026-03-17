const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
require('dotenv').config();

async function createAdminUser() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/artgallery');
    console.log('Connected to MongoDB');

    // Check if admin user already exists
    const existingAdmin = await User.findOne({ email: 'admin@lyngallery.com' });
    if (existingAdmin) {
      console.log('Admin user already exists!');
      console.log('Email: admin@lyngallery.com');
      console.log('Password: AdminPass123!');
      return;
    }

    // Hash password
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash('AdminPass123!', saltRounds);

    // Create admin user
    const adminUser = new User({
      name: 'Lyn Sue',
      email: 'admin@lyngallery.com',
      password: hashedPassword,
      role: 'admin'
    });

    await adminUser.save();
    console.log('Admin user created successfully!');
    console.log('Email: admin@lyngallery.com');
    console.log('Password: AdminPass123!');
    console.log('Role: admin');

  } catch (error) {
    console.error('Error creating admin user:', error.message);
  } finally {
    await mongoose.connection.close();
    console.log('Database connection closed');
  }
}

createAdminUser();