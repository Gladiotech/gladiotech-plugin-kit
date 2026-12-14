import type {
  CanonicalStoreOrder,
  CanonicalStoreOrderStatus,
  CanonicalStoreVariant,
} from '@gladiotech/plugin-sdk';
import type { SampleStoreOrderApiDto, SampleStoreProductApiDto } from './types';

export function mapSampleStoreOrderStatus(
  status: SampleStoreOrderApiDto['status']
): CanonicalStoreOrderStatus {
  switch (status) {
    case 'processing':
      return 'Picking';
    case 'shipped':
      return 'Shipped';
    case 'completed':
      return 'Delivered';
    case 'cancelled':
      return 'Cancelled';
    case 'refunded':
      return 'Returned';
    default:
      return 'Created';
  }
}

export function mapSampleStoreProductsToVariants(
  products: readonly SampleStoreProductApiDto[]
): CanonicalStoreVariant[] {
  const out: CanonicalStoreVariant[] = [];
  for (const product of products) {
    for (const variant of product.variants) {
      out.push({
        externalProductId: product.id,
        externalVariantId: variant.id,
        productName: product.title,
        variantName: variant.title ?? null,
        sku: variant.sku ?? null,
        barcodes: variant.barcode ? [variant.barcode] : [],
        stockQuantity: Math.max(0, Math.round(variant.stock)),
        sellPrice: variant.price,
        listPrice: variant.compare_at_price ?? variant.price,
      });
    }
  }
  return out;
}

export function mapSampleStoreOrder(
  order: SampleStoreOrderApiDto
): CanonicalStoreOrder {
  return {
    externalOrderId: order.id,
    orderNumber: order.order_number,
    status: mapSampleStoreOrderStatus(order.status),
    customerFirstName: order.customer.first_name,
    customerLastName: order.customer.last_name,
    customerEmail: order.customer.email ?? null,
    currencyCode: order.currency || 'TRY',
    totalPrice: order.total,
    orderDate: order.created_at,
    items: order.items.map((line) => ({
      remoteLineId: line.id,
      productName: line.name,
      merchantSku: line.sku ?? null,
      barcode: line.barcode ?? null,
      quantity: line.quantity,
      unitPrice: line.unit_price,
      lineTotal: line.total,
    })),
    rawPayload: order as unknown as Record<string, unknown>,
  };
}
