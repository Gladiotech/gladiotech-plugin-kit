# Gladiotech — Hedef e-Fatura & Ön Muhasebe Entegrasyon Listesi (SDK v1.0.0)

Bu dosya, dış geliştiricilerin şu an hangi e-Fatura / e-Arşiv sağlayıcılarını yazması gerektiğini, mevcut olanlarla karışmaması gereken kuralları ve **her firma için hazır kopyala-yapıştır promptları** içerir.

---

## 1. Zaten Sistemde Hazır Olanlar (BUNLARI TEKRAR YAZMA)

- **`TRENDYOL_EFATURAM` (Trendyol E-Faturam):** Çekirdekte aktif ✅
- **`PARASUT` (Paraşüt):** Çekirdekte aktif/beta ✅ *(Not: Paraşüt bir Ön Muhasebe/ERP ürünüdür ama Gladiotech içinde fatura kesme yeteneği `InvoicingPort` üzerinden çalıştığı için doğrudan sipariş faturalandırma motoruna bağlıdır.)*

---

## 2. Kategori Notu (Saf e-Fatura vs. Ön Muhasebe/ERP)

Pazaromatik gibi listelerde **Trendyol E-Faturam, Nilvera, Uyumsoft, BirFatura** "e-Fatura"; **Paraşüt, BizimHesap, Logo İşbaşı, KolayBi** ise "Muhasebe ve ERP" altında gösterilir.

Gladiotech Tek Priz mimarisinde ise teknik ayrım şöyledir:
- Siparişten **e-Fatura / e-Arşiv kesen** her eklenti (ister saf GİB entegratörü olsun ister Ön Muhasebe/ERP), mutlaka **`InvoicingPort`** sözleşmesini uygular.
- Harici geliştirme kitindeki tüm e-Fatura teslimlerinde şimdilik `category: 'INVOICING'` ve `ports.invoicing: InvoicingPort` kullan; çekirdeğe takarken biz ister e-Fatura sekmesinde ister Ön Muhasebe sekmesinde gösterebiliriz — Gladiotech fatura motoru her ikisini de (`INVOICING` ve `ACCOUNTING`) destekler.

---

### Kaynak Seçimi & `docsSources` Zorunluluğu
> Sağlayıcı dokümanı hazırlarken **[docs/README.md](./docs/README.md)** içindeki resmi kaynak önceliğine uy (**1.** Resmi OpenAPI/Swagger, GraphQL Şeması veya SOAP WSDL/XSD → **2.** Resmi Postman Collection veya Resmi Developer Portal Markdown/PDF → **3.** Resmi GitHub SDK). Eski blog/forum yazıları yasaktır ve her eklenti `pluginMeta.docsSources` dizisinde kullandığı kaynağı belirtmelidir.

## 3. Şu An İhtiyaç Duyulan e-Fatura Sağlayıcıları

| Firma | `pluginMeta.code` | Hedef Klasör | Tür | Öncelik |
| :--- | :--- | :--- | :--- | :---: |
| **BizimHesap** | `BIZIMHESAP` | `plugins/bizimhesap/` | Ön Muhasebe + e-Fatura / e-Arşiv | Öncelik 1 |
| **BirFatura** | `BIRFATURA` | `plugins/birfatura/` | e-Ticaret Odaklı e-Fatura / e-Arşiv | Öncelik 1 |
| **Nilvera** | `NILVERA` | `plugins/nilvera/` | Saf GİB Özel Entegratör (Modern REST / OpenAPI) | Öncelik 1 |
| **Uyumsoft** | `UYUMSOFT` | `plugins/uyumsoft/` | Saf GİB Özel Entegratör | Öncelik 2 |
| **QNB eFinans (eSolutions)** | `QNB_EFINANS` | `plugins/qnb-efinans/` | Saf GİB Özel Entegratör | Öncelik 2 |
| **İzibiz** | `IZIBIZ` | `plugins/izibiz/` | Saf GİB Özel Entegratör | Öncelik 2 |
| **EDM Bilişim** | `EDM_BILISIM` | `plugins/edm-bilisim/` | Saf GİB Özel Entegratör | Öncelik 2 |
| **Logo İşbaşı** | `LOGO_ISBASI` | `plugins/logo-isbasi/` | Ön Muhasebe + e-Fatura / e-Arşiv | Öncelik 3 |
| **KolayBi** | `KOLAYBI` | `plugins/kolaybi/` | Ön Muhasebe + e-Fatura / e-Arşiv | Öncelik 3 |

