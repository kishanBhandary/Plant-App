import { create } from 'zustand';
import type {
  DashboardData,
  LocalAccount,
  NotificationRecord,
  Plant,
  PlantCategory,
  ReminderSchedule,
  ReminderStatus,
  ReminderType,
  UserPreferences,
} from '../types/domain';
import {
  cancelReminder,
  completeReminder,
  createPlant,
  createReminder,
  deleteNotificationRecord,
  deletePlant,
  deleteReminder,
  getDashboardData,
  getSignedInAccount,
  getUserPreferences,
  listNotifications,
  listPlantCategories,
  listPlants,
  listReminders,
  listReminderTypes,
  loginLocalAccount,
  markAllNotificationsRead,
  markNotificationRead,
  registerLocalAccount,
  signOutLocalAccount,
  updatePlant,
  updateReminder,
  updateUserPreferences,
  type UpsertPlantInput,
  type UpsertReminderInput,
} from '../db/repositories';
import { authWithBackendOptional } from '../services/companionApi';
import { deleteLocalPhotos } from '../services/photoStorage';
import {
  cancelReminderNotifications,
  scheduleReminderNotification,
  syncDueLocalNotifications,
} from '../services/notificationService';

interface GardenState {
  initialized: boolean;
  loading: boolean;
  categories: PlantCategory[];
  reminderTypes: ReminderType[];
  plants: Plant[];
  reminders: ReminderSchedule[];
  dashboard: DashboardData | null;
  notifications: NotificationRecord[];
  unreadCount: number;
  preferences: UserPreferences | null;
  currentUser: LocalAccount | null;

  initialize: () => Promise<void>;
  signIn: (input: { email: string; password: string }) => Promise<void>;
  signUp: (input: { name: string; email: string; password: string }) => Promise<void>;
  signOut: () => Promise<void>;
  refreshAll: () => Promise<void>;
  loadPlants: (params?: { search?: string; category?: string; sort?: 'name' | 'createdAt' }) => Promise<void>;
  addPlant: (input: UpsertPlantInput) => Promise<number>;
  editPlant: (id: number, input: UpsertPlantInput) => Promise<void>;
  removePlant: (id: number) => Promise<void>;

  loadReminders: (params?: {
    status?: ReminderStatus | 'all' | 'today';
    activity?: string;
    search?: string;
    from?: string;
    to?: string;
  }) => Promise<void>;
  addReminder: (input: UpsertReminderInput) => Promise<ReminderSchedule>;
  editReminder: (id: number, input: UpsertReminderInput) => Promise<ReminderSchedule>;
  markReminderComplete: (id: number) => Promise<void>;
  markReminderCancelled: (id: number) => Promise<void>;
  removeReminder: (id: number) => Promise<void>;

  refreshNotifications: () => Promise<void>;
  readNotification: (id: number) => Promise<void>;
  readAllNotifications: () => Promise<void>;
  removeNotification: (id: number) => Promise<void>;

  savePreferences: (input: Omit<UserPreferences, 'id' | 'updatedAt'>) => Promise<void>;
}

