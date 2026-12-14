import {
  assertSafeHttpsStoreUrl,
  portFatalError,
  portOk,
  portRetryableError,
  type PortResult,
} from '@gladiotech/plugin-sdk';
import type { SampleStoreOrderApiDto, SampleStoreProductApiDto } from './types';

function parseRetryAfterMs(headerValue: string | null): number | undefined {
  if (!headerValue) return undefined;
  const seconds = Number(headerValue);
  if (Number.isFinite(seconds) && seconds > 0) {
    return Math.round(seconds * 1000);
  }
  return undefined;
}

export class SampleEcommerceClient {
  private readonly baseUrl: string;
  private readonly apiToken: string;
  private readonly fetchImpl: typeof fetch;

  constructor(options: { storeUrl: string; apiToken: string; fetchImpl?: typeof fetch }) {
    const safeUrl = assertSafeHttpsStoreUrl(options.storeUrl);
    this.baseUrl = `${safeUrl.origin}/api/v1`;
    this.apiToken = options.apiToken;
    this.fetchImpl = options.fetchImpl ?? globalThis.fetch;
  }

  private async request<T>(
    method: 'GET' | 'POST',
    endpoint: string,
    body?: unknown
  ): Promise<PortResult<T>> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15_000);

    try {
      const response = await this.fetchImpl(`${this.baseUrl}${endpoint}`, {
        method,
        signal: controller.signal,
        headers: {
          authorization: `Bearer ${this.apiToken}`,
          'content-type': 'application/json',
          accept: 'application/json',
        },
        ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      });

      const rawText = await response.text();
      let parsed: unknown = null;
      if (rawText.trim().length > 0) {
        try {
          parsed = JSON.parse(rawText);
        } catch {
          return portRetryableError(
            'INVALID_JSON',
            `Mağaza API geçersiz JSON döndü (HTTP ${response.status}).`
          );
        }
      }

      if (response.ok) {
        return portOk(parsed as T);
      }

      const message =
        parsed &&
        typeof parsed === 'object' &&
        'message' in parsed &&
        typeof (parsed as { message?: unknown }).message === 'string'
          ? (parsed as { message: string }).message
          : `HTTP ${response.status}`;

      if (response.status === 401 || response.status === 403) {
        return portFatalError('AUTH_ERROR', message);
      }
      if (response.status === 429) {
        return portRetryableError(
          'RATE_LIMIT',
          message,
          parseRetryAfterMs(response.headers.get('retry-after')) ?? 5000
        );
      }
      if (response.status >= 500) {
        return portRetryableError('UPSTREAM_ERROR', message, 3000);
      }
      return portFatalError(`HTTP_${response.status}`, message);
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        return portRetryableError('REQUEST_TIMEOUT', 'Mağaza API zaman aşımına uğradı.', 3000);
      }
      return portRetryableError(
        'NETWORK_ERROR',
        error instanceof Error ? error.message : 'Ağ hatası.',
        3000
      );
    } finally {
      clearTimeout(timer);
    }
  }

  verifyStore(): Promise<PortResult<{ storeName: string; host: string }>> {
    return this.request('GET', '/store');
  }

  listProducts(page: number): Promise<PortResult<{ products: SampleStoreProductApiDto[]; hasNext: boolean }>> {
    return this.request('GET', `/products?page=${page}`);
  }

  listOrders(sinceIso: string, page: number): Promise<PortResult<{ orders: SampleStoreOrderApiDto[]; hasNext: boolean }>> {
    return this.request('GET', `/orders?since=${encodeURIComponent(sinceIso)}&page=${page}`);
  }

  updateStocks(
    updates: Array<{ productId: string; variantId: string; quantity: number }>
  ): Promise<PortResult<{ updatedCount: number }>> {
    return this.request('POST', '/stocks/batch', { updates });
  }
}
