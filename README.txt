Eğitmen Pusulası — Eğitim Kalite El Kitabı
Sürüm 1.2.0 / 9 Aralık 2026

Amaç: eğitmen gelişimi ve farklı eğitimlerin tasarım, uygulama, değerlendirme,
takip ve iyileştirme sürecini açıklamak. İçerik, yalnız yetişkin mesleki eğitim
örneklerini farklı bağlamlara uyarlayabilecek bir çalışma rehberidir.

Kaynak veri: dist/content.json. Sayfalar, arama, el kitabı ve form çıktıları aynı
veriyi kullanır. SAHA'ya özgü eşik, erişim kodu ve cevap anahtarları içermez.
25 kaynak kaydı ve pedagojik aktarım sınırları içerikte yer alır.
Beceri 1.5.0 ile aynı Eğitmen Pusulası içerik ve form profili kullanılır.
F13 genel profildir; tarihli SAHA M5-5 örneği ayrı kalır. F16 takip tarihi programa göre seçilir.

Build gerektirmeyen statik site. HTTP üzerinden dist klasörünü sunun.
Yerel önizleme: python3 -m http.server 4175 --bind 127.0.0.1 --directory dist
Kontroller: node --test tests.mjs
İndirilebilir HTML dosyalarını yenileme: node scripts/export-resources.mjs
Form ZIP dosyasını yenileme: python3 scripts/package-forms.py

Veri: program taslakları ve hazırlık/okuma işaretleri tarayıcının yerel
depolamasındadır. JSON aktarımı program alanlarını taşır; hazırlık işaretleri
ve gerçek insan onayı taşımaz. Katılımcı veri tabanı, hesap sistemi, gerçek
puanlama, otomatik sertifika, uzaktan YZ veya e-posta servisi yoktur.

Öğretim akışı, hedeflerin ve dört öğretim adımının değiştirilebilir süre
paylarıyla hesaplanır. Mola, lojistik ve tampon öğrenme süresinden ayrıdır.
Hazırlık başlangıca; eğitim sonrası kayıt ve takip bitiş tarihine bağlanır.
Tarihler, yöntemler ve rubrikler programa göre incelenecek önerilerdir.

Site kimliği .openai/hosting.json dosyasındadır. Yayın, Sites kaynak ve
paketleme iş akışıyla yapılır. Kimlik doğrulama bilgilerini dosyaya koymayın.

Okunamayan / desteklenmeyen tarayıcı kaydının üzerine boş taslak yazılmaz.
Eski kaydı değiştirmeden indirme ve ayrı alana kaydetme yolu vardır.
Yeni kaynak kontrolü, indekslenen biçimler, tüm kontrol soruları ve formlara
özgü doldurma adımları 1.1.0 el kitabına da yansıtılır.

Bütünleşik çerçeve 1.1.0: 8 yetkinlik / 24 gösterge, 10 atölye / 35 net saat, 20 BT aracı ve 10 kurgusal vaka. dist/content.json içindeki integrated alanı site, çevrimdışı el kitabı ve beceri eşlemesinin aynı veri kaynağıdır. Kamu varlıkları downloads/butunlesik altındadır; Egitmene_Ozel, nihai anahtarlar, özgün Drive dosyaları ve tam .skill paketi yayımlanmaz.
