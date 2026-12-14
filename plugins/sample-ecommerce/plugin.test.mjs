import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  assertValidPortResult,
  createMockPluginHostContext,
  createScriptedFetch,
  jsonResponse,
  textResponse,
  timeoutError,
  validateExternalPluginBundle,
} from '@gladiotech/plugin-sdk';
import { createPlugin } from './index.ts';

describe('SAMPLE_ECOMMERCE SDK Sözleşme Testleri', () => {
  it('bundle sözleşme doğrulamasından geçer ve güvensiz mağaza URLlerini reddeder', async () => {
    const host = createMockPluginHostContext();
    const bundle = createPlugin(host);
    assert.deepEqual(validateExternalPluginBundle(bundle), []);

    assert.equal(bundle.meta.authSchema.validateCredentials({ storeUrl: 'http://magazam.com', apiToken: 'tok' }), false);
    assert.equal(bundle.meta.authSchema.validateCredentials({ storeUrl: 'https://localhost', apiToken: 'tok' }), false);
    assert.equal(bundle.meta.authSchema.validateCredentials({ storeUrl: 'https://magazam.com', apiToken: 'tok' }), true);

    const badConn = await bundle.ports.connection.testConnection({
      userId: 'u1',
      credentials: { storeUrl: 'https://127.0.0.1', apiToken: 'tok' },
    });
    assertValidPortResult(badConn);
    assert.equal(badConn.status, 'FATAL_ERROR');
    assert.equal(badConn.code, 'INVALID_STORE_URL');
  });

  it('listProducts, listOrders, updateVariantStocks 200/401/403/429/500/timeout/bozuk JSON senaryolarını yönetir', async () => {
    const fetchMock = createScriptedFetch([
      jsonResponse(200, {
        products: [
          {
            id: 'prod-1',
            title: 'Spor Ayakkabı',
            variants: [{ id: 'var-1', sku: 'SKU-1', barcode: '8690001', stock: 12, price: 999 }],
          },
        ],
        hasNext: false,
      }),
      jsonResponse(200, {
        orders: [
          {
            id: 'ord-1',
            order_number: 'WEB-100',
            status: 'processing',
            currency: 'TRY',
            total: 999,
            created_at: '2026-12-14T12:00:00Z',
            customer: { first_name: 'Can', last_name: 'Yılmaz' },
            items: [{ id: 'line-1', name: 'Spor Ayakkabı', sku: 'SKU-1', quantity: 1, unit_price: 999, total: 999 }],
          },
        ],
        hasNext: false,
      }),
      jsonResponse(200, { updatedCount: 1 }),
      jsonResponse(401, { message: 'Yetkisiz' }),
      jsonResponse(429, { message: 'Limit' }, { 'retry-after': '7' }),
      jsonResponse(500, { message: 'Hata' }),
      timeoutError(),
      textResponse(200, '{not-json'),
    ]);

    const host = createMockPluginHostContext({
      fetchImpl: fetchMock,
      connections: [
        {
          id: 'conn-1',
          userId: 'u1',
          providerCode: 'SAMPLE_ECOMMERCE',
          accountKey: 'default',
          status: 'ACTIVE',
          credentials: { storeUrl: 'https://magazam.example.com', apiToken: 'live-tok' },
          settings: {},
        },
      ],
    });
    const bundle = createPlugin(host);

    const pRes = await bundle.ports.ecommerce.listProducts({ userId: 'u1', connectionId: 'conn-1', page: 1 });
    assertValidPortResult(pRes);
    assert.equal(pRes.status, 'OK');
    assert.equal(pRes.data.items[0].barcodes?.[0], '8690001');

    const oRes = await bundle.ports.ecommerce.listOrders({
      userId: 'u1',
      connectionId: 'conn-1',
      sinceIso: '2026-12-01T00:00:00Z',
    });
    assertValidPortResult(oRes);
    assert.equal(oRes.status, 'OK');
    assert.equal(oRes.data.items[0].status, 'Picking');

    const sRes = await bundle.ports.ecommerce.updateVariantStocks({
      userId: 'u1',
      connectionId: 'conn-1',
      items: [{ externalProductId: 'prod-1', externalVariantId: 'var-1', quantity: 5 }],
    });
    assertValidPortResult(sRes);
    assert.equal(sRes.status, 'OK');
    assert.equal(sRes.data.updatedCount, 1);

    const r401 = await bundle.ports.ecommerce.listProducts({ userId: 'u1', connectionId: 'conn-1' });
    assert.equal(r401.status, 'FATAL_ERROR');

    const r429 = await bundle.ports.ecommerce.listProducts({ userId: 'u1', connectionId: 'conn-1' });
    assert.equal(r429.status, 'RETRYABLE_ERROR');
    assert.equal(r429.retryAfterMs, 7000);

    const r500 = await bundle.ports.ecommerce.listProducts({ userId: 'u1', connectionId: 'conn-1' });
    assert.equal(r500.status, 'RETRYABLE_ERROR');

    const rTimeout = await bundle.ports.ecommerce.listProducts({ userId: 'u1', connectionId: 'conn-1' });
    assert.equal(rTimeout.status, 'RETRYABLE_ERROR');
    assert.equal(rTimeout.code, 'REQUEST_TIMEOUT');

    const rBadJson = await bundle.ports.ecommerce.listProducts({ userId: 'u1', connectionId: 'conn-1' });
    assert.equal(rBadJson.status, 'RETRYABLE_ERROR');
    assert.equal(rBadJson.code, 'INVALID_JSON');
  });
});