---

## 4. Firma Bazlı Hazır Kullanım Promptları (e-Fatura & Ön Muhasebe)

Aşağıdan çalışacağın firmanın promptunu seçip doğrudan Claude Desktop / Claude Code / Claude.ai / ChatGPT uygulamasına yapıştır. (Önce firmanın resmi API dokümanını `docs/` klasörüne koymayı veya sohbete eklemeyi unutma.)

### BizimHesap (`BIZIMHESAP`)
- **Klasör:** `plugins/bizimhesap/` · **Beklenen Doküman:** BizimHesap e-Fatura / Fatura API dokümanı · **Auth:** API Key / Firma Token (dokümandaki başlıklara göre)

```text
Bu klasördeki CLAUDE.md anayasasını, contracts/sdk/ ve contracts/ports/invoicing.port.ts sözleşmelerini ve plugins/sample-invoicing/ referans örneğini incele.

Görevin: docs/ altındaki resmi BizimHesap API dokümanına dayanarak BIZIMHESAP (category: 'INVOICING', port: InvoicingPort) entegrasyonunu plugins/bizimhesap/ klasörü altında eksiksiz geliştir.

Zorunlu adımlar:
1. Terminal/komut aracın varsa ve node_modules klasörü yoksa önce `npm install` çalıştırıp bağımlılıkları kur.
2. Sadece docs/ içinde gerçekte yer alan endpoint, header, auth yöntemi ve JSON/XML alan adlarını kullan; dokümanda olmayan hiçbir alanı tahmin etme (belirsiz yer varsa `// TODO_VERIFY: ...` yorumu bırak).
3. `issueInvoice` (e-Arşiv + e-Fatura), varsa `checkTaxpayer`, `getInvoiceStatus`, `getInvoicePdfUrl`, `cancelInvoice` ve `getRemainingCredits` metotlarını `InvoicingPort` sözleşmesine uygun implemente et; desteklenmeyen metotlarda `portUnsupported(...)` dön.
4. `types.ts`, `mapper.ts`, `client.ts`, `connection.adapter.ts`, `invoicing.adapter.ts`, `index.ts` (`pluginMeta` + `createPlugin(host)`) ve `plugin.test.mjs` dosyalarının tamamını yaz.
5. `createMockPluginHostContext` ve `createScriptedFetch` ile 200, 401, 403, 429 (Retry-After), 500, timeout ve bozuk JSON senaryolarını test et.
6. Terminal aracın varsa `npm run check` ve `npm run check:strict` çalıştırıp tüm kontrolleri %100 geçir. (Eğer yalnızca sohbet ortamındaysan ve terminalin yoksa tüm 7 dosyayı eksiksiz kod blokları veya indirilebilir ZIP olarak üret.)
```

### BirFatura (`BIRFATURA`)
- **Klasör:** `plugins/birfatura/` · **Beklenen Doküman:** BirFatura resmi API dokümanı · **Auth:** API Key / Secret / Token (dokümandaki auth şemasına göre)

```text
Bu klasördeki CLAUDE.md anayasasını, contracts/sdk/ ve contracts/ports/invoicing.port.ts sözleşmelerini ve plugins/sample-invoicing/ referans örneğini incele.

Görevin: docs/ altındaki resmi BirFatura API dokümanına dayanarak BIRFATURA (category: 'INVOICING', port: InvoicingPort) entegrasyonunu plugins/birfatura/ klasörü altında eksiksiz geliştir.

