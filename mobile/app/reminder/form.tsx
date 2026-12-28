import React from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useGardenStore } from '../../src/store/useGardenStore';
import { reminderFormSchema, type ReminderFormValues } from '../../src/validation/schemas';
import { Colors, Radius, Spacing } from '../../src/theme/tokens';
import { REPEAT_LABELS, toLocalDateString, toLocalTimeString } from '../../src/utils/recurrence';
import type { NotificationPreference, RepeatFrequency } from '../../src/types/domain';

const FREQUENCIES: RepeatFrequency[] = [
  'no-repeat',
  'daily',
  'every-2-days',
  'weekly',
  'every-2-weeks',
  'monthly',
  'custom',
];

const PREFERENCES: Array<[NotificationPreference, string]> = [
  ['both', 'In-app & Push'],
  ['in-app', 'In-app only'],
  ['push', 'Push only'],
];

export default function ReminderFormScreen() {
  const { id, plantId } = useLocalSearchParams<{ id?: string; plantId?: string }>();
  const router = useRouter();
  const plants = useGardenStore((s) => s.plants);
  const reminderTypes = useGardenStore((s) => s.reminderTypes);
  const reminders = useGardenStore((s) => s.reminders);
  const preferences = useGardenStore((s) => s.preferences);
  const addReminder = useGardenStore((s) => s.addReminder);
  const editReminder = useGardenStore((s) => s.editReminder);

  const existing = id ? reminders.find((r) => r.id === Number(id)) : undefined;
  const initialDate = existing ? new Date(existing.scheduledAt) : new Date();

  const {
    control,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ReminderFormValues>({
    resolver: zodResolver(reminderFormSchema),
    defaultValues: {
      plantId: existing?.plantId || (plantId ? Number(plantId) : plants[0]?.id || 0),
      reminderTypeId: existing?.reminderTypeId || reminderTypes[0]?.id || 1,
      title: existing?.title || '',
      date: toLocalDateString(initialDate),
      time: existing
        ? toLocalTimeString(initialDate)
        : preferences?.defaultReminderTime || '09:00',
      repeatFrequency: existing?.repeatFrequency || 'no-repeat',
      customIntervalDays: existing?.customIntervalDays || 3,
      notificationPreference: existing?.notificationPreference || 'both',
      description: existing?.description || '',
      notes: existing?.notes || '',
    },
  });

  const repeatFrequency = watch('repeatFrequency');

  if (!plants.length) {
    return (
      <View style={styles.emptyWrap}>
        <Text style={styles.emptyTitle}>Add a plant first</Text>
        <Text style={styles.emptySub}>You need at least one plant before scheduling care.</Text>
        <Pressable
          style={styles.saveBtn}
          onPress={() => {
            router.replace('/plant/form');
          }}
        >
          <Text style={styles.saveBtnText}>Add a plant</Text>
        </Pressable>
      </View>
    );
  }

  const onSubmit = async (values: ReminderFormValues) => {
    const scheduledAt = new Date(`${values.date}T${values.time}:00`);
    if (Number.isNaN(scheduledAt.getTime())) {
      Alert.alert('Invalid date', 'Please check your date and time format.');
      return;
    }

    const payload = {
      plantId: values.plantId,
      reminderTypeId: values.reminderTypeId,
      title: values.title,
      description: values.description,
      scheduledAt: scheduledAt.toISOString(),
      repeatFrequency: values.repeatFrequency,
      customIntervalDays:
        values.repeatFrequency === 'custom' ? values.customIntervalDays : null,
      notificationPreference: values.notificationPreference,
      notes: values.notes,
    };

    if (existing) {
      await editReminder(existing.id, payload);
    } else {
      await addReminder(payload);
    }
    router.back();
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <FieldLabel label="Plant *" error={errors.plantId?.message} />
      <Controller
        control={control}
        name="plantId"
        render={({ field: { value, onChange } }) => (
          <View style={styles.chipWrap}>
            {plants.map((p) => {
              const active = value === p.id;
              return (
                <Pressable
                  key={p.id}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => onChange(p.id)}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{p.name}</Text>
                </Pressable>
              );
            })}
          </View>
        )}
      />

      <FieldLabel label="Care activity *" error={errors.reminderTypeId?.message} />
      <Controller
        control={control}
        name="reminderTypeId"
        render={({ field: { value, onChange } }) => (
          <View style={styles.chipWrap}>
            {reminderTypes.map((rt) => {
              const active = value === rt.id;
              return (
                <Pressable
                  key={rt.id}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => onChange(rt.id)}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{rt.name}</Text>
                </Pressable>
              );
            })}
          </View>
        )}
      />

      <FieldLabel label="Reminder title" error={errors.title?.message} />
      <Controller
        control={control}
        name="title"
        render={({ field: { value, onChange } }) => (
          <TextInput
            style={styles.input}
            value={value}
            onChangeText={onChange}
            placeholder="Optional (auto-generated from activity & plant)"
          />
        )}
      />

      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <FieldLabel label="Date (YYYY-MM-DD) *" error={errors.date?.message} />
          <Controller
            control={control}
            name="date"
            render={({ field: { value, onChange } }) => (
              <TextInput style={styles.input} value={value} onChangeText={onChange} />
            )}
          />
        </View>
        <View style={{ flex: 1 }}>
          <FieldLabel label="Time (HH:MM) *" error={errors.time?.message} />
          <Controller
            control={control}
            name="time"
            render={({ field: { value, onChange } }) => (
              <TextInput style={styles.input} value={value} onChangeText={onChange} />
            )}
          />
        </View>
      </View>

      <FieldLabel label="Repeat frequency" />
      <Controller
        control={control}
        name="repeatFrequency"
        render={({ field: { value, onChange } }) => (
          <View style={styles.chipWrap}>
            {FREQUENCIES.map((freq) => {
              const active = value === freq;
              return (
                <Pressable
                  key={freq}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => onChange(freq)}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {REPEAT_LABELS[freq]}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}
      />

      {repeatFrequency === 'custom' ? (
        <>
          <FieldLabel label="Repeat every (days) *" error={errors.customIntervalDays?.message} />
          <Controller
            control={control}
            name="customIntervalDays"
            render={({ field: { value, onChange } }) => (
              <TextInput
                style={styles.input}
                keyboardType="number-pad"
                value={String(value)}
                onChangeText={onChange}
              />
            )}
          />
        </>
      ) : null}

      <FieldLabel label="Notification preference" />
      <Controller
        control={control}
        name="notificationPreference"
        render={({ field: { value, onChange } }) => (
          <View style={styles.chipWrap}>
            {PREFERENCES.map(([key, label]) => {
              const active = value === key;
              return (
                <Pressable
                  key={key}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => onChange(key)}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
                </Pressable>
              );
            })}
          </View>
        )}
      />

      <FieldLabel label="Description" />
      <Controller
        control={control}
        name="description"
        render={({ field: { value, onChange } }) => (
          <TextInput
            style={[styles.input, styles.textArea]}
            multiline
            value={value}
            onChangeText={onChange}
            placeholder="A little detail to remember..."
          />
        )}
      />

      <FieldLabel label="Additional notes" />
      <Controller
        control={control}
        name="notes"
        render={({ field: { value, onChange } }) => (
          <TextInput
            style={[styles.input, styles.textArea]}
            multiline
            value={value}
            onChangeText={onChange}
            placeholder="Optional care notes"
          />
        )}
      />

      <Pressable
        style={styles.saveBtn}
        onPress={handleSubmit(onSubmit)}
        disabled={isSubmitting}
      >
        <Text style={styles.saveBtnText}>
          {isSubmitting ? 'Saving...' : existing ? 'Save changes' : 'Schedule reminder'}
        </Text>
      </Pressable>
    </ScrollView>
  );
}

function FieldLabel({ label, error }: { label: string; error?: string }) {
  return (
    <View style={styles.labelRow}>
      <Text style={styles.label}>{label}</Text>
      {error ? <Text style={styles.err}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  content: { padding: Spacing.lg, paddingBottom: Spacing.xxl },
  row: { flexDirection: 'row', gap: Spacing.md },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 14, marginBottom: 6 },
  label: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary },
  err: { fontSize: 11, color: Colors.coral },
  input: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    height: 44,
    fontSize: 14,
    color: Colors.text,
  },
  textArea: { height: 74, paddingTop: 10, textAlignVertical: 'top' },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipText: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary },
  chipTextActive: { color: Colors.white },
  saveBtn: {
    backgroundColor: Colors.primary,
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: Radius.pill,
    alignItems: 'center',
    marginTop: Spacing.xl,
  },
  saveBtnText: { color: Colors.white, fontSize: 15, fontWeight: '700' },
  emptyWrap: {
    flex: 1,
    backgroundColor: Colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
    gap: 10,
  },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: Colors.text },
  emptySub: { fontSize: 13, color: Colors.textMuted, textAlign: 'center' },
});
