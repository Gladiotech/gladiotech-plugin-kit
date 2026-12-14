import {
  portFatalError,
  portOk,
  type InvoicingPort,
  type PluginHostContext,
} from '@gladiotech/plugin-sdk';
import { SampleInvoicingClient } from './client';
import { buildSampleInvoicePayload, mapSampleInvoiceResponse } from './mapper';

export function createSampleInvoicingPort(host: PluginHostContext): InvoicingPort {
  return {
    async issueInvoice(input) {
      const connRes = await host.getConnection({
        userId: input.userId,
        connectionId: input.connectionId,
        providerCode: 'SAMPLE_INVOICING',
      });

      if (connRes.status !== 'OK') {
        return connRes;
      }

      const apiKey = String(connRes.data.credentials.apiKey || '').trim();
      if (!apiKey) {
        return portFatalError('MISSING_API_KEY', 'Bağlantı üzerinde API Key eksik.');
      }

      const client = new SampleInvoicingClient({ apiKey, fetchImpl: host.fetch });
      const payload = buildSampleInvoicePayload(input);
      const apiRes = await client.createInvoice(payload);

      if (apiRes.status !== 'OK') {
        return apiRes;
      }

      const mapped = mapSampleInvoiceResponse(apiRes.data);
      await host.upsertMapping({
        userId: input.userId,
        connectionId: input.connectionId,
        entityType: 'INVOICE',
        internalId: input.marketplaceOrderId,
        externalId: mapped.externalInvoiceId,
      });

      return portOk(mapped);
    },
  };
}
