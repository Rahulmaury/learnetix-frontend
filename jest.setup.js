// Jest setup: mock native modules that require native runtime
import 'react-native-gesture-handler/jestSetup';

jest.mock('react-native-reanimated', () => {
  const Reanimated = require('react-native-reanimated/mock');
  // reanimated v2 mock fix
  Reanimated.default = Reanimated;
  Reanimated.__getValue = () => 0;
  return Reanimated;
});

// Silence the warning: Animated: `useNativeDriver` is not supported
try {
  jest.mock('react-native/Libraries/Animated/src/NativeAnimatedHelper');
} catch (e) {
  // ignore if path doesn't exist for this RN version
}

// Mock AsyncStorage for tests (simple mock)
try {
  jest.mock('@react-native-async-storage/async-storage', () => ({
    setItem: jest.fn(() => Promise.resolve(null)),
    getItem: jest.fn(() => Promise.resolve(null)),
    removeItem: jest.fn(() => Promise.resolve(null)),
    clear: jest.fn(() => Promise.resolve(null)),
  }));
} catch (e) {
  // ignore
}
