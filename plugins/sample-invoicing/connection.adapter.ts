import {
  portFatalError,
  portOk,
  type ConnectionLifecyclePort,
  type PluginHostContext,
} from '@gladiotech/plugin-sdk';
import { SampleInvoicingClient } from './client';

export function createSampleConnectionPort(
  host: PluginHostContext
): ConnectionLifecyclePort {
  return {
    async testConnection(input) {
      const apiKey = String(input.credentials.apiKey || '').trim();
      if (!apiKey) {
        return portFatalError('MISSING_API_KEY', 'API Key alanı zorunludur.');
      }

      const client = new SampleInvoicingClient({ apiKey, fetchImpl: host.fetch });
      const res = await client.verifyAccount();
      if (res.status !== 'OK') {
        return res;
      }

      return portOk({
        accountKey: res.data.accountId,
        accountDisplayName: res.data.companyName,
      });
    },
  };
}
