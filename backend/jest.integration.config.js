// Integration tests: real Oracle. Settings come from .env.test (see .env.test.example).
export default {
  testEnvironment: 'node',
  transform: {},
  testMatch: ['<rootDir>/test/integration/**/*.test.js'],
  testTimeout: 30000,
};