Zorunlu adımlar:
1. Terminal/komut aracın varsa ve node_modules klasörü yoksa önce `npm install` çalıştırıp bağımlılıkları kur.
2. Sadece docs/ içinde gerçekte yer alan endpoint, header, auth yöntemi ve JSON/XML alan adlarını kullan; dokümanda olmayan hiçbir alanı tahmin etme (belirsiz yer varsa `// TODO_VERIFY: ...` yorumu bırak).
3. `issueInvoice` (e-Arşiv + e-Fatura), varsa `checkTaxpayer`, `getInvoiceStatus`, `getInvoicePdfUrl`, `cancelInvoice` ve `getRemainingCredits` metotlarını `InvoicingPort` sözleşmesine uygun implemente et; desteklenmeyen metotlarda `portUnsupported(...)` dön.
4. `types.ts`, `mapper.ts`, `client.ts`, `connection.adapter.ts`, `invoicing.adapter.ts`, `index.ts` (`pluginMeta` + `createPlugin(host)`) ve `plugin.test.mjs` dosyalarının tamamını yaz.
5. `createMockPluginHostContext` ve `createScriptedFetch` ile 200, 401, 403, 429 (Retry-After), 500, timeout ve bozuk JSON senaryolarını test et.
6. Terminal aracın varsa `npm run check` ve `npm run check:strict` çalıştırıp tüm kontrolleri %100 geçir. (Eğer yalnızca sohbet ortamındaysan ve terminalin yoksa tüm 7 dosyayı eksiksiz kod blokları veya indirilebilir ZIP olarak üret.)
```

### Nilvera (`NILVERA`)
- **Klasör:** `plugins/nilvera/` · **Beklenen Doküman:** Nilvera REST / OpenAPI dokümanı (e-Arşiv + e-Fatura + Mükellef Sorgu) · **Auth:** Bearer API Key

```text
Bu klasördeki CLAUDE.md anayasasını, contracts/sdk/ ve contracts/ports/invoicing.port.ts sözleşmelerini ve plugins/sample-invoicing/ referans örneğini incele.

Görevin: docs/ altındaki resmi Nilvera API dokümanına dayanarak NILVERA (category: 'INVOICING', port: InvoicingPort) entegrasyonunu plugins/nilvera/ klasörü altında eksiksiz geliştir.

Zorunlu adımlar:
1. Terminal/komut aracın varsa ve node_modules klasörü yoksa önce `npm install` çalıştırıp bağımlılıkları kur.
2. Sadece docs/ içinde gerçekte yer alan endpoint, header, auth yöntemi ve JSON/XML alan adlarını kullan; dokümanda olmayan hiçbir alanı tahmin etme (belirsiz yer varsa `// TODO_VERIFY: ...` yorumu bırak).
3. `issueInvoice` (e-Arşiv + e-Fatura), varsa `checkTaxpayer`, `getInvoiceStatus`, `getInvoicePdfUrl`, `cancelInvoice` ve `getRemainingCredits` metotlarını `InvoicingPort` sözleşmesine uygun implemente et; desteklenmeyen metotlarda `portUnsupported(...)` dön.
4. `types.ts`, `mapper.ts`, `client.ts`, `connection.adapter.ts`, `invoicing.adapter.ts`, `index.ts` (`pluginMeta` + `createPlugin(host)`) ve `plugin.test.mjs` dosyalarının tamamını yaz.
5. `createMockPluginHostContext` ve `createScriptedFetch` ile 200, 401, 403, 429 (Retry-After), 500, timeout ve bozuk JSON senaryolarını test et.
6. Terminal aracın varsa `npm run check` ve `npm run check:strict` çalıştırıp tüm kontrolleri %100 geçir. (Eğer yalnızca sohbet ortamındaysan ve terminalin yoksa tüm 7 dosyayı eksiksiz kod blokları veya indirilebilir ZIP olarak üret.)
```

### Uyumsoft (`UYUMSOFT`)
- **Klasör:** `plugins/uyumsoft/` · **Beklenen Doküman:** Uyumsoft e-Fatura / e-Arşiv API dokümanı · **Auth:** Kullanıcı Adı / Şifre / API Token (dokümandaki SOAP/REST yapısına göre)

```text
Bu klasördeki CLAUDE.md anayasasını, contracts/sdk/ ve contracts/ports/invoicing.port.ts sözleşmelerini ve plugins/sample-invoicing/ referans örneğini incele.

Görevin: docs/ altındaki resmi Uyumsoft API dokümanına dayanarak UYUMSOFT (category: 'INVOICING', port: InvoicingPort) entegrasyonunu plugins/uyumsoft/ klasörü altında eksiksiz geliştir.

