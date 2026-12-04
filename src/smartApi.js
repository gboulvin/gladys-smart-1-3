// -----------------------------------------------------------------------------
// Client of the smart #1 / #3 cloud service (the service behind the smart app).
//
// IMPORTANT: this integration was written without access to a live smart
// account. The endpoints, the login exchange and the field names of the vehicle
// status below follow the public description of the service as best known and
// are NOT verified against production; the real login may additionally require
// signed requests. Everything that talks to the network goes through `request`
// and everything that interprets an answer through `parseVehicleStatus`, so a
// correction stays local to this file. Tests inject a fake `fetch`.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'smart-api' });

export const API_BASE_URL = 'https://apiv2.ecloud.smart.com';
const REQUEST_TIMEOUT_MS = 20_000;

export class SmartApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'SmartApiError';
    this.status = status;
  }
}

const num = (value) => {
  const n = typeof value === 'string' && value.trim() === '' ? NaN : Number(value);
  return Number.isFinite(n) ? n : null;
};
const flag = (value) => {
  if (value === undefined || value === null) return null;
  if (typeof value === 'string') return ['1', 'true', 'yes', 'on'].includes(value.toLowerCase());
  return Boolean(value);
};

/**
 * Turn the raw vehicle status of the cloud into the flat model the integration
 * uses. Every value is `null` when the car did not report it (asleep, old
 * firmware): callers skip nulls instead of publishing a wrong 0.
 */
export function parseVehicleStatus(raw) {
  const status = raw?.vehicleStatus ?? raw ?? {};
  const extra = status.additionalVehicleStatus ?? {};
  const ev = extra.electricVehicleStatus ?? {};
  const safety = extra.drivingSafetyStatus ?? {};
  const maintenance = extra.maintenanceStatus ?? {};
  const climate = extra.climateStatus ?? {};

  const doors = [
    safety.doorOpenStatusDriver,
    safety.doorOpenStatusPassenger,
    safety.doorOpenStatusDriverRear,
    safety.doorOpenStatusPassengerRear,
  ]
    .map(flag)
    .filter((v) => v !== null);
  const lock = safety.centralLockingStatus;

  return {
    batteryLevel: num(ev.chargeLevel),
    rangeKm: num(ev.distanceToEmptyOnBatteryOnly),
    charging: flag(ev.isCharging),
    plugged: flag(ev.isPlugged ?? ev.chargerConnectionStatus),
    locked:
      lock === undefined || lock === null ? null : String(lock) === '1' || flag(lock) === true,
    doorOpen: doors.length > 0 ? doors.some(Boolean) : null,
    odometerKm: num(maintenance.odometer),
    interiorTemperature: num(climate.interiorTemperature ?? maintenance.interiorTemp),
  };
}

/**
 * Create a client. The session token is kept in memory only (never written to
 * disk, never logged) and renewed once on a 401.
 */
export function createSmartClient({ username, password, fetchImpl = globalThis.fetch }) {
  let token = null;

  async function request(path, { method = 'GET', body, auth = true } = {}, retried = false) {
    if (auth && !token) {
      await login();
    }
    let response;
    try {
      response = await fetchImpl(`${API_BASE_URL}${path}`, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(auth ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch (err) {
      throw new SmartApiError(`Network error: ${err.message}`);
    }
    if (response.status === 401 && auth && !retried) {
      token = null;
      return request(path, { method, body, auth }, true);
    }
    if (!response.ok) {
      throw new SmartApiError(`smart cloud answered HTTP ${response.status}`, response.status);
    }
    return response.json();
  }

  async function login() {
    logger.info('Signing in to the smart cloud');
    const answer = await request(
      '/auth/account/session/secure',
      { method: 'POST', body: { username, password }, auth: false },
      true,
    );
    const accessToken = answer?.data?.accessToken ?? answer?.accessToken;
    if (!accessToken) {
      throw new SmartApiError('Login refused: no access token in the answer');
    }
    token = accessToken;
  }

  return {
    login,
    /** @returns {Promise<{vin: string, name: string, model: string}[]>} */
    async listVehicles() {
      const answer = await request('/device-platform/user/vehicle/secure?needSharedCar=1');
      const list = answer?.data?.list ?? answer?.list ?? [];
      return list
        .filter((v) => typeof v.vin === 'string' && v.vin !== '')
        .map((v) => ({
          vin: v.vin,
          name: v.vehicleNickName || v.modelName || `smart ${v.vin.slice(-6)}`,
          model: v.modelName ?? '',
        }));
    },
    async getVehicleStatus(vin) {
      const answer = await request(`/remote-control/vehicle/status/${encodeURIComponent(vin)}`);
      return parseVehicleStatus(answer?.data ?? answer);
    },
  };
}
