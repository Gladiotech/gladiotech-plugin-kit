import {
  portFatalError,
  portOk,
  portRetryableError,
  type PortResult,
} from '@gladiotech/plugin-sdk';
import {
  SAMPLE_INVOICING_BASE_URL,
  type SampleIssueInvoiceApiRequest,
  type SampleIssueInvoiceApiResponse,
} from './types';

function parseRetryAfterMs(headerValue: string | null): number | undefined {
  if (!headerValue) return undefined;
  const seconds = Number(headerValue);
  if (Number.isFinite(seconds) && seconds > 0) {
    return Math.round(seconds * 1000);
  }
  return undefined;
}

export class SampleInvoicingClient {
  private readonly apiKey: string;
  private readonly fetchImpl: typeof fetch;
  private readonly baseUrl: string;

  constructor(options: {
    apiKey: string;
    fetchImpl?: typeof fetch;
    baseUrl?: string;
  }) {
    this.apiKey = options.apiKey;
    this.fetchImpl = options.fetchImpl ?? globalThis.fetch;
    this.baseUrl = (options.baseUrl ?? SAMPLE_INVOICING_BASE_URL).replace(/\/+$/, '');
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
          authorization: `Bearer ${this.apiKey}`,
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
            `Sağlayıcı geçersiz JSON yanıtı döndü (HTTP ${response.status}).`
          );
        }
      }

      if (response.ok) {
        return portOk(parsed as T);
      }

      const errorMessage =
        parsed &&
        typeof parsed === 'object' &&
        'message' in parsed &&
        typeof (parsed as { message?: unknown }).message === 'string'
          ? (parsed as { message: string }).message
          : `HTTP ${response.status}`;

      if (response.status === 401 || response.status === 403) {
        return portFatalError('AUTH_ERROR', errorMessage);
      }

      if (response.status === 429) {
        return portRetryableError(
          'RATE_LIMIT',
          errorMessage,
          parseRetryAfterMs(response.headers.get('retry-after')) ?? 5000
        );
      }

      if (response.status >= 500) {
        return portRetryableError('UPSTREAM_ERROR', errorMessage, 3000);
      }

      return portFatalError(`HTTP_${response.status}`, errorMessage);
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        return portRetryableError('REQUEST_TIMEOUT', 'Sağlayıcı yanıt süresi aşıldı.', 3000);
      }
      return portRetryableError(
        'NETWORK_ERROR',
        error instanceof Error ? error.message : 'Ağ hatası oluştu.',
        3000
      );
    } finally {
      clearTimeout(timer);
    }
  }

  async verifyAccount(): Promise<PortResult<{ accountId: string; companyName: string }>> {
    return this.request<{ accountId: string; companyName: string }>('GET', '/account/me');
  }

  async createInvoice(
    payload: SampleIssueInvoiceApiRequest
  ): Promise<PortResult<SampleIssueInvoiceApiResponse>> {
    return this.request<SampleIssueInvoiceApiResponse>('POST', '/invoices', payload);
  }
}
