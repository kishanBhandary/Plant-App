import { getDatabase } from './client';
import type {
  CompletedActivity,
  DashboardData,
  LocalAccount,
  NotificationPreference,
  NotificationRecord,
  Plant,
  PlantCategory,
  ReminderSchedule,
  ReminderStatus,
  ReminderType,
  RepeatFrequency,
  UserPreferences,
} from '../types/domain';
import { advanceUntilFuture, computeNextWateringDate, startOfDay } from '../utils/recurrence';

interface PlantRow {
  id: number;
  name: string;
  scientific_name: string;
  category_id: number;
  category_name: string;
  watering_frequency_days: number;
  next_watering_date: string | null;
  sunlight: string;
  soil_type: string;
  fertilizing_frequency: string;
  planted_at: string | null;
  description: string;
  notes: string;
  health_status: Plant['healthStatus'];
  primary_photo_uri: string | null;
  created_at: string;
  updated_at: string;
}

function mapPlant(row: PlantRow): Plant {
  return {
    id: row.id,
    name: row.name,
    scientificName: row.scientific_name,
    categoryId: row.category_id,
    categoryName: row.category_name,
    wateringFrequencyDays: row.watering_frequency_days,
    nextWateringDate: row.next_watering_date,
    sunlight: row.sunlight,
    soilType: row.soil_type,
    fertilizingFrequency: row.fertilizing_frequency,
    plantedAt: row.planted_at,
    description: row.description,
    notes: row.notes,
    healthStatus: row.health_status,
    primaryPhotoUri: row.primary_photo_uri,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

interface ReminderRow {
  id: number;
  plant_id: number;
  plant_name: string;
  plant_category_name: string;
  plant_photo_uri: string | null;
  plant_watering_frequency_days: number;
  reminder_type_id: number;
  activity_name: string;
  title: string;
  description: string;
  scheduled_at: string;
  repeat_frequency: RepeatFrequency;
  custom_interval_days: number | null;
  notification_preference: NotificationPreference;
  notes: string;
  status: ReminderStatus;
  last_notified_at: string | null;
  created_at: string;
  updated_at: string;
}

function mapReminder(row: ReminderRow): ReminderSchedule {
  return {
    id: row.id,
    plantId: row.plant_id,
    plantName: row.plant_name,
    plantCategoryName: row.plant_category_name,
    plantPhotoUri: row.plant_photo_uri,
    plantWateringFrequencyDays: row.plant_watering_frequency_days,
    reminderTypeId: row.reminder_type_id,
    activityName: row.activity_name,
    title: row.title,
    description: row.description,
    scheduledAt: row.scheduled_at,
    repeatFrequency: row.repeat_frequency,
    customIntervalDays: row.custom_interval_days,
    notificationPreference: row.notification_preference,
    notes: row.notes,
    status: row.status,
    lastNotifiedAt: row.last_notified_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listPlantCategories(): Promise<PlantCategory[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{
    id: number;
    name: string;
    slug: string;
    default_watering_days: number;
    icon: string;
    sort_order: number;
  }>('SELECT * FROM plant_categories ORDER BY sort_order ASC');
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    slug: r.slug,
    defaultWateringDays: r.default_watering_days,
    icon: r.icon,
    sortOrder: r.sort_order,
  }));
}

export async function listReminderTypes(): Promise<ReminderType[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{
    id: number;
    name: string;
    slug: string;
    icon: string;
    color: string;
    is_custom: number;
    sort_order: number;
  }>('SELECT * FROM reminder_types ORDER BY sort_order ASC');
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    slug: r.slug,
    icon: r.icon,
    color: r.color,
    isCustom: Boolean(r.is_custom),
    sortOrder: r.sort_order,
  }));
}

