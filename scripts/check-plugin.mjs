import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  scanPluginStaticSafety,
  validateDiscoveredHostsAgainstAllowed,
} from './plugin-gate-core.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const KIT_ROOT = path.resolve(__dirname, '..');

function runTsc() {
  const tscBin = path.join(KIT_ROOT, 'node_modules', 'typescript', 'bin', 'tsc');
  if (!fs.existsSync(tscBin)) {
    return {
      ok: false,
      errors: ['node_modules/typescript bulunamadı. Önce "npm install" çalıştırın.'],
    };
  }
  const res = spawnSync(process.execPath, [tscBin, '--noEmit', '-p', path.join(KIT_ROOT, 'tsconfig.json')], {
    cwd: KIT_ROOT,
    encoding: 'utf8',
  });
  if (res.status !== 0) {
    const msg = [res.stdout, res.stderr].filter(Boolean).join('\n').trim();
    return { ok: false, errors: [`TypeScript hatası:\n${msg}`] };
  }
  return { ok: true, errors: [] };
}

function checkSinglePlugin(pluginDir, strict) {
  const staticRes = scanPluginStaticSafety(pluginDir, { strict });
  const errors = [...staticRes.errors];
  const warnings = [...staticRes.warnings];

  const registerTsHref = pathToFileURL(path.join(KIT_ROOT, 'scripts', 'register-ts.mjs')).href;
  const bundleRunner = path.join(KIT_ROOT, 'scripts', 'verify-bundle-runner.mjs');

  if (fs.existsSync(path.join(pluginDir, 'index.ts'))) {
    const bundleRes = spawnSync(
      process.execPath,
      ['--import', registerTsHref, bundleRunner, pluginDir],
      { cwd: KIT_ROOT, encoding: 'utf8' }
    );
    try {
      const parsed = JSON.parse((bundleRes.stdout || '').trim());
      if (!parsed.ok) errors.push(...(parsed.errors || ['Bundle doğrulaması başarısız.']));
      errors.push(...validateDiscoveredHostsAgainstAllowed(staticRes.discoveredHttpsHosts, parsed.allowedHosts));
    } catch {
      errors.push(`Bundle kontrolü çalıştırılamadı: ${(bundleRes.stderr || '').trim()}`);
    }
  }

  if (staticRes.testFiles.length > 0) {
    const testRes = spawnSync(
      process.execPath,
      ['--import', registerTsHref, '--test', ...staticRes.testFiles],
      { cwd: KIT_ROOT, encoding: 'utf8' }
    );
    if (testRes.status !== 0) {
      const out = [testRes.stdout, testRes.stderr].filter(Boolean).join('\n').trim();
      errors.push(`Birim testleri başarısız:\n${out}`);
    }
  }

  return { pluginDir, passed: errors.length === 0, errors, warnings };
}

function main() {
  const args = process.argv.slice(2);
  const strict = args.includes('--strict');
  const explicitTarget = args.find((a) => !a.startsWith('-'));

  const tsc = runTsc();
  if (!tsc.ok) {
    console.error('❌ TypeScript doğrulaması başarısız:\n' + tsc.errors.join('\n'));
    process.exit(1);
  }

  const targets = explicitTarget
    ? [path.resolve(KIT_ROOT, explicitTarget)]
    : fs
        .readdirSync(path.join(KIT_ROOT, 'plugins'), { withFileTypes: true })
        .filter((d) => d.isDirectory())
        .map((d) => path.join(KIT_ROOT, 'plugins', d.name));

  let allPassed = true;
  for (const dir of targets) {
    const result = checkSinglePlugin(dir, strict);
    const name = path.basename(dir);
    console.log(`[${name}] ${result.passed ? 'PASS' : 'FAIL'}`);
    for (const w of result.warnings) console.log(`  UYARI: ${w}`);
    for (const e of result.errors) console.error(`  HATA: ${e}`);
    if (!result.passed) allPassed = false;
  }

  process.exit(allPassed ? 0 : 1);
}

main();
