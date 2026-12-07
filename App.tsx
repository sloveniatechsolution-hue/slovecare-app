/**
 * SloveCare — Android app entry point.
 * Providers → Navigation → Animated Splash.
 */


import React, { useMemo } from 'react';
import { StatusBar, StyleSheet, View } from 'react-native';
import {
  SafeAreaInsetsContext,
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { AuthProvider } from './src/context/AuthContext';
import { PrescriptionCreditsProvider } from './src/context/PrescriptionCreditsContext';
import RootNavigator from './src/navigation/RootNavigator';
import { colors } from './src/theme/theme';
import { ThemeProvider, useThemePreference } from './src/theme/ThemeContext';

function AppContent(): React.JSX.Element {
  const { dark } = useThemePreference();
  const insets = useSafeAreaInsets();
  const statusBarBg = dark ? colors.background : '#FFFFFF';
  const innerInsets = useMemo(() => ({ ...insets, top: 0 }), [insets]);

  return (
    <View style={[styles.root, { backgroundColor: statusBarBg }]}>
      {/*
        Native Android system status bar stays visible and separate above all
        screens: white background with dark icons in light mode, dark surface
        with light icons in dark mode.
      */}
      <StatusBar barStyle={dark ? 'light-content' : 'dark-content'} hidden={false} />
      <View
        testID="status-bar-safe-area"
        style={{ height: insets.top, backgroundColor: statusBarBg }}
      />
      <View style={[styles.content, { backgroundColor: colors.background }]}>
        <SafeAreaInsetsContext.Provider value={innerInsets}>
          <RootNavigator />
        </SafeAreaInsetsContext.Provider>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { flex: 1 },
});

function App(): React.JSX.Element {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          {/* Prescription Reader credits (3 free → ₹19 / 10 reads) app-wide. */}
          <PrescriptionCreditsProvider><AppContent /></PrescriptionCreditsProvider>
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

export default App;
