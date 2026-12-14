import {
  assertSafeHttpsStoreUrl,
  portFatalError,
  portOk,
  type ConnectionLifecyclePort,
  type PluginHostContext,
} from '@gladiotech/plugin-sdk';
import { SampleEcommerceClient } from './client';

export function createSampleEcommerceConnectionPort(
  host: PluginHostContext
): ConnectionLifecyclePort {
  return {
    async testConnection(input) {
      const storeUrl = String(input.credentials.storeUrl || '').trim();
      const apiToken = String(input.credentials.apiToken || '').trim();
      if (!apiToken) {
        return portFatalError('MISSING_API_TOKEN', 'API Token zorunludur.');
      }

      try {
        assertSafeHttpsStoreUrl(storeUrl);
      } catch (err) {
        return portFatalError(
          'INVALID_STORE_URL',
          err instanceof Error ? err.message : 'Mağaza URL adresi geçersiz.'
        );
      }

      const client = new SampleEcommerceClient({
        storeUrl,
        apiToken,
        fetchImpl: host.fetch,
      });
      const res = await client.verifyStore();
      if (res.status !== 'OK') {
        return res;
      }

      return portOk({
        accountKey: res.data.host,
        accountDisplayName: res.data.storeName,
      });
    },
  };
}
