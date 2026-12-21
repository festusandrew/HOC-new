import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../src/app.js';
import { calculateShippingRates } from '../src/services/shipping.js';

test('health endpoint reports database and integration readiness', async (t) => {
  const server = createApp().listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(() => {
    server.closeAllConnections();
    return new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
  });

  const { port } = server.address();
  const response = await fetch(`http://127.0.0.1:${port}/api/health`);
  const health = await response.json();

  assert.equal(response.status, 200);
  assert.equal(health.success, true);
  assert.equal(health.service, 'house-of-colors-api');
  assert.ok(['connected', 'disconnected'].includes(health.database));
  assert.ok(health.integrations.flutterwave);
});

test('shipping quotes include supported delivery choices and free delivery threshold', () => {
  const lagos = calculateShippingRates({ state: 'Lagos', subtotal: 150_000 });
  const nationwide = calculateShippingRates({ state: 'Kwara', subtotal: 0 });

  assert.equal(lagos.qualifiesFreeShipping, true);
  assert.equal(lagos.rates.find((rate) => rate.id === 'lagos-standard').fee, 0);
  assert.ok(lagos.rates.some((rate) => rate.id === 'studio-pickup'));
  assert.equal(nationwide.rates[0].id, 'nationwide-standard');
  assert.equal(nationwide.rates[0].fee, 7000);
});
