import React from 'react';
import { Stack } from 'expo-router';
import { Palette } from '../../theme/tokens';
import { useI18n } from '../../hooks/useI18n';

export default function LearnLayout() {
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
        name="input"
        options={{
          title: isTamil ? 'பாட உள்ளீடு' : 'Teach Me',
          headerBackTitle: isTamil ? 'முகப்பு' : 'Home',
        }}
      />
      <Stack.Screen
        name="loading"
        options={{
          title: isTamil ? 'பாடம் தயாராகிறது' : 'Preparing Lesson',
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="lesson/[id]"
        options={{
          title: isTamil ? 'பாடம்' : 'Lesson',
          headerBackTitle: isTamil ? 'திரும்பு' : 'Back',
        }}
      />
      <Stack.Screen
        name="ask-vathi/[id]"
        options={{
          title: isTamil ? 'வாத்தியிடம் கேளுங்கள்' : 'Ask Vathi',
          headerBackTitle: isTamil ? 'பாடம்' : 'Lesson',
        }}
      />
      <Stack.Screen
        name="quiz/[id]"
        options={{
          title: isTamil ? 'புரிதல் தேர்வு' : 'Concept Check',
          headerBackTitle: isTamil ? 'பாடம்' : 'Lesson',
        }}
      />
    </Stack>
  );
}
