# Hazır Kullanım Promptları (Gladiotech Plugin Kit v1.0.0)

Hangi firmaları yazmamız gerektiğini ve her firma için özelleştirilmiş hazır promptları görmek için önce **[HEDEF_ENTEGRASYONLAR.md](./HEDEF_ENTEGRASYONLAR.md)** dosyasına bak.

Aşağıdaki genel şablon promptları olduğu gibi kopyalayıp Claude veya ChatGPT uygulamasına yapıştırabilirsin. Hiç terminal açmana gerek yoktur; uygulama üzerinden kullanacaksan senaryona uygun bölümü seç.

---

## Senaryo 1 — Claude Desktop / Claude Code (Klasör Açarak Kullanım — Önerilen)

1. Bu ZIP dosyasını bir klasöre çıkar (`gladiotech-plugin-kit/`).
2. Claude uygulamasında bu klasörü seçip aç (API dokümanını da `docs/` klasörüne koyduysan tamamdır).
3. Aşağıdaki promptu olduğu gibi yapıştır ve gönder:

```text
Bu klasördeki CLAUDE.md anayasasını, contracts/ altındaki Tek Priz SDK sözleşmelerini ve plugins/sample-invoicing/ referans örneğini incele.

Görevin: docs/ altındaki resmi API dokümanına dayanarak <SAGLAYICI_KODU> (<INVOICING | ECOMMERCE | SHIPPING | MESSAGING>) entegrasyonunu plugins/<saglayici-klasor-adi>/ klasörü altında eksiksiz geliştir.

Zorunlu adımlar:
1. Klasörde node_modules yoksa önce `npm install` komutunu kendin çalıştırıp bağımlılıkları kur.
2. Sadece docs/ içinde gerçekte yer alan endpoint, header ve alan adlarını kullan; dokümanda olmayan hiçbir alanı tahmin etme (eksik veya belirsiz bilgi varsa `// TODO_VERIFY: ...` yorumu bırak).
3. Tüm dosyaları (`types.ts`, `mapper.ts`, `client.ts`, `connection.adapter.ts`, ilgili domain adapter, `index.ts`, `plugin.test.mjs`) CLAUDE.md kurallarına uygun yaz.
4. En az 200, 401, 403, 429 (Retry-After), 500, timeout ve bozuk JSON senaryolarını `createMockPluginHostContext` ve `createScriptedFetch` ile test et.
5. Geliştirme bitince `npm run check` ve `npm run check:strict` çalıştır; tüm kontroller %100 yeşil geçmeden işi bitmiş sayma.
6. Sonuçta bana teslim etmem gereken `plugins/<saglayici-klasor-adi>/` klasör yolunu ve varsa TODO_VERIFY notlarını özetle.
```

---

## Senaryo 2 — Claude.ai / ChatGPT Sohbet Uygulaması (Terminal Olmadan, Dosya Yükleyerek)

1. Sohbete şu dosyaları yükle:
   - `gladiotech-plugin-kit-v1.0.0.zip` (veya içindeki `CLAUDE.md`, `contracts/`, `plugins/sample-invoicing/` dosyaları)
   - Sağlayıcının resmi API dokümanı (Markdown / PDF / metin)
2. Aşağıdaki promptu yapıştır:

```text
Yüklediğim Gladiotech Plugin Kit içindeki CLAUDE.md kurallarına, contracts/ sözleşmelerine ve plugins/sample-invoicing/ referans örneğine birebir uyarak ekteki API dokümanına göre <SAGLAYICI_KODU> (<INVOICING | ECOMMERCE | SHIPPING | MESSAGING>) eklentisini geliştir.

Kurallar:
- Yalnızca `@gladiotech/plugin-sdk` ve eklenti içi göreceli dosyaları import et (`fs`, `process.env`, `eval`, `http://`, `next/*`, `react`, `prisma` kesin yasak).
- Dokümanda geçmeyen hiçbir endpoint veya alan adını uydurma; belirsiz yerlere `// TODO_VERIFY: ...` yaz.
- Tüm dış API URL'lerinin hostname'lerini `pluginMeta.allowedHosts` içinde beyan et.
- `plugins/<saglayici-klasor-adi>/` klasörü için şu dosyaların tamamını eksiksiz üret (mümkünse indirilebilir ZIP olarak, değilse dosya adı başlıklarıyla tam kod olarak ver):
  1. `types.ts`
  2. `mapper.ts`
  3. `client.ts`
  4. `connection.adapter.ts`
  5. İlgili domain adapter (ör. `invoicing.adapter.ts` / `shipping.adapter.ts` / `messaging.adapter.ts` ve gerekiyorsa `oauth.adapter.ts`)
  6. `index.ts` (`pluginMeta` + `createPlugin(host)`)
  7. `plugin.test.mjs` (200, 401, 403, 429 Retry-After, 500, timeout, bozuk JSON testleri)
```
