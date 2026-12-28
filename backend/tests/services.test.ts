import test from 'node:test';
import assert from 'node:assert/strict';
import { buildWateringAdvice } from '../src/services/weatherService.js';

test('buildWateringAdvice recommends skipping when precipitation is high', () => {
  const advice = buildWateringAdvice(20, 75, 6);
  assert.match(advice, /Rain is expected/i);
});

test('buildWateringAdvice warns about hot dry conditions', () => {
  const advice = buildWateringAdvice(33, 35, 0);
  assert.match(advice, /Warm, dry air/i);
});

test('buildWateringAdvice advises patience in cool weather', () => {
  const advice = buildWateringAdvice(8, 60, 0);
  assert.match(advice, /Cooler temperatures/i);
});
