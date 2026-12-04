import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildDiscoveredDevices, createPoller, SCENE_TRIGGER_KEYS } from '../src/devices/index.js';
import { TRIGGERS, detectEvents, deviceExternalId } from '../src/devices/vehicle.js';
import { configureFleet, refreshVehicle, resetFleet, syncVehicles } from '../src/fleet.js';
import { normalizeConfig } from '../src/config.js';
import { RAW_STATUS, createFakeCloud } from './helpers.js';

const VIN = 'LSVTEST0000000001';
const config = normalizeConfig({ username: 'a@b.c', password: 'pw' });

let gladys;
let cloud;
beforeEach(async () => {
  resetFleet();
  gladys = createFakeGladys();
  cloud = createFakeCloud();
  configureFleet(config, cloud.fetchImpl);
  await syncVehicles();
});

test('without credentials the fleet is not configured', () => {
  assert.equal(configureFleet(normalizeConfig()), false);
});

test('Gladys accepts the discovery payload and every feature carries its columns', async () => {
  const devices = buildDiscoveredDevices(gladys);
  await gladys.publishDiscoveredDevices(devices);
  assert.equal(gladys.fake.discoveredDevices.length, 1);
  assert.equal(devices[0].external_id, deviceExternalId(gladys, VIN));
  for (const feature of devices[0].features) {
    assert.ok(feature.name, 'name');
    assert.ok(Number.isFinite(feature.min) && Number.isFinite(feature.max), feature.name);
    assert.ok(feature.min <= feature.max, feature.name);
    assert.equal(typeof feature.read_only, 'boolean');
    assert.equal(typeof feature.has_feedback, 'boolean');
  }
});

test('the external id derives from the VIN, never from the nickname', () => {
  const [device] = buildDiscoveredDevices(gladys);
  assert.ok(device.external_id.includes(VIN));
  assert.equal(device.name, 'Ma smart');
});

test('refreshVehicle publishes the states of the car', async () => {
  await refreshVehicle(gladys, VIN);
  const id = (key) => `${deviceExternalId(gladys, VIN)}:${key}`;
  assert.equal(gladys.fake.lastState(id('battery-level')), 64);
  assert.equal(gladys.fake.lastState(id('range')), 210);
  assert.equal(gladys.fake.lastState(id('locked')), 1);
  assert.equal(gladys.fake.lastState(id('charging')), 0);
});

test('a null value is not published as a wrong 0', async () => {
  cloud.state.status = { data: {} };
  await refreshVehicle(gladys, VIN);
  assert.equal(gladys.fake.states.length, 0);
});

test('charging transitions fire one event each, the first read none', async () => {
  await refreshVehicle(gladys, VIN);
  assert.equal(gladys.fake.sceneEvents.length, 0, 'first read: no replay');

  cloud.state.status = RAW_STATUS({ ev: { isCharging: true } });
  await refreshVehicle(gladys, VIN);
  await refreshVehicle(gladys, VIN);
  assert.deepEqual(
    gladys.fake.sceneEvents.map((e) => e.key),
    [TRIGGERS.CHARGING_STARTED],
  );
  assert.equal(gladys.fake.sceneEvents[0].data.device, deviceExternalId(gladys, VIN));
  assert.equal(gladys.fake.sceneEvents[0].data.battery_level, 64);

  cloud.state.status = RAW_STATUS({ ev: { isCharging: false } });
  await refreshVehicle(gladys, VIN);
  assert.equal(gladys.fake.sceneEvents.at(-1).key, TRIGGERS.CHARGING_STOPPED);
});

test('battery_low fires when crossing under 20 %, not while staying under', () => {
  const at = (batteryLevel) => ({ batteryLevel, charging: null });
  assert.deepEqual(detectEvents(at(25), at(19)), [TRIGGERS.BATTERY_LOW]);
  assert.deepEqual(detectEvents(at(19), at(15)), []);
  assert.deepEqual(detectEvents(null, at(10)), []);
  assert.deepEqual(detectEvents(at(null), at(10)), []);
});

test('every trigger key fired is a declared constant', () => {
  assert.deepEqual(SCENE_TRIGGER_KEYS.sort(), [
    'battery_low',
    'charging_started',
    'charging_stopped',
  ]);
});

test('the poller reads a car at the refresh interval of the config', async (t) => {
  t.mock.timers.enable({ apis: ['Date'] });
  const pollDevice = createPoller();
  const device = { external_id: deviceExternalId(gladys, VIN) };
  const everyFive = normalizeConfig({ ...config, poll_frequency: 300 });
  assert.equal(await pollDevice(gladys, device, everyFive), true);
  t.mock.timers.tick(DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
  assert.equal(await pollDevice(gladys, device, everyFive), false);
  t.mock.timers.tick(DEVICE_POLL_FREQUENCIES.EVERY_MINUTES * 4 - 50);
  assert.equal(await pollDevice(gladys, device, everyFive), true);
});

test('the poller ignores an unknown device and retries a failed read', async () => {
  const pollDevice = createPoller();
  assert.equal(await pollDevice(gladys, { external_id: 'nope' }, config), false);
  const device = { external_id: deviceExternalId(gladys, VIN) };
  cloud.state.loginOk = true;
  const original = cloud.fetchImpl;
  let down = true;
  resetFleet();
  configureFleet(config, async (...args) => {
    if (down) throw new Error('offline');
    return original(...args);
  });
  down = false;
  await syncVehicles();
  down = true;
  await assert.rejects(pollDevice(gladys, device, config), /offline/);
  down = false;
  assert.equal(await pollDevice(gladys, device, config), true, 'not delayed by the failure');
});
