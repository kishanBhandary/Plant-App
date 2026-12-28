import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { getPlantDetail } from '../../src/db/repositories';
import { useGardenStore } from '../../src/store/useGardenStore';
import { PlantAvatar } from '../../src/components/PlantAvatar';
import { Colors, Radius, Spacing } from '../../src/theme/tokens';
import { formatDate, formatTime } from '../../src/utils/recurrence';
import type { CompletedActivity, Plant, ReminderSchedule } from '../../src/types/domain';

export default function PlantDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const markReminderComplete = useGardenStore((s) => s.markReminderComplete);
  const [plant, setPlant] = useState<Plant | null>(null);
  const [reminders, setReminders] = useState<ReminderSchedule[]>([]);
  const [history, setHistory] = useState<CompletedActivity[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await getPlantDetail(Number(id));
      setPlant(res.plant);
      setReminders(res.reminders);
      setHistory(res.history);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleComplete = async (reminderId: number) => {
    try {
      await markReminderComplete(reminderId);
      await load();
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Could not complete reminder');
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primaryMid} />
      </View>
    );
  }

  if (!plant) {
    return (
      <View style={styles.center}>
        <Text style={styles.notFound}>Plant not found</Text>
      </View>
    );
  }

  const activeReminders = reminders.filter((r) => r.status === 'upcoming' || r.status === 'overdue');

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.heroCard}>
        <PlantAvatar uri={plant.primaryPhotoUri} category={plant.categoryName} size={96} borderRadius={Radius.lg} />
        <View style={styles.heroInfo}>
          <Text style={styles.catBadge}>{plant.categoryName}</Text>
          <Text style={styles.name}>{plant.name}</Text>
          <Text style={styles.scientific}>
            {plant.scientificName || 'A little green companion'}
          </Text>
          <Text style={styles.health}>{plant.healthStatus}</Text>
        </View>
      </View>

      {plant.description ? <Text style={styles.description}>{plant.description}</Text> : null}

      <View style={styles.actionRow}>
        <Pressable
          style={styles.primaryBtn}
          onPress={() => router.push(`/reminder/form?plantId=${plant.id}`)}
        >
          <Ionicons name="add" size={16} color={Colors.white} />
          <Text style={styles.primaryBtnText}>Schedule care</Text>
        </Pressable>
        <Pressable
          style={styles.outlineBtn}
          onPress={() => router.push(`/plant/form?id=${plant.id}`)}
        >
          <Ionicons name="pencil-outline" size={15} color={Colors.primary} />
          <Text style={styles.outlineBtnText}>Edit plant</Text>
        </Pressable>
      </View>

      <View style={styles.nextCareCard}>
        <Ionicons name="water" size={20} color={Colors.blue} />
        <View style={{ flex: 1 }}>
          <Text style={styles.nextCareLabel}>NEXT WATERING</Text>
          <Text style={styles.nextCareDate}>
            {formatDate(plant.nextWateringDate, { weekday: 'long', month: 'long', day: 'numeric' })}
          </Text>
        </View>
        <Text style={styles.freqBadge}>Every {plant.wateringFrequencyDays}d</Text>
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.eyebrow}>GETTING TO KNOW IT</Text>
        <Text style={styles.sectionTitle}>Care guide</Text>
        <GuideRow icon="water-outline" label="Watering rhythm" value={`Every ${plant.wateringFrequencyDays} days`} />
        <GuideRow icon="sunny-outline" label="Light preference" value={plant.sunlight || 'Not specified'} />
        <GuideRow icon="layers-outline" label="Soil type" value={plant.soilType || 'Not specified'} />
        <GuideRow icon="flask-outline" label="Fertilizing" value={plant.fertilizingFrequency || 'Not specified'} />
        <GuideRow
          icon="calendar-outline"
          label="Planted on"
          value={formatDate(plant.plantedAt, { month: 'long', day: 'numeric', year: 'numeric' })}
        />
        {plant.notes ? (
          <View style={styles.noteBox}>
            <Text style={styles.noteLabel}>CARE NOTES</Text>
            <Text style={styles.noteBody}>{plant.notes}</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.eyebrow}>UP NEXT</Text>
        <Text style={styles.sectionTitle}>Care reminders</Text>
        {activeReminders.length ? (
          activeReminders.map((r) => (
            <View key={r.id} style={styles.remRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.remTitle}>{r.title}</Text>
                <Text style={styles.remMeta}>
                  {formatDate(r.scheduledAt)} at {formatTime(r.scheduledAt)}
                </Text>
              </View>
              <Pressable style={styles.doneBtn} onPress={() => handleComplete(r.id)}>
                <Ionicons name="checkmark" size={16} color={Colors.white} />
              </Pressable>
            </View>
          ))
        ) : (
          <Text style={styles.emptyText}>No active reminders for this plant.</Text>
        )}
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.eyebrow}>ALL THE LITTLE WINS</Text>
        <Text style={styles.sectionTitle}>Care history</Text>
        {history.length ? (
          history.map((h) => (
            <View key={h.id} style={styles.histRow}>
              <Ionicons name="checkmark-circle" size={16} color={Colors.primaryMid} />
              <View style={{ flex: 1 }}>
                <Text style={styles.histTitle}>{h.title}</Text>
                <Text style={styles.histMeta}>{h.activityName}</Text>
              </View>
              <Text style={styles.histDate}>{formatDate(h.completedAt)}</Text>
            </View>
          ))
        ) : (
          <Text style={styles.emptyText}>Completed care moments will appear here.</Text>
        )}
      </View>
    </ScrollView>
  );
}

