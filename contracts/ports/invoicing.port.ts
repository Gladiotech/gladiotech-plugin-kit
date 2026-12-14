import type { PortResult } from '../sdk/primitive-types';

export interface CanonicalInvoiceLineItem {
  name: string;
  sku?: string | null;
  quantity: number;
  unitPrice: number;
  vatRate: number;
  discountAmount?: number;
}

export interface CanonicalInvoiceDeliveryInfo {
  carrierTaxId: string;
  carrierName: string;
  sentAt: string;
}

export interface CanonicalInvoiceRequest {
  userId: string;
  connectionId: string;
  marketplaceOrderId: string;
  orderNumber: string;
  invoiceType: 'E_ARCHIVE' | 'E_INVOICE';
  customerName: string;
  customerSurname?: string | null;
  customerEmail?: string | null;
  customerTaxNumber?: string | null;
  customerTaxOffice?: string | null;
  customerCity?: string | null;
  customerDistrict?: string | null;
  customerPostalCode?: string | null;
  customerPhone?: string | null;
  customerCountryCode?: string | null;
  billingAddress: string;
  currencyCode: string;
  totalAmount: number;
  items: CanonicalInvoiceLineItem[];
  targetAlias?: string | null;
  orderDate?: string | null;
  purchaseUrl?: string | null;
  paymentMeans?: 'CREDIT_CARD' | 'EFT' | 'ON_DELIVERY' | 'MEDIATOR' | 'OTHER';
  paymentAgentName?: string | null;
  deliveryInfo?: CanonicalInvoiceDeliveryInfo | null;
  localReferenceId?: string | null;
  notes?: string[];
}

export type CanonicalInvoiceLifecycleStatus =
  | 'QUEUED'
  | 'ISSUED'
  | 'CANCELLED'
  | 'FAILED';

export interface CanonicalInvoiceResult {
  externalInvoiceId: string;
  invoiceNumber?: string | null;
  pdfUrl?: string | null;
  issuedAt?: string | null;
  status?: CanonicalInvoiceLifecycleStatus;
  remoteStatusCode?: number | string | null;
  gibStatus?: string | null;
  rawPayload?: Record<string, unknown>;
}

export interface CanonicalTaxpayerAlias {
  alias: string;
  title?: string;
  aliasType: string;
}

export interface CanonicalTaxpayerCheckResult {
  isEInvoiceTaxpayer: boolean;
  aliases: CanonicalTaxpayerAlias[];
  title?: string | null;
}

export interface CanonicalInvoiceStatusResult {
  status: CanonicalInvoiceLifecycleStatus;
  remoteStatusCode?: number | string | null;
  gibStatus?: string | null;
  invoiceNumber?: string | null;
  rawPayload?: Record<string, unknown>;
}

export interface CanonicalRemainingCreditResult {
  remainingCredit: number;
  status: 'SUFFICIENT' | 'LOW' | 'RAN_OUT';
  taxId?: string | null;
}

export interface InvoicingPort {
  issueInvoice(
    input: CanonicalInvoiceRequest
  ): Promise<PortResult<CanonicalInvoiceResult>>;
  checkTaxpayer?(input: {
    userId: string;
    connectionId: string;
    taxId: string;
  }): Promise<PortResult<CanonicalTaxpayerCheckResult>>;
  getInvoiceStatus?(input: {
    userId: string;
    connectionId: string;
    externalInvoiceId: string;
    invoiceType?: 'E_ARCHIVE' | 'E_INVOICE';
    rawPayload?: Record<string, unknown> | null;
  }): Promise<PortResult<CanonicalInvoiceStatusResult>>;
  cancelInvoice?(input: {
    userId: string;
    connectionId: string;
    externalInvoiceId: string;
    invoiceType?: 'E_ARCHIVE' | 'E_INVOICE';
    reason?: string;
  }): Promise<PortResult<{ cancelled: boolean }>>;
  getInvoicePdfUrl?(input: {
    userId: string;
    connectionId: string;
    externalInvoiceId: string;
    invoiceType?: 'E_ARCHIVE' | 'E_INVOICE';
    rawPayload?: Record<string, unknown> | null;
  }): Promise<PortResult<{ pdfUrl: string }>>;
  getRemainingCredits?(input: {
    userId: string;
    connectionId: string;
  }): Promise<PortResult<CanonicalRemainingCreditResult>>;
}
