import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG, hasCredentials, normalizeConfig } from '../src/config.js';

test('normalizeConfig returns the defaults and empty credentials without input', () => {
  const config = normalizeConfig();
  assert.equal(config.poll_frequency, DEFAULT_CONFIG.poll_frequency);
  assert.equal(hasCredentials(config), false);
});

test('normalizeConfig coerces and bounds the refresh interval', () => {
  assert.equal(normalizeConfig({ poll_frequency: '600' }).poll_frequency, 600);
  assert.equal(normalizeConfig({ poll_frequency: 5 }).poll_frequency, 60);
  assert.equal(normalizeConfig({ poll_frequency: 'abc' }).poll_frequency, 300);
});

test('credentials are detected, the e-mail is trimmed', () => {
  const config = normalizeConfig({ username: ' a@b.c ', password: 'pw' });
  assert.equal(config.username, 'a@b.c');
  assert.equal(hasCredentials(config), true);
  assert.equal(hasCredentials(normalizeConfig({ username: 'a@b.c' })), false);
});
