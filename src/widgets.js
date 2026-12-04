// -----------------------------------------------------------------------------
// Dashboard widget: the state of the smart vehicles. Battery and range tiles
// are LIVE (bound to the device features); the computed rows (charging,
// plugged, locked) come from the last read and are nudged after every refresh.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { FEATURE } from './devices/vehicle.js';
import { isConfigured, lastStatus, listKnownVehicles, refreshVehicle } from './fleet.js';
import { MESSAGES } from './messages.js';

const logger = createLogger({ name: 'widgets' });

export const VEHICLES_STATUS_WIDGET = 'vehicles_status';
const ACTIONS = { REFRESH: 'refresh' };
// Keep the content inside the widget budget: the first cars only.
const MAX_VEHICLES = 2;

const yesNo = (value, yes, no, yesColor = WIDGET_COLORS.SUCCESS) => {
  if (value === null || value === undefined) {
    return { value: '—', color: WIDGET_COLORS.NEUTRAL };
  }
  return value ? { value: yes, color: yesColor } : { value: no, color: WIDGET_COLORS.NEUTRAL };
};

const YES = { en: 'Yes', fr: 'Oui', de: 'Ja', es: 'Sí' };
const NO = { en: 'No', fr: 'Non', de: 'Nein', es: 'No' };

export const WIDGETS = {
  [VEHICLES_STATUS_WIDGET]: {
    async get(gladys) {
      logger.debug(`onWidgetGet <- ${VEHICLES_STATUS_WIDGET}`);
      const vehicles = listKnownVehicles().slice(0, MAX_VEHICLES);
      if (!isConfigured() || vehicles.length === 0) {
        return {
          ttl_seconds: 300,
          components: [
            {
              type: 'text',
              text: isConfigured() ? MESSAGES.noVehicle : MESSAGES.notConfigured,
            },
          ],
        };
      }
      const components = [];
      for (const vehicle of vehicles) {
        const ids = gladys.externalIds('vehicle', vehicle.vin);
        const status = lastStatus(vehicle.vin);
        components.push(
          { type: 'text', text: vehicle.name, variant: 'heading' },
          {
            type: 'value',
            label: { en: 'Battery', fr: 'Batterie', de: 'Batterie', es: 'Batería' },
            icon: 'battery-charging',
            device_feature: ids.feature(FEATURE.BATTERY),
          },
          {
            type: 'value',
            label: { en: 'Range', fr: 'Autonomie', de: 'Reichweite', es: 'Autonomía' },
            icon: 'navigation',
            device_feature: ids.feature(FEATURE.RANGE),
          },
          {
            type: 'status',
            items: [
              {
                label: { en: 'Charging', fr: 'En charge', de: 'Lädt', es: 'Cargando' },
                icon: 'zap',
                ...yesNo(status?.charging, YES, NO),
              },
              {
                label: { en: 'Plugged in', fr: 'Branchée', de: 'Angesteckt', es: 'Enchufado' },
                icon: 'link',
                ...yesNo(status?.plugged, YES, NO),
              },
              {
                label: { en: 'Locked', fr: 'Verrouillée', de: 'Verriegelt', es: 'Cerrado' },
                icon: 'lock',
                ...yesNo(status?.locked, YES, NO),
              },
            ],
          },
        );
      }
      components.push({
        type: 'button',
        label: { en: 'Refresh', fr: 'Rafraîchir', de: 'Aktualisieren', es: 'Actualizar' },
        icon: 'refresh-cw',
        style: 'secondary',
        action: { key: ACTIONS.REFRESH, params: {} },
      });
      // The device tiles are live; the rows follow the reads (and a nudge).
      return { ttl_seconds: 300, components };
    },

    async action(gladys, { actionKey }) {
      logger.info(`onWidgetAction <- ${VEHICLES_STATUS_WIDGET}.${actionKey}`);
      if (actionKey !== ACTIONS.REFRESH) {
        throw new Error(`Unknown widget action: ${actionKey}`);
      }
      if (!isConfigured()) throw new Error(MESSAGES.notConfigured.en);
      await Promise.all(listKnownVehicles().map((v) => refreshVehicle(gladys, v.vin)));
      return {
        en: 'Vehicles refreshed.',
        fr: 'Véhicules rafraîchis.',
        de: 'Fahrzeuge aktualisiert.',
        es: 'Vehículos actualizados.',
      };
    },
  },
};

/** Ask the core to re-pull the widgets now (fire-and-forget, rate limited). */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
