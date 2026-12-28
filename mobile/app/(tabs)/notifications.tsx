import React, { useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useGardenStore } from '../../src/store/useGardenStore';
import {
  configureNotifications,
  getNotificationPermissionStatus,
} from '../../src/services/notificationService';
import { Colors, Radius, Spacing } from '../../src/theme/tokens';
import { formatDate, formatTime } from '../../src/utils/recurrence';

export default function NotificationsScreen() {
  const notifications = useGardenStore((s) => s.notifications);
  const unreadCount = useGardenStore((s) => s.unreadCount);
  const refreshNotifications = useGardenStore((s) => s.refreshNotifications);
  const readNotification = useGardenStore((s) => s.readNotification);
  const readAllNotifications = useGardenStore((s) => s.readAllNotifications);
  const removeNotification = useGardenStore((s) => s.removeNotification);

  const [permStatus, setPermStatus] = useState<'granted' | 'denied' | 'undetermined'>('undetermined');

  useEffect(() => {
    refreshNotifications();
    getNotificationPermissionStatus().then(setPermStatus);
  }, [refreshNotifications]);

  const handleEnable = async () => {
    const granted = await configureNotifications();
    setPermStatus(granted ? 'granted' : 'denied');
    if (granted) {
      Alert.alert('Notifications enabled', 'You will receive local care reminders on this device.');
    } else {
      Alert.alert('Permission needed', 'Enable notifications in your device settings to receive alerts.');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.permCard}>
        <View style={styles.permIcon}>
          <Ionicons name="notifications-outline" size={20} color={Colors.primary} />
        </View>
        <View style={styles.permCopy}>
          <Text style={styles.permTitle}>Device notifications</Text>
          <Text style={styles.permSub}>
            {permStatus === 'granted'
              ? 'Enabled on this device'
              : 'Get a gentle nudge when care is due'}
          </Text>
        </View>
        <Pressable style={styles.permBtn} onPress={handleEnable}>
          <Text style={styles.permBtnText}>
            {permStatus === 'granted' ? 'Enabled' : 'Enable'}
          </Text>
        </Pressable>
      </View>

      {unreadCount > 0 ? (
        <View style={styles.toolbar}>
          <Text style={styles.unreadCountText}>{unreadCount} unread</Text>
          <Pressable onPress={readAllNotifications}>
            <Text style={styles.markAllText}>Mark all as read</Text>
          </Pressable>
        </View>
      ) : null}

      <FlatList
        data={notifications}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <Ionicons name="notifications-off-outline" size={32} color={Colors.primaryMid} />
            <Text style={styles.emptyTitle}>All quiet in the garden.</Text>
            <Text style={styles.emptySub}>When a reminder is due, it will leave a note here.</Text>
          </View>
        }
        renderItem={({ item }) => {
          const unread = !item.readAt;
          return (
            <View style={[styles.itemCard, unread && styles.itemUnread]}>
              <View style={styles.itemIcon}>
                <Ionicons name="leaf" size={16} color={Colors.primaryMid} />
              </View>
              <View style={styles.itemBody}>
                <View style={styles.itemTitleRow}>
                  <Text style={styles.itemTitle}>{item.title}</Text>
                  {unread ? <Text style={styles.newTag}>NEW</Text> : null}
                </View>
                <Text style={styles.itemMessage}>{item.message}</Text>
                <Text style={styles.itemTime}>
                  {formatDate(item.createdAt)} at {formatTime(item.createdAt)}
                </Text>
              </View>
              <View style={styles.itemActions}>
                {unread ? (
                  <Pressable hitSlop={8} onPress={() => readNotification(item.id)}>
                    <Ionicons name="checkmark-circle-outline" size={20} color={Colors.primary} />
                  </Pressable>
                ) : null}
                <Pressable hitSlop={8} onPress={() => removeNotification(item.id)}>
                  <Ionicons name="trash-outline" size={18} color={Colors.coral} />
                </Pressable>
              </View>
            </View>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  permCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    margin: Spacing.lg,
    marginBottom: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  permIcon: {
    width: 38,
    height: 38,
    borderRadius: Radius.md,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  permCopy: { flex: 1 },
  permTitle: { fontSize: 14, fontWeight: '700', color: Colors.text },
  permSub: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  permBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.primaryMid,
  },
  permBtnText: { fontSize: 12, fontWeight: '700', color: Colors.primary },
  toolbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.xs,
  },
  unreadCountText: { fontSize: 12, color: Colors.textMuted, fontWeight: '600' },
  markAllText: { fontSize: 12, color: Colors.primaryMid, fontWeight: '700' },
  listContent: { padding: Spacing.lg, gap: Spacing.md },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
  },
  itemUnread: { borderColor: Colors.primaryLight, backgroundColor: '#FAFDF9' },
  itemIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemBody: { flex: 1 },
  itemTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  itemTitle: { fontSize: 14, fontWeight: '700', color: Colors.text },
  newTag: {
    fontSize: 9,
    fontWeight: '800',
    color: Colors.primary,
    backgroundColor: Colors.primarySoft,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.pill,
  },
  itemMessage: { fontSize: 13, color: Colors.textSecondary, marginTop: 3 },
  itemTime: { fontSize: 11, color: Colors.textMuted, marginTop: 5 },
  itemActions: { flexDirection: 'row', gap: 10 },
  emptyWrap: { alignItems: 'center', paddingVertical: 48, gap: 8 },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: Colors.text },
  emptySub: { fontSize: 13, color: Colors.textMuted },
});
