import React from 'react';
import { Stack } from 'expo-router';
import { Palette } from '../../theme/tokens';
import { useI18n } from '../../hooks/useI18n';

export default function MaterialsLayout() {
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
        name="add"
        options={{
          title: isTamil ? 'பாடப்பொருள் சேர்' : 'Add Study Material',
          headerBackTitle: isTamil ? 'திரும்பு' : 'Back',
        }}
      />
      <Stack.Screen
        name="[id]"
        options={{
          title: isTamil ? 'பாடநூல் விவரம்' : 'Study Material',
          headerBackTitle: isTamil ? 'திரும்பு' : 'Back',
        }}
      />
      <Stack.Screen
        name="reader/[id]"
        options={{
          title: isTamil ? 'பாடநூல் வாசிப்பான்' : 'Document Reader',
          headerBackTitle: isTamil ? 'திரும்பு' : 'Back',
        }}
      />
      <Stack.Screen
        name="ask"
        options={{
          title: isTamil ? 'வாத்தியிடம் கேளுங்கள்' : 'Ask Vathi',
          headerBackTitle: isTamil ? 'திரும்பு' : 'Back',
        }}
      />
    </Stack>
  );
}

