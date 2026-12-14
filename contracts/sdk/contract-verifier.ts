import {
  SDK_CONTRACT_VERSION,
  type ExternalPluginBundle,
  type ExternalPluginMeta,
} from './contracts';
import type { PortResult } from './primitive-types';

const VALID_PORT_STATUSES = new Set([
  'OK',
  'QUEUED',
  'UNSUPPORTED',
  'RETRYABLE_ERROR',
  'FATAL_ERROR',
]);

const CODE_REGEX = /^[A-Z0-9_]{2,40}$/;
const ADAPTER_KEY_REGEX = /^[a-z0-9-]{2,40}$/;
const HOSTNAME_REGEX =
  /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;

function isForbiddenInternalHost(host: string): boolean {
  const normalized = host.trim().toLowerCase();
  if (!normalized) return true;
  if (normalized === 'localhost' || normalized.endsWith('.local') || normalized.endsWith('.internal')) {
    return true;
  }
  if (/^(127\.|10\.|192\.168\.|169\.254\.|0\.)/.test(normalized)) {
    return true;
  }
  const match172 = normalized.match(/^172\.(\d+)\./);
  if (match172) {
    const second = Number(match172[1]);
    if (second >= 16 && second <= 31) return true;
  }
  return false;
}

/**
 * Satıcı tarafından girilen mağaza URL'sinin güvenli HTTPS public bir alan adı
 * olduğunu doğrular (SSRF koruması).
 */
export function assertSafeHttpsStoreUrl(rawUrl: string): URL {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) {
    throw new Error('Mağaza URL adresi zorunludur.');
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error('Mağaza URL adresi geçerli bir URL formatında değil.');
  }

  if (parsed.protocol !== 'https:') {
    throw new Error('Mağaza URL adresi yalnızca https:// protokolünü kullanmalıdır.');
  }

  if (parsed.username || parsed.password) {
    throw new Error('Mağaza URL adresi kullanıcı adı veya parola içermemelidir.');
  }

  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === '::1' ||
    host === '[::1]' ||
    isForbiddenInternalHost(host) ||
    !HOSTNAME_REGEX.test(host)
  ) {
    throw new Error(`Güvensiz veya geçersiz mağaza host adı: "${parsed.hostname}"`);
  }

  return parsed;
}

/**
 * Herhangi bir port dönüş değerinin kanonik PortResult<T> zarfına uyduğunu doğrular.
 */
export function assertValidPortResult<T>(
  result: unknown,
  label = 'PortResult'
): asserts result is PortResult<T> {
  if (!result || typeof result !== 'object' || Array.isArray(result)) {
    throw new Error(`${label} bir nesne olmalıdır.`);
  }
  const obj = result as Record<string, unknown>;
  if (typeof obj.status !== 'string' || !VALID_PORT_STATUSES.has(obj.status)) {
    throw new Error(`${label}.status geçersiz: ${String(obj.status)}`);
  }

  switch (obj.status) {
    case 'OK':
      if (!('data' in obj)) {
        throw new Error(`${label} status="OK" iken data alanı zorunludur.`);
      }
      break;
    case 'QUEUED':
      if (typeof obj.remoteJobId !== 'string' || !obj.remoteJobId.trim()) {
        throw new Error(`${label} status="QUEUED" iken remoteJobId zorunludur.`);
      }
      if (typeof obj.pollAfterMs !== 'number' || obj.pollAfterMs <= 0) {
        throw new Error(`${label} status="QUEUED" iken pollAfterMs > 0 olmalıdır.`);
      }
      break;
    case 'UNSUPPORTED':
      if (typeof obj.reason !== 'string' || !obj.reason.trim()) {
        throw new Error(`${label} status="UNSUPPORTED" iken reason zorunludur.`);
      }
      break;
    case 'RETRYABLE_ERROR':
    case 'FATAL_ERROR':
      if (typeof obj.code !== 'string' || !obj.code.trim()) {
        throw new Error(`${label} status="${obj.status}" iken code zorunludur.`);
      }
      if (typeof obj.message !== 'string' || !obj.message.trim()) {
        throw new Error(`${label} status="${obj.status}" iken message zorunludur.`);
      }
      break;
  }
}

