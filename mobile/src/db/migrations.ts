import type { SQLiteDatabase } from 'expo-sqlite';

export interface Migration {
  version: number;
  name: string;
  sql: string;
}

export const MIGRATIONS: Migration[] = [
  {
    version: 1,
    name: 'initial_normalized_schema',
    sql: `
      PRAGMA foreign_keys = ON;

      CREATE TABLE IF NOT EXISTS plant_categories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE,
        slug TEXT NOT NULL UNIQUE,
        default_watering_days INTEGER NOT NULL DEFAULT 7 CHECK (default_watering_days >= 1),
        icon TEXT NOT NULL DEFAULT 'leaf',
        sort_order INTEGER NOT NULL DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS plants (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL CHECK (length(trim(name)) > 0 AND length(name) <= 100),
        scientific_name TEXT NOT NULL DEFAULT '',
        category_id INTEGER NOT NULL,
        watering_frequency_days INTEGER NOT NULL DEFAULT 7 CHECK (watering_frequency_days >= 1 AND watering_frequency_days <= 365),
        next_watering_date TEXT,
        sunlight TEXT NOT NULL DEFAULT '',
        soil_type TEXT NOT NULL DEFAULT '',
        fertilizing_frequency TEXT NOT NULL DEFAULT '',
        planted_at TEXT,
        description TEXT NOT NULL DEFAULT '',
        notes TEXT NOT NULL DEFAULT '',
        health_status TEXT NOT NULL DEFAULT 'Thriving' CHECK (health_status IN ('Thriving', 'Needs attention', 'Recovering')),
        created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
        updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
        FOREIGN KEY (category_id) REFERENCES plant_categories(id) ON DELETE RESTRICT
      );

      CREATE INDEX IF NOT EXISTS idx_plants_category_id ON plants(category_id);
      CREATE INDEX IF NOT EXISTS idx_plants_name ON plants(name COLLATE NOCASE);
      CREATE INDEX IF NOT EXISTS idx_plants_next_watering ON plants(next_watering_date);

      CREATE TABLE IF NOT EXISTS plant_photos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        plant_id INTEGER NOT NULL,
        local_uri TEXT NOT NULL,
        file_name TEXT NOT NULL,
        mime_type TEXT NOT NULL DEFAULT 'image/jpeg',
        size_bytes INTEGER,
        is_primary INTEGER NOT NULL DEFAULT 1 CHECK (is_primary IN (0, 1)),
        created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
        FOREIGN KEY (plant_id) REFERENCES plants(id) ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS idx_plant_photos_plant_id ON plant_photos(plant_id, is_primary);

      CREATE TABLE IF NOT EXISTS reminder_types (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE,
        slug TEXT NOT NULL UNIQUE,
        icon TEXT NOT NULL DEFAULT 'water',
        color TEXT NOT NULL DEFAULT '#3F7752',
        is_custom INTEGER NOT NULL DEFAULT 0 CHECK (is_custom IN (0, 1)),
        sort_order INTEGER NOT NULL DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS reminder_schedules (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        plant_id INTEGER NOT NULL,
        reminder_type_id INTEGER NOT NULL,
        title TEXT NOT NULL CHECK (length(trim(title)) > 0 AND length(title) <= 120),
        description TEXT NOT NULL DEFAULT '',
        scheduled_at TEXT NOT NULL,
        repeat_frequency TEXT NOT NULL DEFAULT 'no-repeat' CHECK (
          repeat_frequency IN ('no-repeat', 'daily', 'every-2-days', 'weekly', 'every-2-weeks', 'monthly', 'custom')
        ),
        custom_interval_days INTEGER CHECK (custom_interval_days IS NULL OR custom_interval_days >= 1),
        notification_preference TEXT NOT NULL DEFAULT 'both' CHECK (notification_preference IN ('in-app', 'push', 'both')),
        notes TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL DEFAULT 'upcoming' CHECK (status IN ('upcoming', 'overdue', 'completed', 'cancelled')),
        last_notified_at TEXT,
        created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
        updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
        FOREIGN KEY (plant_id) REFERENCES plants(id) ON DELETE CASCADE,
        FOREIGN KEY (reminder_type_id) REFERENCES reminder_types(id) ON DELETE RESTRICT
      );

      CREATE INDEX IF NOT EXISTS idx_reminders_plant_id ON reminder_schedules(plant_id);
      CREATE INDEX IF NOT EXISTS idx_reminders_status_scheduled ON reminder_schedules(status, scheduled_at);

      CREATE TABLE IF NOT EXISTS care_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        plant_id INTEGER,
        reminder_id INTEGER,
        plant_name TEXT NOT NULL,
        notes TEXT NOT NULL DEFAULT '',
        completed_at TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
        FOREIGN KEY (plant_id) REFERENCES plants(id) ON DELETE SET NULL,
        FOREIGN KEY (reminder_id) REFERENCES reminder_schedules(id) ON DELETE SET NULL
      );

      CREATE INDEX IF NOT EXISTS idx_care_history_plant_id ON care_history(plant_id, completed_at DESC);
      CREATE INDEX IF NOT EXISTS idx_care_history_completed_at ON care_history(completed_at DESC);

      CREATE TABLE IF NOT EXISTS completed_activities (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        care_history_id INTEGER NOT NULL,
        plant_id INTEGER,
        reminder_id INTEGER,
        reminder_type_id INTEGER,
        plant_name TEXT NOT NULL,
        activity_name TEXT NOT NULL,
        title TEXT NOT NULL,
        completed_at TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
        FOREIGN KEY (care_history_id) REFERENCES care_history(id) ON DELETE CASCADE,
        FOREIGN KEY (plant_id) REFERENCES plants(id) ON DELETE SET NULL,
        FOREIGN KEY (reminder_id) REFERENCES reminder_schedules(id) ON DELETE SET NULL,
        FOREIGN KEY (reminder_type_id) REFERENCES reminder_types(id) ON DELETE SET NULL
      );

      CREATE INDEX IF NOT EXISTS idx_completed_activities_completed_at ON completed_activities(completed_at DESC);
      CREATE INDEX IF NOT EXISTS idx_completed_activities_activity_name ON completed_activities(activity_name, completed_at DESC);

      CREATE TABLE IF NOT EXISTS user_preferences (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        display_name TEXT NOT NULL DEFAULT 'Plant Lover',
        garden_name TEXT NOT NULL DEFAULT 'Personal garden',
        notifications_enabled INTEGER NOT NULL DEFAULT 1 CHECK (notifications_enabled IN (0, 1)),
        default_reminder_time TEXT NOT NULL DEFAULT '09:00',
        weather_city TEXT NOT NULL DEFAULT '',
        optional_api_url TEXT NOT NULL DEFAULT '',
        updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
      );

      CREATE TABLE IF NOT EXISTS notification_records (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        reminder_id INTEGER,
        plant_id INTEGER,
        expo_notification_id TEXT,
        dedupe_key TEXT UNIQUE,
        title TEXT NOT NULL,
        message TEXT NOT NULL,
        channel TEXT NOT NULL DEFAULT 'both' CHECK (channel IN ('in-app', 'push', 'both')),
        scheduled_for TEXT,
        delivered_at TEXT,
        read_at TEXT,
        created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
        FOREIGN KEY (reminder_id) REFERENCES reminder_schedules(id) ON DELETE CASCADE,
        FOREIGN KEY (plant_id) REFERENCES plants(id) ON DELETE SET NULL
      );

      CREATE INDEX IF NOT EXISTS idx_notification_records_read_created ON notification_records(read_at, created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_notification_records_reminder ON notification_records(reminder_id);
    `,
  },
  {
    version: 2,
    name: 'seed_reference_tables',
    sql: `
      INSERT OR IGNORE INTO plant_categories (name, slug, default_watering_days, icon, sort_order) VALUES
        ('Indoor Plants', 'indoor-plants', 7, 'leaf', 1),
        ('Outdoor Plants', 'outdoor-plants', 4, 'sunny', 2),
        ('Succulents', 'succulents', 14, 'flower', 3),
        ('Flowering Plants', 'flowering-plants', 5, 'rose', 4),
        ('Herbs', 'herbs', 3, 'nutrition', 5),
        ('Vegetables', 'vegetables', 2, 'basket', 6),
        ('Trees', 'trees', 10, 'earth', 7),
        ('Other', 'other', 7, 'sparkles', 8);

      INSERT OR IGNORE INTO reminder_types (name, slug, icon, color, is_custom, sort_order) VALUES
        ('Watering', 'watering', 'water', '#2D6F95', 0, 1),
        ('Fertilizing', 'fertilizing', 'flask', '#6D8C4E', 0, 2),
        ('Pruning', 'pruning', 'cut', '#B5731D', 0, 3),
        ('Repotting', 'repotting', 'cube', '#8B5E3C', 0, 4),
        ('Cleaning Leaves', 'cleaning-leaves', 'sparkles', '#3F7752', 0, 5),
        ('Soil Checking', 'soil-checking', 'layers', '#67746A', 0, 6),
        ('Pest Inspection', 'pest-inspection', 'bug', '#C1554D', 0, 7),
        ('Sunlight Checking', 'sunlight-checking', 'sunny', '#D49A2A', 0, 8),
        ('Custom Activity', 'custom-activity', 'create', '#245C3A', 1, 9);

      INSERT OR IGNORE INTO user_preferences (id, display_name, garden_name, notifications_enabled, default_reminder_time)
      VALUES (1, 'Plant Lover', 'Personal garden', 1, '09:00');
    `,
  },
  {
    version: 3,
    name: 'add_local_accounts',
    sql: `
      CREATE TABLE IF NOT EXISTS local_accounts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL CHECK (length(trim(name)) > 0 AND length(name) <= 80),
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        backend_token TEXT,
        is_signed_in INTEGER NOT NULL DEFAULT 0 CHECK (is_signed_in IN (0, 1)),
        created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
      );

      CREATE INDEX IF NOT EXISTS idx_local_accounts_signed_in ON local_accounts(is_signed_in);
    `,
  },
];

export async function runMigrations(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      applied_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );
  `);

  const appliedRows = await db.getAllAsync<{ version: number }>('SELECT version FROM schema_migrations');
  const applied = new Set(appliedRows.map((row) => row.version));

  for (const migration of MIGRATIONS) {
    if (applied.has(migration.version)) continue;
    await db.withTransactionAsync(async () => {
      await db.execAsync(migration.sql);
      await db.runAsync('INSERT INTO schema_migrations (version, name) VALUES (?, ?)', [
        migration.version,
        migration.name,
      ]);
    });
  }
}
