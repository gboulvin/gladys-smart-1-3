import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SmartApiError, createSmartClient, parseVehicleStatus } from '../src/smartApi.js';
import { RAW_STATUS, createFakeCloud } from './helpers.js';

test('parseVehicleStatus flattens the cloud payload', () => {
  const status = parseVehicleStatus(RAW_STATUS().data);
  assert.deepEqual(status, {
    batteryLevel: 64,
    rangeKm: 210,
    charging: false,
    plugged: false,
    locked: true,
    doorOpen: false,
    odometerKm: 12345.6,
    interiorTemperature: 18.5,
  });
});

test('parseVehicleStatus leaves what the car did not report as null', () => {
  const status = parseVehicleStatus({});
  for (const value of Object.values(status)) assert.equal(value, null);
});

test('an open door is reported', () => {
  const raw = RAW_STATUS().data;
  raw.vehicleStatus.additionalVehicleStatus.drivingSafetyStatus.doorOpenStatusPassenger = '1';
  assert.equal(parseVehicleStatus(raw).doorOpen, true);
});

test('the client signs in once, lists the cars and reads a status', async () => {
  const { fetchImpl, state } = createFakeCloud();
  const client = createSmartClient({ username: 'a@b.c', password: 'pw', fetchImpl });
  const vehicles = await client.listVehicles();
  assert.deepEqual(vehicles, [{ vin: 'LSVTEST0000000001', name: 'Ma smart', model: '#1' }]);
  const status = await client.getVehicleStatus('LSVTEST0000000001');
  assert.equal(status.batteryLevel, 64);
  assert.equal(state.calls.filter((c) => c.path.endsWith('/session/secure')).length, 1);
  assert.equal(state.calls.at(-1).headers.Authorization, 'Bearer tok');
});

test('the client signs in again after a 401', async () => {
  const { fetchImpl, state } = createFakeCloud();
  const client = createSmartClient({ username: 'a@b.c', password: 'pw', fetchImpl });
  await client.listVehicles();
  state.expireOnce = true;
  await client.getVehicleStatus('LSVTEST0000000001');
  assert.equal(state.calls.filter((c) => c.path.endsWith('/session/secure')).length, 2);
});

test('a refused login throws a SmartApiError without leaking the password', async () => {
  const { fetchImpl, state } = createFakeCloud();
  state.loginOk = false;
  const client = createSmartClient({ username: 'a@b.c', password: 'secret-pw', fetchImpl });
  await assert.rejects(client.listVehicles(), (err) => {
    assert.ok(err instanceof SmartApiError);
    assert.equal(err.status, 403);
    assert.ok(!err.message.includes('secret-pw'));
    return true;
  });
});

test('a network failure becomes a SmartApiError', async () => {
  const client = createSmartClient({
    username: 'a',
    password: 'b',
    fetchImpl: async () => {
      throw new Error('offline');
    },
  });
  await assert.rejects(client.login(), /Network error: offline/);
});
