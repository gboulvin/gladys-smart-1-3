import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { deviceExternalId } from '../src/devices/vehicle.js';
import { configureFleet, resetFleet, syncVehicles } from '../src/fleet.js';
import { normalizeConfig } from '../src/config.js';
import { RAW_STATUS, createFakeCloud } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const VIN = 'LSVTEST0000000001';

let gladys;
let cloud;
beforeEach(async () => {
  resetFleet();
  gladys = createFakeGladys();
  cloud = createFakeCloud();
  configureFleet(normalizeConfig({ username: 'a', password: 'b' }), cloud.fetchImpl);
  await syncVehicles();
});

test('refresh_vehicle returns exactly the declared outputs', async () => {
  cloud.state.status = RAW_STATUS({ ev: { isCharging: true } });
  const outputs = await SCENE_ACTIONS.refresh_vehicle(gladys, {
    fields: { device: deviceExternalId(gladys, VIN) },
  });
  assert.deepEqual(outputs, { battery_level: 64, range_km: 210, charging: true });
  const declared = manifest.scene_actions
    .find((a) => a.key === 'refresh_vehicle')
    .outputs.map((o) => o.key);
  assert.deepEqual(Object.keys(outputs).sort(), declared.sort());
});

test('refresh_vehicle fails on an unknown vehicle', async () => {
  await assert.rejects(
    SCENE_ACTIONS.refresh_vehicle(gladys, { fields: { device: 'nope' } }),
    /Unknown vehicle/,
  );
});

test('trigger data only carries keys the trigger declares', async () => {
  const { refreshVehicle } = await import('../src/fleet.js');
  await refreshVehicle(gladys, VIN);
  cloud.state.status = RAW_STATUS({ ev: { isCharging: true } });
  await refreshVehicle(gladys, VIN);
  const trigger = manifest.scene_triggers.find((t) => t.key === 'charging_started');
  const allowed = new Set([...trigger.fields, ...trigger.variables].map((f) => f.key));
  for (const key of Object.keys(gladys.fake.sceneEvents[0].data)) {
    assert.ok(allowed.has(key), `${key} would be dropped by the core`);
  }
});
