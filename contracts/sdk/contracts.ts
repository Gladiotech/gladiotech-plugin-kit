import type {
  AuthFieldSchema,
  ConnectionLifecyclePort,
  IntegrationAuthType,
  IntegrationCategory,
  IntegrationConnectionStatus,
  OAuth2ProviderStrategy,
  PluginDataFlowSummary,
  PortResult,
} from './primitive-types';
import type { EcommerceStorePort } from '../ports/ecommerce.port';
import type { InvoicingPort } from '../ports/invoicing.port';
import type { MessagingPort } from '../ports/messaging.port';
import type { ShippingCarrierPort } from '../ports/shipping.port';

export const SDK_CONTRACT_VERSION = '1.0.0' as const;

export type PluginMappingEntityType =
  | 'PRODUCT'
  | 'ORDER'
  | 'CUSTOMER'
  | 'INVOICE'
  | 'SHIPMENT';

export interface PluginHostConnection {
  id: string;
  userId: string;
  providerCode: string;
  accountKey: string;
  status: IntegrationConnectionStatus;
  credentials: Record<string, string>;
  settings: Record<string, unknown>;
}

export interface PluginHostEntityMapping {
  id?: string;
  connectionId: string;
  entityType: PluginMappingEntityType;
  internalId: string;
  externalId: string;
  externalSecondaryId?: string | null;
  syncHash?: string | null;
  metadata?: Record<string, unknown>;
}

export interface PluginHostLogger {
  info(message: string, meta?: Record<string, unknown>): void;
  warn(message: string, meta?: Record<string, unknown>): void;
  error(message: string, meta?: Record<string, unknown>): void;
}

/**
 * Harici eklentilerin çekirdek DB/Redis/crypto katmanlarını doğrudan import etmeden
 * güvenli şekilde bağlantı, OAuth token ve entity mapping erişimi almasını sağlar.
 */
export interface PluginHostContext {
  getConnection(input: {
    userId: string;
    connectionId: string;
    providerCode: string;
  }): Promise<PortResult<PluginHostConnection>>;
  getOAuthAccessToken(input: {
    userId: string;
    providerCode: string;
    accountKey?: string;
    minValiditySeconds?: number;
    forceRefresh?: boolean;
  }): Promise<PortResult<{ accessToken: string; expiresAt: string | null }>>;
  findMapping(input: {
    userId: string;
    connectionId: string;
    entityType: PluginMappingEntityType;
    internalId: string;
  }): Promise<PluginHostEntityMapping | null>;
  findMappingByExternalId(input: {
    userId: string;
    connectionId: string;
    entityType: PluginMappingEntityType;
    externalId: string;
  }): Promise<PluginHostEntityMapping | null>;
  upsertMapping(input: {
    userId: string;
    connectionId: string;
    entityType: PluginMappingEntityType;
    internalId: string;
    externalId: string;
    externalSecondaryId?: string | null;
    syncHash?: string | null;
    metadata?: Record<string, unknown>;
  }): Promise<PluginHostEntityMapping>;
  fetch: typeof fetch;
  logger?: PluginHostLogger;
}

export type ExternalPluginCategory = Extract<
  IntegrationCategory,
  'INVOICING' | 'SHIPPING' | 'MESSAGING' | 'ECOMMERCE' | 'ACCOUNTING'
>;

export interface ExternalPluginMeta {
  sdkVersion: string;
  code: string;
  adapterKey: string;
  category: ExternalPluginCategory;
  name: string;
  shortDescription: string;
  allowedHosts: readonly string[];
  /** Satıcının kendi mağaza domainine bağlanan ECOMMERCE eklentileri (ör. WooCommerce) için true verilir. */
  allowUserStoreDomain?: boolean;
  docsSources?: readonly string[];
  authSchema: {
    type: IntegrationAuthType;
    oauthFlow?: 'AUTHORIZATION_CODE' | 'CLIENT_CREDENTIALS';
    fields: readonly AuthFieldSchema[];
    validateCredentials: (credentials: Record<string, unknown>) => boolean;
  };
  dataFlowSummary: PluginDataFlowSummary;
}

export interface ExternalPluginPorts {
  connection: ConnectionLifecyclePort;
  oauth?: OAuth2ProviderStrategy;
  invoicing?: InvoicingPort;
  shipping?: ShippingCarrierPort;
  messaging?: MessagingPort;
  ecommerce?: EcommerceStorePort;
}

export interface ExternalPluginBundle {
  meta: ExternalPluginMeta;
  ports: ExternalPluginPorts;
}

export type ExternalPluginFactory = (host: PluginHostContext) => ExternalPluginBundle;
