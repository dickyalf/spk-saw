/**
 * Config khusus unit test: hanya pure function & middleware (tanpa DB/network),
 * jadi tidak perlu MongoMemoryServer -> jauh lebih cepat dari test:integration.
 */
module.exports = {
  testEnvironment: 'node',
  setupFiles: ['<rootDir>/tests/setup/env.js'],
  testMatch: [
    '<rootDir>/tests/unit/**/*.test.js',
    '<rootDir>/tests/saw.test.js',
  ],
  verbose: true,
};
