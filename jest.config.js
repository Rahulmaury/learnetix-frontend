module.exports = {
  preset: 'react-native',
  transformIgnorePatterns: [
    'node_modules/(?!(react-native|@react-native|@react-navigation|@react-native-async-storage|react-native-gesture-handler|react-native-reanimated)/)'
  ],
  setupFiles: ['<rootDir>/jest.setup.js'],
};
