// -----------------------------------------------------------------------------
// The vehicles of the account: cloud client, known cars, last read statuses.
// Shared by the poller, the scene actions and the widget, so a refresh from a
// scene updates the devices and the dashboard too.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { hasCredentials } from './config.js';
import { createSmartClient } from './smartApi.js';
import { buildDevice, deviceExternalId, detectEvents, statesOf } from './devices/vehicle.js';

const logger = createLogger({ name: 'fleet' });

let client = null;
let vehicles = new Map(); // vin -> { vin, name, model }
let statuses = new Map(); // vin -> last parsed status

/** (Re)create the cloud client from the config; `null` without credentials. */
export function configureFleet(config, fetchImpl) {
  client = hasCredentials(config)
    ? createSmartClient({ username: config.username, password: config.password, fetchImpl })
    : null;
  statuses = new Map();
  return client !== null;
}

export function resetFleet() {
  client = null;
  vehicles = new Map();
  statuses = new Map();
}

export const isConfigured = () => client !== null;
export const listKnownVehicles = () => [...vehicles.values()];
export const lastStatus = (vin) => statuses.get(vin) ?? null;

/** Ask the cloud for the cars of the account. Throws on a cloud failure. */
export async function syncVehicles() {
  if (!client) throw new Error('NOT_CONFIGURED');
  const list = await client.listVehicles();
  vehicles = new Map(list.map((v) => [v.vin, v]));
  logger.info(`${list.length} vehicle(s) found`);
  return list;
}

export function buildDiscoveredDevices(gladys) {
  return listKnownVehicles().map((vehicle) => buildDevice(gladys, vehicle));
}

/** The VIN behind a Gladys device (or external_id), `undefined` when unknown. */
export function vinOfDevice(gladys, device) {
  const externalId = typeof device === 'string' ? device : device?.external_id;
  return listKnownVehicles().find((v) => deviceExternalId(gladys, v.vin) === externalId)?.vin;
}

/**
 * Read one vehicle, publish its states, fire the scene events of the
 * transitions. Resolves the parsed status.
 */
export async function refreshVehicle(gladys, vin) {
  if (!client) throw new Error('NOT_CONFIGURED');
  const status = await client.getVehicleStatus(vin);
  const events = detectEvents(statuses.get(vin), status);
  statuses.set(vin, status);
  // Only changed values: the host API admits 300 states per minute.
  await gladys.publishChangedStates(statesOf(gladys, vin, status), { heartbeat: 30 * 60 * 1000 });
  const device = deviceExternalId(gladys, vin);
  for (const key of events) {
    try {
      await gladys.publishSceneEvent(key, {
        device,
        battery_level: status.batteryLevel ?? 0,
        range_km: status.rangeKm ?? 0,
      });
    } catch (err) {
      logger.error(`Scene event ${key} failed`, err);
    }
  }
  return status;
}