Zorunlu adımlar:
1. Terminal/komut aracın varsa ve node_modules klasörü yoksa önce `npm install` çalıştırıp bağımlılıkları kur.
2. Sadece docs/ içinde gerçekte yer alan endpoint, header, auth yöntemi ve JSON/XML alan adlarını kullan; dokümanda olmayan hiçbir alanı tahmin etme (belirsiz yer varsa `// TODO_VERIFY: ...` yorumu bırak).
3. `issueInvoice` (e-Arşiv + e-Fatura), varsa `checkTaxpayer`, `getInvoiceStatus`, `getInvoicePdfUrl`, `cancelInvoice` ve `getRemainingCredits` metotlarını `InvoicingPort` sözleşmesine uygun implemente et; desteklenmeyen metotlarda `portUnsupported(...)` dön.
4. `types.ts`, `mapper.ts`, `client.ts`, `connection.adapter.ts`, `invoicing.adapter.ts`, `index.ts` (`pluginMeta` + `createPlugin(host)`) ve `plugin.test.mjs` dosyalarının tamamını yaz.
5. `createMockPluginHostContext` ve `createScriptedFetch` ile 200, 401, 403, 429 (Retry-After), 500, timeout ve bozuk JSON senaryolarını test et.
6. Terminal aracın varsa `npm run check` ve `npm run check:strict` çalıştırıp tüm kontrolleri %100 geçir. (Eğer yalnızca sohbet ortamındaysan ve terminalin yoksa tüm 7 dosyayı eksiksiz kod blokları veya indirilebilir ZIP olarak üret.)
```

### QNB eFinans (eSolutions) (`QNB_EFINANS`)
- **Klasör:** `plugins/qnb-efinans/` · **Beklenen Doküman:** QNB eFinans e-Fatura & e-Arşiv entegrasyon dokümanı · **Auth:** Kullanıcı / Parola / API Anahtarı

```text
Bu klasördeki CLAUDE.md anayasasını, contracts/sdk/ ve contracts/ports/invoicing.port.ts sözleşmelerini ve plugins/sample-invoicing/ referans örneğini incele.

Görevin: docs/ altındaki resmi QNB eFinans (eSolutions) API dokümanına dayanarak QNB_EFINANS (category: 'INVOICING', port: InvoicingPort) entegrasyonunu plugins/qnb-efinans/ klasörü altında eksiksiz geliştir.

Zorunlu adımlar:
1. Terminal/komut aracın varsa ve node_modules klasörü yoksa önce `npm install` çalıştırıp bağımlılıkları kur.
2. Sadece docs/ içinde gerçekte yer alan endpoint, header, auth yöntemi ve JSON/XML alan adlarını kullan; dokümanda olmayan hiçbir alanı tahmin etme (belirsiz yer varsa `// TODO_VERIFY: ...` yorumu bırak).
3. `issueInvoice` (e-Arşiv + e-Fatura), varsa `checkTaxpayer`, `getInvoiceStatus`, `getInvoicePdfUrl`, `cancelInvoice` ve `getRemainingCredits` metotlarını `InvoicingPort` sözleşmesine uygun implemente et; desteklenmeyen metotlarda `portUnsupported(...)` dön.
4. `types.ts`, `mapper.ts`, `client.ts`, `connection.adapter.ts`, `invoicing.adapter.ts`, `index.ts` (`pluginMeta` + `createPlugin(host)`) ve `plugin.test.mjs` dosyalarının tamamını yaz.
5. `createMockPluginHostContext` ve `createScriptedFetch` ile 200, 401, 403, 429 (Retry-After), 500, timeout ve bozuk JSON senaryolarını test et.
6. Terminal aracın varsa `npm run check` ve `npm run check:strict` çalıştırıp tüm kontrolleri %100 geçir. (Eğer yalnızca sohbet ortamındaysan ve terminalin yoksa tüm 7 dosyayı eksiksiz kod blokları veya indirilebilir ZIP olarak üret.)
```

### İzibiz (`IZIBIZ`)
- **Klasör:** `plugins/izibiz/` · **Beklenen Doküman:** İzibiz e-Fatura & e-Arşiv API dokümanı · **Auth:** Oturum / API Key

```text
Bu klasördeki CLAUDE.md anayasasını, contracts/sdk/ ve contracts/ports/invoicing.port.ts sözleşmelerini ve plugins/sample-invoicing/ referans örneğini incele.

Görevin: docs/ altındaki resmi İzibiz API dokümanına dayanarak IZIBIZ (category: 'INVOICING', port: InvoicingPort) entegrasyonunu plugins/izibiz/ klasörü altında eksiksiz geliştir.

