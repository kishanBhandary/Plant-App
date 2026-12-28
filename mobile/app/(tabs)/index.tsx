import React, { useCallback, useState } from 'react';
import {
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Link, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useGardenStore } from '../../src/store/useGardenStore';
import { Colors, Radius, Spacing } from '../../src/theme/tokens';
import { StatCard } from '../../src/components/StatCard';
import { PlantAvatar } from '../../src/components/PlantAvatar';
import {
  ConsistencyRing,
  MonthlyCareChart,
  WeeklyWateringChart,
} from '../../src/components/CareCharts';
import { formatDate, formatTime } from '../../src/utils/recurrence';

export default function DashboardScreen() {
  const router = useRouter();
  const dashboard = useGardenStore((s) => s.dashboard);
  const preferences = useGardenStore((s) => s.preferences);
  const refreshAll = useGardenStore((s) => s.refreshAll);
  const markReminderComplete = useGardenStore((s) => s.markReminderComplete);
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refreshAll();
    } finally {
      setRefreshing(false);
    }
  }, [refreshAll]);

  const handleComplete = async (id: number) => {
    try {
      await markReminderComplete(id);
    } catch (err) {
      Alert.alert('Could not complete', err instanceof Error ? err.message : 'Please try again.');
    }
  };

  const firstName = (preferences?.displayName || 'Gardener').split(' ')[0];
  const stats = dashboard?.stats ?? {
    totalPlants: 0,
    wateringToday: 0,
    upcomingReminders: 0,
    completedTasks: 0,
    overdueTasks: 0,
  };
  const todayTasks = dashboard?.todayTasks ?? [];
  const upcoming = dashboard?.upcoming ?? [];
  const recentActivity = dashboard?.recentActivity ?? [];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <View style={styles.welcomeCard}>
        <View style={styles.kickerRow}>
          <Ionicons name="sunny-outline" size={14} color={Colors.primaryMid} />
          <Text style={styles.kicker}>A FRESH DAY IN THE GARDEN</Text>
        </View>
        <Text style={styles.welcomeTitle}>
          Make today a little greener, {firstName}.
        </Text>
        <Text style={styles.welcomeSub}>
          One thoughtful moment at a time—stored offline on your device.
        </Text>
        <View style={styles.welcomeActions}>
          <Pressable
            style={styles.primaryBtn}
            onPress={() => router.push('/plant/form')}
          >
            <Ionicons name="add" size={16} color={Colors.white} />
            <Text style={styles.primaryBtnText}>Add a plant</Text>
          </Pressable>
          <Pressable
            style={styles.secondaryBtn}
            onPress={() => router.push('/reminder/form')}
          >
            <Ionicons name="calendar-outline" size={15} color={Colors.primary} />
            <Text style={styles.secondaryBtnText}>Add reminder</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.statsGrid}>
        <StatCard
          label="Total plants"
          value={stats.totalPlants}
          hint="Growing together"
          icon="leaf-outline"
          tone="sage"
        />
        <StatCard
          label="Need watering"
          value={stats.wateringToday}
          hint="On today's list"
          icon="water-outline"
          tone="blue"
        />
        <StatCard
          label="Coming up"
          value={stats.upcomingReminders}
          hint="After today"
          icon="time-outline"
          tone="amber"
        />
        <StatCard
          label="Care moments"
          value={stats.completedTasks}
          hint="All-time completed"
          icon="checkmark-circle-outline"
          tone="coral"
        />
      </View>

      <View style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.eyebrow}>YOUR DAILY RHYTHM</Text>
            <Text style={styles.sectionTitle}>Today’s care</Text>
          </View>
          <Link href="/(tabs)/reminders" style={styles.linkText}>
            See calendar →
          </Link>
        </View>
        {todayTasks.length ? (
          todayTasks.map((task) => (
            <View key={task.id} style={styles.taskRow}>
              <PlantAvatar uri={task.plantPhotoUri} category={task.plantCategoryName} size={46} />
              <View style={styles.taskInfo}>
                <Text style={styles.taskActivity}>{task.activityName}</Text>
                <Text style={styles.taskName} numberOfLines={1}>
                  {task.plantName}
                </Text>
                <Text style={styles.taskMeta}>
                  {formatTime(task.scheduledAt)} ·{' '}
                  <Text style={task.status === 'overdue' ? styles.overdueText : undefined}>
                    {task.status === 'overdue' ? 'Overdue' : 'Today'}
                  </Text>
                </Text>
              </View>
              <Pressable
                style={styles.doneBtn}
                onPress={() => handleComplete(task.id)}
              >
                <Ionicons name="checkmark" size={16} color={Colors.white} />
                <Text style={styles.doneBtnText}>Done</Text>
              </Pressable>
            </View>
          ))
        ) : (
          <View style={styles.emptyBox}>
            <Ionicons name="leaf-outline" size={22} color={Colors.primaryMid} />
            <Text style={styles.emptyTitle}>A clear day for your plants.</Text>
            <Text style={styles.emptySub}>No care tasks scheduled today.</Text>
          </View>
        )}
      </View>

      <View style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.eyebrow}>ON THE HORIZON</Text>
            <Text style={styles.sectionTitle}>Coming up</Text>
          </View>
        </View>
        {upcoming.length ? (
          upcoming.slice(0, 5).map((task) => (
            <Pressable
              key={task.id}
              style={styles.upcomingRow}
              onPress={() => router.push('/(tabs)/reminders')}
            >
              <View style={styles.dateBadge}>
                <Text style={styles.dateDay}>{formatDate(task.scheduledAt, { day: '2-digit' })}</Text>
                <Text style={styles.dateMonth}>
                  {formatDate(task.scheduledAt, { month: 'short' }).toUpperCase()}
                </Text>
              </View>
              <View style={styles.upcomingInfo}>
                <Text style={styles.upcomingTitle} numberOfLines={1}>
                  {task.title}
                </Text>
                <Text style={styles.upcomingMeta}>
                  {task.plantName} · {task.activityName}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
            </Pressable>
          ))
        ) : (
          <Text style={styles.emptySub}>Nothing on the horizon yet.</Text>
        )}
      </View>

      {dashboard ? (
        <>
          <WeeklyWateringChart data={dashboard.charts.weeklyWatering} />
          <MonthlyCareChart data={dashboard.charts.monthlyCare} />
          <ConsistencyRing rate={dashboard.charts.completionRate} />
        </>
      ) : null}

      <View style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.eyebrow}>LITTLE WINS</Text>
            <Text style={styles.sectionTitle}>Recent care</Text>
          </View>
        </View>
        {recentActivity.length ? (
          recentActivity.map((item) => (
            <View key={item.id} style={styles.recentRow}>
              <View style={styles.recentCheck}>
                <Ionicons name="checkmark" size={13} color={Colors.primary} />
              </View>
              <View style={styles.recentCopy}>
                <Text style={styles.recentTitle}>{item.title}</Text>
                <Text style={styles.recentMeta}>
                  {item.plantName} · {item.activityName}
                </Text>
              </View>
              <Text style={styles.recentDate}>{formatDate(item.completedAt)}</Text>
            </View>
          ))
        ) : (
          <Text style={styles.emptySub}>No completed care moments yet.</Text>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  content: { padding: Spacing.lg, paddingBottom: Spacing.xxl },
  welcomeCard: {
    backgroundColor: Colors.primarySoft,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    marginBottom: Spacing.lg,
  },
  kickerRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 },
  kicker: { fontSize: 10, fontWeight: '700', letterSpacing: 1, color: Colors.primaryMid },
  welcomeTitle: { fontSize: 22, fontWeight: '700', color: Colors.text, lineHeight: 28 },
  welcomeSub: { fontSize: 13, color: Colors.textSecondary, marginTop: 6, lineHeight: 19 },
  welcomeActions: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.md },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: Radius.pill,
  },
  primaryBtnText: { color: Colors.white, fontWeight: '600', fontSize: 13 },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.surface,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
  },
  secondaryBtnText: { color: Colors.primary, fontWeight: '600', fontSize: 13 },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  sectionCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  eyebrow: { fontSize: 10, fontWeight: '700', letterSpacing: 1, color: Colors.textMuted },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: Colors.text, marginTop: 2 },
  linkText: { fontSize: 13, fontWeight: '600', color: Colors.primaryMid },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  taskInfo: { flex: 1 },
  taskActivity: { fontSize: 11, fontWeight: '700', color: Colors.primaryMid },
  taskName: { fontSize: 15, fontWeight: '600', color: Colors.text },
  taskMeta: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  overdueText: { color: Colors.coral, fontWeight: '600' },
  doneBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.primaryMid,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radius.pill,
  },
  doneBtnText: { color: Colors.white, fontSize: 12, fontWeight: '600' },
  emptyBox: { alignItems: 'center', paddingVertical: Spacing.lg, gap: 4 },
  emptyTitle: { fontSize: 15, fontWeight: '600', color: Colors.text },
  emptySub: { fontSize: 13, color: Colors.textMuted },
  upcomingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  dateBadge: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateDay: { fontSize: 15, fontWeight: '700', color: Colors.primary },
  dateMonth: { fontSize: 10, fontWeight: '700', color: Colors.textMuted },
  upcomingInfo: { flex: 1 },
  upcomingTitle: { fontSize: 14, fontWeight: '600', color: Colors.text },
  upcomingMeta: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  recentCheck: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recentCopy: { flex: 1 },
  recentTitle: { fontSize: 14, fontWeight: '600', color: Colors.text },
  recentMeta: { fontSize: 12, color: Colors.textMuted },
  recentDate: { fontSize: 12, color: Colors.textMuted },
});
