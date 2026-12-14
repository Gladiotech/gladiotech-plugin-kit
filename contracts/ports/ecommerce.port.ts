import type { PortResult } from '../sdk/primitive-types';

export interface CanonicalStoreVariant {
  externalProductId: string;
  externalVariantId: string;
  productName: string;
  variantName?: string | null;
  sku?: string | null;
  barcodes?: string[];
  stockQuantity: number;
  sellPrice: number;
  listPrice?: number | null;
  stockLocationId?: string | null;
  metadata?: Record<string, unknown>;
}

export interface CanonicalStoreAddress {
  fullName?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  company?: string | null;
  address?: string | null;
  city?: string | null;
  district?: string | null;
  countryCode?: string | null;
  postalCode?: string | null;
  phone?: string | null;
  taxNumber?: string | null;
  taxOffice?: string | null;
}

export type CanonicalStoreOrderStatus =
  | 'Created'
  | 'Picking'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled'
  | 'Returned';

export interface CanonicalStoreOrderLine {
  remoteLineId: string;
  productName: string;
  barcode?: string | null;
  merchantSku?: string | null;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  discountAmount?: number;
  vatRate?: number | null;
  lineStatus?: string | null;
  rawPayload?: Record<string, unknown>;
}

export interface CanonicalStoreOrder {
  externalOrderId: string;
  orderNumber: string;
  status: CanonicalStoreOrderStatus;
  customerFirstName?: string | null;
  customerLastName?: string | null;
  customerEmail?: string | null;
  currencyCode?: string;
  totalPrice: number;
  grossAmount?: number;
  totalDiscount?: number;
  cargoTrackingNumber?: string | null;
  cargoTrackingLink?: string | null;
  cargoProviderName?: string | null;
  orderDate?: string | null;
  shipmentAddress?: CanonicalStoreAddress | null;
  invoiceAddress?: CanonicalStoreAddress | null;
  items: CanonicalStoreOrderLine[];
  rawPayload?: Record<string, unknown>;
}

export interface CanonicalStoreStockUpdateItem {
  externalProductId: string;
  externalVariantId: string;
  stockLocationId?: string | null;
  quantity: number;
  sku?: string | null;
  metadata?: Record<string, unknown>;
}

export interface CanonicalStoreStockUpdateResult {
  updatedCount: number;
  failedItems?: Array<{ externalVariantId: string; reason: string }>;
  remoteBatchId?: string | null;
}

/**
 * e-Ticaret mağaza eklentileri (WooCommerce, Shopify, Wix, Ticimax, T-Soft, IdeaSoft)
 * için kanonik 3 metotlu saf SDK portu.
 */
export interface EcommerceStorePort {
  listProducts(input: {
    userId: string;
    connectionId: string;
    cursor?: string | null;
    page?: number;
    limit?: number;
  }): Promise<
    PortResult<{
      items: CanonicalStoreVariant[];
      nextCursor?: string | null;
      hasNext: boolean;
    }>
  >;
  listOrders(input: {
    userId: string;
    connectionId: string;
    sinceIso: string;
    cursor?: string | null;
    page?: number;
    limit?: number;
  }): Promise<
    PortResult<{
      items: CanonicalStoreOrder[];
      nextCursor?: string | null;
      hasNext: boolean;
    }>
  >;
  updateVariantStocks(input: {
    userId: string;
    connectionId: string;
    items: CanonicalStoreStockUpdateItem[];
  }): Promise<PortResult<CanonicalStoreStockUpdateResult>>;
}