export async function listPlants(params?: {
  search?: string;
  category?: string;
  sort?: 'name' | 'createdAt';
}): Promise<Plant[]> {
  const db = await getDatabase();
  const where: string[] = [];
  const args: (string | number)[] = [];

  if (params?.search?.trim()) {
    where.push('(p.name LIKE ? OR p.scientific_name LIKE ?)');
    const q = `%${params.search.trim()}%`;
    args.push(q, q);
  }
  if (params?.category && params.category !== 'All plants') {
    where.push('c.name = ?');
    args.push(params.category);
  }

  const orderBy = params?.sort === 'createdAt' ? 'p.created_at DESC' : 'p.name COLLATE NOCASE ASC';
  const whereClause = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const rows = await db.getAllAsync<PlantRow>(
    `SELECT p.*, c.name AS category_name,
      (SELECT ph.local_uri FROM plant_photos ph WHERE ph.plant_id = p.id AND ph.is_primary = 1 ORDER BY ph.id DESC LIMIT 1) AS primary_photo_uri
     FROM plants p
     JOIN plant_categories c ON c.id = p.category_id
     ${whereClause}
     ORDER BY ${orderBy}`,
    args,
  );
  return rows.map(mapPlant);
}

export async function getPlantDetail(id: number): Promise<{
  plant: Plant | null;
  reminders: ReminderSchedule[];
  history: CompletedActivity[];
}> {
  const db = await getDatabase();
  await syncOverdueReminders();

  const row = await db.getFirstAsync<PlantRow>(
    `SELECT p.*, c.name AS category_name,
      (SELECT ph.local_uri FROM plant_photos ph WHERE ph.plant_id = p.id AND ph.is_primary = 1 ORDER BY ph.id DESC LIMIT 1) AS primary_photo_uri
     FROM plants p
     JOIN plant_categories c ON c.id = p.category_id
     WHERE p.id = ?`,
    [id],
  );
  if (!row) {
    return { plant: null, reminders: [], history: [] };
  }

  const [reminderRows, historyRows] = await Promise.all([
    db.getAllAsync<ReminderRow>(
      `SELECT r.*, p.name AS plant_name, c.name AS plant_category_name,
        p.watering_frequency_days AS plant_watering_frequency_days,
        (SELECT ph.local_uri FROM plant_photos ph WHERE ph.plant_id = p.id AND ph.is_primary = 1 ORDER BY ph.id DESC LIMIT 1) AS plant_photo_uri,
        rt.name AS activity_name
       FROM reminder_schedules r
       JOIN plants p ON p.id = r.plant_id
       JOIN plant_categories c ON c.id = p.category_id
       JOIN reminder_types rt ON rt.id = r.reminder_type_id
       WHERE r.plant_id = ?
       ORDER BY r.scheduled_at ASC
       LIMIT 12`,
      [id],
    ),
    db.getAllAsync<{
      id: number;
      care_history_id: number;
      plant_id: number | null;
      reminder_id: number | null;
      reminder_type_id: number | null;
      plant_name: string;
      activity_name: string;
      title: string;
      completed_at: string;
      created_at: string;
    }>(
      `SELECT * FROM completed_activities WHERE plant_id = ? ORDER BY completed_at DESC LIMIT 12`,
      [id],
    ),
  ]);

  return {
    plant: mapPlant(row),
    reminders: reminderRows.map(mapReminder),
    history: historyRows.map((h) => ({
      id: h.id,
      careHistoryId: h.care_history_id,
      plantId: h.plant_id,
      reminderId: h.reminder_id,
      reminderTypeId: h.reminder_type_id,
      plantName: h.plant_name,
      activityName: h.activity_name,
      title: h.title,
      completedAt: h.completed_at,
      createdAt: h.created_at,
    })),
  };
}

export interface UpsertPlantInput {
  name: string;
  scientificName?: string;
  categoryId: number;
  wateringFrequencyDays: number;
  nextWateringDate?: string | null;
  sunlight?: string;
  soilType?: string;
  fertilizingFrequency?: string;
  plantedAt?: string | null;
  description?: string;
  notes?: string;
  healthStatus: Plant['healthStatus'];
  photo?: {
    localUri: string;
    fileName: string;
    mimeType: string;
    sizeBytes?: number | null;
  } | null;
}

