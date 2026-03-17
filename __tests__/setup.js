require('dotenv').config();

// Mock MongoDB connection
const mockSchema = function(definition) {
  this.definition = definition;
  this.methods = {};
  this.statics = {};
  this.pre = jest.fn();
  this.post = jest.fn();
  this.index = jest.fn();
  this.virtual = jest.fn().mockReturnValue({
    get: jest.fn()
  });
};

mockSchema.Types = {
  ObjectId: 'ObjectId'
};

jest.mock('mongoose', () => ({
  connect: jest.fn().mockResolvedValue({}),
  connection: {
    close: jest.fn().mockResolvedValue({})
  },
  Schema: mockSchema,
  model: jest.fn().mockReturnValue({
    findById: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn()
  })
}));

// Mock session store
jest.mock('connect-mongo', () => ({
  create: jest.fn().mockReturnValue({
    on: jest.fn()
  })
}));

// Mock email service to avoid actual email sending in tests
jest.mock('../services/emailService', () => ({
  sendWelcomeEmail: jest.fn().mockResolvedValue(true),
  sendOrderConfirmation: jest.fn().mockResolvedValue(true)
}));

// Mock nodemailer
jest.mock('nodemailer', () => ({
  createTransport: jest.fn().mockReturnValue({
    sendMail: jest.fn().mockResolvedValue({ messageId: 'test-message-id' })
  })
}));

// Set test environment
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret';
process.env.SESSION_SECRET = 'test-session-secret';
process.env.MONGODB_URI = 'mongodb://localhost:27017/test';