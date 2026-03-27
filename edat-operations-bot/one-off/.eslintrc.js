module.exports = {
  extends: [
    'eslint:recommended',
    'airbnb-base',
  ],
  env: {
    node: true,
  },
  parserOptions: {
    ecmaVersion: 2019,
  },
  rules: {
    'no-restricted-syntax': ['off', 'iterators/generators'],
    'no-console': 'off',
    'no-await-in-loop': 'off',
  },
};
