# T.C. [............................................................] ÜNİVERSİTESİ
## [............................................................] FAKÜLTESİ
### [............................................................] BÖLÜMÜ

---

## NESNE YÖNELİMLİ PROGRAMLAMA DERSİ PROJE RAPORU

| Proje ve Öğrenci Bilgileri | Doldurulacak Alan |
| :--- | :--- |
| **Proje Adı** | Anadolu Yolculuğu — 1968 Seyahatnamesi (Katmanlı ve Polimorfik Web Oyun Mimarisi) |
| **Dersin Adı ve Kodu** | Nesne Yönelimli Programlama — [........................................] |
| **Öğrencinin Adı ve Soyadı** | [............................................................] |
| **Öğrenci Numarası** | [............................................................] |
| **Bölüm / Sınıf** | [............................................................] |
| **Dersin Öğretim Üyesi / Elemanı** | [............................................................] |
| **Teslim Tarihi** | [.... / .... / 2026] |

---

## İçindekiler

1. [Proje Özeti, Konu Seçimi ve Amaca Uygunluk](#1-proje-özeti-konu-seçimi-ve-amaca-uygunluk)
2. [Proje Hazırlama, Planlama ve Uygulama Süreci](#2-proje-hazırlama-planlama-ve-uygulama-süreci)
3. [Nesne Yönelimli Programlama (OOP) Temel Kavramları ve Projedeki Uygulamaları](#3-nesne-yönelimli-programlama-oop-temel-kavramları-ve-projedeki-uygulamaları)
4. [Sistem Mimarisi, Bilgilerin Bütünleştirilmesi ve Veri Modeli](#4-sistem-mimarisi-bilgilerin-bütünleştirilmesi-ve-veri-modeli)
5. [Doğruluk, Güvenlik ve Kullanılabilirlik Analizi](#5-doğruluk-güvenlik-ve-kullanılabilirlik-analizi)
6. [Özgün Tasarım Kararları, Karşılaşılan Problemler ve Bireysel Kazanımlar](#6-özgün-tasarım-kararları-karşılaşılan-problemler-ve-bireysel-kazanımlar)
7. [Sonuç ve Değerlendirme](#7-sonuç-ve-değerlendirme)
8. [Yararlanılan Kaynaklar (Kaynakça)](#8-yararlanılan-kaynaklar-kaynakça)

---

## 1. Proje Özeti, Konu Seçimi ve Amaca Uygunluk

### 1.1. Projenin Konusu ve Kurgusu
**Anadolu Yolculuğu**, oyuncunun 1968 baharında Seyyah Kemal Dede'nin tavan arasındaki ceviz sandıktan çıkan bordo pasaportunu devralarak Türkiye haritası üzerinde **Anadolu Ekspresi** ile şehirden şehre seyahat ettiği, kültürel miras temalı etkileşimli bir web oyun uygulamasıdır. Oyuncu; İstanbul, İznik, Kapadokya (Nevşehir), Gaziantep ve Erzurum duraklarında her yörenin kendi ustasıyla tanışmakta ve o şehrin kültürel dokusunu yansıtan özgün mini oyunları tamamlayarak pasaportuna mühür vurmaktadır.

### 1.2. Dersin Amacına Uygunluk
Nesne Yönelimli Programlama (OOP) dersinin temel amacı; karmaşık yazılım problemlerini modüler, yeniden kullanılabilir, bakımı kolay ve genişletilebilir nesne modelleriyle çözebilmektir. Çok sayıda farklı kurallı mini oyun barındıran bir seyahat oyunu, OOP kavramlarını doğal ve zorlama olmadan uygulamak için ideal bir problem alanı sunmaktadır:

- Her şehir durağı ortak bir oyun yaşam döngüsünü (süre, can, puan doğrulama, taban harçlık hesabı) paylaşırken; yıldız kazanma ölçütleri, özel ustalık bonusları ve usta değerlendirme yorumları şehirden şehre farklılaşmaktadır.
- Bu yapı sayesinde yordamsal (prosedürel) `if-else` veya `switch-case` blokları yerine **Arayüz (Interface)**, **Soyut Sınıf (Abstract Class)**, **Kalıtım (Inheritance)**, **Çok Biçimlilik (Polymorphism)**, **Kapsülleme (Encapsulation)** ve **Açık/Kapalı Prensibi (Open/Closed Principle)** doğrudan üretim kodunda hayata geçirilmiştir.

---

## 2. Proje Hazırlama, Planlama ve Uygulama Süreci

Proje, yazılım mühendisliği ilkelerine uygun olarak analiz, tasarım, gerçekleme, bütünleştirme, doğrulama ve dokümantasyon olmak üzere altı ardışık iş paketine bölünerek planlanmış ve uygulanmıştır.

| Aşama | İş Paketi Başlığı | Planlanan ve Gerçekleştirilen Faaliyetler | Çıktılar / Teslimatlar |
| :---: | :--- | :--- | :--- |
| **1** | **Gereksinim Analizi ve Konsept Tasarımı** | Oyun kurgusunun, şehir rotalarının, bilet/harçlık ekonomisinin ve kullanıcı rollerinin (`OYUNCU`, `ADMIN`) belirlenmesi. | Gereksinim listesi ve oyun akış taslağı |
| **2** | **Veritabanı ve Varlık (Entity) Modelleme** | İlişkisel MySQL şemasının (`kullanicilar`, `sehirler`, `hatiralar`, `skorlar`) ve JPA varlık sınıflarının tasarlanması. | `veritabani_semasi.sql` ve `model` paketi |
| **3** | **OOP Çekirdek Oyun Motorunun Geliştirilmesi** | `Puanlanabilir` arayüzü, `MiniOyun` soyut sınıfı, polimorfik şehir alt sınıfları ve `OyunKayitDefteri` bileşeninin kodlanması. | `com.anadolu.yolculuk.oyun` paketi |
| **4** | **Servis, Güvenlik ve REST API Katmanı** | `OyunMotoruService`, `BCrypt` şifreleme, şifre sıfırlama, `record` tabanlı DTO'lar ve `OyunApiController` uç noktalarının yazılması. | `service`, `dto`, `controller`, `config` paketleri |
| **5** | **İstemci Oyun Motoru ve Sinematik Arayüz** | Çok açılı sinematik giriş sahnesi, harita/tren geçişleri, `TemelMiniOyun` tabanlı 2D/3D şehir oyunları, mağaza ve ses motorunun geliştirilmesi. | `src/main/resources/static` katmanı |
| **6** | **Test, Hata Giderme ve Akademik Raporlama** | Sunucu doğrulama testleri, uçtan uca oynanış testleri, yönetici paneli kontrolü ve proje raporunun hazırlanması. | Test senaryoları ve proje raporu |

---

## 3. Nesne Yönelimli Programlama (OOP) Temel Kavramları ve Projedeki Uygulamaları

Projede Nesne Yönelimli Programlama paradigmasının dört temel ilkesi ile SOLID tasarım prensipleri hem sunucu (Java 17 / Spring Boot) hem de istemci (ES6 Sınıf Mimarisi) tarafında tutarlı biçimde uygulanmıştır.

### 3.1. Soyutlama (Abstraction): Arayüz ve Soyut Sınıf Tasarımı
Soyutlama, bir nesnenin iç çalışma ayrıntılarını gizleyerek dış dünyaya yalnızca ne iş yaptığını tanımlayan temiz bir sözleşme sunmaktır. Projede iki kademeli soyutlama kullanılmıştır:

1. **`Puanlanabilir` Arayüzü (`interface`):** Bir şehir oyununun puanlanabilmesi için zorunlu olan dört temel davranışı (`getSehirKodu`, `yildizHesapla`, `odulHesapla`, `sonucYorumuUret`) tanımlar.
2. **`MiniOyun` Soyut Sınıfı (`abstract class`):** `Puanlanabilir` arayüzünü uygular (`implements`). Tüm şehir oyunlarında ortak olan `sehirKodu` ve `tabanOdul` niteliklerini tutar; istemciden gelen verinin geçerliliğini denetleyen `sonucGecerliMi(OyunSonucu)` metodunu ve şablon ödül formülünü (`odulHesapla`) tek merkezde toplar.

```java
public interface Puanlanabilir {
    String getSehirKodu();
    int yildizHesapla(OyunSonucu sonuc);
    int odulHesapla(int yildiz, OyunSonucu sonuc);
    String sonucYorumuUret(int yildiz);
}
```

### 3.2. Kalıtım (Inheritance) ve Şablon Metot Deseni (Template Method Pattern)
Kalıtım sayesinde kod tekrarı önlenmiş; ortak davranışlar üst sınıfta tanımlanırken özelleşen davranışlar alt sınıflara aktarılmıştır:

- **Sunucu Tarafında (`extends MiniOyun`):** `IstanbulVapurOyunu`, `IznikCiniOyunu`, `KapadokyaBalonOyunu` ve `GaziantepBaklavaOyunu` sınıfları `MiniOyun` soyut sınıfından türetilmiştir. Alt sınıflar `super(sehirKodu, tabanOdul)` çağrısıyla üst sınıf kurucusunu başlatır. `MiniOyun.odulHesapla(...)` metodu *Template Method* tasarım desenini uygular: oyuncu başarısız olduğunda `15 ₺` teselli harçlığı verir; başarılı olduğunda ise `(yildiz * tabanOdul) + ozelBonusHesapla(sonuc)` formülünü çalıştırarak bonus hesabını alt sınıfın ezdiği `protected` kanca (hook) metoduna devreder.
- **İstemci Tarafında (`extends TemelMiniOyun`):** `TemelOyun.js` dosyasındaki `TemelMiniOyun` temel sınıfı; Retina (`devicePixelRatio`) çözünürlük ölçeklendirmesini, `requestAnimationFrame` oyun döngüsünü, kamera sarsıntısını, uçan puan yazılarını ve olay dinleyici temizliğini (`temizlikFonksiyonlari`) kapsüller. Şehir oyun sınıfları bu sınıftan kalıtım alarak yalnızca `guncelle(dt)` ve `ciz(ctx)` metotlarını özelleştirir.

### 3.3. Çok Biçimlilik (Polymorphism) ve Dinamik Bağlama (`@Override`)
Çok biçimlilik, aynı üst sınıf veya arayüz referansının çalışma zamanında işaret ettiği gerçek nesne türüne göre farklı davranış sergilemesidir. `OyunMotoruService.oyunSonucuIsle(...)` metodu hangi şehrin oynandığını bilmeksizin yalnızca `MiniOyun` üst tipiyle çalışır:

```java
MiniOyun miniOyun = oyunKayitDefteri.oyunBul(sehir.getKod());
int yildiz = miniOyun.yildizHesapla(sonuc);
int kazanilanPara = miniOyun.odulHesapla(yildiz, sonuc);
String yorum = miniOyun.sonucYorumuUret(yildiz);
```

Çalışma zamanında (runtime) Java Sanal Makinesi (JVM) dinamik metot bağlama (*dynamic dispatch*) ile ilgili şehrin `@Override` edilmiş metotlarını çağırır:

| Polimorfik Alt Sınıf | Taban Ödül | 3 Yıldız Ölçütü (`yildizHesapla`) | Özel Bonus Formülü (`ozelBonusHesapla`) |
| :--- | :---: | :--- | :--- |
| **`IstanbulVapurOyunu`** | 45 ₺ | `kalanCan >= 3` ve `toplananAltin >= 6` | `kalanCan * 10 + toplananAltin * 4` |
| **`IznikCiniOyunu`** | 55 ₺ | `dogruTur >= 2`, `kalanCan >= 3` ve `puan >= 420` | `min(55, toplananAltin * 6 + max(0, kalanCan * 10 - hataSayisi * 5))` |
| **`KapadokyaBalonOyunu`** | 55 ₺ | `kalanCan >= 3` ve `toplananAltin >= 10` | `toplananAltin * 5` |
| **`GaziantepBaklavaOyunu`** | 65 ₺ | `dogruTur >= 5` ve `hataSayisi == 0` | `max(0, dogruTur * 12 - hataSayisi * 5)` |

### 3.4. Kapsülleme (Encapsulation), Kurucu Aşırı Yükleme ve Değişmez DTO'lar
- **Veri Gizleme (`private` Alanlar ve İş Kurallı Metotlar):** `Kullanici`, `Sehir`, `Hatira` ve `Skor` varlık sınıflarında tüm durum değişkenleri `private` erişim belirleyicisi ile dış müdahaleye kapatılmıştır. Örneğin `Kullanici` sınıfında oyuncu bakiyesinin negatif değer almasını veya yetersiz bakiyeyle bilet alınmasını engellemek için iş kuralları doğrudan sınıf içine kapsüllenmiştir:
  ```java
  public void paraEkle(int miktar) {
      if (miktar > 0) {
          this.para += miktar;
      }
  }

  public boolean paraHarca(int miktar) {
      if (miktar < 0 || this.para < miktar) {
          return false;
      }
      this.para -= miktar;
      return true;
  }
  ```
- **Kurucu Aşırı Yükleme (Constructor Overloading):** `Kullanici` sınıfında JPA için parametresiz kurucu, dört parametreli kurucu ve zincirleme `this(...)` çağrısı yapan beş parametreli kurucu bir arada tanımlanmıştır.
- **Varlık Yalıtımı ve Değişmez (`Immutable`) `record` DTO'lar:** Veritabanı tablolarını temsil eden `@Entity` sınıfları (`Kullanici.sifreHash` ve `securityAnswer` gibi hassas alanlar içerdiğinden) REST API üzerinden doğrudan dışarıya döndürülmemiştir. Bunun yerine `ApiModelleri` sınıfı (`public final class` ve `private` kurucu ile örneklenemez yardımcı kapsayıcı) içerisinde `KullaniciOzeti`, `SehirDurumu`, `OyunSonucu`, `OdulCevabi` ve `PasaportCevabi` gibi 13 adet değişmez Java 17 `record` veri taşıma nesnesi tanımlanmıştır.

### 3.5. SOLID İlkeleri ve `OyunKayitDefteri` (Open/Closed & Dependency Inversion)
Yazılımda yeni bir özellik eklendiğinde mevcut çalışan sınıfların değiştirilmemesi (**Açık/Kapalı Prensibi — Open/Closed Principle**) kritik önem taşır. `OyunKayitDefteri` sınıfı, Spring IoC konteynerinin *Constructor Injection* yeteneğini kullanarak `MiniOyun` soyut sınıfından türeyen tüm `@Component` nesnelerini `List<MiniOyun>` olarak otomatik teslim alır ve `Map<String, MiniOyun>` sözlüğüne kaydeder:

```java
@Component
public class OyunKayitDefteri {
    private final Map<String, MiniOyun> oyunHaritasi = new HashMap<>();

    public OyunKayitDefteri(List<MiniOyun> tumOyunlar) {
        for (MiniOyun oyun : tumOyunlar) {
            oyunHaritasi.put(oyun.getSehirKodu().toLowerCase(Locale.ROOT), oyun);
        }
    }
}
```

Bu tasarım sayesinde sisteme yeni bir şehir eklendiğinde `OyunMotoruService` veya `OyunApiController` içerisinde hiçbir değişiklik yapılmasına gerek kalmaz; yalnızca `MiniOyun` sınıfından türeyen yeni bir sınıf oluşturmak yeterlidir.

---

## 4. Sistem Mimarisi, Bilgilerin Bütünleştirilmesi ve Veri Modeli

### 4.1. Çok Katmanlı Mimari Yapı
Uygulama, sorumlulukların ayrılığı (**Single Responsibility Principle**) ilkesine uygun olarak beş katmandan oluşmaktadır:

1. **Sunum ve İstemci Oyun Katmanı (`static/`):** HTML5, CSS3, Canvas 2D, Three.js (WebGL) ve Web Audio API tabanlı etkileşimli kullanıcı arayüzü (`index.html`, `oyun.html`, `admin.html`).
2. **Denetleyici Katmanı (`controller/OyunApiController`):** HTTP isteklerini karşılayan, `HttpSession` üzerinden kimlik doğrulaması yapan ve JSON formatında DTO döndüren REST API katmanı.
3. **İş Mantığı ve OOP Oyun Motoru Katmanı (`service/OyunMotoruService` & `oyun/*`):** Yolculuk kuralları, bilet kesimi, memleket bonusu (`+30 ₺`), pasaport mühürleme, şeref kürsüsü sıralaması ve polimorfik puanlama işlemlerini yürüten `@Transactional` servis katmanı.
4. **Veri Erişim Katmanı (`repository/*`):** Spring Data JPA `JpaRepository` arayüzlerinden kalıtım alan soyutlanmış veri erişim bileşenleri (`KullaniciRepository`, `SehirRepository`, `HatiraRepository`, `SkorRepository`).
5. **Kalıcı Veri Katmanı (MySQL):** `utf8mb4_turkish_ci` karakter kümesiyle yapılandırılmış ilişkisel `anadolu_yolculugu` veritabanı.

### 4.2. UML Sınıf Diyagramı

```mermaid
classDiagram
    direction TB

    class Puanlanabilir {
        <<interface>>
        +getSehirKodu() String
        +yildizHesapla(OyunSonucu) int
        +odulHesapla(int, OyunSonucu) int
        +sonucYorumuUret(int) String
    }

    class MiniOyun {
        <<abstract>>
        #String sehirKodu
        #int tabanOdul
        #MiniOyun(String, int)
        +getSehirKodu() String
        +sonucGecerliMi(OyunSonucu) boolean
        +odulHesapla(int, OyunSonucu) int
        #ozelBonusHesapla(OyunSonucu) int
    }

    class IstanbulVapurOyunu {
        +yildizHesapla(OyunSonucu) int
        #ozelBonusHesapla(OyunSonucu) int
        +sonucYorumuUret(int) String
    }

    class IznikCiniOyunu {
        +yildizHesapla(OyunSonucu) int
        #ozelBonusHesapla(OyunSonucu) int
        +sonucYorumuUret(int) String
    }

    class KapadokyaBalonOyunu {
        +yildizHesapla(OyunSonucu) int
        #ozelBonusHesapla(OyunSonucu) int
        +sonucYorumuUret(int) String
    }

    class GaziantepBaklavaOyunu {
        +yildizHesapla(OyunSonucu) int
        #ozelBonusHesapla(OyunSonucu) int
        +sonucYorumuUret(int) String
    }

    class OyunKayitDefteri {
        -Map~String, MiniOyun~ oyunHaritasi
        +OyunKayitDefteri(List~MiniOyun~)
        +oyunBul(String) MiniOyun
    }

    class OyunMotoruService {
        -KullaniciRepository kullaniciRepo
        -SehirRepository sehirRepo
        -HatiraRepository hatiraRepo
        -SkorRepository skorRepo
        -OyunKayitDefteri oyunKayitDefteri
        -PasswordEncoder passwordEncoder
        +kayitOl(KayitIstegi) KullaniciOzeti
        +girisYap(GirisIstegi) KullaniciOzeti
        +yolculukYap(Long, String) KullaniciOzeti
        +oyunSonucuIsle(Long, String, OyunSonucu) OdulCevabi
        +pasaportGetir(Long) PasaportCevabi
        +siralamaGetir() List~SiralamaSatiri~
    }

    class OyunApiController {
        -OyunMotoruService servis
    }

    class Kullanici {
        -Long id
        -String kullaniciAdi
        -String sifreHash
        -String memleket
        -int para
        -Rol rol
        +paraEkle(int) void
        +paraHarca(int) boolean
    }

    class Sehir {
        -Long id
        -String kod
        -String ad
        -int sira
        -int yolUcreti
    }

    class Hatira {
        -Long id
        -Sehir sehir
        -String ad
    }

    class Skor {
        -Long id
        -Kullanici kullanici
        -Sehir sehir
        -int puan
        -int yildiz
    }

    Puanlanabilir <|.. MiniOyun : implements
    MiniOyun <|-- IstanbulVapurOyunu : extends
    MiniOyun <|-- IznikCiniOyunu : extends
    MiniOyun <|-- KapadokyaBalonOyunu : extends
    MiniOyun <|-- GaziantepBaklavaOyunu : extends
    OyunKayitDefteri o-- MiniOyun : registers
    OyunApiController --> OyunMotoruService : uses
    OyunMotoruService --> OyunKayitDefteri : delegates
    OyunMotoruService --> Kullanici : manages
    OyunMotoruService --> Sehir : reads
    OyunMotoruService --> Skor : persists
    Hatira "1" --> "1" Sehir : OneToOne
    Skor "*" --> "1" Kullanici : ManyToOne
    Skor "*" --> "1" Sehir : ManyToOne
```

### 4.3. İlişkisel Veritabanı Şeması (ER Diyagramı)

```mermaid
erDiagram
    KULLANICILAR ||--o{ SKORLAR : "oynar (1:N)"
    SEHIRLER ||--o{ SKORLAR : "kaydedilir (1:N)"
    SEHIRLER ||--|| HATIRALAR : "barindirir (1:1)"

    KULLANICILAR {
        bigint id PK
        varchar kullanici_adi UK
        varchar sifre_hash
        varchar memleket
        varchar security_answer
        int para
        varchar rol
        bit acilis_goruldu
        datetime olusturma_tarihi
    }

    SEHIRLER {
        bigint id PK
        varchar kod UK
        varchar ad
        varchar bolge
        int sira
        int yol_ucreti
        varchar oyun_adi
        varchar oyun_turu
        double harita_x
        double harita_y
        bit aktif
    }

    HATIRALAR {
        bigint id PK
        bigint sehir_id FK
        varchar ad
        varchar ikon_kodu
        varchar aciklama
    }

    SKORLAR {
        bigint id PK
        bigint kullanici_id FK
        bigint sehir_id FK
        int puan
        int yildiz
        int sure_sn
        int kalan_can
        datetime tarih
    }
```

### 4.4. REST API Uç Noktaları Özeti

| HTTP Metodu | Uç Nokta (Endpoint) | Yetki | Açıklama |
| :---: | :--- | :---: | :--- |
| `POST` | `/api/auth/kayit` | Herkese Açık | Yeni gezgin hesabı oluşturur, parolayı BCrypt ile özetler ve oturum başlatır. |
| `POST` | `/api/auth/giris` | Herkese Açık | Kullanıcı adı ve şifre doğrulaması yaparak `HttpSession` oluşturur. |
| `POST` | `/api/auth/sifre-sifirla` | Herkese Açık | Kişiye özel güvenlik cevabını doğrulayarak parolayı günceller. |
| `POST` | `/api/auth/cikis` | Oturumlu | Aktif kullanıcı oturumunu sonlandırır (`invalidate`). |
| `GET` | `/api/ben` | Oturumlu | Aktif oyuncunun bakiye, yıldız ve mühür özetini (`KullaniciOzeti`) döndürür. |
| `POST` | `/api/ben/acilis-goruldu` | Oturumlu | Sinematik Dede giriş sahnesinin izlendiğini veritabanına işler. |
| `GET` | `/api/sehirler` | Oturumlu | Şehirlerin kilit, mühür, en yüksek puan ve hatıra durumlarını listeler. |
| `POST` | `/api/sehirler/{kod}/yolculuk` | Oturumlu | Sıra ve bakiye kontrolü yaparak ilk ziyarette yol ücretini düşer. |
| `POST` | `/api/oyun/{kod}/sonuc` | Oturumlu | Polimorfik `MiniOyun` üzerinden yıldız, ödül ve memleket bonusunu hesaplar. |
| `GET` | `/api/pasaport` | Oturumlu | Oyuncunun pasaport mühür sayfalarını ve kazanılan yadigârları getirir. |
| `GET` | `/api/siralama` | Herkese Açık | En yüksek yıldız ve puana göre ilk 15 gezgini sıralar. |
| `GET / PUT` | `/api/admin/sehirler` | `ADMIN` | Şehir bilgilerini, bilet ücretlerini ve Dede notlarını günceller. |
| `GET` | `/api/admin/istatistik` | `ADMIN` | Toplam oyuncu, oyun sayısı ve şehir bazlı ortalama yıldız istatistiklerini üretir. |

---

## 5. Doğruluk, Güvenlik ve Kullanılabilirlik Analizi

### 5.1. Güvenlik ve Veri Bütünlüğü Önlemleri
1. **Parola Güvenliği (`BCrypt`):** Kullanıcı şifreleri veritabanında kesinlikle açık metin (*plain text*) olarak tutulmaz; `BCryptPasswordEncoder` ile tuzlanarak (*salted hash*) saklanır.
2. **Sunucu Taraflı Sonuç Doğrulama:** İstemciden gönderilen oyun sonuçları doğrudan kabul edilmez; `MiniOyun.sonucGecerliMi(...)` metodu negatif puan, geçersiz süre (`1–600 sn` dışı) veya geçersiz can (`0–5` dışı) değerlerini `HTTP 400 BAD_REQUEST` ile reddeder.
3. **Atomik Veritabanı İşlemleri (`@Transactional`):** Yolculuk bileti kesimi ve oyun sonu ödül/skor kaydı işlemleri `@Transactional` anotasyonu ile korunur; olası bir hata anında veritabanı tutarsız durumda kalmaz (*rollback*).
4. **Rol Tabanlı Yetkilendirme:** Yönetici uç noktaları oturumdaki kullanıcının `Rol.ADMIN` yetkisini sunucu tarafında denetler; yetkisiz erişimlere `HTTP 403 FORBIDDEN` yanıtı döner.

### 5.2. Kullanılabilirlik ve Kullanıcı Deneyimi (UX)
- **Çok Açılı Sinematik Açılış:** Oyunun başında 4 farklı kamera açısı (Geniş Plan, Göz Teması Yakın Planı, Alan Derinlikli Pasaport Detay Çekimi ve Sıcak Işıklı Pasaport Teslimi), 3D fare paralaksı, daktilo altyazı akışı, konuşma/nefes animasyonu ve her an erişilebilen *"Atla (ESC)"* kontrolü yer alır.
- **Ekonomik Sıkışma Önlemi (Soft-Lock Koruması):** Oyuncu bir mini oyunda başarısız olsa dahi `MiniOyun.odulHesapla` metodu `15 ₺` teselli harçlığı vererek ve mühürlenmiş şehirleri ücretsiz tekrar oynama imkânı sunarak oyuncunun bilet parasız kalmasını engeller.
- **Erişilebilir Kısayollar:** Tam ekran geçişi (`F`), sinematik sahne ilerletme (`SPACE` / `ENTER`), ses tekrarı (`R`) ve sahne atlama (`ESC`) kısayolları tüm ekranlarda standartlaştırılmıştır.

### 5.3. Fonksiyonel Doğrulama ve Test Senaryoları

| Test No | Test Senaryosu | Girdi / Koşul | Beklenen Sistem Davranışı | Sonuç |
| :---: | :--- | :--- | :--- | :---: |
| **T-01** | Yeni gezgin kaydı ve başlangıç bakiyesi | Geçerli kullanıcı adı, şifre, memleket ve güvenlik cevabı | Parola BCrypt ile özetlenir, `120 ₺` başlangıç harçlığı tanımlanır ve oturum açılır. | Başarılı |
| **T-02** | Aynı kullanıcı adıyla mükerrer kayıt | Sistemde kayıtlı kullanıcı adı (`admin` vb.) | `HTTP 409 CONFLICT` döner ve kullanıcıya anlamlı uyarı mesajı gösterilir. | Başarılı |
| **T-03** | Güvenlik cevabıyla şifre sıfırlama | Doğru güvenlik cevabı (Türkçe büyük/küçük harf duyarsız) | Yeni parola BCrypt ile güncellenir ve giriş ekranına yönlendirilir. | Başarılı |
| **T-04** | Kilitli şehre erken yolculuk denemesi | Önceki şehrin mührü alınmadan sonraki şehre tıklanması | İstemci uyarı verir; doğrudan API çağrısında `HTTP 403 FORBIDDEN` döner. | Başarılı |
| **T-05** | Polimorfik puanlama ve memleket bonusu | Memleketi `İstanbul` olan oyuncunun İstanbul oyununu kazanması | `IstanbulVapurOyunu` ödülüne ek olarak `+30 ₺` memleket bonusu eklenir. | Başarılı |
| **T-06** | Geçersiz oyun verisi (Anti-Hile) testi | `sureSn = 0` veya `kalanCan = 99` içeren yapay JSON isteği | `MiniOyun.sonucGecerliMi` `false` döner; `HTTP 400 BAD_REQUEST` üretilir. | Başarılı |
| **T-07** | Pasaport mühürleme ve yadigâr kazanımı | Bir şehirde ilk kez en az 1 yıldız alınması | `yeniMuhur = true` döner, pasaport sayfasına mühür ve vitrine yadigâr eklenir. | Başarılı |
| **T-08** | Yönetici paneli yetki denetimi | `Rol.OYUNCU` hesabıyla `/api/admin/istatistik` çağrısı | `adminKontrol` metodu `HTTP 403 FORBIDDEN` döndürerek erişimi engeller. | Başarılı |

---

## 6. Özgün Tasarım Kararları, Karşılaşılan Problemler ve Bireysel Kazanımlar

Projenin bizzat geliştirilmesi sürecinde karşılaşılan temel mühendislik problemleri ve bu problemlere üretilen nesne yönelimli çözümler aşağıda özetlenmiştir:

1. **Neden Hem `Puanlanabilir` Arayüzü Hem `MiniOyun` Soyut Sınıfı Birlikte Kullanıldı?**
   Yalnızca arayüz kullanılsaydı `sehirKodu`, `tabanOdul`, `sonucGecerliMi` ve şablon `odulHesapla` kodları her şehir sınıfında tekrar yazılmak zorunda kalacaktı. Yalnızca sınıf kullanılsaydı puanlama sözleşmesi soyut davranıştan ayrışmayacaktı. *Interface + Abstract Base Class* birleşimiyle hem sözleşme soyutlaması hem de ortak kod paylaşımı (*Template Method*) birlikte sağlanmıştır.
2. **Yeni Şehir Eklendiğinde Servis Katmanının Bozulmaması (`OyunKayitDefteri`):**
   İlk tasarımda şehir koduna göre `switch (sehirKodu)` bloğu düşünülmüş; ancak İznik ve diğer duraklar eklendikçe servis sınıfının büyüdüğü görülmüştür. Bunun üzerine `OyunKayitDefteri` kurularak tüm `MiniOyun` alt sınıfları çalışma zamanında haritaya (`HashMap`) otomatik kaydedilmiş ve *Open/Closed Principle* birebir deneyimlenmiştir.
3. **Türkçe Karakter Duyarlılığı (`Locale` Sorunu):**
   Java'da `"İSTANBUL".toLowerCase()` çağrısının sistem diline bağlı olarak `"i̇stanbul"` veya `"ıstanbul"` üretebilmesi nedeniyle; şehir kodu eşleştirmelerinde `Locale.ROOT`, Türkçe güvenlik cevabı karşılaştırmalarında ise `Locale.forLanguageTag("tr")` açıkça belirtilerek platform bağımsız doğruluk sağlanmıştır.
4. **Mevcut Veritabanını Silmeden Şema Evrimi:**
   Uygulama geliştirilirken `VeriYukleyici` içerisine mevcut kayıtları koruyarak eksik sütun ve şehirleri tamamlayan kontrollü başlangıç mantığı eklenmiş; böylece gerçek dünyadaki veri göçü (*migration*) problemi çözülmüştür.

---

## 7. Sonuç ve Değerlendirme

Bu projede, Nesne Yönelimli Programlama dersinin teorik kavramları çok katmanlı gerçek bir yazılım mimarisinde uçtan uca uygulanmıştır. Soyutlama, kapsülleme, kalıtım, çok biçimlilik ve SOLID prensipleri sayesinde yeni şehirlerin ve yeni oyun mekaniklerinin mevcut çekirdek kodu bozmadan sisteme eklenebildiği doğrulanmıştır. Görsel-işitsel sinematik anlatım ile sağlam bir Java / Spring Boot / MySQL arka uç mimarisinin birleştirilmesi, hem teknik doğruluk hem de kullanıcı deneyimi açısından bütüncül bir yazılım ürünü ortaya çıkarmıştır.

---

## 8. Yararlanılan Kaynaklar (Kaynakça)

1. Bloch, J. (2018). *Effective Java* (3rd ed.). Addison-Wesley Professional.
2. Gamma, E., Helm, R., Johnson, R., & Vlissides, J. (1994). *Design Patterns: Elements of Reusable Object-Oriented Software*. Addison-Wesley.
3. Martin, R. C. (2017). *Clean Architecture: A Craftsman's Guide to Software Structure and Design*. Prentice Hall.
4. Mozilla Developer Network (MDN). (2026). *HTML5 Canvas API & Web Audio API Technical Documentation*. Erişim adresi: https://developer.mozilla.org/
5. MySQL Documentation Team. (2026). *MySQL 8.4 Reference Manual*. Oracle Corporation. Erişim adresi: https://dev.mysql.com/doc/
6. Oracle Corporation. (2026). *Java Platform, Standard Edition (Java SE 17) API Specification*. Erişim adresi: https://docs.oracle.com/en/java/javase/17/
7. Three.js Contributors. (2026). *Three.js WebGL 3D Library Documentation*. Erişim adresi: https://threejs.org/docs/
8. VMware / Broadcom. (2026). *Spring Boot 3.4 & Spring Data JPA Reference Documentation*. Erişim adresi: https://docs.spring.io/spring-boot/index.html
