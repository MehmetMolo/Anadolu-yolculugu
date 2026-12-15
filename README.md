# Anadolu Yolculuğu — 1968 Seyahatnamesi

**Anadolu Yolculuğu**, üniversite düzeyinde **Nesne Yönelimli Programlama (OOP)** ilkeleri temel alınarak geliştirilmiş; Java 17, Spring Boot 3.4, Spring Data JPA (Hibernate), MySQL ve HTML5 Canvas / Three.js teknolojilerini bir araya getiren katmanlı bir web oyun uygulamasıdır.

Oyuncu, Seyyah Kemal Dede'nin 1968 yılından kalan bordo pasaportunu devralarak Türkiye haritası üzerinde **Anadolu Ekspresi** ile şehirden şehre yolculuk eder; her durağın kültürel dokusuna özgü mini oyunları tamamlayarak pasaportuna mühür vurur ve ceviz hatıra vitrinini Anadolu yadigârlarıyla doldurur.

---

## Kurulum ve Çalıştırma (Sıfır Ayar — Tek Tıkla)

Oyunu çalıştırmak için **`.env` dosyası oluşturmak, MySQL kurmak veya Gemini API anahtarı girmek zorunlu değildir.** Tüm karakter dublajları, görseller ve yerleşik SQL veritabanı desteği projeyle birlikte hazır gelir.

### Seçenek A — Bilgisayarda Tek Tıkla Çalıştırma (Önerilen)

1. Bilgisayarınızda **Java 17+** kurulu olması yeterlidir.
2. Proje klasöründeki **`baslat.bat`** dosyasına çift tıklayın (veya terminalden `.\mvnw.cmd spring-boot:run` çalıştırın).
3. Sunucu ayağa kalktığında varsayılan tarayıcınız otomatik olarak açılır:
   - **Giriş ve Kayıt Ekranı:** `http://localhost:8080`
   - **Oyun Ekranı:** `http://localhost:8080/oyun.html`
   - **Yönetici Paneli:** `http://localhost:8080/admin.html` *(Kullanıcı adı: `admin` · Şifre: `admin123`)*

> **Akıllı Veritabanı Geçişi (MySQL + Gömülü H2):**
> - Bilgisayarınızda MySQL açıksa ve `.env` tanımlıysa uygulama doğrudan **MySQL (`anadolu_yolculugu`)** veritabanını kullanır.
> - MySQL kurulu/açık değilse veya `.env` oluşturulmamışsa uygulama hata vermez; otomatik olarak **yerleşik dosya tabanlı SQL veritabanını (`./veri/anadolu_yolculugu`)** devreye alır ve tüm kayıt/skor/mühür verilerini kalıcı olarak saklar.
> - İsteğe bağlı olarak yerel MySQL bağlamak isterseniz `.env.example` dosyasını `.env` adıyla kopyalayıp `DB_PASSWORD` değerinizi yazabilirsiniz.

### Seçenek B — Bulut Üzerinden Canlı Yayınlama (İndirmeden Oynama)

Projede çok aşamalı [`Dockerfile`](Dockerfile) ve [`render.yaml`](render.yaml) yapılandırması hazırdır. Ücretsiz bir bulut serviste canlı web bağlantısı oluşturmak için:

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/MehmetMolo/Anadolu-yolculugu)

- Yukarıdaki düğmeye tıklayarak (veya **Render / Railway** üzerinde `MehmetMolo/Anadolu-yolculugu` deposunu **Docker Web Service** olarak seçerek) hiçbir ek ortam değişkeni girmeden canlı oyun bağlantısı oluşturabilirsiniz.

---

## Nesne Yönelimli Programlama (OOP) Mimarisi

Proje, spagetti koşul blokları (`if-else` / `switch`) yerine **Soyutlama (Abstraction)**, **Kapsülleme (Encapsulation)**, **Kalıtım (Inheritance)**, **Çok Biçimlilik (Polymorphism)** ve **SOLID** prensipleri üzerine inşa edilmiştir:

