// Shared fixtures: a fake smart cloud (`fetch`) and a raw status payload.
export const RAW_STATUS = (overrides = {}) => ({
  data: {
    vehicleStatus: {
      additionalVehicleStatus: {
        electricVehicleStatus: {
          chargeLevel: '64',
          distanceToEmptyOnBatteryOnly: '210',
          isCharging: false,
          isPlugged: false,
          ...overrides.ev,
        },
        drivingSafetyStatus: {
          doorOpenStatusDriver: '0',
          doorOpenStatusPassenger: '0',
          centralLockingStatus: '1',
        },
        maintenanceStatus: { odometer: '12345.6' },
        climateStatus: { interiorTemperature: '18.5' },
      },
    },
  },
});

/**
 * A fake cloud. `state.status` is what the car currently reports, `state.calls`
 * records every request. No network is ever touched.
 */
export function createFakeCloud() {
  const state = { calls: [], status: RAW_STATUS(), loginOk: true, expireOnce: false };
  const json = (status, body) => ({ ok: status < 400, status, json: async () => body });
  const fetchImpl = async (url, init = {}) => {
    const path = new URL(url).pathname;
    state.calls.push({
      path,
      method: init.method ?? 'GET',
      headers: init.headers,
      body: init.body,
    });
    if (path.endsWith('/session/secure')) {
      return state.loginOk ? json(200, { data: { accessToken: 'tok' } }) : json(403, {});
    }
    if (state.expireOnce) {
      state.expireOnce = false;
      return json(401, {});
    }
    if (path.includes('/user/vehicle/')) {
      return json(200, {
        data: {
          list: [{ vin: 'LSVTEST0000000001', vehicleNickName: 'Ma smart', modelName: '#1' }],
        },
      });
    }
    return json(200, state.status);
  };
  return { fetchImpl, state };
}
