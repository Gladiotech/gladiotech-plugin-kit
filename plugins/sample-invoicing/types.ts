export const SAMPLE_INVOICING_BASE_URL = 'https://api.example-invoicing.com/v1';

export interface SampleIssueInvoiceApiRequest {
  external_ref: string;
  document_type: 'E_ARCHIVE' | 'E_INVOICE';
  customer: {
    full_name: string;
    tax_number?: string;
    tax_office?: string;
    email?: string;
    address: string;
  };
  currency: string;
  lines: Array<{
    title: string;
    sku?: string;
    quantity: number;
    unit_price: number;
    vat_rate: number;
  }>;
}

export interface SampleIssueInvoiceApiResponse {
  id: string;
  invoice_no?: string | null;
  status: 'QUEUED' | 'ISSUED' | 'CANCELLED' | 'ERROR';
  pdf_url?: string | null;
  issued_at?: string | null;
}
