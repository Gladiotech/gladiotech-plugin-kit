# Gladiotech Tek Priz — Eklenti Geliştirme Kiti (v1.0.0)

Bu kit ile ana Gladiotech kod tabanına veya veritabanına ihtiyaç duymadan yeni bir Tek Priz eklentisi geliştirebilir ve test edebilirsin.

## Nasıl Kullanılır? (Terminal Açmadan Uygulama Üzerinden)

1. ZIP dosyasını bir klasöre çıkar (`gladiotech-plugin-kit/`).
2. **[HEDEF_ENTEGRASYONLAR.md](./HEDEF_ENTEGRASYONLAR.md)** dosyasını aç: şu an sistemde eksik olan e-Fatura firmalarını ve **her firma için hazır promptu** orada bulacaksın.
3. Seçtiğin firmanın resmi API dokümanını `docs/` klasörüne koy (zaten geldiyse hazırdır).
4. İlgili firmanın promptunu (veya genel şablon için **[ORNEK_PROMPT.md](./ORNEK_PROMPT.md)** dosyasını) kopyalayıp Claude / ChatGPT uygulamasına yapıştır:
   - **Claude Desktop / Claude Code** kullanıyorsan klasörü açıp promptu yapıştırman yeterli — `npm install` kurulumunu ve `npm run check` testlerini Claude senin yerine otomatik çalıştırır.
   - **Tarayıcıdan Claude.ai / ChatGPT** kullanıyorsan ZIP'i ve API dokümanını sohbete yükleyip promptu yapıştır; çıkan dosyaları ilet.

## Manuel Doğrulama Komutları (İsteğe Bağlı)

Kendin çalıştırmak istersen tek seferde kurulum + kontrol:

```bash
npm install
npm run check
npm run check:strict
```

Her şey yeşil geçtikten sonra **sadece `plugins/<saglayici-adi>/` klasörünü** zip'leyip paylaşman yeterli!
