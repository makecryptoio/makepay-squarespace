import { createReadStream } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createMakePayPaymentLink, verifyMakePayWebhook } from './makepay.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const publicDir = join(__dirname, '..', 'public');

export function loadProducts(env = process.env) {
  if (env.MAKEPAY_PRODUCTS_JSON) {
    return JSON.parse(env.MAKEPAY_PRODUCTS_JSON);
  }

  return {
    consultation: {
      title: 'Consultation',
      amount: '49.00',
      currency: 'USD',
    },
  };
}

export function buildPayload(product, productId, metadata = {}) {
  return {
    title: product.title,
    amount: product.amount,
    currency: product.currency || 'USD',
    returnUrl: product.returnUrl,
    successUrl: product.successUrl || product.returnUrl,
    failureUrl: product.failureUrl || product.returnUrl,
    metadata: {
      ...metadata,
      source: 'squarespace',
      productId,
    },
  };
}

export function createRelayServer(env = process.env, fetchImpl = fetch) {
  const products = loadProducts(env);

  return createServer(async (request, response) => {
    try {
      const url = new URL(request.url, `http://${request.headers.host || 'localhost'}`);

      if (request.method === 'OPTIONS') {
        writeCors(response, 204);
        return;
      }

      if (request.method === 'GET' && url.pathname === '/embed.js') {
        response.writeHead(200, { 'content-type': 'application/javascript; charset=utf-8' });
        createReadStream(join(publicDir, 'embed.js')).pipe(response);
        return;
      }

      if (request.method === 'POST' && url.pathname === '/checkout') {
        const body = await readJson(request);
        const product = products[body.productId];
        if (!product) {
          writeJson(response, 404, { error: 'Unknown product.' });
          return;
        }

        const paymentLink = await createMakePayPaymentLink(env, buildPayload(product, body.productId, body.metadata), fetchImpl);
        writeJson(response, 200, paymentLink);
        return;
      }

      if (request.method === 'POST' && url.pathname === '/makepay/webhooks') {
        const rawBody = await readText(request);
        const valid = verifyMakePayWebhook(rawBody, request.headers['x-makepay-signature'], env.MAKEPAY_WEBHOOK_SECRET);
        if (!valid) {
          writeJson(response, 401, { error: 'Invalid MakePay signature.' });
          return;
        }

        writeJson(response, 202, { received: true });
        return;
      }

      writeJson(response, 404, { error: 'Not found.' });
    } catch (error) {
      writeJson(response, 500, { error: error.message });
    }
  });
}

async function readJson(request) {
  const text = await readText(request);
  return text ? JSON.parse(text) : {};
}

async function readText(request) {
  const chunks = [];
  for await (const chunk of request) {
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

function writeJson(response, statusCode, body) {
  response.writeHead(statusCode, {
    'content-type': 'application/json',
    'access-control-allow-origin': '*',
    'access-control-allow-methods': 'GET,POST,OPTIONS',
    'access-control-allow-headers': 'content-type,x-makepay-signature',
  });
  response.end(JSON.stringify(body));
}

function writeCors(response, statusCode) {
  response.writeHead(statusCode, {
    'access-control-allow-origin': '*',
    'access-control-allow-methods': 'GET,POST,OPTIONS',
    'access-control-allow-headers': 'content-type,x-makepay-signature',
  });
  response.end();
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const port = Number(process.env.PORT || 8787);
  createRelayServer().listen(port, () => {
    console.log(`MakePay Squarespace relay listening on :${port}`);
  });
}