export async function createPlant(input: UpsertPlantInput): Promise<number> {
  const db = await getDatabase();
  const nextWatering =
    input.nextWateringDate || computeNextWateringDate(new Date(), input.wateringFrequencyDays);

  let createdId = 0;
  await db.withTransactionAsync(async () => {
    const result = await db.runAsync(
      `INSERT INTO plants (
        name, scientific_name, category_id, watering_frequency_days, next_watering_date,
        sunlight, soil_type, fertilizing_frequency, planted_at, description, notes, health_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        input.name.trim(),
        input.scientificName?.trim() || '',
        input.categoryId,
        input.wateringFrequencyDays,
        nextWatering,
        input.sunlight?.trim() || '',
        input.soilType?.trim() || '',
        input.fertilizingFrequency?.trim() || '',
        input.plantedAt || null,
        input.description?.trim() || '',
        input.notes?.trim() || '',
        input.healthStatus,
      ],
    );
    createdId = result.lastInsertRowId;

    if (input.photo?.localUri) {
      await db.runAsync(
        `INSERT INTO plant_photos (plant_id, local_uri, file_name, mime_type, size_bytes, is_primary)
         VALUES (?, ?, ?, ?, ?, 1)`,
        [
          createdId,
          input.photo.localUri,
          input.photo.fileName,
          input.photo.mimeType,
          input.photo.sizeBytes ?? null,
        ],
      );
    }
  });
  return createdId;
}

export async function updatePlant(id: number, input: UpsertPlantInput): Promise<void> {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `UPDATE plants SET
        name = ?, scientific_name = ?, category_id = ?, watering_frequency_days = ?,
        sunlight = ?, soil_type = ?, fertilizing_frequency = ?, planted_at = ?,
        description = ?, notes = ?, health_status = ?,
        updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
       WHERE id = ?`,
      [
        input.name.trim(),
        input.scientificName?.trim() || '',
        input.categoryId,
        input.wateringFrequencyDays,
        input.sunlight?.trim() || '',
        input.soilType?.trim() || '',
        input.fertilizingFrequency?.trim() || '',
        input.plantedAt || null,
        input.description?.trim() || '',
        input.notes?.trim() || '',
        input.healthStatus,
        id,
      ],
    );

    if (input.photo?.localUri) {
      await db.runAsync('UPDATE plant_photos SET is_primary = 0 WHERE plant_id = ?', [id]);
      await db.runAsync(
        `INSERT INTO plant_photos (plant_id, local_uri, file_name, mime_type, size_bytes, is_primary)
         VALUES (?, ?, ?, ?, ?, 1)`,
        [
          id,
          input.photo.localUri,
          input.photo.fileName,
          input.photo.mimeType,
          input.photo.sizeBytes ?? null,
        ],
      );
    }
  });
}

export async function deletePlant(id: number): Promise<string[]> {
  const db = await getDatabase();
  const photos = await db.getAllAsync<{ local_uri: string }>(
    'SELECT local_uri FROM plant_photos WHERE plant_id = ?',
    [id],
  );
  await db.runAsync('DELETE FROM plants WHERE id = ?', [id]);
  return photos.map((p) => p.local_uri);
}

export async function syncOverdueReminders(): Promise<void> {
  const db = await getDatabase();
  const todayIso = startOfDay(new Date()).toISOString();
  await db.runAsync(
    `UPDATE reminder_schedules
     SET status = 'overdue', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
     WHERE status = 'upcoming' AND scheduled_at < ?`,
    [todayIso],
  );
}

export async function listReminders(params?: {
  status?: ReminderStatus | 'all' | 'today';
  activity?: string;
  search?: string;
  from?: string;
  to?: string;
  plantId?: number;
}): Promise<ReminderSchedule[]> {
  const db = await getDatabase();
  await syncOverdueReminders();

  const where: string[] = [];
  const args: (string | number)[] = [];

  if (params?.status && ['upcoming', 'overdue', 'completed', 'cancelled'].includes(params.status)) {
    where.push('r.status = ?');
    args.push(params.status);
  } else if (params?.status === 'today') {
    const start = startOfDay(new Date()).toISOString();
    const tomorrow = new Date(startOfDay(new Date()).getTime() + 86400000).toISOString();
    where.push("(r.status = 'overdue' OR (r.status = 'upcoming' AND r.scheduled_at >= ? AND r.scheduled_at < ?))");
    args.push(start, tomorrow);
  }

  if (params?.activity && params.activity !== 'all') {
    where.push('rt.name = ?');
    args.push(params.activity);
  }
  if (params?.plantId) {
    where.push('r.plant_id = ?');
    args.push(params.plantId);
  }
  if (params?.search?.trim()) {
    where.push('(p.name LIKE ? OR r.title LIKE ?)');
    const q = `%${params.search.trim()}%`;
    args.push(q, q);
  }
  if (params?.from) {
    where.push('r.scheduled_at >= ?');
    args.push(new Date(`${params.from}T00:00:00`).toISOString());
  }
  if (params?.to) {
    where.push('r.scheduled_at <= ?');
    args.push(new Date(`${params.to}T23:59:59`).toISOString());
  }

  const whereClause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const rows = await db.getAllAsync<ReminderRow>(
    `SELECT r.*, p.name AS plant_name, c.name AS plant_category_name,
      p.watering_frequency_days AS plant_watering_frequency_days,
      (SELECT ph.local_uri FROM plant_photos ph WHERE ph.plant_id = p.id AND ph.is_primary = 1 ORDER BY ph.id DESC LIMIT 1) AS plant_photo_uri,
      rt.name AS activity_name
     FROM reminder_schedules r
     JOIN plants p ON p.id = r.plant_id
     JOIN plant_categories c ON c.id = p.category_id
     JOIN reminder_types rt ON rt.id = r.reminder_type_id
     ${whereClause}
     ORDER BY r.scheduled_at ASC`,
    args,
  );
  return rows.map(mapReminder);
}

export async function getReminderById(id: number): Promise<ReminderSchedule | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<ReminderRow>(
    `SELECT r.*, p.name AS plant_name, c.name AS plant_category_name,
      p.watering_frequency_days AS plant_watering_frequency_days,
      (SELECT ph.local_uri FROM plant_photos ph WHERE ph.plant_id = p.id AND ph.is_primary = 1 ORDER BY ph.id DESC LIMIT 1) AS plant_photo_uri,
      rt.name AS activity_name
     FROM reminder_schedules r
     JOIN plants p ON p.id = r.plant_id
     JOIN plant_categories c ON c.id = p.category_id
     JOIN reminder_types rt ON rt.id = r.reminder_type_id
     WHERE r.id = ?`,
    [id],
  );
  return row ? mapReminder(row) : null;
}

export interface UpsertReminderInput {
  plantId: number;
  reminderTypeId: number;
  title?: string;
  description?: string;
  scheduledAt: string;
  repeatFrequency: RepeatFrequency;
  customIntervalDays?: number | null;
  notificationPreference: NotificationPreference;
  notes?: string;
}

export async function createReminder(input: UpsertReminderInput): Promise<ReminderSchedule> {
  const db = await getDatabase();
  const plant = await db.getFirstAsync<{ name: string }>('SELECT name FROM plants WHERE id = ?', [
    input.plantId,
  ]);
  const rType = await db.getFirstAsync<{ name: string }>(
    'SELECT name FROM reminder_types WHERE id = ?',
    [input.reminderTypeId],
  );
  const title = input.title?.trim() || `${rType?.name || 'Care'} ${plant?.name || 'Plant'}`;
  const status: ReminderStatus =
    new Date(input.scheduledAt) < startOfDay(new Date()) ? 'overdue' : 'upcoming';

  const result = await db.runAsync(
    `INSERT INTO reminder_schedules (
      plant_id, reminder_type_id, title, description, scheduled_at,
      repeat_frequency, custom_interval_days, notification_preference, notes, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      input.plantId,
      input.reminderTypeId,
      title,
      input.description?.trim() || '',
      input.scheduledAt,
      input.repeatFrequency,
      input.repeatFrequency === 'custom' ? input.customIntervalDays || 1 : null,
      input.notificationPreference,
      input.notes?.trim() || '',
      status,
    ],
  );
  const created = await getReminderById(result.lastInsertRowId);
  if (!created) throw new Error('Failed to load created reminder');
  return created;
}

export async function updateReminder(id: number, input: UpsertReminderInput): Promise<ReminderSchedule> {
  const db = await getDatabase();
  const plant = await db.getFirstAsync<{ name: string }>('SELECT name FROM plants WHERE id = ?', [
    input.plantId,
  ]);
  const rType = await db.getFirstAsync<{ name: string }>(
    'SELECT name FROM reminder_types WHERE id = ?',
    [input.reminderTypeId],
  );
  const title = input.title?.trim() || `${rType?.name || 'Care'} ${plant?.name || 'Plant'}`;
  const status: ReminderStatus =
    new Date(input.scheduledAt) < startOfDay(new Date()) ? 'overdue' : 'upcoming';

  await db.runAsync(
    `UPDATE reminder_schedules SET
      plant_id = ?, reminder_type_id = ?, title = ?, description = ?, scheduled_at = ?,
      repeat_frequency = ?, custom_interval_days = ?, notification_preference = ?, notes = ?,
      status = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
     WHERE id = ? AND status NOT IN ('completed', 'cancelled')`,
    [
      input.plantId,
      input.reminderTypeId,
      title,
      input.description?.trim() || '',
      input.scheduledAt,
      input.repeatFrequency,
      input.repeatFrequency === 'custom' ? input.customIntervalDays || 1 : null,
      input.notificationPreference,
      input.notes?.trim() || '',
      status,
      id,
    ],
  );
  const updated = await getReminderById(id);
  if (!updated) throw new Error('Reminder not found');
  return updated;
}

export async function completeReminder(id: number): Promise<{
  reminder: ReminderSchedule;
  nextScheduledAt: string | null;
}> {
  const db = await getDatabase();
  const reminder = await getReminderById(id);
  if (!reminder || reminder.status === 'cancelled' || reminder.status === 'completed') {
    throw new Error('Reminder is not active.');
  }

  const completedAt = new Date();
  const completedIso = completedAt.toISOString();
  let nextScheduledIso: string | null = null;

  await db.withTransactionAsync(async () => {
    const historyRes = await db.runAsync(
      `INSERT INTO care_history (plant_id, reminder_id, plant_name, notes, completed_at)
       VALUES (?, ?, ?, ?, ?)`,
      [reminder.plantId, reminder.id, reminder.plantName, reminder.notes, completedIso],
    );

    await db.runAsync(
      `INSERT INTO completed_activities (
        care_history_id, plant_id, reminder_id, reminder_type_id, plant_name, activity_name, title, completed_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        historyRes.lastInsertRowId,
        reminder.plantId,
        reminder.id,
        reminder.reminderTypeId,
        reminder.plantName,
        reminder.activityName,
        reminder.title,
        completedIso,
      ],
    );

    if (reminder.repeatFrequency !== 'no-repeat') {
      const nextDate = advanceUntilFuture(
        reminder.scheduledAt,
        reminder.repeatFrequency,
        reminder.customIntervalDays || 1,
        completedAt,
      );
      nextScheduledIso = nextDate.toISOString();
      await db.runAsync(
        `UPDATE reminder_schedules
         SET scheduled_at = ?, status = 'upcoming', last_notified_at = NULL,
             updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
         WHERE id = ?`,
        [nextScheduledIso, id],
      );
    } else {
      await db.runAsync(
        `UPDATE reminder_schedules
         SET status = 'completed', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
         WHERE id = ?`,
        [id],
      );
    }

    await db.runAsync(
      `UPDATE notification_records SET read_at = ? WHERE reminder_id = ? AND read_at IS NULL`,
      [completedIso, id],
    );

    if (reminder.activityName === 'Watering') {
      const nextWatering = computeNextWateringDate(completedAt, reminder.plantWateringFrequencyDays);
      await db.runAsync(
        `UPDATE plants SET next_watering_date = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?`,
        [nextWatering, reminder.plantId],
      );
    }
  });

  const refreshed = await getReminderById(id);
  return { reminder: refreshed || reminder, nextScheduledAt: nextScheduledIso };
}

export async function cancelReminder(id: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE reminder_schedules
     SET status = 'cancelled', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
     WHERE id = ? AND status IN ('upcoming', 'overdue')`,
    [id],
  );
}

export async function deleteReminder(id: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM reminder_schedules WHERE id = ?', [id]);
}

export async function getDashboardData(): Promise<DashboardData> {
  const db = await getDatabase();
  await syncOverdueReminders();

  const now = new Date();
  const todayStart = startOfDay(now);
  const tomorrow = new Date(todayStart.getTime() + 86400000);
  const weekStart = new Date(todayStart);
  weekStart.setDate(weekStart.getDate() - 6);
  const monthStart = new Date(now.getFullYear(), now.getMonth() - 5, 1);
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 86400000);

  const [plants, activeReminders, completedCountRow, recentRows, weeklyRows, monthlyRows, doneRecentRow] =
    await Promise.all([
      listPlants(),
      db.getAllAsync<ReminderRow>(
        `SELECT r.*, p.name AS plant_name, c.name AS plant_category_name,
          p.watering_frequency_days AS plant_watering_frequency_days,
          (SELECT ph.local_uri FROM plant_photos ph WHERE ph.plant_id = p.id AND ph.is_primary = 1 ORDER BY ph.id DESC LIMIT 1) AS plant_photo_uri,
          rt.name AS activity_name
         FROM reminder_schedules r
         JOIN plants p ON p.id = r.plant_id
         JOIN plant_categories c ON c.id = p.category_id
         JOIN reminder_types rt ON rt.id = r.reminder_type_id
         WHERE r.status IN ('upcoming', 'overdue')
         ORDER BY r.scheduled_at ASC`,
      ),
      db.getFirstAsync<{ cnt: number }>('SELECT COUNT(*) AS cnt FROM completed_activities'),
      db.getAllAsync<{
        id: number;
        care_history_id: number;
        plant_id: number | null;
        reminder_id: number | null;
        reminder_type_id: number | null;
        plant_name: string;
        activity_name: string;
        title: string;
        completed_at: string;
        created_at: string;
      }>('SELECT * FROM completed_activities ORDER BY completed_at DESC LIMIT 5'),
      db.getAllAsync<{ completed_at: string }>(
        `SELECT completed_at FROM completed_activities WHERE activity_name = 'Watering' AND completed_at >= ?`,
        [weekStart.toISOString()],
      ),
      db.getAllAsync<{ completed_at: string }>(
        `SELECT completed_at FROM completed_activities WHERE completed_at >= ?`,
        [monthStart.toISOString()],
      ),
      db.getFirstAsync<{ cnt: number }>(
        `SELECT COUNT(*) AS cnt FROM completed_activities WHERE completed_at >= ?`,
        [thirtyDaysAgo.toISOString()],
      ),
    ]);

  const mappedActive = activeReminders.map(mapReminder);
  const wateringToday = plants.filter((p) => {
    if (!p.nextWateringDate) return false;
    const d = new Date(p.nextWateringDate);
    return d >= todayStart && d < tomorrow;
  }).length;

  const todayTasks = mappedActive.filter(
    (r) => r.status === 'overdue' || new Date(r.scheduledAt) < tomorrow,
  );
  const upcomingTasks = mappedActive.filter(
    (r) => r.status === 'upcoming' && new Date(r.scheduledAt) >= tomorrow,
  );

  const dayKey = (date: Date) => date.toLocaleDateString('en-CA');
  const weeklyWatering = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + i);
    const key = dayKey(d);
    return {
      day: d.toLocaleDateString('en-US', { weekday: 'short' }),
      date: key,
      count: weeklyRows.filter((w) => dayKey(new Date(w.completed_at)) === key).length,
    };
  });

  const monthlyCare = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
    return {
      month: d.toLocaleDateString('en-US', { month: 'short' }),
      count: monthlyRows.filter((m) => {
        const c = new Date(m.completed_at);
        return c.getFullYear() === d.getFullYear() && c.getMonth() === d.getMonth();
      }).length,
    };
  });

  const doneRecent = doneRecentRow?.cnt ?? 0;
  const totalActive = mappedActive.length;
  const completionRate =
    doneRecent + totalActive > 0 ? Math.round((doneRecent / (doneRecent + totalActive)) * 100) : 0;

  return {
    stats: {
      totalPlants: plants.length,
      wateringToday,
      upcomingReminders: upcomingTasks.length,
      completedTasks: completedCountRow?.cnt ?? 0,
      overdueTasks: mappedActive.filter((r) => r.status === 'overdue').length,
    },
    todayTasks,
    upcoming: upcomingTasks.slice(0, 6),
    recentActivity: recentRows.map((h) => ({
      id: h.id,
      careHistoryId: h.care_history_id,
      plantId: h.plant_id,
      reminderId: h.reminder_id,
      reminderTypeId: h.reminder_type_id,
      plantName: h.plant_name,
      activityName: h.activity_name,
      title: h.title,
      completedAt: h.completed_at,
      createdAt: h.created_at,
    })),
    charts: {
      weeklyWatering,
      monthlyCare,
      completionRate,
    },
  };
}