Zorunlu adımlar:
1. Terminal/komut aracın varsa ve node_modules klasörü yoksa önce `npm install` çalıştırıp bağımlılıkları kur.
2. Sadece docs/ içinde gerçekte yer alan endpoint, header, auth yöntemi ve JSON/XML alan adlarını kullan; dokümanda olmayan hiçbir alanı tahmin etme (belirsiz yer varsa `// TODO_VERIFY: ...` yorumu bırak).
3. `issueInvoice` (e-Arşiv + e-Fatura), varsa `checkTaxpayer`, `getInvoiceStatus`, `getInvoicePdfUrl`, `cancelInvoice` ve `getRemainingCredits` metotlarını `InvoicingPort` sözleşmesine uygun implemente et; desteklenmeyen metotlarda `portUnsupported(...)` dön.
4. `types.ts`, `mapper.ts`, `client.ts`, `connection.adapter.ts`, `invoicing.adapter.ts`, `index.ts` (`pluginMeta` + `createPlugin(host)`) ve `plugin.test.mjs` dosyalarının tamamını yaz.
5. `createMockPluginHostContext` ve `createScriptedFetch` ile 200, 401, 403, 429 (Retry-After), 500, timeout ve bozuk JSON senaryolarını test et.
6. Terminal aracın varsa `npm run check` ve `npm run check:strict` çalıştırıp tüm kontrolleri %100 geçir. (Eğer yalnızca sohbet ortamındaysan ve terminalin yoksa tüm 7 dosyayı eksiksiz kod blokları veya indirilebilir ZIP olarak üret.)
```

### EDM Bilişim (`EDM_BILISIM`)
- **Klasör:** `plugins/edm-bilisim/` · **Beklenen Doküman:** EDM Bilişim e-Fatura & e-Arşiv dokümanı · **Auth:** Kullanıcı / Şifre / Oturum Token

```text
Bu klasördeki CLAUDE.md anayasasını, contracts/sdk/ ve contracts/ports/invoicing.port.ts sözleşmelerini ve plugins/sample-invoicing/ referans örneğini incele.

Görevin: docs/ altındaki resmi EDM Bilişim API dokümanına dayanarak EDM_BILISIM (category: 'INVOICING', port: InvoicingPort) entegrasyonunu plugins/edm-bilisim/ klasörü altında eksiksiz geliştir.

Zorunlu adımlar:
1. Terminal/komut aracın varsa ve node_modules klasörü yoksa önce `npm install` çalıştırıp bağımlılıkları kur.
2. Sadece docs/ içinde gerçekte yer alan endpoint, header, auth yöntemi ve JSON/XML alan adlarını kullan; dokümanda olmayan hiçbir alanı tahmin etme (belirsiz yer varsa `// TODO_VERIFY: ...` yorumu bırak).
3. `issueInvoice` (e-Arşiv + e-Fatura), varsa `checkTaxpayer`, `getInvoiceStatus`, `getInvoicePdfUrl`, `cancelInvoice` ve `getRemainingCredits` metotlarını `InvoicingPort` sözleşmesine uygun implemente et; desteklenmeyen metotlarda `portUnsupported(...)` dön.
4. `types.ts`, `mapper.ts`, `client.ts`, `connection.adapter.ts`, `invoicing.adapter.ts`, `index.ts` (`pluginMeta` + `createPlugin(host)`) ve `plugin.test.mjs` dosyalarının tamamını yaz.
5. `createMockPluginHostContext` ve `createScriptedFetch` ile 200, 401, 403, 429 (Retry-After), 500, timeout ve bozuk JSON senaryolarını test et.
6. Terminal aracın varsa `npm run check` ve `npm run check:strict` çalıştırıp tüm kontrolleri %100 geçir. (Eğer yalnızca sohbet ortamındaysan ve terminalin yoksa tüm 7 dosyayı eksiksiz kod blokları veya indirilebilir ZIP olarak üret.)
```

### Logo İşbaşı (`LOGO_ISBASI`)
- **Klasör:** `plugins/logo-isbasi/` · **Beklenen Doküman:** Logo İşbaşı API dokümanı · **Auth:** API Key / OAuth2 (dokümana göre)

```text
Bu klasördeki CLAUDE.md anayasasını, contracts/sdk/ ve contracts/ports/invoicing.port.ts sözleşmelerini ve plugins/sample-invoicing/ referans örneğini incele.

Görevin: docs/ altındaki resmi Logo İşbaşı API dokümanına dayanarak LOGO_ISBASI (category: 'INVOICING', port: InvoicingPort) entegrasyonunu plugins/logo-isbasi/ klasörü altında eksiksiz geliştir.

