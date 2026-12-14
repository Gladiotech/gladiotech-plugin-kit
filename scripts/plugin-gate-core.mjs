import fs from 'node:fs';
import path from 'node:path';

const ALLOWED_SAFE_NODE_IMPORTS = new Set(['node:crypto', 'node:url']);

const FORBIDDEN_MODULES = new Set([
  'node:fs',
  'fs',
  'node:fs/promises',
  'fs/promises',
  'node:child_process',
  'child_process',
  'node:vm',
  'vm',
  'node:net',
  'net',
  'node:tls',
  'tls',
  'node:dgram',
  'dgram',
  'node:worker_threads',
  'worker_threads',
  'node:cluster',
  'cluster',
  'node:inspector',
  'inspector',
  'node:module',
  'module',
  'node:os',
  'os',
  'react',
  'react-dom',
  'server-only',
  '@prisma/client',
  'firebase',
  'firebase-admin',
  'ioredis',
  'bullmq',
  'pg',
]);

const FORBIDDEN_PREFIXES = [
  'next/',
  '@/lib/',
  '@/app/',
  '@/generated/',
  '@/components/',
  '@/integrations/',
];

const FORBIDDEN_PATTERNS = [
  { label: 'eval() kullanımı yasaktır', regex: /\beval\s*\(/ },
  { label: 'new Function() kullanımı yasaktır', regex: /\bnew\s+Function\s*\(/ },
  { label: 'Function() kullanımı yasaktır', regex: /\bFunction\s*\(/ },
  { label: 'process.env erişimi yasaktır', regex: /\bprocess\.env\b/ },
  { label: 'process.exit çağrısı yasaktır', regex: /\bprocess\.exit\b/ },
  { label: 'process.binding çağrısı yasaktır', regex: /\bprocess\.binding\b/ },
  { label: 'require() çağrısı yasaktır (ESM import kullanın)', regex: /\brequire\s*\(/ },
  { label: 'createRequire kullanımı yasaktır', regex: /\bcreateRequire\b/ },
  {
    label: 'Güvensiz http:// URL kullanımı yasaktır (yalnızca https:// izinli)',
    regex: /http:\/\/[^\s'"`)]+/i,
  },
  {
    label: 'Dahili/private IP adresi sızıntısı yasaktır',
    regex: /\b(?:127\.0\.0\.1|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|169\.254\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}|186\.240\.157\.141)\b/,
  },
  {
    label: 'Çekirdek gizli ortam adı referansı yasaktır',
    regex: /\b(?:DATABASE_URL|DIRECT_DATABASE_URL|INTEGRATION_ENCRYPTION_KEY|PAYTR_MERCHANT_KEY|PAYTR_MERCHANT_SALT|FIREBASE_PRIVATE_KEY|MCP_SIGNING_SECRET)\b/,
  },
];

export function collectPluginFiles(dirPath) {
  const out = [];
  const walk = (currentDir) => {
    const entries = fs.readdirSync(currentDir, { withFileTypes: true }).sort((a, b) =>
      a.name.localeCompare(b.name, 'en')
    );
    for (const entry of entries) {
      if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === '.git') {
        continue;
      }
      const fullPath = path.join(currentDir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (entry.isFile()) {
        out.push(fullPath);
      }
    }
  };
  walk(dirPath);
  return out;
}

export function isTestFile(filePath) {
  return /\.(test|spec)\.(mjs|js|ts|mts)$/i.test(path.basename(filePath));
}

export function isSourceCodeFile(filePath) {
  return /\.(ts|mts|js|mjs)$/i.test(path.basename(filePath)) && !isTestFile(filePath);
}

function extractImportSpecifiers(content) {
  const specifiers = [];
  for (const match of content.matchAll(
    /(?:^|\n)\s*(?:import|export)\s+(?:[\s\S]*?\s+from\s+)?['"]([^'"]+)['"]/g
  )) {
    specifiers.push(match[1].trim());
  }
  for (const match of content.matchAll(/\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g)) {
    specifiers.push(match[1].trim());
  }
  return specifiers;
}

function extractHttpsHosts(content) {
  const hosts = [];
  for (const match of content.matchAll(/https:\/\/([a-z0-9.-]+)(?::\d+)?/gi)) {
    const host = match[1].toLowerCase();
    if (!host) continue;
    hosts.push(host);
  }
  return hosts;
}

/**
 * Eklenti klasörü için yapısal, statik güvenlik, TODO_VERIFY ve URL host taraması yapar.
 */
export function scanPluginStaticSafety(pluginDir, options = {}) {
  const strict = Boolean(options.strict);
  const errors = [];
  const warnings = [];
  const todoMatches = [];
  const discoveredHttpsHosts = new Set();

  if (!fs.existsSync(pluginDir) || !fs.statSync(pluginDir).isDirectory()) {
    return {
      errors: [`Eklenti klasörü bulunamadı: ${pluginDir}`],
      warnings: [],
      todoMatches: [],
      discoveredHttpsHosts: [],
      sourceFiles: [],
      testFiles: [],
    };
  }

  const allFiles = collectPluginFiles(pluginDir);
  const sourceFiles = allFiles.filter(isSourceCodeFile);
  const testFiles = allFiles.filter(isTestFile);

  const indexPath = path.join(pluginDir, 'index.ts');
  if (!fs.existsSync(indexPath)) {
    errors.push('Zorunlu giriş dosyası eksik: index.ts');
  }
  if (testFiles.length === 0) {
    errors.push('En az 1 birim test dosyası (*.test.mjs) zorunludur.');
  }
  if (!fs.existsSync(path.join(pluginDir, 'client.ts'))) {
    warnings.push('Önerilen katman dosyası eksik: client.ts');
  }
  if (!fs.existsSync(path.join(pluginDir, 'mapper.ts'))) {
    warnings.push('Önerilen katman dosyası eksik: mapper.ts');
  }

  const resolvedPluginRoot = path.resolve(pluginDir);

  for (const file of sourceFiles) {
    const rel = path.relative(resolvedPluginRoot, file).split(path.sep).join('/');
    const content = fs.readFileSync(file, 'utf8');

    const specifiers = extractImportSpecifiers(content);
    for (const spec of specifiers) {
      if (spec.startsWith('./') || spec.startsWith('../')) {
        const target = path.resolve(path.dirname(file), spec);
        const relFromRoot = path.relative(resolvedPluginRoot, target);
        if (relFromRoot.startsWith('..') || path.isAbsolute(relFromRoot)) {
          errors.push(`Güvenlik ihlali (${rel}): klasör dışına çıkan göreceli import yasaktır -> ${spec}`);
        }
        continue;
      }

      if (spec === '@gladiotech/plugin-sdk' || ALLOWED_SAFE_NODE_IMPORTS.has(spec)) {
        continue;
      }

      if (
        FORBIDDEN_MODULES.has(spec) ||
        FORBIDDEN_PREFIXES.some((prefix) => spec.startsWith(prefix))
      ) {
        errors.push(`Yasaklı import (${rel}): "${spec}"`);
      } else {
        errors.push(
          `İzin verilmeyen harici/bilinmeyen import (${rel}): "${spec}" (yalnızca @gladiotech/plugin-sdk, ./, ../, node:crypto, node:url izinli)`
        );
      }
    }

    for (const rule of FORBIDDEN_PATTERNS) {
      if (rule.regex.test(content)) {
        errors.push(`Güvenlik ihlali (${rel}): ${rule.label}`);
      }
    }

    for (const host of extractHttpsHosts(content)) {
      discoveredHttpsHosts.add(host);
    }

    const lines = content.split(/\r?\n/);
    lines.forEach((line, idx) => {
      if (/\bTODO_VERIFY\b/.test(line)) {
        todoMatches.push({ file: rel, line: idx + 1, text: line.trim() });
      }
    });
  }

  for (const file of testFiles) {
    const rel = path.relative(resolvedPluginRoot, file).split(path.sep).join('/');
    const content = fs.readFileSync(file, 'utf8');
    const specifiers = extractImportSpecifiers(content);
    for (const spec of specifiers) {
      if (
        FORBIDDEN_PREFIXES.some((prefix) => spec.startsWith(prefix)) ||
        ['@prisma/client', 'firebase', 'firebase-admin', 'ioredis', 'bullmq', 'pg', 'react', 'react-dom'].includes(spec)
      ) {
        errors.push(`Test dosyasında yasaklı çekirdek/framework importu (${rel}): "${spec}"`);
      }
    }
    if (/\b(?:DATABASE_URL|DIRECT_DATABASE_URL|INTEGRATION_ENCRYPTION_KEY|PAYTR_MERCHANT_KEY|FIREBASE_PRIVATE_KEY|MCP_SIGNING_SECRET)\b/.test(content)) {
      errors.push(`Test dosyasında çekirdek gizli ortam adı referansı yasaktır (${rel})`);
    }
  }

  if (todoMatches.length > 0) {
    const summary = todoMatches.map((m) => `${m.file}:${m.line}`).join(', ');
    if (strict) {
      errors.push(`--strict modunda çözümlenmemiş TODO_VERIFY işaretleri bulundu: ${summary}`);
    } else {
      warnings.push(`Doğrulanması gereken TODO_VERIFY işaretleri: ${summary}`);
    }
  }

  return {
    errors,
    warnings,
    todoMatches,
    discoveredHttpsHosts: Array.from(discoveredHttpsHosts).sort(),
    sourceFiles,
    testFiles,
  };
}

/**
 * Kaynak kod içinde tespit edilen https://<host> adreslerinin pluginMeta.allowedHosts
 * beyaz listesi içinde olduğunu doğrular.
 */
export function validateDiscoveredHostsAgainstAllowed(discoveredHosts, allowedHosts) {
  const errors = [];
  const normalizedAllowed = new Set(
    (Array.isArray(allowedHosts) ? allowedHosts : []).map((h) => String(h).trim().toLowerCase())
  );

  for (const host of discoveredHosts) {
    const lower = host.toLowerCase();
    const isAllowed =
      normalizedAllowed.has(lower) ||
      Array.from(normalizedAllowed).some((allowed) => lower.endsWith(`.${allowed}`));
    if (!isAllowed) {
      errors.push(
        `allowedHosts dışı sabit HTTPS host tespit edildi: "${host}" (izin verilenler: ${Array.from(normalizedAllowed).join(', ') || 'yok'})`
      );
    }
  }

  return errors;
}
