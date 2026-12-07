import React from 'react';
import { Stack } from 'expo-router';
import { Palette } from '../../theme/tokens';
import { useI18n } from '../../hooks/useI18n';

export default function OnboardingLayout() {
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
        name="class"
        options={{
          title: isTamil ? 'வகுப்பு தேர்வு' : 'Class Selection',
          headerBackTitle: isTamil ? 'முகப்பு' : 'Home',
        }}
      />
      <Stack.Screen
        name="board"
        options={{
          title: isTamil ? 'கல்வி வாரியம்' : 'Curriculum Board',
          headerBackTitle: isTamil ? 'வகுப்பு' : 'Class',
        }}
      />
      <Stack.Screen
        name="language"
        options={{
          title: isTamil ? 'கற்றல் மொழி' : 'Language',
          headerBackTitle: isTamil ? 'வாரியம்' : 'Board',
        }}
      />
    </Stack>
  );
}
