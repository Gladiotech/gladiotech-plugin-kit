# Resmi API Kaynağı Seçme & Hazırlama Rehberi (SDK v1.0.0)

`docs/` klasörüne koyacağın veya sohbete yükleyeceğin API dokümanı ne kadar resmi ve makine-okunur olursa, yapay zekânın üreteceği eklenti o kadar hatasız olur. **Tahmin veya eski blog yazısı yasaktır.**

---

## 1. Kaynak Öncelik Piramidi

| Öncelik | Kaynak Türü | Örnekler | Neden? |
| :---: | :--- | :--- | :--- |
| **1 (Altın Kaynak)** | **Makine Okunur Resmi Şema** | `openapi.json`, `swagger.json`, `swagger.yaml`, Resmi GraphQL Schema / Introspection, Resmi SOAP `WSDL` / `XSD` | Tüm endpoint, HTTP metodu, zorunlu alan ve enum'ları %100 kesin verir. |
| **2 (Çok Güvenilir)** | **Resmi Koleksiyon & Portal** | Resmi Postman Collection (`.postman_collection.json`), Firmanın resmi Developer Portal dokümantasyonu (Markdown / PDF) | Canlı istek/cevap örnekleri ve header kurallarını içerir. |
| **3 (Destekleyici)** | **Resmi SDK & Sürüm Notları** | Firmanın kendi resmi GitHub organizasyonundaki SDK / örnek kodlar, Resmi Changelog | Auth imzalama veya edge-case davranışlarını doğrulamak için kullanılır. |

### Kesin Yasak Kaynaklar (KULLANMA)
- Yapay zekânın kendi hafızası (dokümansız tahmin)
- Tarihsiz Medium / kişisel blog / StackOverflow / forum yazıları
- Resmi olmayan 3. parti GitHub wrapper kütüphaneleri
- Eski / kullanımdan kalkmış API sürümleri (ör. Shopify REST yerine güncel **Admin GraphQL**; WooCommerce v1/v2 yerine **REST v3**)

---

## 2. Büyük OpenAPI / WSDL Dosyaları İçin Kural

Bazı firmaların `openapi.json` veya `WSDL` dosyaları **20.000–50.000+ satır** olabilir. Ham dosyanın tamamını tek seferde sohbete yapıştırmak yerine:
1. Yalnızca ihtiyacımız olan uçları ve veri modellerini filtrele:
   - **e-Fatura (`InvoicingPort`):** Auth/Token, Mükellef Sorgu (`checkTaxpayer`), Fatura Kesme (`issueInvoice`), Durum/PDF Alma (`getInvoiceStatus`, `getInvoicePdfUrl`), İptal (`cancelInvoice`), Kontör (`getRemainingCredits`).
   - **e-Ticaret (`EcommerceStorePort`):** Mağaza Doğrulama (`testConnection`), Ürün/Varyant/Stok Listeleme (`listProducts`), Sipariş Listeleme (`listOrders`), Stok Güncelleme (`updateVariantStocks`).
2. Filtrelenmiş özeti veya ilgili Markdown dosyalarını `docs/<saglayici>/` altına koy.

---

## 3. Zorunlu Kaynak Künyesi (`pluginMeta.docsSources`)

Her eklenti `index.ts` içindeki `pluginMeta.docsSources` alanında hangi resmi kaynaktan ve hangi tarihte/sürümde üretildiğini **şemasız** olarak yazmalıdır (host whitelist güvenliği için `https://` ön eki yazma):

```ts
docsSources: [
  'docs/nilvera-openapi.json | Nilvera Resmi OpenAPI v1 (2026)',
  'developer.woocommerce.com/docs/apis/rest-api (REST v3, 2026)',
],
```
