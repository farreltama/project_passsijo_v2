// API tests: the real Express app with in-memory fake repositories. No database needed.
export default {
  testEnvironment: 'node',
  transform: {},
  testMatch: ['<rootDir>/test/api/**/*.test.js'],
};
