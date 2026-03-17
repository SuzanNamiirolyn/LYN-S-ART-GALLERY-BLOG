module.exports = {
  testEnvironment: 'node',
  setupFilesAfterEnv: ['<rootDir>/__tests__/setup.js'],
  testMatch: ['**/__tests__/**/*.test.js'],
  collectCoverageFrom: [
    '*.js',
    'routes/*.js',
    'models/*.js',
    'services/*.js',
    '!node_modules/**',
    '!__tests__/**'
  ]
};