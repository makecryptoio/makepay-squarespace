import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { verifyMakePayWebhook } from '../server/makepay.js';
import { buildPayload, loadProducts } from '../server/relay.js';

test('embed script binds to Squarespace buttons', () => {
  const embed = readFileSync('public/embed.js', 'utf8');
  assert.match(embed, /data-makepay-product/);
  assert.match(embed, /\/checkout/);
  assert.match(embed, /window.location.href/);
});

test('loads product catalog from env JSON', () => {
  const products = loadProducts({
    MAKEPAY_PRODUCTS_JSON: JSON.stringify({
      donation: { title: 'Donation', amount: '12.00', currency: 'USD' },
    }),
  });

  assert.equal(products.donation.amount, '12.00');
});

test('builds MakePay payload with server-owned price', () => {
  const payload = buildPayload(
    { title: 'Consultation', amount: '49.00', currency: 'USD' },
    'consultation',
    { sourceUrl: 'https://site.example/pay' },
  );

  assert.equal(payload.amount, '49.00');
  assert.equal(payload.metadata.source, 'squarespace');
  assert.equal(payload.metadata.productId, 'consultation');
});

test('verifies MakePay webhook signatures', () => {
  const rawBody = '{"type":"payment.succeeded"}';
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = createHmac('sha256', 'webhook_secret').update(`${timestamp}.${rawBody}`).digest('hex');

  assert.equal(verifyMakePayWebhook(rawBody, `t=${timestamp},v1=${signature}`, 'webhook_secret', timestamp), true);
  assert.equal(verifyMakePayWebhook(rawBody, `t=${timestamp},v1=${signature}`, 'wrong_secret', timestamp), false);
});

