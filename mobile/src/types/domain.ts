export type HealthStatus = 'Thriving' | 'Needs attention' | 'Recovering';

export type RepeatFrequency =
  | 'no-repeat'
  | 'daily'
  | 'every-2-days'
  | 'weekly'
  | 'every-2-weeks'
  | 'monthly'
  | 'custom';

export type ReminderStatus = 'upcoming' | 'overdue' | 'completed' | 'cancelled';

export type NotificationPreference = 'in-app' | 'push' | 'both';

export interface PlantCategory {
  id: number;
  name: string;
  slug: string;
  defaultWateringDays: number;
  icon: string;
  sortOrder: number;
}

export interface PlantPhoto {
  id: number;
  plantId: number;
  localUri: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number | null;
  isPrimary: boolean;
  createdAt: string;
}

export interface Plant {
  id: number;
  name: string;
  scientificName: string;
  categoryId: number;
  categoryName: string;
  wateringFrequencyDays: number;
  nextWateringDate: string | null;
  sunlight: string;
  soilType: string;
  fertilizingFrequency: string;
  plantedAt: string | null;
  description: string;
  notes: string;
  healthStatus: HealthStatus;
  primaryPhotoUri: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ReminderType {
  id: number;
  name: string;
  slug: string;
  icon: string;
  color: string;
  isCustom: boolean;
  sortOrder: number;
}

export interface ReminderSchedule {
  id: number;
  plantId: number;
  plantName: string;
  plantCategoryName: string;
  plantPhotoUri: string | null;
  plantWateringFrequencyDays: number;
  reminderTypeId: number;
  activityName: string;
  title: string;
  description: string;
  scheduledAt: string;
  repeatFrequency: RepeatFrequency;
  customIntervalDays: number | null;
  notificationPreference: NotificationPreference;
  notes: string;
  status: ReminderStatus;
  lastNotifiedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CareHistory {
  id: number;
  plantId: number | null;
  reminderId: number | null;
  plantName: string;
  notes: string;
  completedAt: string;
  createdAt: string;
}

export interface CompletedActivity {
  id: number;
  careHistoryId: number;
  plantId: number | null;
  reminderId: number | null;
  reminderTypeId: number | null;
  plantName: string;
  activityName: string;
  title: string;
  completedAt: string;
  createdAt: string;
}

export interface UserPreferences {
  id: number;
  displayName: string;
  gardenName: string;
  notificationsEnabled: boolean;
  defaultReminderTime: string;
  weatherCity: string;
  optionalApiUrl: string;
  updatedAt: string;
}

export interface LocalAccount {
  id: number;
  name: string;
  email: string;
  backendToken: string | null;
  isSignedIn: boolean;
  createdAt: string;
}

export interface NotificationRecord {
  id: number;
  reminderId: number | null;
  plantId: number | null;
  plantName: string | null;
  expoNotificationId: string | null;
  dedupeKey: string | null;
  title: string;
  message: string;
  channel: NotificationPreference;
  scheduledFor: string | null;
  deliveredAt: string | null;
  readAt: string | null;
  createdAt: string;
}

export interface DashboardData {
  stats: {
    totalPlants: number;
    wateringToday: number;
    upcomingReminders: number;
    completedTasks: number;
    overdueTasks: number;
  };
  todayTasks: ReminderSchedule[];
  upcoming: ReminderSchedule[];
  recentActivity: CompletedActivity[];
  charts: {
    weeklyWatering: Array<{ day: string; date: string; count: number }>;
    monthlyCare: Array<{ month: string; count: number }>;
    completionRate: number;
  };
}
