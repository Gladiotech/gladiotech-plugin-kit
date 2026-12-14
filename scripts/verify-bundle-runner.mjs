import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  createMockPluginHostContext,
  validateExternalPluginBundle,
} from '@gladiotech/plugin-sdk';

async function main() {
  const pluginDir = process.argv[2];
  const indexPath = path.resolve(pluginDir, 'index.ts');
  const mod = await import(pathToFileURL(indexPath).href);
  const errors = [];

  if (!mod.pluginMeta || typeof mod.pluginMeta !== 'object') {
    errors.push('index.ts dosyası `export const pluginMeta` dışa aktarmalıdır.');
  }
  if (typeof mod.createPlugin !== 'function') {
    errors.push('index.ts dosyası `export function createPlugin(host)` dışa aktarmalıdır.');
  }

  let allowedHosts = [];
  if (errors.length === 0) {
    const bundle = mod.createPlugin(createMockPluginHostContext());
    errors.push(...validateExternalPluginBundle(bundle));
    allowedHosts = Array.isArray(bundle?.meta?.allowedHosts) ? [...bundle.meta.allowedHosts] : [];
  }

  process.stdout.write(JSON.stringify({ ok: errors.length === 0, errors, allowedHosts }));
}

main().catch((err) => {
  process.stdout.write(JSON.stringify({ ok: false, errors: [err.message || String(err)], allowedHosts: [] }));
  process.exit(1);
});