export async function listNotifications(): Promise<{
  notifications: NotificationRecord[];
  unreadCount: number;
}> {
  const db = await getDatabase();
  const [rows, countRow] = await Promise.all([
    db.getAllAsync<{
      id: number;
      reminder_id: number | null;
      plant_id: number | null;
      plant_name: string | null;
      expo_notification_id: string | null;
      dedupe_key: string | null;
      title: string;
      message: string;
      channel: NotificationPreference;
      scheduled_for: string | null;
      delivered_at: string | null;
      read_at: string | null;
      created_at: string;
    }>(
      `SELECT n.*, p.name AS plant_name
       FROM notification_records n
       LEFT JOIN plants p ON p.id = n.plant_id
       ORDER BY n.created_at DESC
       LIMIT 60`,
    ),
    db.getFirstAsync<{ cnt: number }>(
      'SELECT COUNT(*) AS cnt FROM notification_records WHERE read_at IS NULL',
    ),
  ]);

  return {
    notifications: rows.map((r) => ({
      id: r.id,
      reminderId: r.reminder_id,
      plantId: r.plant_id,
      plantName: r.plant_name,
      expoNotificationId: r.expo_notification_id,
      dedupeKey: r.dedupe_key,
      title: r.title,
      message: r.message,
      channel: r.channel,
      scheduledFor: r.scheduled_for,
      deliveredAt: r.delivered_at,
      readAt: r.read_at,
      createdAt: r.created_at,
    })),
    unreadCount: countRow?.cnt ?? 0,
  };
}

