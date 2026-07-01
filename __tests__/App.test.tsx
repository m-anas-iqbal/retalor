jest.mock('react-native-config', () => ({
  APP_BASE_URL: 'http://10.0.2.2:8000',
}));

/**
 * @format
 */

jest.mock('react-native-image-picker', () => ({
  launchImageLibrary: jest.fn().mockResolvedValue({assets: []}),
}));

jest.mock('@react-native-documents/picker', () => ({
  pick: jest.fn().mockResolvedValue([
    {
      uri: 'file:///products.csv',
      type: 'text/csv',
      name: 'products.csv',
    },
  ]),
  types: {
    csv: 'text/csv',
    plainText: 'text/plain',
  },
}));

import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import App from '../App';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

test('renders correctly', async () => {
  let renderer: ReactTestRenderer.ReactTestRenderer;

  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(<App />);
  });

  await ReactTestRenderer.act(async () => {
    jest.runOnlyPendingTimers();
  });

  await ReactTestRenderer.act(async () => {
    renderer.unmount();
  });
});



