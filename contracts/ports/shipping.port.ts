import type { PortResult } from '../sdk/primitive-types';

export interface CanonicalShipmentRequest {
  userId: string;
  connectionId: string;
  marketplaceOrderId: string;
  orderNumber: string;
  recipientName: string;
  recipientPhone?: string | null;
  shippingAddress: string;
  city?: string | null;
  district?: string | null;
  desi?: number | null;
  packageCount?: number;
}

export interface CanonicalShipmentResult {
  trackingNumber: string;
  trackingUrl?: string | null;
  labelUrl?: string | null;
  labelFormat?: 'pdf' | 'zpl' | 'html';
  rawPayload?: Record<string, unknown>;
}

export interface ShippingCarrierPort {
  createShipment(input: CanonicalShipmentRequest): Promise<PortResult<CanonicalShipmentResult>>;
  getTrackingStatus?(input: {
    userId: string;
    connectionId: string;
    trackingNumber: string;
  }): Promise<PortResult<{ status: string; events?: Array<Record<string, unknown>> }>>;
  getLabel?(input: {
    userId: string;
    connectionId: string;
    trackingNumber: string;
    format?: 'pdf' | 'zpl' | 'html';
  }): Promise<PortResult<{ labelUrl?: string; content?: string; format: string }>>;
}
