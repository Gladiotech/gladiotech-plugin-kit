import type {
  PluginHostConnection,
  PluginHostContext,
  PluginHostEntityMapping,
  PluginHostLogger,
  PluginMappingEntityType,
} from './contracts';
import { portFatalError, portOk, type PortResult } from './primitive-types';

export interface MockOAuthTokenEntry {
  accessToken: string;
  expiresAt?: string | null;
}

export interface MockPluginHostOptions {
  connections?: PluginHostConnection[];
  oauthTokens?: Record<
    string,
    MockOAuthTokenEntry | (() => Promise<PortResult<{ accessToken: string; expiresAt: string | null }>>)
  >;
  mappings?: Array<PluginHostEntityMapping & { userId?: string }>;
  fetchImpl?: typeof fetch;
  captureLogs?: boolean;
}

export interface MockPluginHostResult extends PluginHostContext {
  logs: Array<{ level: 'info' | 'warn' | 'error'; message: string; meta?: Record<string, unknown> }>;
  setConnection(conn: PluginHostConnection): void;
  setOAuthToken(key: string, entry: MockOAuthTokenEntry): void;
  listMappings(): Array<PluginHostEntityMapping & { userId: string }>;
}

function oauthMapKey(userId: string, providerCode: string, accountKey?: string): string {
  return `${userId}::${providerCode.trim().toUpperCase()}::${(accountKey || 'default').trim() || 'default'}`;
}

/**
 * Harici eklentilerin DB, Redis veya Next.js olmadan kendi klasörlerinde
 * tam entegrasyon testlerini çalıştırabilmesi için bellek-içi PluginHostContext.
 */
export function createMockPluginHostContext(
  options: MockPluginHostOptions = {}
): MockPluginHostResult {
  const connectionMap = new Map<string, PluginHostConnection>();
  for (const conn of options.connections ?? []) {
    connectionMap.set(`${conn.userId}::${conn.id}`, conn);
  }

  const tokenMap = new Map<
    string,
    MockOAuthTokenEntry | (() => Promise<PortResult<{ accessToken: string; expiresAt: string | null }>>)
  >(Object.entries(options.oauthTokens ?? {}));

  const mappingStore: Array<PluginHostEntityMapping & { userId: string }> = (
    options.mappings ?? []
  ).map((m, idx) => ({
    ...m,
    id: m.id ?? `mock-map-${idx + 1}`,
    userId: m.userId ?? 'mock-user',
  }));

  const logs: Array<{
    level: 'info' | 'warn' | 'error';
    message: string;
    meta?: Record<string, unknown>;
  }> = [];

  const logger: PluginHostLogger | undefined = options.captureLogs
    ? {
        info(message, meta) {
          logs.push({ level: 'info', message, meta });
        },
        warn(message, meta) {
          logs.push({ level: 'warn', message, meta });
        },
        error(message, meta) {
          logs.push({ level: 'error', message, meta });
        },
      }
    : undefined;

  const defaultFetch: typeof fetch = async () => {
    throw new Error(
      'MockPluginHostContext içinde fetch çağrıldı ancak options.fetchImpl sağlanmadı.'
    );
  };

  return {
    logs,
    fetch: options.fetchImpl ?? defaultFetch,
    ...(logger ? { logger } : {}),

    setConnection(conn) {
      connectionMap.set(`${conn.userId}::${conn.id}`, conn);
    },

    setOAuthToken(key, entry) {
      tokenMap.set(key, entry);
    },

    listMappings() {
      return [...mappingStore];
    },

    async getConnection(input) {
      const conn = connectionMap.get(`${input.userId}::${input.connectionId}`);
      if (!conn || conn.providerCode.trim().toUpperCase() !== input.providerCode.trim().toUpperCase()) {
        return portFatalError('CONNECTION_NOT_FOUND', 'Bağlantı kaydı bulunamadı.');
      }
      if (conn.status !== 'ACTIVE') {
        return portFatalError('CONNECTION_INACTIVE', 'Bağlantı aktif durumda değil.');
      }
      return portOk({
        ...conn,
        credentials: { ...conn.credentials },
        settings: { ...conn.settings },
      });
    },

    async getOAuthAccessToken(input) {
      const specificKey = oauthMapKey(input.userId, input.providerCode, input.accountKey);
      const fallbackKey = input.providerCode.trim().toUpperCase();
      const entry = tokenMap.get(specificKey) ?? tokenMap.get(fallbackKey);
      if (!entry) {
        return portFatalError('OAUTH_TOKEN_NOT_FOUND', 'OAuth erişim belirteci bulunamadı.');
      }
      if (typeof entry === 'function') {
        return entry();
      }
      return portOk({
        accessToken: entry.accessToken,
        expiresAt: entry.expiresAt ?? null,
      });
    },

    async findMapping(input: {
      userId: string;
      connectionId: string;
      entityType: PluginMappingEntityType;
      internalId: string;
    }) {
      return (
        mappingStore.find(
          (item) =>
            item.userId === input.userId &&
            item.connectionId === input.connectionId &&
            item.entityType === input.entityType &&
            item.internalId === input.internalId
        ) ?? null
      );
    },

    async findMappingByExternalId(input: {
      userId: string;
      connectionId: string;
      entityType: PluginMappingEntityType;
      externalId: string;
    }) {
      return (
        mappingStore.find(
          (item) =>
            item.userId === input.userId &&
            item.connectionId === input.connectionId &&
            item.entityType === input.entityType &&
            item.externalId === input.externalId
        ) ?? null
      );
    },

    async upsertMapping(input) {
      const existingIdx = mappingStore.findIndex(
        (item) =>
          item.connectionId === input.connectionId &&
          item.entityType === input.entityType &&
          item.internalId === input.internalId
      );
      const record: PluginHostEntityMapping & { userId: string } = {
        id:
          existingIdx >= 0
            ? mappingStore[existingIdx].id
            : `mock-map-${mappingStore.length + 1}`,
        userId: input.userId,
        connectionId: input.connectionId,
        entityType: input.entityType,
        internalId: input.internalId,
        externalId: input.externalId,
        externalSecondaryId: input.externalSecondaryId ?? null,
        syncHash: input.syncHash ?? null,
        ...(input.metadata !== undefined ? { metadata: input.metadata } : {}),
      };
      if (existingIdx >= 0) {
        mappingStore[existingIdx] = record;
      } else {
        mappingStore.push(record);
      }
      return record;
    },
  };
}