Zorunlu adımlar:
1. Terminal/komut aracın varsa ve node_modules klasörü yoksa önce `npm install` çalıştırıp bağımlılıkları kur.
2. Sadece docs/ içinde gerçekte yer alan endpoint, header, auth yöntemi ve JSON/XML alan adlarını kullan; dokümanda olmayan hiçbir alanı tahmin etme (belirsiz yer varsa `// TODO_VERIFY: ...` yorumu bırak).
3. `issueInvoice` (e-Arşiv + e-Fatura), varsa `checkTaxpayer`, `getInvoiceStatus`, `getInvoicePdfUrl`, `cancelInvoice` ve `getRemainingCredits` metotlarını `InvoicingPort` sözleşmesine uygun implemente et; desteklenmeyen metotlarda `portUnsupported(...)` dön.
4. `types.ts`, `mapper.ts`, `client.ts`, `connection.adapter.ts`, `invoicing.adapter.ts`, `index.ts` (`pluginMeta` + `createPlugin(host)`) ve `plugin.test.mjs` dosyalarının tamamını yaz.
5. `createMockPluginHostContext` ve `createScriptedFetch` ile 200, 401, 403, 429 (Retry-After), 500, timeout ve bozuk JSON senaryolarını test et.
6. Terminal aracın varsa `npm run check` ve `npm run check:strict` çalıştırıp tüm kontrolleri %100 geçir. (Eğer yalnızca sohbet ortamındaysan ve terminalin yoksa tüm 7 dosyayı eksiksiz kod blokları veya indirilebilir ZIP olarak üret.)
```

### KolayBi (`KOLAYBI`)
- **Klasör:** `plugins/kolaybi/` · **Beklenen Doküman:** KolayBi Ofis API dokümanı · **Auth:** API Key / Bearer Token (dokümana göre)

```text
Bu klasördeki CLAUDE.md anayasasını, contracts/sdk/ ve contracts/ports/invoicing.port.ts sözleşmelerini ve plugins/sample-invoicing/ referans örneğini incele.

Görevin: docs/ altındaki resmi KolayBi API dokümanına dayanarak KOLAYBI (category: 'INVOICING', port: InvoicingPort) entegrasyonunu plugins/kolaybi/ klasörü altında eksiksiz geliştir.

Zorunlu adımlar:
1. Terminal/komut aracın varsa ve node_modules klasörü yoksa önce `npm install` çalıştırıp bağımlılıkları kur.
2. Sadece docs/ içinde gerçekte yer alan endpoint, header, auth yöntemi ve JSON/XML alan adlarını kullan; dokümanda olmayan hiçbir alanı tahmin etme (belirsiz yer varsa `// TODO_VERIFY: ...` yorumu bırak).
3. `issueInvoice` (e-Arşiv + e-Fatura), varsa `checkTaxpayer`, `getInvoiceStatus`, `getInvoicePdfUrl`, `cancelInvoice` ve `getRemainingCredits` metotlarını `InvoicingPort` sözleşmesine uygun implemente et; desteklenmeyen metotlarda `portUnsupported(...)` dön.
4. `types.ts`, `mapper.ts`, `client.ts`, `connection.adapter.ts`, `invoicing.adapter.ts`, `index.ts` (`pluginMeta` + `createPlugin(host)`) ve `plugin.test.mjs` dosyalarının tamamını yaz.
5. `createMockPluginHostContext` ve `createScriptedFetch` ile 200, 401, 403, 429 (Retry-After), 500, timeout ve bozuk JSON senaryolarını test et.
6. Terminal aracın varsa `npm run check` ve `npm run check:strict` çalıştırıp tüm kontrolleri %100 geçir. (Eğer yalnızca sohbet ortamındaysan ve terminalin yoksa tüm 7 dosyayı eksiksiz kod blokları veya indirilebilir ZIP olarak üret.)
```

---

## 5. e-Ticaret Siteleri (`ECOMMERCE` — `EcommerceStorePort`)

### Zaten Sistemde Hazır Olan (TEKRAR YAZMA)
- **`IKAS` (ikas):** Çekirdekte aktif ✅

### İhtiyaç Duyulan e-Ticaret Siteleri
Her e-Ticaret eklentisi yalnızca 3 metotluk saf **`EcommerceStorePort`** (`listProducts`, `listOrders`, `updateVariantStocks`) arayüzünü uygular; veritabanı, `MarketplaceOrder` kaydı, barkod/SKU eşlemesi ve Merkezi Stok Fan-Out çekirdek tarafından otomatik yapılır. Örnek referans: `plugins/sample-ecommerce/`.

| Platform | `pluginMeta.code` | Hedef Klasör | Auth / Host Notu | Öncelik |
| :--- | :--- | :--- | :--- | :---: |
| **WooCommerce** | `WOOCOMMERCE` | `plugins/woocommerce/` | REST API v3 (`storeUrl` + `consumerKey` + `consumerSecret`), `allowUserStoreDomain: true` + `assertSafeHttpsStoreUrl` | Öncelik 1 |
| **Shopify** | `SHOPIFY` | `plugins/shopify/` | Admin GraphQL API (`shopDomain` + `adminAccessToken`), `allowUserStoreDomain: true` + `*.myshopify.com` doğrulaması | Öncelik 1 |
| **Wix eCommerce** | `WIX` | `plugins/wix/` | Wix Stores & eCommerce REST API (`siteId` + `apiKey`), `allowedHosts: ['www.wixapis.com']` | Öncelik 1 |
| **Ticimax** | `TICIMAX` | `plugins/ticimax/` | Resmi Ticimax Web Service / REST (`storeUrl` / `uyeKodu`), `allowUserStoreDomain: true` | Öncelik 2 |
| **T-Soft** | `TSOFT` | `plugins/tsoft/` | T-Soft REST API (`storeUrl` + `token` / login), `allowUserStoreDomain: true` | Öncelik 2 |
| **IdeaSoft** | `IDEASOFT` | `plugins/ideasoft/` | IdeaSoft OAuth2 / REST API (`storeUrl` + OAuth2), `allowUserStoreDomain: true` | Öncelik 2 |

### e-Ticaret Siteleri İçin Hazır Kullanım Promptları

#### WooCommerce (`WOOCOMMERCE`)
```text
Bu klasördeki CLAUDE.md anayasasını, contracts/sdk/ ile contracts/ports/ecommerce.port.ts sözleşmelerini ve plugins/sample-ecommerce/ referans örneğini incele.

