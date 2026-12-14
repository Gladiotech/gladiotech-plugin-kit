export interface SampleStoreProductApiDto {
  id: string;
  title: string;
  variants: Array<{
    id: string;
    title?: string | null;
    sku?: string | null;
    barcode?: string | null;
    stock: number;
    price: number;
    compare_at_price?: number | null;
  }>;
}

export interface SampleStoreOrderApiDto {
  id: string;
  order_number: string;
  status: 'pending' | 'processing' | 'shipped' | 'completed' | 'cancelled' | 'refunded';
  currency: string;
  total: number;
  created_at: string;
  customer: {
    first_name: string;
    last_name: string;
    email?: string | null;
  };
  items: Array<{
    id: string;
    name: string;
    sku?: string | null;
    barcode?: string | null;
    quantity: number;
    unit_price: number;
    total: number;
  }>;
}
