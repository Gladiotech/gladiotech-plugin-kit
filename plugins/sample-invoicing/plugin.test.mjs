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

function sampleInvoiceInput() {
  return {
    userId: 'user-1',
    connectionId: 'conn-1',
    marketplaceOrderId: 'order-1',
    orderNumber: 'ORD-1001',
    invoiceType: 'E_ARCHIVE',
    customerName: 'Ayşe',
    customerSurname: 'Demir',
    customerEmail: 'ayse@example.com',
    billingAddress: 'Atatürk Cad. No:10 Kadıköy/İstanbul',
    currencyCode: 'TRY',
    totalAmount: 240,
    items: [
      {
        name: 'Kablosuz Kulaklık',
        sku: 'SKU-1',
        quantity: 1,
        unitPrice: 240,
        vatRate: 20,
      },
    ],
  };
}

describe('SAMPLE_INVOICING SDK Sözleşme Testleri', () => {
  it('bundle sözleşme doğrulamasından hatasız geçer', () => {
    const host = createMockPluginHostContext();
    const bundle = createPlugin(host);
    assert.deepEqual(validateExternalPluginBundle(bundle), []);
  });

  it('testConnection başarılı ve 401 yetkisiz cevaplarını doğru eşler', async () => {
    const fetchMock = createScriptedFetch([
      jsonResponse(200, { accountId: 'acc-9', companyName: 'Örnek A.Ş.' }),
      jsonResponse(401, { message: 'Geçersiz token' }),
    ]);
    const host = createMockPluginHostContext({ fetchImpl: fetchMock });
    const bundle = createPlugin(host);

    const okRes = await bundle.ports.connection.testConnection({
      userId: 'user-1',
      credentials: { apiKey: 'valid-key' },
    });
    assertValidPortResult(okRes);
    assert.equal(okRes.status, 'OK');
    assert.equal(okRes.data.accountDisplayName, 'Örnek A.Ş.');

    const failRes = await bundle.ports.connection.testConnection({
      userId: 'user-1',
      credentials: { apiKey: 'bad-key' },
    });
    assertValidPortResult(failRes);
    assert.equal(failRes.status, 'FATAL_ERROR');
    assert.equal(failRes.code, 'AUTH_ERROR');
  });

  it('issueInvoice 200 başarı, 403, 429 Retry-After, 500, timeout ve bozuk JSON durumlarını yönetir', async () => {
    const fetchMock = createScriptedFetch([
      jsonResponse(200, {
        id: 'inv-ext-1',
        invoice_no: 'GIB2026000001',
        status: 'ISSUED',
        pdf_url: 'https://api.example-invoicing.com/pdf/inv-ext-1.pdf',
      }),
      jsonResponse(403, { message: 'Yetki yok' }),
      jsonResponse(429, { message: 'Çok fazla istek' }, { 'retry-after': '12' }),
      jsonResponse(500, { message: 'Sunucu hatası' }),
      timeoutError(),
      textResponse(200, '{bozuk-json'),
    ]);

    const host = createMockPluginHostContext({
      fetchImpl: fetchMock,
      connections: [
        {
          id: 'conn-1',
          userId: 'user-1',
          providerCode: 'SAMPLE_INVOICING',
          accountKey: 'default',
          status: 'ACTIVE',
          credentials: { apiKey: 'live-secret' },
          settings: {},
        },
      ],
    });
    const bundle = createPlugin(host);
    const input = sampleInvoiceInput();

    const r200 = await bundle.ports.invoicing.issueInvoice(input);
    assertValidPortResult(r200);
    assert.equal(r200.status, 'OK');
    assert.equal(r200.data.externalInvoiceId, 'inv-ext-1');
    assert.equal(host.listMappings().length, 1);

    const r403 = await bundle.ports.invoicing.issueInvoice(input);
    assertValidPortResult(r403);
    assert.equal(r403.status, 'FATAL_ERROR');

    const r429 = await bundle.ports.invoicing.issueInvoice(input);
    assertValidPortResult(r429);
    assert.equal(r429.status, 'RETRYABLE_ERROR');
    assert.equal(r429.retryAfterMs, 12_000);

    const r500 = await bundle.ports.invoicing.issueInvoice(input);
    assertValidPortResult(r500);
    assert.equal(r500.status, 'RETRYABLE_ERROR');

    const rTimeout = await bundle.ports.invoicing.issueInvoice(input);
    assertValidPortResult(rTimeout);
    assert.equal(rTimeout.status, 'RETRYABLE_ERROR');
    assert.equal(rTimeout.code, 'REQUEST_TIMEOUT');

    const rBadJson = await bundle.ports.invoicing.issueInvoice(input);
    assertValidPortResult(rBadJson);
    assert.equal(rBadJson.status, 'RETRYABLE_ERROR');
    assert.equal(rBadJson.code, 'INVALID_JSON');
  });
});