export function validateExternalPluginMeta(meta: ExternalPluginMeta): string[] {
  const errors: string[] = [];
  if (!meta || typeof meta !== 'object') {
    return ['pluginMeta nesnesi tanımlı olmalıdır.'];
  }

  const expectedMajor = SDK_CONTRACT_VERSION.split('.')[0];
  const actualMajor = String(meta.sdkVersion || '').split('.')[0];
  if (!meta.sdkVersion || actualMajor !== expectedMajor) {
    errors.push(
      `sdkVersion uyumsuz: beklenen ${expectedMajor}.x (mevcut: ${String(meta.sdkVersion || 'yok')}).`
    );
  }

  if (!CODE_REGEX.test(String(meta.code || ''))) {
    errors.push(`meta.code geçersiz (${String(meta.code)}): ^[A-Z0-9_]{2,40}$ formatında olmalıdır.`);
  }

  if (!ADAPTER_KEY_REGEX.test(String(meta.adapterKey || ''))) {
    errors.push(
      `meta.adapterKey geçersiz (${String(meta.adapterKey)}): ^[a-z0-9-]{2,40}$ formatında olmalıdır.`
    );
  }

  const allowedCategories = new Set([
    'INVOICING',
    'SHIPPING',
    'MESSAGING',
    'ECOMMERCE',
    'ACCOUNTING',
  ]);
  if (!allowedCategories.has(meta.category)) {
    errors.push(`meta.category desteklenmiyor: ${String(meta.category)}`);
  }

  if (typeof meta.name !== 'string' || !meta.name.trim()) {
    errors.push('meta.name boş olamaz.');
  }
  if (typeof meta.shortDescription !== 'string' || !meta.shortDescription.trim()) {
    errors.push('meta.shortDescription boş olamaz.');
  }

  const allowsDynamicStoreDomain =
    meta.category === 'ECOMMERCE' && meta.allowUserStoreDomain === true;

  if (!Array.isArray(meta.allowedHosts)) {
    errors.push('meta.allowedHosts bir dizi olmalıdır.');
  } else if (meta.allowedHosts.length === 0 && !allowsDynamicStoreDomain) {
    errors.push('meta.allowedHosts en az 1 geçerli HTTPS hostname içermelidir.');
  } else {
    for (const rawHost of meta.allowedHosts) {
      const host = typeof rawHost === 'string' ? rawHost.trim() : '';
      if (!host || host.includes('://') || host.includes('/') || host.includes(':')) {
        errors.push(`allowedHosts içindeki değer sadece hostname olmalıdır: "${String(rawHost)}"`);
        continue;
      }
      if (isForbiddenInternalHost(host) || !HOSTNAME_REGEX.test(host)) {
        errors.push(`allowedHosts içinde geçersiz veya dahili host: "${host}"`);
      }
    }
  }

  if (!meta.authSchema || typeof meta.authSchema !== 'object') {
    errors.push('meta.authSchema tanımlı olmalıdır.');
  } else {
    if (!Array.isArray(meta.authSchema.fields)) {
      errors.push('meta.authSchema.fields bir dizi olmalıdır.');
    } else if (meta.authSchema.type !== 'WEBHOOK_ONLY' && meta.authSchema.fields.length === 0) {
      errors.push('meta.authSchema.fields en az 1 bağlantı alanı içermelidir.');
    }

    if (typeof meta.authSchema.validateCredentials !== 'function') {
      errors.push('meta.authSchema.validateCredentials bir fonksiyon olmalıdır.');
    } else if (meta.authSchema.type !== 'WEBHOOK_ONLY') {
      try {
        if (meta.authSchema.validateCredentials({}) === true) {
          errors.push('meta.authSchema.validateCredentials({}) boş kimlikte false dönmelidir.');
        }
      } catch {
        errors.push('meta.authSchema.validateCredentials({}) çağrısı hata fırlatmamalıdır.');
      }
    }
  }

  if (
    !meta.dataFlowSummary ||
    !Array.isArray(meta.dataFlowSummary.inbound) ||
    !Array.isArray(meta.dataFlowSummary.outbound)
  ) {
    errors.push('meta.dataFlowSummary.inbound ve outbound dizileri zorunludur.');
  }

  return errors;
}

export function validateExternalPluginBundle(bundle: ExternalPluginBundle): string[] {
  if (!bundle || typeof bundle !== 'object') {
    return ['createPlugin() geçerli bir ExternalPluginBundle nesnesi döndürmelidir.'];
  }

  const errors = validateExternalPluginMeta(bundle.meta);
  const ports = bundle.ports;

  if (!ports || typeof ports !== 'object') {
    errors.push('bundle.ports tanımlı olmalıdır.');
    return errors;
  }

  if (!ports.connection || typeof ports.connection.testConnection !== 'function') {
    errors.push('ports.connection.testConnection fonksiyonu zorunludur.');
  }

  if (bundle.meta?.authSchema?.type === 'OAUTH2') {
    if (
      !ports.oauth ||
      typeof ports.oauth.buildAuthorizationUrl !== 'function' ||
      typeof ports.oauth.exchangeCodeForTokens !== 'function' ||
      typeof ports.oauth.refreshAccessToken !== 'function'
    ) {
      errors.push(
        'authSchema.type="OAUTH2" için ports.oauth (buildAuthorizationUrl, exchangeCodeForTokens, refreshAccessToken) zorunludur.'
      );
    }
  }

  switch (bundle.meta?.category) {
    case 'INVOICING':
      if (!ports.invoicing || typeof ports.invoicing.issueInvoice !== 'function') {
        errors.push('INVOICING eklentisi ports.invoicing.issueInvoice metodunu sağlamalıdır.');
      }
      break;
    case 'SHIPPING':
      if (!ports.shipping || typeof ports.shipping.createShipment !== 'function') {
        errors.push('SHIPPING eklentisi ports.shipping.createShipment metodunu sağlamalıdır.');
      }
      break;
    case 'MESSAGING':
      if (!ports.messaging || typeof ports.messaging.sendMessage !== 'function') {
        errors.push('MESSAGING eklentisi ports.messaging.sendMessage metodunu sağlamalıdır.');
      }
      break;
    case 'ECOMMERCE':
      if (
        !ports.ecommerce ||
        typeof ports.ecommerce.listProducts !== 'function' ||
        typeof ports.ecommerce.listOrders !== 'function' ||
        typeof ports.ecommerce.updateVariantStocks !== 'function'
      ) {
        errors.push(
          'ECOMMERCE eklentisi ports.ecommerce (listProducts, listOrders, updateVariantStocks) metotlarını sağlamalıdır.'
        );
      }
      break;
  }

  return errors;
}
