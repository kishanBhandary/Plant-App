import { z } from 'zod';

export const plantFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Plant name is required.')
    .max(100, 'Plant name must be 100 characters or fewer.'),
  scientificName: z.string().trim().max(120).optional().default(''),
  categoryId: z.coerce.number().int().positive('Choose a plant category.'),
  wateringFrequencyDays: z.coerce
    .number()
    .int('Enter a whole number of days.')
    .min(1, 'Must be at least 1 day.')
    .max(365, 'Must be 365 days or fewer.'),
  sunlight: z.string().trim().max(120).optional().default(''),
  soilType: z.string().trim().max(120).optional().default(''),
  fertilizingFrequency: z.string().trim().max(120).optional().default(''),
  plantedAt: z
    .string()
    .trim()
    .refine((val) => !val || /^\d{4}-\d{2}-\d{2}$/.test(val), 'Use YYYY-MM-DD format.')
    .optional()
    .default(''),
  healthStatus: z.enum(['Thriving', 'Needs attention', 'Recovering']).default('Thriving'),
  description: z.string().trim().max(500).optional().default(''),
  notes: z.string().trim().max(1000).optional().default(''),
});

export type PlantFormValues = z.infer<typeof plantFormSchema>;

export const reminderFormSchema = z
  .object({
    plantId: z.coerce.number().int().positive('Choose one of your plants.'),
    reminderTypeId: z.coerce.number().int().positive('Choose a care activity.'),
    title: z.string().trim().max(120, 'Title must be 120 characters or fewer.').optional().default(''),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose a valid date (YYYY-MM-DD).'),
    time: z.string().regex(/^\d{2}:\d{2}$/, 'Choose a valid time (HH:MM).'),
    repeatFrequency: z.enum([
      'no-repeat',
      'daily',
      'every-2-days',
      'weekly',
      'every-2-weeks',
      'monthly',
      'custom',
    ]),
    customIntervalDays: z.coerce.number().int().min(1).max(365).optional().default(3),
    notificationPreference: z.enum(['in-app', 'push', 'both']).default('both'),
    description: z.string().trim().max(500).optional().default(''),
    notes: z.string().trim().max(500).optional().default(''),
  })
  .superRefine((data, ctx) => {
    if (data.repeatFrequency === 'custom' && (!data.customIntervalDays || data.customIntervalDays < 1)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['customIntervalDays'],
        message: 'Custom interval must be at least 1 day.',
      });
    }
  });

export type ReminderFormValues = z.infer<typeof reminderFormSchema>;

export const preferencesFormSchema = z.object({
  displayName: z.string().trim().min(1, 'Name is required.').max(80),
  gardenName: z.string().trim().min(1, 'Garden name is required.').max(80),
  notificationsEnabled: z.boolean(),
  defaultReminderTime: z.string().regex(/^\d{2}:\d{2}$/, 'Use HH:MM format.'),
  weatherCity: z.string().trim().max(80).optional().default(''),
  optionalApiUrl: z
    .string()
    .trim()
    .refine((val) => !val || /^https?:\/\/.+/.test(val), 'Enter a valid http(s) URL.')
    .optional()
    .default(''),
});

export type PreferencesFormValues = z.infer<typeof preferencesFormSchema>;

export const authLoginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
  password: z.string().min(1, 'Enter your password.'),
});

export type AuthLoginValues = z.infer<typeof authLoginSchema>;

export const authRegisterSchema = z
  .object({
    name: z.string().trim().min(1, 'Please enter your name.').max(80),
    email: z.string().trim().email('Enter a valid email address.'),
    password: z.string().min(8, 'Password must be at least 8 characters.'),
    confirmPassword: z.string().min(1, 'Confirm your password.'),
  })
  .superRefine((data, ctx) => {
    if (data.password !== data.confirmPassword) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['confirmPassword'],
        message: 'Passwords do not match.',
      });
    }
  });

export type AuthRegisterValues = z.infer<typeof authRegisterSchema>;
