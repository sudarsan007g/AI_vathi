import React from 'react';
import { Platform } from 'react-native';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Palette } from '../../theme/tokens';
import { useI18n } from '../../hooks/useI18n';

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const { isTamil } = useI18n();
  const bottomInset = Math.max(insets.bottom, Platform.OS === 'ios' ? 16 : 8);

  return (
    <Tabs
      backBehavior="history"
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
        tabBarActiveTintColor: '#60A5FA',
        tabBarInactiveTintColor: Palette.textMuted,
        tabBarStyle: {
          backgroundColor: Palette.surfaceSubtle,
          borderTopColor: Palette.border,
          borderTopWidth: 1,
          paddingTop: 6,
          paddingBottom: bottomInset,
          height: 56 + bottomInset,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: isTamil ? 'முகப்பு' : 'Home',
          tabBarIcon: ({ size, focused }) => (
            <Ionicons
              name={focused ? 'home' : 'home-outline'}
              size={size - 2}
              color={focused ? '#60A5FA' : Palette.textMuted}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="materials"
        options={{
          title: isTamil ? 'பாடநூல்' : 'Materials',
          tabBarIcon: ({ size, focused }) => (
            <Ionicons
              name={focused ? 'documents' : 'documents-outline'}
              size={size - 2}
              color={focused ? '#60A5FA' : Palette.textMuted}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="learn"
        options={{
          title: isTamil ? 'கற்க' : 'Learn',
          tabBarIcon: ({ size, focused }) => (
            <Ionicons
              name={focused ? 'create' : 'create-outline'}
              size={size - 2}
              color={focused ? '#60A5FA' : Palette.textMuted}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="saved"
        options={{
          title: isTamil ? 'சேமிப்பு' : 'Saved',
          tabBarIcon: ({ size, focused }) => (
            <Ionicons
              name={focused ? 'bookmark' : 'bookmark-outline'}
              size={size - 2}
              color={focused ? '#60A5FA' : Palette.textMuted}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="progress"
        options={{
          href: null,
          title: isTamil ? 'முன்னேற்றம்' : 'Progress',
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: isTamil ? 'அமைப்புகள்' : 'Settings',
          tabBarIcon: ({ size, focused }) => (
            <Ionicons
              name={focused ? 'settings' : 'settings-outline'}
              size={size - 2}
              color={focused ? '#60A5FA' : Palette.textMuted}
            />
          ),
        }}
      />
    </Tabs>
  );
}

