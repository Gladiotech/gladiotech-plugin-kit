import {
  assertSafeHttpsStoreUrl,
  portFatalError,
  portOk,
  type EcommerceStorePort,
  type PluginHostContext,
} from '@gladiotech/plugin-sdk';
import { SampleEcommerceClient } from './client';
import { mapSampleStoreOrder, mapSampleStoreProductsToVariants } from './mapper';

async function resolveClient(host: PluginHostContext, userId: string, connectionId: string) {
  const connRes = await host.getConnection({
    userId,
    connectionId,
    providerCode: 'SAMPLE_ECOMMERCE',
  });
  if (connRes.status !== 'OK') {
    return { ok: false as const, error: connRes };
  }

  const storeUrl = String(connRes.data.credentials.storeUrl || '').trim();
  const apiToken = String(connRes.data.credentials.apiToken || '').trim();
  if (!apiToken) {
    return {
      ok: false as const,
      error: portFatalError('MISSING_API_TOKEN', 'Bağlantı üzerinde API Token eksik.'),
    };
  }

  try {
    assertSafeHttpsStoreUrl(storeUrl);
  } catch (err) {
    return {
      ok: false as const,
      error: portFatalError(
        'INVALID_STORE_URL',
        err instanceof Error ? err.message : 'Mağaza URL adresi geçersiz.'
      ),
    };
  }

  return {
    ok: true as const,
    client: new SampleEcommerceClient({ storeUrl, apiToken, fetchImpl: host.fetch }),
  };
}

export function createSampleEcommercePort(
  host: PluginHostContext
): EcommerceStorePort {
  return {
    async listProducts(input) {
      const ctx = await resolveClient(host, input.userId, input.connectionId);
      if (!ctx.ok) return ctx.error;

      const res = await ctx.client.listProducts(input.page ?? 1);
      if (res.status !== 'OK') return res;

      return portOk({
        items: mapSampleStoreProductsToVariants(res.data.products),
        hasNext: res.data.hasNext,
        nextCursor: null,
      });
    },

    async listOrders(input) {
      const ctx = await resolveClient(host, input.userId, input.connectionId);
      if (!ctx.ok) return ctx.error;

      const res = await ctx.client.listOrders(input.sinceIso, input.page ?? 1);
      if (res.status !== 'OK') return res;

      return portOk({
        items: res.data.orders.map(mapSampleStoreOrder),
        hasNext: res.data.hasNext,
        nextCursor: null,
      });
    },

    async updateVariantStocks(input) {
      const ctx = await resolveClient(host, input.userId, input.connectionId);
      if (!ctx.ok) return ctx.error;

      const res = await ctx.client.updateStocks(
        input.items.map((item) => ({
          productId: item.externalProductId,
          variantId: item.externalVariantId,
          quantity: item.quantity,
        }))
      );
      if (res.status !== 'OK') return res;

      return portOk({ updatedCount: res.data.updatedCount });
    },
  };
}
