/**
 * @format
 *
 * Verifies native Android system status bar safe-area isolation:
 * - Single root StatusBar, never hidden, dark-content in light mode
 * - Dedicated #FFFFFF safe-area backdrop matching device top inset (incl. notches)
 * - Inner navigation tree receives top: 0 while preserving bottom/left/right insets
 */

import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { StatusBar, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import App from '../App';

const MOCK_METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 44, left: 4, right: 4, bottom: 20 },
};

jest.mock('react-native-safe-area-context', () => {
  const react = require('react');
  const actual = jest.requireActual('react-native-safe-area-context');
  return {
    ...actual,
    SafeAreaProvider: ({ children }: { children: React.ReactNode }) =>
      react.createElement(actual.SafeAreaProvider, { initialMetrics: MOCK_METRICS }, children),
  };
});

let capturedInnerInsets: ReturnType<typeof useSafeAreaInsets> | null = null;

jest.mock('../src/navigation/RootNavigator', () => {
  const react = require('react');
  const { Text: RNText } = require('react-native');
  const { useSafeAreaInsets: useInsets } = require('react-native-safe-area-context');
  return function MockRootNavigator() {
    capturedInnerInsets = useInsets();
    return react.createElement(RNText, { testID: 'mock-screen' }, 'Screen');
  };
});

jest.mock('../src/context/AuthContext', () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

jest.mock('../src/context/PrescriptionCreditsContext', () => ({
  PrescriptionCreditsProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

describe('Patient App — StatusBar & SafeArea separation', () => {
  beforeEach(async () => {
    capturedInnerInsets = null;
    await AsyncStorage.clear();
  });

  it('uses a visible white status bar with dark icons in light mode and prevents top overlap', async () => {
    await AsyncStorage.setItem('slovecare_theme_preference', 'light');

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await ReactTestRenderer.act(async () => {
      renderer = ReactTestRenderer.create(<App />);
    });

    const statusBars = renderer.root.findAllByType(StatusBar);
    expect(statusBars).toHaveLength(1);
    expect(statusBars[0].props.hidden).toBe(false);
    expect(statusBars[0].props.barStyle).toBe('dark-content');

    const spacer = renderer.root.findByProps({ testID: 'status-bar-safe-area' });
    const spacerStyle = StyleSheet.flatten(spacer.props.style);
    expect(spacerStyle.height).toBe(44);
    expect(spacerStyle.backgroundColor).toBe('#FFFFFF');

    expect(capturedInnerInsets).toEqual({ top: 0, left: 4, right: 4, bottom: 20 });
    expect(renderer.root.findByProps({ testID: 'mock-screen' })).toBeTruthy();
  });

  it('uses light icons on dark surface in dark mode', async () => {
    await AsyncStorage.setItem('slovecare_theme_preference', 'dark');

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await ReactTestRenderer.act(async () => {
      renderer = ReactTestRenderer.create(<App />);
    });

    const statusBars = renderer.root.findAllByType(StatusBar);
    expect(statusBars).toHaveLength(1);
    expect(statusBars[0].props.hidden).toBe(false);
    expect(statusBars[0].props.barStyle).toBe('light-content');

    const spacer = renderer.root.findByProps({ testID: 'status-bar-safe-area' });
    const spacerStyle = StyleSheet.flatten(spacer.props.style);
    expect(spacerStyle.height).toBe(44);
    expect(spacerStyle.backgroundColor).toBe('#070C14');
  });
});
