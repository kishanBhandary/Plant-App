import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import type { ReminderSchedule } from '../types/domain';
import { recordDueNotifications } from '../db/repositories';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function configureNotifications(): Promise<boolean> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('plant-care', {
      name: 'Plant Care Reminders',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#3F7752',
    });
  }

  const existing = await Notifications.getPermissionsAsync();
  if (existing.status === 'granted') return true;
  const requested = await Notifications.requestPermissionsAsync();
  return requested.status === 'granted';
}

export async function getNotificationPermissionStatus(): Promise<'granted' | 'denied' | 'undetermined'> {
  const { status } = await Notifications.getPermissionsAsync();
  return status;
}

export async function scheduleReminderNotification(
  reminder: ReminderSchedule,
): Promise<string | null> {
  if (reminder.notificationPreference === 'in-app') return null;
  if (reminder.status === 'completed' || reminder.status === 'cancelled') return null;

  const triggerDate = new Date(reminder.scheduledAt);
  if (Number.isNaN(triggerDate.getTime()) || triggerDate.getTime() <= Date.now()) {
    return null;
  }

  const granted = await getNotificationPermissionStatus();
  if (granted !== 'granted') return null;

  await cancelReminderNotifications(reminder.id);

  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title: `${reminder.activityName} reminder`,
      body: `${reminder.plantName} is ready for ${reminder.activityName.toLowerCase()}.`,
      data: { reminderId: reminder.id, plantId: reminder.plantId },
      sound: true,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: triggerDate,
      channelId: Platform.OS === 'android' ? 'plant-care' : undefined,
    },
  });

  return id;
}

export async function cancelReminderNotifications(reminderId: number): Promise<void> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  for (const item of scheduled) {
    const data = item.content.data as { reminderId?: number } | undefined;
    if (data?.reminderId === reminderId) {
      await Notifications.cancelScheduledNotificationAsync(item.identifier);
    }
  }
}

export async function syncDueLocalNotifications(): Promise<number> {
  return recordDueNotifications();
}