export async function recordDueNotifications(): Promise<number> {
  const db = await getDatabase();
  const nowIso = new Date().toISOString();
  const due = await db.getAllAsync<{
    id: number;
    plant_id: number;
    plant_name: string;
    activity_name: string;
    scheduled_at: string;
    notification_preference: NotificationPreference;
  }>(
    `SELECT r.id, r.plant_id, p.name AS plant_name, rt.name AS activity_name,
            r.scheduled_at, r.notification_preference
     FROM reminder_schedules r
     JOIN plants p ON p.id = r.plant_id
     JOIN reminder_types rt ON rt.id = r.reminder_type_id
     WHERE r.status IN ('upcoming', 'overdue') AND r.scheduled_at <= ?`,
    [nowIso],
  );

  for (const item of due) {
    const dedupeKey = `${item.id}:${new Date(item.scheduled_at).getTime()}`;
    await db.runAsync(
      `INSERT OR IGNORE INTO notification_records (
        reminder_id, plant_id, dedupe_key, title, message, channel, scheduled_for, delivered_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        item.id,
        item.plant_id,
        dedupeKey,
        `${item.activity_name} reminder`,
        `${item.plant_name} is ready for ${item.activity_name.toLowerCase()}.`,
        item.notification_preference,
        item.scheduled_at,
        nowIso,
      ],
    );
    await db.runAsync('UPDATE reminder_schedules SET last_notified_at = ? WHERE id = ?', [
      nowIso,
      item.id,
    ]);
  }
  return due.length;
}

export async function saveScheduledExpoNotificationId(
  reminderId: number,
  expoNotificationId: string | null,
): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE notification_records SET expo_notification_id = ? WHERE reminder_id = ? AND read_at IS NULL`,
    [expoNotificationId, reminderId],
  );
}

export async function markNotificationRead(id: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('UPDATE notification_records SET read_at = ? WHERE id = ?', [
    new Date().toISOString(),
    id,
  ]);
}

export async function markAllNotificationsRead(): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('UPDATE notification_records SET read_at = ? WHERE read_at IS NULL', [
    new Date().toISOString(),
  ]);
}

