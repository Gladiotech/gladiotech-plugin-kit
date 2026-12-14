/**
 * Tek Priz (Unified Integration Hub) — Saf Primitive ve Port İletişim Tipleri
 *
 * Bu dosya sıfır framework/DB/runtime bağımlılığına sahiptir ve doğrudan
 * harici eklenti geliştirme kitine (@gladiotech/plugin-sdk) kopyalanır.
 */

export type IntegrationCategory =
  | 'MARKETPLACE'
  | 'ECOMMERCE'
  | 'INVOICING'
  | 'SHIPPING'
  | 'ACCOUNTING'
  | 'MESSAGING';

export type IntegrationAvailability = 'ACTIVE' | 'BETA' | 'COMING_SOON';

export type IntegrationAuthType = 'API_KEY' | 'OAUTH2' | 'BASIC' | 'WEBHOOK_ONLY';

export interface AuthFieldOption {
  value: string;
  label: string;
}

export interface AuthFieldSchema {
  key: string;
  label: string;
  type: 'text' | 'secret' | 'select' | 'number';
  required: boolean;
  placeholder?: string;
  helperText?: string;
  options?: readonly AuthFieldOption[];
  autoComplete?: string;
}

export interface PluginThemeTokens {
  tabActiveClassName: string;
  dotClassName: string;
  badgeClassName: string;
  accentBorderClass: string;
  iconWrapperClass: string;
  chartColor: string;
}

export interface PluginDataFlowSummary {
  /** Dış sistemden Gladiotech'e akan veriler ("Programa gelir"). */
  inbound: readonly string[];
  /** Gladiotech'ten dış sisteme gönderilen aksiyonlar ("Programdan gider"). */
  outbound: readonly string[];
}

/**
 * Çekirdek <-> Eklenti arasındaki standart iletişim zarfı.
 * Tüm dış servislerin senkron/asenkron/rate-limit davranışlarını tek standarda indirir.
 */
export type PortResult<T> =
  | { status: 'OK'; data: T }
  | { status: 'QUEUED'; remoteJobId: string; pollAfterMs: number }
  | { status: 'UNSUPPORTED'; reason: string }
  | { status: 'RETRYABLE_ERROR'; code: string; message: string; retryAfterMs?: number }
  | { status: 'FATAL_ERROR'; code: string; message: string };

export function portOk<T>(data: T): PortResult<T> {
  return { status: 'OK', data };
}

export function portQueued<T = never>(
  remoteJobId: string,
  pollAfterMs = 5000
): PortResult<T> {
  return { status: 'QUEUED', remoteJobId, pollAfterMs };
}

export function portUnsupported<T = never>(reason: string): PortResult<T> {
  return { status: 'UNSUPPORTED', reason };
}

export function portRetryableError<T = never>(
  code: string,
  message: string,
  retryAfterMs?: number
): PortResult<T> {
  return { status: 'RETRYABLE_ERROR', code, message, retryAfterMs };
}

export function portFatalError<T = never>(
  code: string,
  message: string
): PortResult<T> {
  return { status: 'FATAL_ERROR', code, message };
}

export interface OAuthTokenSet {
  accessToken: string;
  refreshToken?: string | null;
  tokenType?: string;
  scope?: string | null;
  expiresAt?: string | null;
  raw?: Record<string, unknown>;
}

export interface ConnectionHealthResult {
  accountDisplayName?: string;
  accountKey?: string;
  oauthTokens?: OAuthTokenSet | null;
  settings?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
}

export interface ConnectionLifecyclePort {
  testConnection(input: {
    userId: string;
    credentials: Record<string, string>;
    oauthTokens?: OAuthTokenSet | null;
  }): Promise<PortResult<ConnectionHealthResult>>;
  beforeDisconnect?(input: {
    userId: string;
    connectionId: string;
    credentials: Record<string, string>;
    oauthTokens?: OAuthTokenSet | null;
  }): Promise<void>;
}

export interface OAuth2ProviderStrategy {
  usePkce?: boolean;
  scopes?: readonly string[];
  buildAuthorizationUrl(input: {
    state: string;
    codeChallenge?: string;
    redirectUri: string;
    credentials: Record<string, string>;
    scopes?: readonly string[];
  }): string;
  exchangeCodeForTokens(input: {
    code: string;
    codeVerifier?: string;
    redirectUri: string;
    credentials: Record<string, string>;
  }): Promise<PortResult<OAuthTokenSet>>;
  refreshAccessToken(input: {
    refreshToken: string;
    credentials: Record<string, string>;
  }): Promise<PortResult<OAuthTokenSet>>;
  revokeToken?(input: {
    token: string;
    credentials: Record<string, string>;
  }): Promise<void>;
}

export type IntegrationConnectionStatus =
  | 'ACTIVE'
  | 'DISABLED'
  | 'TOKEN_EXPIRED'
  | 'ERROR';
