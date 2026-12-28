import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceUntilFuture,
  computeNextWateringDate,
  nextOccurrence,
} from '../src/utils/recurrence.js';
import { plantFormSchema, reminderFormSchema } from '../src/validation/schemas.js';

test('nextOccurrence handles daily, weekly, and custom intervals', () => {
  const base = new Date('2026-03-01T09:00:00.000Z');
  assert.equal(nextOccurrence(base, 'daily').toISOString().slice(0, 10), '2026-03-02');
  assert.equal(nextOccurrence(base, 'every-2-days').toISOString().slice(0, 10), '2026-03-03');
  assert.equal(nextOccurrence(base, 'weekly').toISOString().slice(0, 10), '2026-03-08');
  assert.equal(nextOccurrence(base, 'every-2-weeks').toISOString().slice(0, 10), '2026-03-15');
  assert.equal(nextOccurrence(base, 'custom', 5).toISOString().slice(0, 10), '2026-03-06');
});

test('nextOccurrence clamps monthly recurrence to month end', () => {
  const jan31 = new Date(2026, 0, 31, 9, 0, 0);
  const feb = nextOccurrence(jan31, 'monthly');
  assert.equal(feb.getMonth(), 1);
  assert.equal(feb.getDate(), 28);
});

test('advanceUntilFuture skips past dates until strictly after referenceNow', () => {
  const old = new Date('2026-01-01T09:00:00.000Z');
  const now = new Date('2026-01-10T10:00:00.000Z');
  const next = advanceUntilFuture(old, 'weekly', 1, now);
  assert.ok(next.getTime() > now.getTime());
  assert.equal(next.toISOString().slice(0, 10), '2026-01-15');
});

test('computeNextWateringDate adds wateringFrequencyDays', () => {
  const from = new Date('2026-04-01T12:00:00.000Z');
  const next = computeNextWateringDate(from, 7);
  assert.equal(next.slice(0, 10), '2026-04-08');
});

test('plantFormSchema validates required fields and bounds', () => {
  const bad = plantFormSchema.safeParse({ name: '', categoryId: 1, wateringFrequencyDays: 0 });
  assert.equal(bad.success, false);

  const good = plantFormSchema.safeParse({
    name: 'Monstera',
    categoryId: 1,
    wateringFrequencyDays: 7,
    healthStatus: 'Thriving',
  });
  assert.equal(good.success, true);
});

test('reminderFormSchema validates custom interval when repeatFrequency is custom', () => {
  const bad = reminderFormSchema.safeParse({
    plantId: 1,
    reminderTypeId: 1,
    date: '2026-05-01',
    time: '09:00',
    repeatFrequency: 'custom',
    customIntervalDays: 0,
  });
  assert.equal(bad.success, false);

  const good = reminderFormSchema.safeParse({
    plantId: 1,
    reminderTypeId: 1,
    date: '2026-05-01',
    time: '09:00',
    repeatFrequency: 'custom',
    customIntervalDays: 4,
  });
  assert.equal(good.success, true);
});