Görevin: docs/ altındaki resmi WooCommerce REST API v3 dokümanına dayanarak WOOCOMMERCE (category: 'ECOMMERCE', port: EcommerceStorePort) entegrasyonunu plugins/woocommerce/ klasörü altında eksiksiz geliştir.

Zorunlu adımlar:
1. Terminal/komut aracın varsa ve node_modules klasörü yoksa önce `npm install` çalıştırıp bağımlılıkları kur.
2. Satıcı mağaza adresini (`storeUrl`) mutlaka `assertSafeHttpsStoreUrl` ile doğrula (SSRF koruması; `allowUserStoreDomain: true` ayarla).
3. Sadece docs/ içinde gerçekte yer alan WooCommerce v3 endpoint ve alan adlarını kullan; belirsiz yerlere `// TODO_VERIFY: ...` yaz.
4. `testConnection` (`GET /wp-json/wc/v3/system_status` veya dokümandaki doğrulama ucu), `listProducts` (basit + varyasyonlu ürünler), `listOrders` (sayfalı + `after` ISO tarih filtresi) ve `updateVariantStocks` (batch stock update) metotlarını `EcommerceStorePort` sözleşmesine uygun yaz.
5. `createMockPluginHostContext` ve `createScriptedFetch` ile 200, 401, 403, 429, 500, timeout, bozuk JSON ve güvensiz http:// / localhost storeUrl reddi senaryolarını test et.
6. Terminal aracın varsa `npm run check` ve `npm run check:strict` çalıştırıp %100 geçir. (Sohbet ortamındaysan 7 dosyayı eksiksiz kod veya indirilebilir ZIP olarak üret.)
```

#### Shopify (`SHOPIFY`)
```text
Bu klasördeki CLAUDE.md anayasasını, contracts/sdk/ ile contracts/ports/ecommerce.port.ts sözleşmelerini ve plugins/sample-ecommerce/ referans örneğini incele.

Görevin: docs/ altındaki resmi Shopify Admin GraphQL API dokümanına dayanarak SHOPIFY (category: 'ECOMMERCE', port: EcommerceStorePort) entegrasyonunu plugins/shopify/ klasörü altında eksiksiz geliştir.

