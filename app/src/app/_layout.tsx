import React, { useEffect } from 'react';
import { Platform } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { NavigationBar } from 'expo-navigation-bar';
import * as SystemUI from 'expo-system-ui';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Palette } from '../theme/tokens';
import { loadStoredPreferences } from '../stores/preferences';
import { loadStoredSession } from '../stores/session';
import { loadStoredLibrary } from '../stores/library';
import { loadDocumentsCache } from '../stores/documents';

SystemUI.setBackgroundColorAsync(Palette.bg).catch(() => {
  // Ignore on environments where root window background cannot be updated dynamically
});

export default function RootLayout() {
  useEffect(() => {
    void loadStoredPreferences();
    void loadStoredSession();
    void loadStoredLibrary();
    void loadDocumentsCache();
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      {Platform.OS === 'android' ? <NavigationBar style="light" /> : null}
      <Stack
        screenOptions={{
          headerStyle: {
            backgroundColor: Palette.bg,
          },
          headerTintColor: Palette.textPrimary,
          headerTitleStyle: {
            fontWeight: '700',
            fontSize: 17,
          },
          headerShadowVisible: false,
          contentStyle: {
            backgroundColor: Palette.bg,
          },
        }}
      >
        <Stack.Screen
          name="(tabs)"
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="(onboarding)"
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="(learn)"
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="(materials)"
          options={{
            headerShown: false,
          }}
        />
      </Stack>
    </SafeAreaProvider>
  );
}
