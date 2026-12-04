// -----------------------------------------------------------------------------
// Device registry helpers: discovery and the poller. The device itself lives
// in vehicle.js, the cars and the cloud in ../fleet.js.
// -----------------------------------------------------------------------------

import { DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { TRIGGERS } from './vehicle.js';
import {
  buildDiscoveredDevices as buildFleetDevices,
  refreshVehicle,
  vinOfDevice,
} from '../fleet.js';

// Every scene trigger key the code fires: each one must be declared in the
// manifest `scene_triggers` field, or the core answers 404 (see the tests).
export const SCENE_TRIGGER_KEYS = Object.values(TRIGGERS);

export const buildDiscoveredDevices = buildFleetDevices;

// Gladys' poll ticks drift by a few milliseconds: a read due within the next
// half-minute runs now, so a 300 s interval does not slip to 360 s.
const POLL_TOLERANCE_MS = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES / 2;

/**
 * Create the `onPoll` dispatcher. Gladys polls at most once a minute; the
 * slower interval the user chose (`poll_frequency`, seconds) is applied by
 * skipping the polls in between. Resolves `true` when the car was read. A read
 * that throws is retried at the next poll.
 */
export function createPoller() {
  const lastReads = new Map();
  return async function pollDevice(gladys, device, config) {
    const vin = vinOfDevice(gladys, device);
    if (!vin) return false;
    const now = Date.now();
    const lastRead = lastReads.get(vin);
    if (
      lastRead !== undefined &&
      now - lastRead < config.poll_frequency * 1000 - POLL_TOLERANCE_MS
    ) {
      return false;
    }
    await refreshVehicle(gladys, vin);
    lastReads.set(vin, now);
    return true;
  };
}