function GuideRow({
  icon,
  label,
  value,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
}) {
  return (
    <View style={styles.guideRow}>
      <Ionicons name={icon} size={17} color={Colors.primaryMid} />
      <View style={{ flex: 1 }}>
        <Text style={styles.guideLabel}>{label}</Text>
        <Text style={styles.guideValue}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  content: { padding: Spacing.lg, paddingBottom: Spacing.xxl, gap: Spacing.md },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.bg },
  notFound: { fontSize: 16, fontWeight: '600', color: Colors.textSecondary },
  heroCard: {
    flexDirection: 'row',
    gap: Spacing.md,
    alignItems: 'center',
    backgroundColor: Colors.surface,
    padding: Spacing.lg,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  heroInfo: { flex: 1 },
  catBadge: { fontSize: 11, fontWeight: '700', color: Colors.primaryMid, textTransform: 'uppercase' },
  name: { fontSize: 22, fontWeight: '700', color: Colors.text, marginTop: 2 },
  scientific: { fontSize: 13, color: Colors.textMuted, fontStyle: 'italic', marginTop: 2 },
  health: { fontSize: 12, fontWeight: '700', color: Colors.primary, marginTop: 6 },
  description: { fontSize: 14, color: Colors.textSecondary, lineHeight: 20 },
  actionRow: { flexDirection: 'row', gap: Spacing.sm },
  primaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.primary,
    paddingVertical: 12,
    borderRadius: Radius.pill,
  },
  primaryBtnText: { color: Colors.white, fontWeight: '700', fontSize: 13 },
  outlineBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.surface,
    paddingVertical: 12,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
  },
  outlineBtnText: { color: Colors.primary, fontWeight: '700', fontSize: 13 },
  nextCareCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.blueSoft,
    padding: Spacing.md,
    borderRadius: Radius.lg,
  },
  nextCareLabel: { fontSize: 10, fontWeight: '700', color: Colors.blue },
  nextCareDate: { fontSize: 14, fontWeight: '700', color: Colors.text, marginTop: 2 },
  freqBadge: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.blue,
    backgroundColor: Colors.white,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.pill,
  },
  sectionCard: {
    backgroundColor: Colors.surface,
    padding: Spacing.lg,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  eyebrow: { fontSize: 10, fontWeight: '700', letterSpacing: 1, color: Colors.textMuted },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: Colors.text, marginBottom: Spacing.sm },
  guideRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  guideLabel: { fontSize: 11, color: Colors.textMuted },
  guideValue: { fontSize: 14, fontWeight: '600', color: Colors.text },
  noteBox: {
    marginTop: Spacing.md,
    backgroundColor: Colors.bg,
    padding: Spacing.md,
    borderRadius: Radius.md,
  },
  noteLabel: { fontSize: 10, fontWeight: '700', color: Colors.textMuted },
  noteBody: { fontSize: 13, color: Colors.textSecondary, marginTop: 4, lineHeight: 19 },
  remRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  remTitle: { fontSize: 14, fontWeight: '600', color: Colors.text },
  remMeta: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  doneBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.primaryMid,
    alignItems: 'center',
    justifyContent: 'center',
  },
  histRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  histTitle: { fontSize: 14, fontWeight: '600', color: Colors.text },
  histMeta: { fontSize: 11, color: Colors.textMuted },
  histDate: { fontSize: 12, color: Colors.textMuted },
  emptyText: { fontSize: 13, color: Colors.textMuted, marginTop: 4 },
});
