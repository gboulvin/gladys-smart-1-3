import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { VEHICLES_STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { configureFleet, refreshVehicle, resetFleet, syncVehicles } from '../src/fleet.js';
import { normalizeConfig } from '../src/config.js';
import { createFakeCloud } from './helpers.js';

const widget = WIDGETS[VEHICLES_STATUS_WIDGET];
let gladys;

beforeEach(() => {
  resetFleet();
  gladys = createFakeGladys();
});

test('the widget asks for the credentials while not configured', async () => {
  const content = await widget.get(gladys, {});
  assert.deepEqual(validateWidgetContent(content), []);
  assert.equal(content.components[0].type, 'text');
});

test('the widget shows the live tiles and the computed rows of each car', async () => {
  const cloud = createFakeCloud();
  configureFleet(normalizeConfig({ username: 'a', password: 'b' }), cloud.fetchImpl);
  await syncVehicles();
  await refreshVehicle(gladys, 'LSVTEST0000000001');
  const content = await widget.get(gladys, {});
  assert.deepEqual(validateWidgetContent(content), []);
  const tiles = content.components.filter((c) => c.type === 'value');
  assert.equal(tiles.length, 2);
  assert.ok(tiles.every((t) => t.device_feature.includes('LSVTEST0000000001')));
  const status = content.components.find((c) => c.type === 'status');
  assert.equal(status.items.length, 3);
});

test('the refresh button reads every car, an unknown action is refused', async () => {
  const cloud = createFakeCloud();
  configureFleet(normalizeConfig({ username: 'a', password: 'b' }), cloud.fetchImpl);
  await syncVehicles();
  const message = await widget.action(gladys, { actionKey: 'refresh' });
  assert.ok(message.en && message.fr && message.de && message.es);
  assert.ok(gladys.fake.states.length > 0);
  await assert.rejects(widget.action(gladys, { actionKey: 'nope' }), /Unknown widget action/);
});

test('refreshWidgets does not throw', () => {
  refreshWidgets(gladys);
});
