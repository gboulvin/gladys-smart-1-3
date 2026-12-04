// -----------------------------------------------------------------------------
// Scene actions. Declared in the manifest `scene_actions`, registered by
// index.js with `gladys.onSceneAction(key, ...)`. Throwing fails THIS action
// only. Never fire a scene event as a consequence of an action's input.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { refreshVehicle, vinOfDevice } from './fleet.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Read the car NOW and return what a following action needs.
  async refresh_vehicle(gladys, { fields }) {
    logger.info(`Scene action refresh_vehicle <- ${fields.device}`);
    const vin = vinOfDevice(gladys, fields.device);
    if (!vin) throw new Error(`Unknown vehicle: ${fields.device}`);
    const status = await refreshVehicle(gladys, vin);
    return {
      battery_level: status.batteryLevel ?? 0,
      range_km: status.rangeKm ?? 0,
      charging: status.charging === true,
    };
  },
};
