process.env.LOG_LEVEL = 'fatal';

module.exports = {
  preset: 'ts-jest',
  modulePathIgnorePatterns: ['dist'],
  testEnvironment: 'node',
};