export const useGardenStore = create<GardenState>((set, get) => ({
  initialized: false,
  loading: false,
  categories: [],
  reminderTypes: [],
  plants: [],
  reminders: [],
  dashboard: null,
  notifications: [],
  unreadCount: 0,
  preferences: null,
  currentUser: null,

  initialize: async () => {
    if (get().initialized) return;
    set({ loading: true });
    try {
      await syncDueLocalNotifications();
      const [categories, reminderTypes, preferences, currentUser] = await Promise.all([
        listPlantCategories(),
        listReminderTypes(),
        getUserPreferences(),
        getSignedInAccount(),
      ]);
      set({ categories, reminderTypes, preferences, currentUser });
      await get().refreshAll();
      set({ initialized: true });
    } finally {
      set({ loading: false });
    }
  },

  signIn: async ({ email, password }) => {
    const apiUrl = get().preferences?.optionalApiUrl || '';
    let backendAuth: { token: string; user: { name: string } } | null = null;
    if (apiUrl) {
      try {
        backendAuth = await authWithBackendOptional(apiUrl, 'login', { email, password });
      } catch (err) {
        if (err instanceof Error && !/network|fetch/i.test(err.message)) {
          throw err;
        }
      }
    }
    const account = await loginLocalAccount({
      email,
      password,
      backendName: backendAuth?.user.name,
      backendToken: backendAuth?.token ?? null,
    });
    const preferences = await getUserPreferences();
    set({ currentUser: account, preferences });
  },

  signUp: async ({ name, email, password }) => {
    const apiUrl = get().preferences?.optionalApiUrl || '';
    let backendAuth: { token: string } | null = null;
    if (apiUrl) {
      try {
        backendAuth = await authWithBackendOptional(apiUrl, 'register', { name, email, password });
      } catch (err) {
        if (err instanceof Error && !/network|fetch/i.test(err.message)) {
          throw err;
        }
      }
    }
    const account = await registerLocalAccount({
      name,
      email,
      password,
      backendToken: backendAuth?.token ?? null,
    });
    const preferences = await getUserPreferences();
    set({ currentUser: account, preferences });
  },

  signOut: async () => {
    await signOutLocalAccount();
    set({ currentUser: null });
  },

  refreshAll: async () => {
    await syncDueLocalNotifications();
    const [plants, reminders, dashboard, notifResult] = await Promise.all([
      listPlants(),
      listReminders(),
      getDashboardData(),
      listNotifications(),
    ]);
    set({
      plants,
      reminders,
      dashboard,
      notifications: notifResult.notifications,
      unreadCount: notifResult.unreadCount,
    });
  },

  loadPlants: async (params) => {
    const plants = await listPlants(params);
    set({ plants });
  },

  addPlant: async (input) => {
    const id = await createPlant(input);
    await get().refreshAll();
    return id;
  },

  editPlant: async (id, input) => {
    await updatePlant(id, input);
    await get().refreshAll();
  },

  removePlant: async (id) => {
    const plantReminders = await listReminders({ plantId: id });
    for (const r of plantReminders) {
      await cancelReminderNotifications(r.id);
    }
    const photoUris = await deletePlant(id);
    await deleteLocalPhotos(photoUris);
    await get().refreshAll();
  },

  loadReminders: async (params) => {
    const reminders = await listReminders(params);
    set({ reminders });
  },

  addReminder: async (input) => {
    const created = await createReminder(input);
    if (get().preferences?.notificationsEnabled) {
      await scheduleReminderNotification(created);
    }
    await get().refreshAll();
    return created;
  },

  editReminder: async (id, input) => {
    const updated = await updateReminder(id, input);
    if (get().preferences?.notificationsEnabled) {
      await scheduleReminderNotification(updated);
    } else {
      await cancelReminderNotifications(id);
    }
    await get().refreshAll();
    return updated;
  },

  markReminderComplete: async (id) => {
    const { reminder, nextScheduledAt } = await completeReminder(id);
    await cancelReminderNotifications(id);
    if (nextScheduledAt && get().preferences?.notificationsEnabled) {
      await scheduleReminderNotification(reminder);
    }
    await get().refreshAll();
  },

  markReminderCancelled: async (id) => {
    await cancelReminder(id);
    await cancelReminderNotifications(id);
    await get().refreshAll();
  },

  removeReminder: async (id) => {
    await cancelReminderNotifications(id);
    await deleteReminder(id);
    await get().refreshAll();
  },

  refreshNotifications: async () => {
    await syncDueLocalNotifications();
    const { notifications, unreadCount } = await listNotifications();
    set({ notifications, unreadCount });
  },

  readNotification: async (id) => {
    await markNotificationRead(id);
    await get().refreshNotifications();
  },

  readAllNotifications: async () => {
    await markAllNotificationsRead();
    await get().refreshNotifications();
  },

  removeNotification: async (id) => {
    await deleteNotificationRecord(id);
    await get().refreshNotifications();
  },

  savePreferences: async (input) => {
    const preferences = await updateUserPreferences(input);
    set({ preferences });
  },
}));
