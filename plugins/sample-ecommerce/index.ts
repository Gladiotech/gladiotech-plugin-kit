import {
  SDK_CONTRACT_VERSION,
  assertSafeHttpsStoreUrl,
  type ExternalPluginBundle,
  type ExternalPluginMeta,
  type PluginHostContext,
} from '@gladiotech/plugin-sdk';
import { createSampleEcommerceConnectionPort } from './connection.adapter';
import { createSampleEcommercePort } from './ecommerce.adapter';

export const pluginMeta: ExternalPluginMeta = {
  sdkVersion: SDK_CONTRACT_VERSION,
  code: 'SAMPLE_ECOMMERCE',
  adapterKey: 'sample-ecommerce',
  category: 'ECOMMERCE',
  name: 'Örnek e-Ticaret Sitesi',
  shortDescription: 'WooCommerce/Shopify/Wix eklentileri için referans EcommerceStorePort şablonu.',
  allowedHosts: [],
  allowUserStoreDomain: true,
  docsSources: ['docs/README.md | Örnek e-Ticaret Store API Sözleşmesi (v1)'],
  authSchema: {
    type: 'API_KEY',
    fields: [
      {
        key: 'storeUrl',
        label: 'Mağaza HTTPS Adresi',
        type: 'text',
        required: true,
        placeholder: 'magazam.com',
        helperText: 'Mağazanızın HTTPS alan adını girin.',
      },
      {
        key: 'apiToken',
        label: 'API Token',
        type: 'secret',
        required: true,
      },
    ],
    validateCredentials: (credentials) => {
      if (typeof credentials.apiToken !== 'string' || !credentials.apiToken.trim()) {
        return false;
      }
      try {
        assertSafeHttpsStoreUrl(String(credentials.storeUrl || ''));
        return true;
      } catch {
        return false;
      }
    },
  },
  dataFlowSummary: {
    inbound: ['Ürün & varyant kataloğu', 'e-Ticaret siparişleri'],
    outbound: ['Merkezi stok güncelleme'],
  },
};

export function createPlugin(host: PluginHostContext): ExternalPluginBundle {
  return {
    meta: pluginMeta,
    ports: {
      connection: createSampleEcommerceConnectionPort(host),
      ecommerce: createSampleEcommercePort(host),
    },
  };
}
