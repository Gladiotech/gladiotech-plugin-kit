# Gladiotech Tek Priz — Harici Eklenti Geliştirme Anayasası (SDK v1.0.0)

Bu klasör, **Gladiotech Tek Priz** mimarisine takılacak bağımsız eklenti modülleri geliştirmek için hazırlanmış izole **Starter Kit** paketidir. Ana uygulamanın veritabanına, Redis'e, Next.js'e veya diğer satıcı kodlarına erişimin yoktur; sadece saf API çeviricisini yazarsın.

## 0. Otomatik Kurulum & Çalışma Modu

1. **Terminal/komut çalıştırma aracına erişimin varsa (Claude Code / Claude Desktop):**
   - `node_modules/` klasörü henüz yoksa ilk iş olarak `npm install` çalıştır (kullanıcıya manuel terminal açtırma, kendin kur).
   - Geliştirme bittikten sonra mutlaka `npm run check` ve `npm run check:strict` çalıştır; tüm adımlar yeşil geçene kadar hataları düzelt.
2. **Yalnızca sohbet ortamındaysan (Claude.ai / ChatGPT, dosya yükleme ile):**
   - Terminal çalıştıramadığın için tüm 7 eklenti dosyasını (`types.ts`, `mapper.ts`, `client.ts`, `connection.adapter.ts`, `<domain>.adapter.ts`, `index.ts`, `plugin.test.mjs`) eksiksiz ve tek parça üret; kullanıcıya indirilebilir ZIP veya dosya başlıklarıyla kopyalanabilir bloklar halinde sun.

## 1. Altın Kurallar (İhlali Otomatik Reddedilir)

1. **Tek Kaynak Doküman & Kaynak Önceliği Kuralı (Halüsinasyon Yasağı):**
   - `docs/` klasöründeki resmi API dokümanlarında geçmeyen **hiçbir endpoint, HTTP metodu, header veya JSON alan adını tahmin etme.**
   - Hangi kaynağın kullanılacağını **`docs/README.md`** içindeki Öncelik Piramidine göre seç (1. Resmi OpenAPI/Swagger, GraphQL Şeması, SOAP WSDL/XSD → 2. Resmi Postman Collection & Developer Portal Markdown/PDF → 3. Resmi GitHub SDK & Changelog). Blog/forum yazıları, 3. parti eski kütüphaneler ve AI hafızası **yasaktır**.
   - 50.000+ satırlık büyük OpenAPI/WSDL dosyalarının tamamını tek seferde bağlama yapıştırma; sadece gereken modülleri (`auth`, `taxpayer`, `invoice`, `products`, `orders`, `inventory`) filtrele.
   - Dokümanda belirsiz veya eksik kalan yer varsa uydurma; satır üstüne `// TODO_VERIFY: <eksik bilgi>` yorumu ekle.
   - Kullandığın kaynak dosyasını ve sürümünü `pluginMeta.docsSources` dizisine şemasız olarak yaz (ör. `['docs/nilvera-openapi.json | Nilvera Resmi OpenAPI v1 (2026)']`).
2. **İzin Verilen Importlar:**
   - Dışarıdan yalnızca `@gladiotech/plugin-sdk` ve eklenti klasörünün kendi göreceli dosyalarını (`./types`, `./mapper`, `./client`) import et. (İhtiyaç olursa yalnızca `node:crypto` ve `node:url` izinli.)
   - **KESİN YASAK:** `fs`, `child_process`, `vm`, `net`, `os`, `process.env`, `eval`, `new Function`, `require()`, `http://`, `react`, `next/*`, `@prisma/client`, `@/lib/*`.
3. **Host Whitelist & SSRF Koruması (Güvenlik):**
   - Sabit API hostname'lerini `pluginMeta.allowedHosts` dizisinde beyan et (ör. `['api.firma.com']`). `http://` veya lokal IP (`127.0.0.1`, `192.168.x.x`) yasaktır.
   - WooCommerce gibi satıcının kendi mağaza domainine bağlanan `ECOMMERCE` eklentilerinde `allowUserStoreDomain: true` ver ve kullanıcıdan gelen mağaza URL'sini mutlaka `assertSafeHttpsStoreUrl(rawUrl)` ile doğrula.
