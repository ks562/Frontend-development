module.exports = {
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/src/$1",
    "^~/(.*)$": "<rootDir>/src/$1",
    "^vue$": "vue/dist/vue.common.js",
  },
  roots: ["<rootDir>/src"],
  moduleFileExtensions: ["ts", "js", "vue", "json"],
  watchPathIgnorePatterns: ["(/build/.*)", "(/__mocks__/.*)"],
  testPathIgnorePatterns: ["(/build/.*)", "(/__mocks__/.*)"],
  transform: {
    "^.+\\.ts$": "ts-jest",
    "^.+\\.js$": "babel-jest",
    ".*\\.(vue)$": "vue-jest",
  },
  collectCoverage: true,
};
