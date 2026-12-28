import React, { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Ionicons } from '@expo/vector-icons';
import { useGardenStore } from '../../src/store/useGardenStore';
import { preferencesFormSchema, type PreferencesFormValues } from '../../src/validation/schemas';
import { fetchWeatherAdviceOptional, type WeatherCareAdvice } from '../../src/services/companionApi';
import { Colors, Radius, Spacing } from '../../src/theme/tokens';

export default function SettingsScreen() {
  const preferences = useGardenStore((s) => s.preferences);
  const currentUser = useGardenStore((s) => s.currentUser);
  const savePreferences = useGardenStore((s) => s.savePreferences);
  const signOut = useGardenStore((s) => s.signOut);
  const [weatherAdvice, setWeatherAdvice] = useState<WeatherCareAdvice | null>(null);
  const [checkingWeather, setCheckingWeather] = useState(false);

  const {
    control,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<PreferencesFormValues>({
    resolver: zodResolver(preferencesFormSchema),
    defaultValues: {
      displayName: preferences?.displayName || 'Plant Lover',
      gardenName: preferences?.gardenName || 'Personal garden',
      notificationsEnabled: preferences?.notificationsEnabled ?? true,
      defaultReminderTime: preferences?.defaultReminderTime || '09:00',
      weatherCity: preferences?.weatherCity || '',
      optionalApiUrl: preferences?.optionalApiUrl || '',
    },
  });

  const onSubmit = async (values: PreferencesFormValues) => {
    await savePreferences({
      displayName: values.displayName,
      gardenName: values.gardenName,
      notificationsEnabled: values.notificationsEnabled,
      defaultReminderTime: values.defaultReminderTime,
      weatherCity: values.weatherCity || '',
      optionalApiUrl: values.optionalApiUrl || '',
    });
    Alert.alert('Saved', 'Your preferences are stored locally in SQLite.');
  };

  const handleWeatherCheck = async () => {
    const apiUrl = getValues('optionalApiUrl');
    const city = getValues('weatherCity');
    if (!apiUrl || !city) {
      Alert.alert(
        'Optional service',
        'Enter both a Companion Backend URL and a City name to fetch optional weather advice.',
      );
      return;
    }
    setCheckingWeather(true);
    try {
      const advice = await fetchWeatherAdviceOptional(apiUrl, city);
      setWeatherAdvice(advice);
    } catch (err) {
      Alert.alert(
        'Offline or unreachable',
        err instanceof Error ? err.message : 'Core app continues working offline.',
      );
    } finally {
      setCheckingWeather(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <Text style={styles.eyebrow}>OFFLINE PROFILE</Text>
        <Text style={styles.title}>Garden preferences</Text>

        <Text style={styles.label}>Your name</Text>
        <Controller
          control={control}
          name="displayName"
          render={({ field: { value, onChange } }) => (
            <TextInput style={styles.input} value={value} onChangeText={onChange} />
          )}
        />
        {errors.displayName ? <Text style={styles.err}>{errors.displayName.message}</Text> : null}

        <Text style={styles.label}>Garden name</Text>
        <Controller
          control={control}
          name="gardenName"
          render={({ field: { value, onChange } }) => (
            <TextInput style={styles.input} value={value} onChangeText={onChange} />
          )}
        />
        {errors.gardenName ? <Text style={styles.err}>{errors.gardenName.message}</Text> : null}

        <View style={styles.switchRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.switchLabel}>Local push reminders</Text>
            <Text style={styles.switchHint}>Schedule on-device alerts via expo-notifications</Text>
          </View>
          <Controller
            control={control}
            name="notificationsEnabled"
            render={({ field: { value, onChange } }) => (
              <Switch
                value={value}
                onValueChange={onChange}
                trackColor={{ true: Colors.primaryMid }}
              />
            )}
          />
        </View>

        <Text style={styles.label}>Default reminder time (HH:MM)</Text>
        <Controller
          control={control}
          name="defaultReminderTime"
          render={({ field: { value, onChange } }) => (
            <TextInput
              style={styles.input}
              value={value}
              onChangeText={onChange}
              placeholder="09:00"
            />
          )}
        />
        {errors.defaultReminderTime ? (
          <Text style={styles.err}>{errors.defaultReminderTime.message}</Text>
        ) : null}
      </View>

      <View style={styles.card}>
        <Text style={styles.eyebrow}>OPTIONAL COMPANION SERVICE</Text>
        <Text style={styles.title}>Weather & Plant Guide API</Text>
        <Text style={styles.hint}>
          Verdant works 100% offline. Optionally connect the Express + Prisma companion backend for
          botanical care suggestions and weather-aware watering tips.
        </Text>

        <Text style={styles.label}>Companion API URL</Text>
        <Controller
          control={control}
          name="optionalApiUrl"
          render={({ field: { value, onChange } }) => (
            <TextInput
              style={styles.input}
              value={value}
              onChangeText={onChange}
              placeholder="http://10.0.2.2:5100"
              autoCapitalize="none"
            />
          )}
        />
        {errors.optionalApiUrl ? (
          <Text style={styles.err}>{errors.optionalApiUrl.message}</Text>
        ) : null}

        <Text style={styles.label}>City for weather advice</Text>
        <Controller
          control={control}
          name="weatherCity"
          render={({ field: { value, onChange } }) => (
            <TextInput
              style={styles.input}
              value={value}
              onChangeText={onChange}
              placeholder="e.g. Portland"
            />
          )}
        />

        <Pressable style={styles.outlineBtn} onPress={handleWeatherCheck} disabled={checkingWeather}>
          <Ionicons name="cloud-outline" size={16} color={Colors.primary} />
          <Text style={styles.outlineBtnText}>
            {checkingWeather ? 'Checking weather...' : 'Check weather watering tip'}
          </Text>
        </Pressable>

        {weatherAdvice ? (
          <View style={styles.weatherBox}>
            <Text style={styles.weatherTitle}>
              {weatherAdvice.cityName} · {weatherAdvice.temperatureC}°C ({weatherAdvice.conditionLabel})
            </Text>
            <Text style={styles.weatherAdvice}>{weatherAdvice.wateringAdvice}</Text>
          </View>
        ) : null}
      </View>

      <Pressable
        style={styles.saveBtn}
        onPress={handleSubmit(onSubmit)}
        disabled={isSubmitting}
      >
        <Text style={styles.saveBtnText}>{isSubmitting ? 'Saving...' : 'Save preferences'}</Text>
      </Pressable>

      {currentUser ? (
        <View style={styles.accountCard}>
          <View>
            <Text style={styles.accountName}>{currentUser.name}</Text>
            <Text style={styles.accountEmail}>{currentUser.email}</Text>
          </View>
          <Pressable style={styles.signOutBtn} onPress={signOut}>
            <Ionicons name="log-out-outline" size={16} color={Colors.coral} />
            <Text style={styles.signOutText}>Sign out</Text>
          </Pressable>
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  content: { padding: Spacing.lg, paddingBottom: Spacing.xxl, gap: Spacing.md },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
  },
  eyebrow: { fontSize: 10, fontWeight: '700', letterSpacing: 1, color: Colors.textMuted },
  title: { fontSize: 17, fontWeight: '700', color: Colors.text, marginTop: 2, marginBottom: 8 },
  hint: { fontSize: 12, color: Colors.textSecondary, lineHeight: 18, marginBottom: 8 },
  label: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary, marginTop: 12, marginBottom: 6 },
  input: {
    backgroundColor: Colors.bg,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    height: 44,
    fontSize: 14,
    color: Colors.text,
  },
  err: { fontSize: 11, color: Colors.coral, marginTop: 4 },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  switchLabel: { fontSize: 14, fontWeight: '600', color: Colors.text },
  switchHint: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  outlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 14,
    paddingVertical: 11,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.primaryMid,
  },
  outlineBtnText: { fontSize: 13, fontWeight: '700', color: Colors.primary },
  weatherBox: {
    marginTop: 12,
    backgroundColor: Colors.primarySoft,
    padding: Spacing.md,
    borderRadius: Radius.md,
  },
  weatherTitle: { fontSize: 13, fontWeight: '700', color: Colors.primary },
  weatherAdvice: { fontSize: 12, color: Colors.textSecondary, marginTop: 4, lineHeight: 18 },
  saveBtn: {
    backgroundColor: Colors.primary,
    paddingVertical: 14,
    borderRadius: Radius.pill,
    alignItems: 'center',
  },
  saveBtnText: { color: Colors.white, fontSize: 15, fontWeight: '700' },
  accountCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
  },
  accountName: { fontSize: 14, fontWeight: '700', color: Colors.text },
  accountEmail: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radius.pill,
    backgroundColor: Colors.coralSoft,
  },
  signOutText: { fontSize: 12, fontWeight: '700', color: Colors.coral },
});
