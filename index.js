// -----------------------------------------------------------------------------
// Entry point of the Gladys external integration.
//
// Role of this file: wire the SDK to the vehicles (src/fleet.js). It holds no
// business logic. It instantiates the SDK, registers the event handlers BEFORE
// connect(), then connects and publishes the discovered vehicles.
//
// Environment variables provided by the Gladys supervisor to the container:
//   - GLADYS_HOST_API_URL         (host API URL)
//   - GLADYS_INTEGRATION_TOKEN    (integration-scoped JWT)
//   - GLADYS_INTEGRATION_SELECTOR (integration identifier)
// The SDK reads them automatically: `new GladysIntegration()` is enough.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { hasCredentials, normalizeConfig } from './src/config.js';
import { buildDiscoveredDevices, createPoller } from './src/devices/index.js';
import { configureFleet, syncVehicles } from './src/fleet.js';
import { MESSAGES, connectionFailed, connectionOk } from './src/messages.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();

// Current configuration (hot-reloaded via onConfigUpdated).
let config = normalizeConfig();

// Sign in, list the cars and publish them as discoverable devices. Resolves the
// number of vehicles. Throws when the cloud refuses (bad credentials, offline).
async function loadVehicles() {
  if (!configureFleet(config)) {
    return 0;
  }
  const vehicles = await syncVehicles();
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys));
  return vehicles.length;
}

// --- Discovery: Gladys asks for the list of devices --------------------------
gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> publishing discovered devices');
  if (hasCredentials(config)) {
    await loadVehicles();
  }
});

// --- Polling: Gladys asks to refresh a device --------------------------------
// The vehicles are read-only: there is no onSetValue. The poller reads a car at
// the interval the user chose in the config.
const pollDevice = createPoller();
gladys.onPoll(async (device) => {
  if (!(await pollDevice(gladys, device, config))) {
    logger.debug(`onPoll skipped for ${device.external_id}`);
  }
});

// --- Manifest action: "Test the connection" button ---------------------------
// The message resolved here is displayed under the button. Credentials are
// taken from the saved configuration and never logged.
gladys.onAction('test_connection', async () => {
  if (!hasCredentials(config)) {
    return MESSAGES.notConfigured;
  }
  try {
    return connectionOk(await loadVehicles());
  } catch (err) {
    logger.warn(`test_connection failed: ${err.message}`);
    return connectionFailed(err.message);
  }
});

// --- Scene actions (declared in the manifest `scene_actions`) -----------------
// Scene TRIGGERS need no handler: src/fleet.js fires them with publishSceneEvent.
for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(actionKey, (fields) => handler(gladys, { fields, config }));
}

// --- Dashboard widgets (declared in the manifest `widgets`) -------------------
for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(widgetKey, (request) => widget.get(gladys, { ...request, config }));
  if (typeof widget.action === 'function') {
    gladys.onWidgetAction(widgetKey, (actionKey, params, { settings }) =>
      widget.action(gladys, { actionKey, params, settings, config }),
    );
  }
}

// Load the vehicles and report the application-level status shown in the
// Configuration screen (distinct from the container state).
async function initialize() {
  if (!hasCredentials(config)) {
    await gladys.setConnectionStatus(false, MESSAGES.notConfigured);
    return;
  }
  try {
    await loadVehicles();
    await gladys.setConnectionStatus(true);
  } catch (err) {
    // The message of the error never contains the credentials.
    logger.error('Connection to the smart cloud failed', err);
    await gladys.setConnectionStatus(false, MESSAGES.initFailed);
  }
  refreshWidgets(gladys);
}

// --- Configuration updated by the user ---------------------------------------
gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  config = normalizeConfig(newConfig);
  await initialize();
});

// --- Connection lifecycle ----------------------------------------------------
gladys.on('connected', async () => {
  try {
    config = normalizeConfig(await gladys.getConfig());
    await initialize();
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
    await gladys.setConnectionStatus(false, MESSAGES.initFailed).catch(() => {});
  }
});

// --- Graceful shutdown -------------------------------------------------------
gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
});

// --- Startup -----------------------------------------------------------------
logger.info('Starting the smart #1 / #3 integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
