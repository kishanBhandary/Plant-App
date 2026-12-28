import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';
import { useGardenStore } from '../src/store/useGardenStore';
import { AuthScreen } from '../src/components/AuthScreen';
import { Colors } from '../src/theme/tokens';

export default function RootLayout() {
  const initialize = useGardenStore((s) => s.initialize);
  const initialized = useGardenStore((s) => s.initialized);
  const currentUser = useGardenStore((s) => s.currentUser);
  const refreshNotifications = useGardenStore((s) => s.refreshNotifications);

  useEffect(() => {
    initialize();
    const sub = Notifications.addNotificationReceivedListener(() => {
      refreshNotifications();
    });
    return () => sub.remove();
  }, [initialize, refreshNotifications]);

  if (!initialized) {
    return (
      <View style={styles.splash}>
        <ActivityIndicator size="large" color={Colors.primaryMid} />
        <Text style={styles.splashText}>Opening your greenhouse...</Text>
      </View>
    );
  }

  if (!currentUser) {
    return (
      <>
        <StatusBar style="dark" />
        <AuthScreen />
      </>
    );
  }

  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: Colors.bg },
          headerTintColor: Colors.primary,
          headerShadowVisible: false,
          contentStyle: { backgroundColor: Colors.bg },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="plant/[id]" options={{ title: 'Plant details' }} />
        <Stack.Screen name="plant/form" options={{ title: 'Plant', presentation: 'modal' }} />
        <Stack.Screen name="reminder/form" options={{ title: 'Care reminder', presentation: 'modal' }} />
      </Stack>
    </>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    backgroundColor: Colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  splashText: {
    fontSize: 15,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
});