export async function deleteNotificationRecord(id: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM notification_records WHERE id = ?', [id]);
}

export async function getUserPreferences(): Promise<UserPreferences> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{
    id: number;
    display_name: string;
    garden_name: string;
    notifications_enabled: number;
    default_reminder_time: string;
    weather_city: string;
    optional_api_url: string;
    updated_at: string;
  }>('SELECT * FROM user_preferences WHERE id = 1');

  if (!row) {
    return {
      id: 1,
      displayName: 'Plant Lover',
      gardenName: 'Personal garden',
      notificationsEnabled: true,
      defaultReminderTime: '09:00',
      weatherCity: '',
      optionalApiUrl: '',
      updatedAt: new Date().toISOString(),
    };
  }

  return {
    id: row.id,
    displayName: row.display_name,
    gardenName: row.garden_name,
    notificationsEnabled: Boolean(row.notifications_enabled),
    defaultReminderTime: row.default_reminder_time,
    weatherCity: row.weather_city,
    optionalApiUrl: row.optional_api_url,
    updatedAt: row.updated_at,
  };
}

export async function updateUserPreferences(
  input: Omit<UserPreferences, 'id' | 'updatedAt'>,
): Promise<UserPreferences> {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE user_preferences SET
      display_name = ?, garden_name = ?, notifications_enabled = ?,
      default_reminder_time = ?, weather_city = ?, optional_api_url = ?,
      updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
     WHERE id = 1`,
    [
      input.displayName.trim(),
      input.gardenName.trim(),
      input.notificationsEnabled ? 1 : 0,
      input.defaultReminderTime,
      input.weatherCity.trim(),
      input.optionalApiUrl.trim(),
    ],
  );
  return getUserPreferences();
}

function hashPasswordOffline(password: string, email: string): string {
  // Deterministic salted hash for offline local SQLite verification
  const input = `verdant:${email.toLowerCase()}:${password}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 0x01000193);
    h2 = Math.imul(h2 ^ (ch + i), 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16)}:${(h2 >>> 0).toString(16)}`;
}

export async function getSignedInAccount(): Promise<LocalAccount | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{
    id: number;
    name: string;
    email: string;
    backend_token: string | null;
    is_signed_in: number;
    created_at: string;
  }>('SELECT id, name, email, backend_token, is_signed_in, created_at FROM local_accounts WHERE is_signed_in = 1 LIMIT 1');

  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    backendToken: row.backend_token,
    isSignedIn: Boolean(row.is_signed_in),
    createdAt: row.created_at,
  };
}

export async function registerLocalAccount(input: {
  name: string;
  email: string;
  password: string;
  backendToken?: string | null;
}): Promise<LocalAccount> {
  const db = await getDatabase();
  const email = input.email.trim().toLowerCase();
  const existing = await db.getFirstAsync<{ id: number }>(
    'SELECT id FROM local_accounts WHERE email = ?',
    [email],
  );
  if (existing) {
    throw new Error('An account with this email already exists on this device.');
  }

  const hash = hashPasswordOffline(input.password, email);
  await db.runAsync('UPDATE local_accounts SET is_signed_in = 0');
  const res = await db.runAsync(
    `INSERT INTO local_accounts (name, email, password_hash, backend_token, is_signed_in)
     VALUES (?, ?, ?, ?, 1)`,
    [input.name.trim(), email, hash, input.backendToken ?? null],
  );
  await db.runAsync(
    `UPDATE user_preferences SET display_name = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = 1`,
    [input.name.trim()],
  );
  const account = await getSignedInAccount();
  if (!account || account.id !== res.lastInsertRowId) {
    throw new Error('Failed to create account.');
  }
  return account;
}

export async function loginLocalAccount(input: {
  email: string;
  password: string;
  backendName?: string;
  backendToken?: string | null;
}): Promise<LocalAccount> {
  const db = await getDatabase();
  const email = input.email.trim().toLowerCase();
  const row = await db.getFirstAsync<{
    id: number;
    name: string;
    email: string;
    password_hash: string;
  }>('SELECT id, name, email, password_hash FROM local_accounts WHERE email = ?', [email]);

  const expectedHash = hashPasswordOffline(input.password, email);

  if (!row) {
    if (input.backendToken && input.backendName) {
      return registerLocalAccount({
        name: input.backendName,
        email,
        password: input.password,
        backendToken: input.backendToken,
      });
    }
    throw new Error('Email or password is incorrect.');
  }

  if (row.password_hash !== expectedHash && !input.backendToken) {
    throw new Error('Email or password is incorrect.');
  }

  await db.runAsync('UPDATE local_accounts SET is_signed_in = 0');
  await db.runAsync(
    'UPDATE local_accounts SET is_signed_in = 1, backend_token = COALESCE(?, backend_token) WHERE id = ?',
    [input.backendToken ?? null, row.id],
  );
  await db.runAsync(
    `UPDATE user_preferences SET display_name = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = 1`,
    [input.backendName || row.name],
  );
  const account = await getSignedInAccount();
  if (!account) throw new Error('Failed to sign in.');
  return account;
}

export async function signOutLocalAccount(): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('UPDATE local_accounts SET is_signed_in = 0');
}