4. **Pure Mapper + Enjekte Edilebilir Client:**
   - `mapper.ts`: Saf veri çevirisi (sıfır ağ çağrısı, sıfır yan etki).
   - `client.ts`: HTTP isteklerini mutlaka `host.fetch` (veya constructor üzerinden geçirilen `fetchImpl`) ile yapar.
   - Bağlantı kimlik bilgileri `host.getConnection({ userId, connectionId, providerCode })` üzerinden okunur; OAuth2 token'ları `host.getOAuthAccessToken(...)` üzerinden alınır; dış ID eşlemeleri `host.findMapping` / `host.upsertMapping` ile yapılır.

## 2. Zorunlu Klasör ve Dosya Yapısı (`plugins/<adapter-key>/`)

Örnek olarak e-Fatura için `plugins/sample-invoicing/`, e-Ticaret Sitesi için `plugins/sample-ecommerce/` klasörünü incele ve aynı yapıyı kur:

- `types.ts` — Sağlayıcıya özel istek/cevap DTO'ları ve temel URL sabitleri
- `mapper.ts` — Kanonik SDK tipleri <-> Sağlayıcı API DTO'ları çeviricileri (pure fonksiyonlar)
- `client.ts` — `fetch` tabanlı HTTP istemcisi (timeout, `401/403 -> FATAL_ERROR`, `429/5xx/timeout -> RETRYABLE_ERROR`, `Retry-After` desteği)
- `connection.adapter.ts` — `ConnectionLifecyclePort` (`testConnection`)
- `<domain>.adapter.ts` — Kategoriye göre `InvoicingPort`, `EcommerceStorePort` (`listProducts`, `listOrders`, `updateVariantStocks`), `ShippingCarrierPort` veya `MessagingPort` (OAuth2 varsa `oauth.adapter.ts`)
- `index.ts` — `export const pluginMeta: ExternalPluginMeta` ve `export function createPlugin(host: PluginHostContext): ExternalPluginBundle`
- `plugin.test.mjs` — Kapsamlı birim ve sözleşme testleri

## 3. Zorunlu `PortResult<T>` Hata Haritalama Standardı

- `2xx` başarılı sonuç → `portOk(data)` (uzak kuyruk/asenkron iş ise `portQueued(remoteJobId, pollAfterMs)`)
- `401` / `403` kimlik veya yetki hatası → `portFatalError('AUTH_ERROR', ...)` (OAuth2 ise önce 1 kez yenilemeyi dene, yine 401 ise `FATAL_ERROR`)
- `400` / `422` doğrulama veya kalıcı iş kuralı hatası → `portFatalError('VALIDATION_ERROR', ...)`
- `429` hız sınırı → `portRetryableError('RATE_LIMIT', ..., retryAfterMs)`
- `5xx`, ağ hatası veya timeout (`AbortError`) → `portRetryableError('UPSTREAM_UNAVAILABLE', ...)`
- Bozuk / geçersiz JSON gövdesi → `portRetryableError` veya anlamlı `portFatalError` (asla yakalanmamış `SyntaxError` fırlatma!)

## 4. Zorunlu Test Matrisi (`plugin.test.mjs`)

Her eklenti için `createMockPluginHostContext` ve `createScriptedFetch` kullanarak şunları test et:
1. `validateExternalPluginBundle(createPlugin(host))` hatasız geçmeli (`[]`)
2. `testConnection` başarılı (`200`) ve yetkisiz (`401`/`403`) senaryoları
3. Ana port işlemi başarılı (`200` / `202 QUEUED`) + mapper dönüşümü doğrulaması
4. `401`, `403`, `429` (`Retry-After` header dahil), `500`, `timeoutError()`, bozuk JSON cevabı senaryoları
5. Tüm dönüşlerin `assertValidPortResult` ile kanonik zarfa uyduğu

## 5. Teslim Öncesi Zorunlu Kontrol

İşi tamamlamadan önce mutlaka çalıştır ve sıfır hata gör:
```bash
npm run check
```
Teslim ederken **sadece** `plugins/<adapter-key>/` klasörünü paylaş.