- **`Puanlanabilir` (Arayüz / Interface):** Tüm şehir mini oyunlarının uyması gereken puanlama, yıldız hesaplama, ödül üretme ve usta yorumu döndürme sözleşmesini tanımlar.
- **`MiniOyun` (Soyut Sınıf / Abstract Base Class):** `Puanlanabilir` arayüzünü uygular; ortak doğrulama (`sonucGecerliMi`) ve şablon ödül hesaplama (`odulHesapla` — *Template Method Pattern*) mantığını kapsüller.
- **Polimorfik Şehir Sınıfları (`@Override`):** `IstanbulVapurOyunu`, `IznikCiniOyunu`, `KapadokyaBalonOyunu` ve `GaziantepBaklavaOyunu` sınıfları `MiniOyun` soyut sınıfından kalıtım alır; her biri kendi oyun mekaniğine uygun yıldız ve özel bonus formüllerini çok biçimli olarak ezer.
- **`OyunKayitDefteri` (Açık/Kapalı Prensibi — Open/Closed Principle):** Spring Constructor Injection ile tüm `MiniOyun` alt sınıflarını otomatik toplar ve `Map<String, MiniOyun>` yapısında saklar. Yeni bir şehir eklendiğinde `OyunMotoruService` kodunda tek satır değişiklik yapılmadan sistem genişler.
- **Kapsülleme ve Değişmez DTO'lar (`record`):** Varlık sınıfları (`Kullanici`, `Sehir`, `Hatira`, `Skor`) durum alanlarını `private` olarak korur; bakiye değişimleri yalnızca iş kurallı metotlarla (`paraEkle`, `paraHarca`) yapılır. İstemci-sunucu iletişiminde varlıklar doğrudan dışarı açılmaz; `ApiModelleri` altındaki 13 adet değişmez (`immutable`) Java 17 `record` nesnesi kullanılır.
- **İstemci Tarafı OOP Hiyerarşisi:** `TemelMiniOyun` temel sınıfından türeyen şehir oyunları (İstanbul Boğaz Vapuru 3D/2D, İznik Çini Çarkı, Kapadokya Balon Süzülüşü 3D/2D, Gaziantep Baklava Hafıza Sırrı ve Erzurum Palandöken Slalom 3D/2D) ortak oyun döngüsünü ve görsel efektleri kalıtımla paylaşır.

---

## Teslim ve Akademik Dokümantasyon Dosyaları

- **[PROJE_RAPORU.docx](PROJE_RAPORU.docx):** Microsoft Word ile düzenlenebilir resmi akademik proje raporu.
- **[PROJE_RAPORU.html](PROJE_RAPORU.html):** A4 baskı ve PDF çıktısına hazır, vektörel UML ve ER diyagramlı akademik proje raporu.
- **[PROJE_RAPORU.md](PROJE_RAPORU.md):** Proje raporunun Markdown sürümü.
- **[veritabani_semasi.sql](veritabani_semasi.sql):** İlişkisel MySQL veritabanı şema referansı.

---

## Gemini API Anahtarı Hakkında

Oyun **çalışırken Gemini API'sine bağlanmaz**. Kemal Dede ve usta karakterlerinin tüm dublaj sesleri (`src/main/resources/static/ses/dublaj/*.wav`), metinler ve görseller projeyle birlikte hazır gelir; bu nedenle **API anahtarı olmadan oyun eksiksiz çalışır** ve sessiz kalmaz.

Anahtar yalnızca ses dosyalarını yeniden üretmek isterseniz gerekir (`sesleri_uret.ps1`):

1. Anahtarı https://aistudio.google.com/apikey adresinden alın.
2. `.env` dosyasındaki `GEMINI_API_KEY=` satırına yapıştırın **veya** PowerShell'de `$env:GEMINI_API_KEY="anahtarınız"` yazın.
3. `.\sesleri_uret.ps1` komutunu çalıştırın.

> `.env` dosyası `.gitignore` ile Git'e dışlanmıştır; anahtarınızı asla koda yazmayın.

---

## Kaynakça

**Yazılım ve kütüphaneler**
- Java 17 (OpenJDK / Oracle) — https://openjdk.org
- Spring Boot 3.4.1 (Web, Data JPA, Spring Security Crypto/BCrypt) — https://spring.io/projects/spring-boot
- Hibernate ORM — https://hibernate.org/orm/
- MySQL 8 ve MySQL Connector/J — https://dev.mysql.com/doc/
- Apache Maven 3.9.9 — https://maven.apache.org
- Three.js r169 (`static/js/vendor/three`, MIT lisansı) — https://threejs.org
- HTML5 Canvas / Web Audio API (MDN) — https://developer.mozilla.org/docs/Web/API/Canvas_API · https://developer.mozilla.org/docs/Web/API/Web_Audio_API
- Google Fonts (Caveat, Cormorant Garamond ve css'te tanımlı diğer yazı tipleri; SIL OFL) — https://fonts.google.com

**Yapay zekâ ile üretilen ses ve görsel varlıklar**
- Dublaj sesleri (`static/ses/dublaj/`): Gemini TTS modelleri ile üretilmiştir (`sesleri_uret.ps1`, bkz. `SES_VE_DUBLAJ_REHBERI.md`).
- Sahne ve arka plan görselleri (`static/img/`): yapay zekâ görsel üretimi ile hazırlanmıştır.
- Oyun içi efekt ve ambiyans sesleri Web Audio API ile kod içinde sentezlenir.

**Dokümantasyon**
- Gemini API belgeleri — https://ai.google.dev/gemini-api/docs
- Gemini API anahtarı (Google AI Studio) — https://aistudio.google.com/apikey
- Gemini API konuşma üretimi (TTS) — https://ai.google.dev/gemini-api/docs/speech-generation
- Spring Boot referans belgeleri — https://docs.spring.io/spring-boot/index.html
