import React, { useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useGardenStore } from '../../src/store/useGardenStore';
import { Colors, Radius, Spacing } from '../../src/theme/tokens';
import { PlantAvatar } from '../../src/components/PlantAvatar';
import { formatDate, formatTime, REPEAT_LABELS } from '../../src/utils/recurrence';
import type { ReminderStatus } from '../../src/types/domain';

type FilterTab = 'all' | 'today' | 'upcoming' | 'overdue' | 'completed';

export default function RemindersScreen() {
  const router = useRouter();
  const reminders = useGardenStore((s) => s.reminders);
  const reminderTypes = useGardenStore((s) => s.reminderTypes);
  const loadReminders = useGardenStore((s) => s.loadReminders);
  const markReminderComplete = useGardenStore((s) => s.markReminderComplete);
  const markReminderCancelled = useGardenStore((s) => s.markReminderCancelled);
  const removeReminder = useGardenStore((s) => s.removeReminder);

  const [tab, setTab] = useState<FilterTab>('all');
  const [activity, setActivity] = useState('all');
  const [search, setSearch] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  useEffect(() => {
    loadReminders({
      status: tab,
      activity,
      search,
      from: /^\d{4}-\d{2}-\d{2}$/.test(dateFrom) ? dateFrom : undefined,
      to: /^\d{4}-\d{2}-\d{2}$/.test(dateTo) ? dateTo : undefined,
    });
  }, [tab, activity, search, dateFrom, dateTo, loadReminders]);

  const activeCount = reminders.filter((r) => r.status === 'upcoming' || r.status === 'overdue').length;
  const overdueCount = reminders.filter((r) => r.status === 'overdue').length;

  const handleActions = (id: number, title: string, isActive: boolean) => {
    const buttons: Array<{ text: string; style?: 'cancel' | 'destructive'; onPress?: () => void }> = [
      { text: 'Edit', onPress: () => router.push(`/reminder/form?id=${id}`) },
    ];
    if (isActive) {
      buttons.push({ text: 'Cancel reminder', onPress: () => markReminderCancelled(id) });
    }
    buttons.push({
      text: 'Delete',
      style: 'destructive',
      onPress: () => removeReminder(id),
    });
    buttons.push({ text: 'Close', style: 'cancel' });
    Alert.alert(title, 'Choose an action', buttons);
  };

  return (
    <View style={styles.container}>
      <View style={styles.summary}>
        <Text style={styles.summaryText}>
          <Text style={styles.bold}>{activeCount}</Text> active ·{' '}
          <Text style={[styles.bold, overdueCount > 0 && { color: Colors.coral }]}>
            {overdueCount}
          </Text>{' '}
          overdue
        </Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.tabScroll}
        contentContainerStyle={styles.tabRow}
      >
        {(
          [
            ['all', 'All'],
            ['today', 'Today'],
            ['upcoming', 'Upcoming'],
            ['overdue', 'Overdue'],
            ['completed', 'Completed'],
          ] as Array<[FilterTab, string]>
        ).map(([key, label]) => {
          const active = tab === key;
          return (
            <Pressable
              key={key}
              style={[styles.tabChip, active && styles.tabChipActive]}
              onPress={() => setTab(key)}
            >
              <Text style={[styles.tabText, active && styles.tabTextActive]}>{label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.filterBlock}>
        <View style={styles.searchWrap}>
          <Ionicons name="search-outline" size={16} color={Colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search plant or title..."
            placeholderTextColor={Colors.textMuted}
            value={search}
            onChangeText={setSearch}
          />
        </View>
        <View style={styles.dateRow}>
          <TextInput
            style={styles.dateInput}
            placeholder="From YYYY-MM-DD"
            placeholderTextColor={Colors.textMuted}
            value={dateFrom}
            onChangeText={setDateFrom}
          />
          <Text style={styles.dateSep}>to</Text>
          <TextInput
            style={styles.dateInput}
            placeholder="To YYYY-MM-DD"
            placeholderTextColor={Colors.textMuted}
            value={dateTo}
            onChangeText={setDateTo}
          />
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.tabScroll}
        contentContainerStyle={styles.tabRow}
      >
        {['all', ...reminderTypes.map((rt) => rt.name)].map((act) => {
          const active = activity === act;
          return (
            <Pressable
              key={act}
              style={[styles.actChip, active && styles.actChipActive]}
              onPress={() => setActivity(act)}
            >
              <Text style={[styles.actText, active && styles.actTextActive]}>
                {act === 'all' ? 'All activities' : act}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <FlatList
        data={reminders}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <Ionicons name="calendar-outline" size={32} color={Colors.primaryMid} />
            <Text style={styles.emptyTitle}>Nothing on this list.</Text>
            <Text style={styles.emptySub}>Schedule a care reminder for one of your plants.</Text>
          </View>
        }
        renderItem={({ item }) => {
          const isActive = item.status === 'upcoming' || item.status === 'overdue';
          return (
            <View style={[styles.card, item.status === 'overdue' && styles.cardOverdue]}>
              <View style={styles.dateCol}>
                <Text style={styles.dateDay}>{formatDate(item.scheduledAt, { day: '2-digit' })}</Text>
                <Text style={styles.dateMonth}>
                  {formatDate(item.scheduledAt, { month: 'short' }).toUpperCase()}
                </Text>
              </View>
              <PlantAvatar uri={item.plantPhotoUri} category={item.plantCategoryName} size={46} />
              <View style={styles.cardBody}>
                <Text style={styles.title} numberOfLines={1}>
                  {item.title}
                </Text>
                <Text style={styles.meta}>
                  {item.plantName} · {item.activityName} · {formatTime(item.scheduledAt)}
                </Text>
                <View style={styles.badgeRow}>
                  <StatusPill status={item.status} />
                  {item.repeatFrequency !== 'no-repeat' ? (
                    <Text style={styles.repeatText}>
                      ↻ {REPEAT_LABELS[item.repeatFrequency]}
                    </Text>
                  ) : null}
                </View>
              </View>
              <View style={styles.actions}>
                {isActive ? (
                  <Pressable
                    style={styles.doneBtn}
                    onPress={() => markReminderComplete(item.id)}
                  >
                    <Ionicons name="checkmark" size={16} color={Colors.white} />
                  </Pressable>
                ) : null}
                <Pressable
                  hitSlop={8}
                  onPress={() => handleActions(item.id, item.title, isActive)}
                >
                  <Ionicons name="ellipsis-vertical" size={18} color={Colors.textSecondary} />
                </Pressable>
              </View>
            </View>
          );
        }}
      />

      <Pressable style={styles.fab} onPress={() => router.push('/reminder/form')}>
        <Ionicons name="add" size={24} color={Colors.white} />
      </Pressable>
    </View>
  );
}

function StatusPill({ status }: { status: ReminderStatus }) {
  const bg =
    status === 'overdue'
      ? Colors.coralSoft
      : status === 'completed'
        ? Colors.primarySoft
        : status === 'cancelled'
          ? Colors.surfaceMuted
          : Colors.blueSoft;
  const color =
    status === 'overdue'
      ? Colors.coral
      : status === 'completed'
        ? Colors.primary
        : status === 'cancelled'
          ? Colors.textMuted
          : Colors.blue;
  return (
    <View style={[styles.pill, { backgroundColor: bg }]}>
      <Text style={[styles.pillText, { color }]}>{status.toUpperCase()}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  summary: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.sm },
  summaryText: { fontSize: 13, color: Colors.textSecondary },
  bold: { fontWeight: '700', color: Colors.text },
  tabScroll: { maxHeight: 44, marginTop: Spacing.sm },
  tabRow: { paddingHorizontal: Spacing.lg, gap: 8, alignItems: 'center' },
  tabChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  tabChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  tabText: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary },
  tabTextActive: { color: Colors.white },
  filterBlock: { paddingHorizontal: Spacing.lg, marginTop: Spacing.sm, gap: 8 },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    height: 40,
  },
  searchInput: { flex: 1, fontSize: 13, color: Colors.text },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dateInput: {
    flex: 1,
    height: 36,
    backgroundColor: Colors.surface,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 10,
    fontSize: 12,
    color: Colors.text,
  },
  dateSep: { fontSize: 12, color: Colors.textMuted },
  actChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surfaceMuted,
  },
  actChipActive: { backgroundColor: Colors.primarySoft, borderWidth: 1, borderColor: Colors.primaryMid },
  actText: { fontSize: 11, fontWeight: '600', color: Colors.textSecondary },
  actTextActive: { color: Colors.primary },
  listContent: { padding: Spacing.lg, paddingBottom: 96, gap: Spacing.md },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
  },
  cardOverdue: { borderColor: '#EBC2BE' },
  dateCol: {
    width: 40,
    alignItems: 'center',
  },
  dateDay: { fontSize: 16, fontWeight: '700', color: Colors.primary },
  dateMonth: { fontSize: 10, fontWeight: '700', color: Colors.textMuted },
  cardBody: { flex: 1 },
  title: { fontSize: 15, fontWeight: '700', color: Colors.text },
  meta: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  pill: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: Radius.pill },
  pillText: { fontSize: 10, fontWeight: '700' },
  repeatText: { fontSize: 11, color: Colors.primaryMid, fontWeight: '600' },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  doneBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.primaryMid,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyWrap: { alignItems: 'center', paddingVertical: 48, gap: 8 },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: Colors.text },
  emptySub: { fontSize: 13, color: Colors.textMuted },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
});
