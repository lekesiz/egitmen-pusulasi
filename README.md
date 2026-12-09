# Eğitmen Pusulası

Qualiopi süreç referansını, eğitmen yetiştirmeyi ve eğitim içeriğinin kalitesini aynı çalışma yolunda birleştiren Türkçe web rehberi.

**Canlı site:** [Eğitmen Pusulası](https://egitmen.mikail.net/)

**Bütünleşik eğitim yolu:** [Atölyeler, yeterlikler ve araçlar](https://egitmen.mikail.net/#/butunlesik)

**Railway adresi:** [Eğitmen Pusulası — Railway](https://egitmen-pusulasi-web-production.up.railway.app/)

**Önceki Sites yayını:** [Eğitmen Pusulası — Sites](https://egitmen-pusulasi.netz-informa-2781.chatgpt.site/)

## İçerik

- 26 A–Z kalite etabı ve sekiz insan inceleme noktası.
- Sekiz eğitmen gelişim ünitesi ve 16 öğretim yöntemi.
- 27 genel kalite formu ve 20 ek pedagojik araç/karar kaydı.
- Sekiz eğitmen yetkinliği ve 24 gözlenebilir gösterge.
- 35 net saatlik, 10 atölyeli eğitmen yetiştirme yolu ve 10 kurgusal vaka.
- Adım adım uygulama planı, kaynak eşleştirmesi, Word/PDF el kitabı ve indirilebilir genel çalışma paketi.

Site ve genel el kitabı sürümü **1.2.0**; bütünleşik eğitmen çerçevesi **1.1.0**. Kurulu becerinin **1.5.0** sürümü bu içeriğe eşlenmiştir; tam beceri paketi ve eğitmene özel SAHA anahtarları bu depoda bulunmaz. Önceki sürümlerin indirmeleri tarihli başvuru olarak korunur.

## Railway yayını

`Staticfile`, yalnız `dist/` klasörünü sunar. `railpack.json` statik dosya sağlayıcısını seçer; Railpack sunucuyu hazırlar. Uygulama `#/...` adresleriyle gezindiğinden sunucuda sayfa yönlendirme yedeği gerekmez; var olmayan bir indirme gerçek 404 yanıtı verir.

Railway hizmeti `lekesiz/egitmen-pusulasi` deposunun `main` dalına bağlanır. Katılımcı veri tabanı veya gizli ortam değişkeni gerekmez. `.openai/hosting.json`, önceki Sites yayınının kimliğidir ve Railway tarafından kullanılmaz.

Özel alan adı `egitmen.mikail.net`, aynı hizmetin 8080 portuna bağlıdır. IONOS DNS üzerinde `egitmen` CNAME kaydı Railway'in verdiği `pc7con3h.up.railway.app` hedefine yönelir; `_railway-verify.egitmen` TXT kaydı sahiplik doğrulamasını sağlar. HTTPS sertifikasını Railway yönetir. Alt alan değişikliği sitenin içeriğini veya belge sürümlerini değiştirmez.

9 Aralık 2026 canlı yayın kontrolünde 121 uygulama sayfası masaüstü ve 390 piksel mobil görünümde açıldı; sayfa düzeyinde yatay taşma görülmedi. 47 HTML formunun her birinde örnek bir alanın düzenlenmesi ve yenilemede kaydedilmemiş değişikliğin temizlenmesi doğrulandı. Formlarda toplam 401 yazılabilir alan vardır. 87 yayın dosyasının tamamı depo kopyalarıyla birebir eşleşti; 1.018 yerel bağlantı, altı ZIP ve PDF kısmi okuması kontrol edildi. PDF, Word, genel paket, iki form paketi, çevrimdışı el kitabı ve program HTML/JSON indirmeleri tarayıcıdan denendi. Bu teknik kontrol, tam erişilebilirlik veya resmî eğitim uygunluğu belgelendirmesi değildir.

## Yerelde çalıştırma

Proje statik HTML, CSS ve JavaScript modülleri kullanır; paket kurulumu veya derleme gerektirmez. Python 3 ile depo kökünden çalıştırın:

```sh
python3 -m http.server 4183 --bind 127.0.0.1 --directory dist
```

Ardından `http://127.0.0.1:4183/` adresini açın. Modüller ve içerik yüklemesi için HTTP üzerinden sunulmalıdır.

## Kontroller

Node.js ile site ve içerik testleri:

```sh
node --test tests.mjs tests-integrated.mjs
```

İndirilebilir genel el kitabını, form HTML dosyalarını ve ZIP paketini yenilemek için:

```sh
node scripts/export-resources.mjs
python3 scripts/package-forms.py
python3 scripts/validate-distribution.py
```

`validate-distribution.py`, dosya bütünlüğünü kontrol eder ve `dist/release.json` kaydını yeniler. Bütünleşik Word/PDF ve genel çalışma ZIP'i incelenmiş yayımdan alınan varlıklardır; bu komutlar onları yeniden üretmez. İçerik değiştiğinde ilgili çıktılar ve sayfa kontrolleri birlikte güncellenmelidir.

## Dosya düzeni

| Konum | İşlev |
| --- | --- |
| `dist/content.json` | Site ve çevrimdışı genel el kitabının kanonik içeriği; `integrated` alanı bütünleşik modeldir. |
| `dist/app.mjs` | Gezinme, arama ve program çalışma alanı. |
| `dist/core.mjs`, `dist/workbook.mjs` | Süre dağıtımı, program aktarımı ve yerel kayıt koruması. |
| `dist/integrated.mjs` | Atölyeler, yeterlik göstergeleri, BT araçları ve bütünleşik sayfalar. |
| `dist/exports.mjs` | Genel el kitabı, program ve form çıktıları. |
| `dist/downloads/` | Genel rehberler ve 27 form. |
| `dist/downloads/butunlesik/` | Bütünleşik el kitabı, 20 araç ve genel çalışma paketi. |
| `.openai/hosting.json` | Önceki Sites projesinin yayın kimliği ve statik çıktı dizini. |
| `Staticfile`, `railpack.json` | Railway'de yalnız `dist/` klasörünü sunan yayın yapılandırması. |

## Veri ve kullanım sınırı

Program taslakları ve okuma/hazırlık işaretleri tarayıcının yerel depolamasında tutulur. Site katılımcı veri tabanı veya otomatik onay/sertifika hizmeti çalıştırmaz. İndirilen boş HTML formlarında düzenlemeler dosyaya otomatik kaydolmaz; tamamlanan nüsha Yazdır / PDF olarak kaydet ile kurumun onaylı kayıt düzenine alınır.

Qualiopi Türkiye'de resmî eğitim izni veya mesleki yetki oluşturmaz. Programın süre, değerlendirme, destek ve belge kuralları gerçek kurum ve program için ayrıca kararlaştırılır; örnekler gerçekleşmiş eğitim veya kişi başarısı değildir.
