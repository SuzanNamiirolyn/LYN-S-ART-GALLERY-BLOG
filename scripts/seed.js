const mongoose = require('mongoose');
const User = require('../models/User');
const Product = require('../models/Product');
require('dotenv').config();

const seedData = {
  users: [
    {
      name: 'Lyn Sue',
      email: 'admin@lyngallery.com',
      password: 'AdminPass123!',
      role: 'admin',
      isActive: true,
      emailVerified: true
    },
    {
      name: 'John Doe',
      email: 'john@example.com',
      password: 'Password123!',
      role: 'user',
      isActive: true,
      emailVerified: true
    }
  ],

  products: [
    {
      title: 'Abstract Blue Harmony',
      description: 'Contemporary abstract painting with deep blue tones and textured finish. This piece captures the essence of tranquility and depth, perfect for modern art enthusiasts.',
      shortDescription: 'Contemporary abstract painting with deep blue tones',
      price: 299.99,
      images: [
        {
          url: 'images/blue.jpg',
          alt: 'Abstract Blue Harmony painting',
          isPrimary: true
        }
      ],
      category: 'paintings',
      tags: ['abstract', 'blue', 'contemporary', 'textured'],
      artist: {
        name: 'Lyn Sue',
        bio: 'Contemporary artist specializing in abstract and mixed media works.'
      },
      dimensions: {
        width: 24,
        height: 36,
        unit: 'inches'
      },
      medium: 'acrylic',
      year: 2024,
      inventory: {
        quantity: 1,
        sku: 'ABH-001',
        trackInventory: true
      },
      shipping: {
        weight: 5,
        dimensions: {
          length: 30,
          width: 4,
          height: 26
        },
        requiresSpecialHandling: false,
        shippingClass: 'standard'
      },
      status: 'active',
      featured: true,
      bestseller: true
    },
    {
      title: 'Modern Expression',
      description: 'Vibrant modern art piece showcasing bold colors and dynamic composition. A striking addition to any contemporary art collection.',
      shortDescription: 'Vibrant modern art with bold colors',
      price: 459.99,
      images: [
        {
          url: 'images/a.jpg',
          alt: 'Modern Expression painting',
          isPrimary: true
        }
      ],
      category: 'paintings',
      tags: ['modern', 'vibrant', 'bold', 'contemporary'],
      artist: {
        name: 'Lyn Sue'
      },
      dimensions: {
        width: 30,
        height: 40,
        unit: 'inches'
      },
      medium: 'mixed-media',
      year: 2024,
      inventory: {
        quantity: 1,
        sku: 'ME-002',
        trackInventory: true
      },
      shipping: {
        weight: 8,
        dimensions: {
          length: 42,
          width: 6,
          height: 32
        },
        requiresSpecialHandling: false,
        shippingClass: 'large'
      },
      status: 'active',
      featured: true
    },
    {
      title: 'Digital Fusion Print',
      description: 'High-quality digital art print combining technology and traditional art forms. Limited edition giclee print on premium paper.',
      shortDescription: 'Digital art print combining tech and tradition',
      price: 149.99,
      images: [
        {
          url: 'images/digital art.webp',
          alt: 'Digital Fusion Print',
          isPrimary: true
        }
      ],
      category: 'prints',
      tags: ['digital', 'print', 'limited-edition', 'giclee'],
      artist: {
        name: 'Lyn Sue'
      },
      dimensions: {
        width: 18,
        height: 24,
        unit: 'inches'
      },
      medium: 'digital',
      year: 2024,
      inventory: {
        quantity: 25,
        sku: 'DFP-003',
        trackInventory: true
      },
      shipping: {
        weight: 2,
        dimensions: {
          length: 26,
          width: 2,
          height: 20
        },
        requiresSpecialHandling: false,
        shippingClass: 'standard'
      },
      status: 'active',
      featured: false
    },
    {
      title: 'Urban Movement',
      description: 'Limited edition photography capturing the essence of modern urban art movements. Shot in downtown metropolitan areas.',
      shortDescription: 'Urban photography capturing modern art movements',
      price: 199.99,
      images: [
        {
          url: 'images/mov6.jpg',
          alt: 'Urban Movement photography',
          isPrimary: true
        }
      ],
      category: 'photography',
      tags: ['urban', 'photography', 'street-art', 'limited-edition'],
      artist: {
        name: 'Lyn Sue'
      },
      dimensions: {
        width: 16,
        height: 20,
        unit: 'inches'
      },
      medium: 'photography',
      year: 2024,
      inventory: {
        quantity: 10,
        sku: 'UM-004',
        trackInventory: true
      },
      shipping: {
        weight: 3,
        dimensions: {
          length: 22,
          width: 3,
          height: 18
        },
        requiresSpecialHandling: false,
        shippingClass: 'standard'
      },
      status: 'active',
      featured: false
    },
    {
      title: 'Floral Symphony',
      description: 'Beautiful floral art painting with vibrant colors and delicate brushwork. A celebration of nature\'s beauty in artistic form.',
      shortDescription: 'Beautiful floral painting with vibrant colors',
      price: 349.99,
      images: [
        {
          url: 'images/flower.jpg',
          alt: 'Floral Symphony painting',
          isPrimary: true
        }
      ],
      category: 'paintings',
      tags: ['floral', 'nature', 'vibrant', 'delicate'],
      artist: {
        name: 'Lyn Sue'
      },
      dimensions: {
        width: 20,
        height: 30,
        unit: 'inches'
      },
      medium: 'watercolor',
      year: 2024,
      inventory: {
        quantity: 1,
        sku: 'FS-005',
        trackInventory: true
      },
      shipping: {
        weight: 4,
        dimensions: {
          length: 32,
          width: 4,
          height: 22
        },
        requiresSpecialHandling: false,
        shippingClass: 'standard'
      },
      status: 'active',
      featured: true
    },
    {
      title: 'Emotional Portrait',
      description: 'Handcrafted sculpture capturing deep emotion and human expression. A powerful piece that speaks to the soul.',
      shortDescription: 'Emotional portrait sculpture',
      price: 599.99,
      images: [
        {
          url: 'images/8.webp',
          alt: 'Emotional Portrait sculpture',
          isPrimary: true
        }
      ],
      category: 'sculptures',
      tags: ['sculpture', 'portrait', 'emotional', 'handcrafted'],
      artist: {
        name: 'Lyn Sue'
      },
      dimensions: {
        width: 8,
        height: 12,
        depth: 6,
        unit: 'inches'
      },
      weight: {
        value: 15,
        unit: 'lbs'
      },
      medium: 'sculpture',
      year: 2024,
      inventory: {
        quantity: 1,
        sku: 'EP-006',
        trackInventory: true
      },
      shipping: {
        weight: 20,
        dimensions: {
          length: 18,
          width: 12,
          height: 14
        },
        requiresSpecialHandling: true,
        shippingClass: 'fragile'
      },
      status: 'active',
      featured: false
    }
  ]
};

async function seedDatabase() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/artgallery');
    console.log('Connected to MongoDB');

    // Clear existing data
    console.log('Clearing existing data...');
    await User.deleteMany({});
    await Product.deleteMany({});

    // Seed users
    console.log('Seeding users...');
    const hashedUsers = await Promise.all(
      seedData.users.map(async (user) => {
        const hashedUser = { ...user };
        // Password will be hashed by the pre-save middleware
        return hashedUser;
      })
    );

    const createdUsers = await User.insertMany(hashedUsers);
    console.log(`Created ${createdUsers.length} users`);

    // Seed products
    console.log('Seeding products...');
    const createdProducts = await Product.insertMany(seedData.products);
    console.log(`Created ${createdProducts.length} products`);

    console.log('Database seeded successfully!');
    console.log('\nAdmin login credentials:');
    console.log('Email: admin@lyngallery.com');
    console.log('Password: AdminPass123!');

  } catch (error) {
    console.error('Error seeding database:', error);
  } finally {
    await mongoose.connection.close();
    console.log('Database connection closed');
  }
}

// Run seeder if called directly
if (require.main === module) {
  seedDatabase();
}

module.exports = seedDatabase;