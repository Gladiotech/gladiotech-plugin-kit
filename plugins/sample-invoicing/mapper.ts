import type {
  CanonicalInvoiceLifecycleStatus,
  CanonicalInvoiceRequest,
  CanonicalInvoiceResult,
} from '@gladiotech/plugin-sdk';
import type {
  SampleIssueInvoiceApiRequest,
  SampleIssueInvoiceApiResponse,
} from './types';

export function buildSampleInvoicePayload(
  input: CanonicalInvoiceRequest
): SampleIssueInvoiceApiRequest {
  const fullName = [input.customerName, input.customerSurname]
    .filter((v) => typeof v === 'string' && v.trim().length > 0)
    .join(' ')
    .trim();

  return {
    external_ref: input.localReferenceId || input.marketplaceOrderId,
    document_type: input.invoiceType,
    customer: {
      full_name: fullName || 'Alıcı',
      ...(input.customerTaxNumber ? { tax_number: input.customerTaxNumber.trim() } : {}),
      ...(input.customerTaxOffice ? { tax_office: input.customerTaxOffice.trim() } : {}),
      ...(input.customerEmail ? { email: input.customerEmail.trim() } : {}),
      address: input.billingAddress.trim(),
    },
    currency: input.currencyCode || 'TRY',
    lines: input.items.map((item) => ({
      title: item.name,
      ...(item.sku ? { sku: item.sku } : {}),
      quantity: item.quantity,
      unit_price: item.unitPrice,
      vat_rate: item.vatRate,
    })),
  };
}

export function mapSampleInvoiceStatus(
  remoteStatus: SampleIssueInvoiceApiResponse['status']
): CanonicalInvoiceLifecycleStatus {
  switch (remoteStatus) {
    case 'ISSUED':
      return 'ISSUED';
    case 'CANCELLED':
      return 'CANCELLED';
    case 'ERROR':
      return 'FAILED';
    default:
      return 'QUEUED';
  }
}

export function mapSampleInvoiceResponse(
  res: SampleIssueInvoiceApiResponse
): CanonicalInvoiceResult {
  return {
    externalInvoiceId: res.id,
    invoiceNumber: res.invoice_no ?? null,
    pdfUrl: res.pdf_url ?? null,
    issuedAt: res.issued_at ?? null,
    status: mapSampleInvoiceStatus(res.status),
    rawPayload: res as unknown as Record<string, unknown>,
  };
}
