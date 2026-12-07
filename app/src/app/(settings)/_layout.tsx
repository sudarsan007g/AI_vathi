import React from 'react';
import { Stack } from 'expo-router';
import { Palette } from '../../theme/tokens';
import { useI18n } from '../../hooks/useI18n';

export default function SettingsLayout() {
  const { isTamil } = useI18n();

  return (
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
        name="index"
        options={{
          title: isTamil ? 'கற்றல் அமைப்புகள்' : 'Study Preferences',
          headerBackTitle: isTamil ? 'முகப்பு' : 'Home',
        }}
      />
    </Stack>
  );
}