export type ScriptedFetchResponder =
  | Response
  | ((input: { url: string; method: string; init?: RequestInit }) => Response | Promise<Response>);

export interface ScriptedFetchCall {
  url: string;
  method: string;
  headers: Record<string, string>;
  body: string | null;
}

export function jsonResponse(
  status: number,
  body: unknown,
  headers: Record<string, string> = {}
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      ...headers,
    },
  });
}

export function textResponse(
  status: number,
  body: string,
  headers: Record<string, string> = {}
): Response {
  return new Response(body, {
    status,
    headers: {
      'content-type': 'text/plain; charset=utf-8',
      ...headers,
    },
  });
}

export function networkError(message = 'Simulated network failure'): () => never {
  return () => {
    throw new TypeError(message);
  };
}

export function timeoutError(message = 'The operation was aborted due to timeout'): () => never {
  return () => {
    const err = new Error(message);
    err.name = 'AbortError';
    throw err;
  };
}

function normalizeHeaders(headers?: HeadersInit): Record<string, string> {
  const out: Record<string, string> = {};
  if (!headers) return out;
  const h = new Headers(headers);
  h.forEach((value, key) => {
    out[key.toLowerCase()] = value;
  });
  return out;
}

/**
 * Sıralı HTTP cevapları (200, 401, 403, 429, 500, timeout, bozuk JSON) simüle etmek
 * ve gönderilen istekleri doğrulamak için deterministik fetch mock'u üretir.
 */
export function createScriptedFetch(
  handlers: ScriptedFetchResponder[]
): typeof fetch & { calls: ScriptedFetchCall[] } {
  const queue = [...handlers];
  const calls: ScriptedFetchCall[] = [];

  const mockFetch = (async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    const method = (init?.method || (input instanceof Request ? input.method : 'GET')).toUpperCase();
    const headers = normalizeHeaders(
      init?.headers ?? (input instanceof Request ? input.headers : undefined)
    );
    const body =
      typeof init?.body === 'string'
        ? init.body
        : init?.body instanceof URLSearchParams
          ? init.body.toString()
          : null;

    calls.push({ url, method, headers, body });

    const next = queue.shift();
    if (!next) {
      throw new Error(`createScriptedFetch kuyruğu tükendi (beklenmeyen istek: ${method} ${url}).`);
    }

    if (typeof next === 'function') {
      return await next({ url, method, init });
    }
    return next;
  }) as typeof fetch & { calls: ScriptedFetchCall[] };

  mockFetch.calls = calls;
  return mockFetch;
}