Zorunlu adımlar:
1. Terminal/komut aracın varsa ve node_modules klasörü yoksa önce `npm install` çalıştırıp bağımlılıkları kur.
2. `shopDomain` alanını normalize edip `assertSafeHttpsStoreUrl` ve `.myshopify.com` kuralıyla doğrula (`allowUserStoreDomain: true`).
3. Sadece docs/ içinde yer alan Shopify Admin GraphQL sorgu ve mutasyonlarını kullan; belirsiz alanlara `// TODO_VERIFY: ...` bırak.
4. `testConnection`, `listProducts` (`inventoryItemId` ve `locationId` bilgilerini `metadata` içinde döndür), `listOrders` (sayfalı cursor + tarih filtresi) ve `updateVariantStocks` (`inventorySetQuantities`) metotlarını `EcommerceStorePort` sözleşmesine uygun implemente et.
5. `createMockPluginHostContext` ve `createScriptedFetch` ile 200, 401, 403, 429 (Retry-After), 500, timeout, bozuk JSON ve güvensiz shopDomain reddi testlerini yaz.
6. Terminal aracın varsa `npm run check` ve `npm run check:strict` çalıştırıp %100 geçir. (Sohbet ortamındaysan 7 dosyayı eksiksiz kod veya indirilebilir ZIP olarak üret.)
```

#### Wix eCommerce (`WIX`)
```text
Bu klasördeki CLAUDE.md anayasasını, contracts/sdk/ ile contracts/ports/ecommerce.port.ts sözleşmelerini ve plugins/sample-ecommerce/ referans örneğini incele.

Görevin: docs/ altındaki resmi Wix Stores / eCommerce REST API dokümanına dayanarak WIX (category: 'ECOMMERCE', port: EcommerceStorePort) entegrasyonunu plugins/wix/ klasörü altında eksiksiz geliştir.

Zorunlu adımlar:
1. Terminal/komut aracın varsa ve node_modules klasörü yoksa önce `npm install` çalıştırıp bağımlılıkları kur.
2. `allowedHosts: ['www.wixapis.com']` tanımla; gerekli `wix-site-id` header'ını ve kimlik bilgilerini `host.getConnection` üzerinden al.
3. Sadece docs/ içinde gerçekte yer alan Wix endpoint ve alan adlarını kullan; belirsiz yerlere `// TODO_VERIFY: ...` yorumu ekle.
4. `testConnection`, `listProducts` (ürün/varyant + envanter), `listOrders` (sayfalı arama + tarih filtresi) ve `updateVariantStocks` metotlarını `EcommerceStorePort` sözleşmesine uygun implemente et.
5. `createMockPluginHostContext` ve `createScriptedFetch` ile 200, 401, 403, 429, 500, timeout ve bozuk JSON senaryolarını test et.
6. Terminal aracın varsa `npm run check` ve `npm run check:strict` çalıştırıp %100 geçir. (Sohbet ortamındaysan 7 dosyayı eksiksiz kod veya indirilebilir ZIP olarak üret.)
```

#### Ticimax / T-Soft / IdeaSoft (`TICIMAX` | `TSOFT` | `IDEASOFT`)
```text
Bu klasördeki CLAUDE.md anayasasını, contracts/sdk/ ile contracts/ports/ecommerce.port.ts sözleşmelerini ve plugins/sample-ecommerce/ referans örneğini incele.

Görevin: docs/ altındaki resmi <TICIMAX | TSOFT | IDEASOFT> API dokümanına dayanarak plugins/<ticimax | tsoft | ideasoft>/ klasörü altında `EcommerceStorePort` eklentisini eksiksiz geliştir.

Zorunlu adımlar:
1. Terminal/komut aracın varsa ve node_modules klasörü yoksa önce `npm install` çalıştır.
2. Mağaza URL'sini `assertSafeHttpsStoreUrl` ile doğrula; sadece docs/ içindeki resmi endpointleri kullan, eksik yerlere `// TODO_VERIFY: ...` yaz.
3. `testConnection`, `listProducts`, `listOrders` ve `updateVariantStocks` metotlarını `EcommerceStorePort` sözleşmesine uygun yaz (OAuth2 gerekiyorsa `oauth.adapter.ts` ekle).
4. `200`, `401`, `403`, `429`, `500`, timeout ve bozuk JSON testlerini `plugin.test.mjs` içinde yaz.
5. Terminal aracın varsa `npm run check` ve `npm run check:strict` çalıştırıp %100 geçir.
```
