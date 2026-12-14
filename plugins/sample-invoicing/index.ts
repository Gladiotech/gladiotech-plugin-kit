import {
  SDK_CONTRACT_VERSION,
  type ExternalPluginBundle,
  type ExternalPluginMeta,
  type PluginHostContext,
} from '@gladiotech/plugin-sdk';
import { createSampleConnectionPort } from './connection.adapter';
import { createSampleInvoicingPort } from './invoicing.adapter';

export const pluginMeta: ExternalPluginMeta = {
  sdkVersion: SDK_CONTRACT_VERSION,
  code: 'SAMPLE_INVOICING',
  adapterKey: 'sample-invoicing',
  category: 'INVOICING',
  name: 'Örnek e-Fatura Sağlayıcısı',
  shortDescription: 'Harici eklenti geliştiricileri için referans e-Fatura SDK şablonu.',
  allowedHosts: ['api.example-invoicing.com'],
  docsSources: ['docs/README.md | Örnek e-Fatura API Sözleşmesi (v1)'],
  authSchema: {
    type: 'API_KEY',
    fields: [
      {
        key: 'apiKey',
        label: 'API Anahtarı',
        type: 'secret',
        required: true,
        placeholder: 'sk_live_...',
      },
    ],
    validateCredentials: (credentials) =>
      typeof credentials.apiKey === 'string' && credentials.apiKey.trim().length > 0,
  },
  dataFlowSummary: {
    inbound: ['Fatura numarası', 'PDF bağlantısı', 'GİB durum sonucu'],
    outbound: ['e-Arşiv / e-Fatura kesim isteği'],
  },
};

export function createPlugin(host: PluginHostContext): ExternalPluginBundle {
  return {
    meta: pluginMeta,
    ports: {
      connection: createSampleConnectionPort(host),
      invoicing: createSampleInvoicingPort(host),
    },
  };
}
