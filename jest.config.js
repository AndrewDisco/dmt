module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/tests/unit/**/*.test.js', '**/tests/integration/**/*.test.js'],
  collectCoverageFrom: [
    'src/main/modules/**/*.js',
    '!src/main/modules/**/index.js'
  ],
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'lcov', 'html'],
  verbose: true,
  testTimeout: 10000,
  // Ignore electron-specific modules in tests
  modulePathIgnorePatterns: [
    '<rootDir>/dist/',
    '<rootDir>/node_modules/'
  ],
  // Mock electron modules
  moduleNameMapper: {
    '^electron$': '<rootDir>/tests/mocks/electron.js'
  }
};
