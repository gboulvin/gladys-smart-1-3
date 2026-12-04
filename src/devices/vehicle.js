// -----------------------------------------------------------------------------
// Device type: VEHICLE. One Gladys device per smart #1 / #3 of the account.
//
// The external id is built from the VIN, the unique id the cloud gives the car
// (never its nickname, which the user can change): external ids are forever.
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES as CATEGORY,
  DEVICE_FEATURE_TYPES as TYPE,
  DEVICE_FEATURE_UNITS as UNIT,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';

export const DEVICE_TYPE = 'vehicle';

export const FEATURE = {
  BATTERY: 'battery-level',
  RANGE: 'range',
  CHARGING: 'charging',
  PLUGGED: 'plugged',
  LOCKED: 'locked',
  DOOR_OPEN: 'door-open',
  ODOMETER: 'odometer',
  INTERIOR_TEMPERATURE: 'interior-temperature',
};

// Scene trigger keys, as declared in the manifest. Keys are forever.
export const TRIGGERS = {
  CHARGING_STARTED: 'charging_started',
  CHARGING_STOPPED: 'charging_stopped',
  BATTERY_LOW: 'battery_low',
};

// Percentage under which `battery_low` fires.
export const LOW_BATTERY_THRESHOLD = 20;

const readOnly = { read_only: true, has_feedback: false, keep_history: true };

export function deviceExternalId(gladys, vin) {
  return gladys.externalIds(DEVICE_TYPE, vin).device;
}

export function buildDevice(gladys, vehicle) {
  const ids = gladys.externalIds(DEVICE_TYPE, vehicle.vin);
  const feature = (key, name, category, type, extra) => ({
    name,
    external_id: ids.feature(key),
    category,
    type,
    ...readOnly,
    ...extra,
  });
  return {
    name: vehicle.name,
    external_id: ids.device,
    should_poll: true,
    poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
    features: [
      feature(
        FEATURE.BATTERY,
        'Battery level',
        CATEGORY.ELECTRICAL_VEHICLE_BATTERY,
        TYPE.ELECTRICAL_VEHICLE_BATTERY.BATTERY_LEVEL,
        {
          unit: UNIT.PERCENT,
          min: 0,
          max: 100,
        },
      ),
      feature(
        FEATURE.RANGE,
        'Range',
        CATEGORY.ELECTRICAL_VEHICLE_BATTERY,
        TYPE.ELECTRICAL_VEHICLE_BATTERY.BATTERY_RANGE_ESTIMATE,
        {
          unit: UNIT.KM,
          min: 0,
          max: 1000,
        },
      ),
      feature(
        FEATURE.CHARGING,
        'Charging',
        CATEGORY.ELECTRICAL_VEHICLE_CHARGE,
        TYPE.ELECTRICAL_VEHICLE_CHARGE.CHARGE_ON,
        { min: 0, max: 1 },
      ),
      feature(
        FEATURE.PLUGGED,
        'Plugged in',
        CATEGORY.ELECTRICAL_VEHICLE_CHARGE,
        TYPE.ELECTRICAL_VEHICLE_CHARGE.PLUGGED,
        { min: 0, max: 1 },
      ),
      feature(
        FEATURE.LOCKED,
        'Locked',
        CATEGORY.ELECTRICAL_VEHICLE_COMMAND,
        TYPE.ELECTRICAL_VEHICLE_COMMAND.LOCK,
        { min: 0, max: 1 },
      ),
      feature(
        FEATURE.DOOR_OPEN,
        'Door open',
        CATEGORY.ELECTRICAL_VEHICLE_STATE,
        TYPE.ELECTRICAL_VEHICLE_STATE.DOOR_OPENED,
        { min: 0, max: 1 },
      ),
      feature(
        FEATURE.ODOMETER,
        'Odometer',
        CATEGORY.ELECTRICAL_VEHICLE_STATE,
        TYPE.ELECTRICAL_VEHICLE_STATE.ODOMETER,
        {
          unit: UNIT.KM,
          min: 0,
          max: 1_000_000,
        },
      ),
      feature(
        FEATURE.INTERIOR_TEMPERATURE,
        'Interior temperature',
        CATEGORY.ELECTRICAL_VEHICLE_CLIMATE,
        TYPE.ELECTRICAL_VEHICLE_CLIMATE.INDOOR_TEMPERATURE,
        {
          unit: UNIT.CELSIUS,
          min: -40,
          max: 80,
        },
      ),
    ],
  };
}

/** The Gladys states of a parsed status; values the car did not report are skipped. */
export function statesOf(gladys, vin, status) {
  const ids = gladys.externalIds(DEVICE_TYPE, vin);
  const bin = (b) => (b ? 1 : 0);
  const pairs = [
    [FEATURE.BATTERY, status.batteryLevel],
    [FEATURE.RANGE, status.rangeKm],
    [FEATURE.CHARGING, status.charging === null ? null : bin(status.charging)],
    [FEATURE.PLUGGED, status.plugged === null ? null : bin(status.plugged)],
    [FEATURE.LOCKED, status.locked === null ? null : bin(status.locked)],
    [FEATURE.DOOR_OPEN, status.doorOpen === null ? null : bin(status.doorOpen)],
    [FEATURE.ODOMETER, status.odometerKm],
    [FEATURE.INTERIOR_TEMPERATURE, status.interiorTemperature],
  ];
  return pairs
    .filter(([, value]) => value !== null)
    .map(([key, state]) => ({ device_feature_external_id: ids.feature(key), state }));
}

/**
 * Scene trigger keys to fire between two reads of the same vehicle. Only a
 * TRANSITION fires (never the first read, never a repeated value), so the scene
 * engine is not flooded and a restart does not replay old events.
 */
export function detectEvents(previous, next) {
  if (!previous) return [];
  const events = [];
  if (previous.charging === false && next.charging === true) {
    events.push(TRIGGERS.CHARGING_STARTED);
  }
  if (previous.charging === true && next.charging === false) {
    events.push(TRIGGERS.CHARGING_STOPPED);
  }
  if (
    previous.batteryLevel !== null &&
    next.batteryLevel !== null &&
    previous.batteryLevel >= LOW_BATTERY_THRESHOLD &&
    next.batteryLevel < LOW_BATTERY_THRESHOLD
  ) {
    events.push(TRIGGERS.BATTERY_LOW);
  }
  return events;
}
