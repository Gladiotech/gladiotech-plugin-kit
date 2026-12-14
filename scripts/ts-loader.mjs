import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import esbuild from 'esbuild';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const KIT_ROOT = path.resolve(__dirname, '..');

const EXTENSION_CANDIDATES = ['', '.ts', '.mts', '.js', '.mjs', '/index.ts', '/index.mjs'];

function resolveCandidate(basePath) {
  for (const ext of EXTENSION_CANDIDATES) {
    const candidate = ext ? `${basePath}${ext}` : basePath;
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return pathToFileURL(candidate).href;
    }
  }
  return null;
}

export async function resolve(specifier, context, nextResolve) {
  if (specifier === '@gladiotech/plugin-sdk') {
    const sdkEntry = path.join(KIT_ROOT, 'contracts', 'sdk', 'index.ts');
    return { url: pathToFileURL(sdkEntry).href, shortCircuit: true };
  }

  if (
    (specifier.startsWith('./') || specifier.startsWith('../')) &&
    context.parentURL?.startsWith('file:') &&
    !context.parentURL.includes('/node_modules/')
  ) {
    const parentDir = path.dirname(fileURLToPath(context.parentURL));
    const resolvedUrl = resolveCandidate(path.resolve(parentDir, specifier));
    if (resolvedUrl) {
      return { url: resolvedUrl, shortCircuit: true };
    }
  }

  return nextResolve(specifier, context);
}

export async function load(url, context, nextLoad) {
  if (url.startsWith('file:') && !url.includes('/node_modules/')) {
    const filePath = fileURLToPath(url);
    if (filePath.endsWith('.ts') || filePath.endsWith('.mts')) {
      const source = fs.readFileSync(filePath, 'utf8');
      const transformed = esbuild.transformSync(source, {
        loader: 'ts',
        format: 'esm',
        sourcemap: 'inline',
        sourcefile: filePath,
        target: 'node22',
      });
      return { format: 'module', source: transformed.code, shortCircuit: true };
    }
  }
  return nextLoad(url, context);
}
