package com.anadolu.yolculuk.config;

import com.anadolu.yolculuk.model.Hatira;
import com.anadolu.yolculuk.model.Kullanici;
import com.anadolu.yolculuk.model.Rol;
import com.anadolu.yolculuk.model.Sehir;
import com.anadolu.yolculuk.repository.HatiraRepository;
import com.anadolu.yolculuk.repository.KullaniciRepository;
import com.anadolu.yolculuk.repository.SehirRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;

@Configuration
public class VeriYukleyici {

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public CommandLineRunner baslangicVerileriniYukle(
            SehirRepository sehirRepo,
            HatiraRepository hatiraRepo,
            KullaniciRepository kullaniciRepo,
            PasswordEncoder encoder,
            JdbcTemplate jdbcTemplate,
            @org.springframework.beans.factory.annotation.Value("${ADMIN_PASSWORD:admin123}") String adminSifre
    ) {
        return args -> {
            guvenlikSutununuKontrolEt(jdbcTemplate);
            haritaGorseliniHazirla();

            if (sehirRepo.count() == 0) {
                Sehir istanbul = sehirRepo.save(new Sehir(
                        "istanbul",
                        "İstanbul",
                        "Marmara",
                        1,
                        0,
                        "Boğaz'da Vapur Seyri",
                        "Refleks & Dümen",
                        "İki kıtayı birleştiren eşsiz şehir. Galata'dan yükselen martı sesleri eşliğinde şehir hatları vapurları asırlardır Eminönü ile Üsküdar arasında mekik dokur.",
                        "Evladım, yolculuğum 1968 baharında Haydarpaşa'dan kalkan o beyaz vapurla başlamıştı. Güvertede ince belli bardakta çayımı yudumlarken Evliya Çelebi'nin 'Bu şehir dünyaya bedeldir' sözünü anlamıştım. Dümeni sağlam tut!",
                        25.5,
                        27.2,
                        "#1D5C78"
                ));

                Sehir iznik = sehirRepo.save(iznikSehirOlustur());

                Sehir kapadokya = sehirRepo.save(new Sehir(
                        "kapadokya",
                        "Kapadokya",
                        "İç Anadolu",
                        3,
                        65,
                        "Gün Doğumunda Balon Süzülüşü",
                        "Zamanlama & İrtifa",
                        "Erciyes ve Hasan Dağı'nın milyonlarca yıl önce serptiği tüflerin rüzgârla yontulmasıyla oluşan masalsı peribacaları diyarı.",
                        "Sabah ezanıyla birlikte Göreme Vadisi'ne indiğimde gökyüzü kehribar rengindeydi. Rüzgârla inatlaşılmaz evladım, rüzgârla dost olunur; ateşi tam vaktinde harla ki vadinin kalbini yüksekten göresin.",
                        49.5,
                        52.0,
                        "#C86D3B"
                ));

                Sehir gaziantep = sehirRepo.save(new Sehir(
                        "gaziantep",
                        "Gaziantep",
                        "Güneydoğu Anadolu",
                        4,
                        85,
                        "Bakır Tepside Baklava Sırrı",
                        "Hafıza & Ustalık",
                        "İpek Yolu'nun bereketli durağı, bakırcılar çarşısının çekiç sesleriyle zümrüt yeşili boz fıstığın buluştuğu gastronomi başkenti.",
                        "Elmacı Pazarı'nın köşesindeki ihtiyar usta bana 'Baklava aceleye gelmez delikanlı; yufkanın hışırtısını, sade yağın kokusunu sırasıyla ezberleyeceksin' demişti. Bakalım ustanın sırrını çözebilecek misin?",
                        58.5,
                        67.5,
                        "#557A38"
                ));

                hatiraRepo.save(new Hatira(
                        istanbul,
                        "Vapurlu Boğaz Jetonu & Susamlı Simit",
                        "vapur",
                        "1960'ların pirinç şehir hatları vapur jetonu ve çıtır Karaköy simidi hatırası."
                ));

                hatiraRepo.save(iznikHatiraOlustur(iznik));

                hatiraRepo.save(new Hatira(
                        kapadokya,
                        "Avanos Kızıl Toprak Testisi",
                        "testi",
                        "Kızılırmak'ın bereketli çamurundan çarkta çekilmiş el boyaması Avanos şerbet testisi."
                ));

                hatiraRepo.save(new Hatira(
                        gaziantep,
                        "El Dövmesi Bakır Cezve",
                        "cezve",
                        "Bakırcılar Çarşısı'nda tek parça bakırdan çekiçle dövülerek işlenmiş geleneksel cezve."
                ));
            } else if (sehirRepo.findByKodIgnoreCase("iznik").isEmpty()) {
                // Mevcut MySQL veritabaninda kayitlari silmeden Iznik duragini 2. siraya ekle!
                sehirRepo.findByKodIgnoreCase("istanbul").ifPresent(s -> {
                    s.setSira(1);
                    s.setHaritaX(25.5);
                    s.setHaritaY(27.2);
                    sehirRepo.save(s);
                });
                sehirRepo.findByKodIgnoreCase("kapadokya").ifPresent(s -> {
                    s.setSira(3);
                    s.setHaritaX(49.5);
                    s.setHaritaY(52.0);
                    sehirRepo.save(s);
                });
                sehirRepo.findByKodIgnoreCase("gaziantep").ifPresent(s -> {
                    s.setSira(4);
                    s.setHaritaX(58.5);
                    s.setHaritaY(67.5);
                    sehirRepo.save(s);
                });

                Sehir yeniIznik = sehirRepo.save(iznikSehirOlustur());
                hatiraRepo.save(iznikHatiraOlustur(yeniIznik));
            }

            Kullanici mevcutAdmin = kullaniciRepo.findByKullaniciAdiIgnoreCase("admin").orElse(null);
            if (mevcutAdmin == null) {
                Kullanici admin = new Kullanici("admin", encoder.encode(adminSifre), "Ankara", Rol.ADMIN, "Ankara");
                admin.setPara(500);
                kullaniciRepo.save(admin);
            } else if (mevcutAdmin.getSecurityAnswer() == null || mevcutAdmin.getSecurityAnswer().isBlank()) {
                mevcutAdmin.setSecurityAnswer("Ankara");
                kullaniciRepo.save(mevcutAdmin);
            }
        };
    }

    private void guvenlikSutununuKontrolEt(JdbcTemplate jdbcTemplate) {
        try {
            Integer adet = jdbcTemplate.queryForObject(
                    "SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS " +
                    "WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'kullanicilar' AND COLUMN_NAME = 'security_answer'",
                    Integer.class
            );
            if (adet != null && adet == 0) {
                jdbcTemplate.execute("ALTER TABLE kullanicilar ADD COLUMN security_answer VARCHAR(120) NULL");
            }
        } catch (Exception ignored) {
        }
    }

    private Sehir iznikSehirOlustur() {
        return new Sehir(
                "iznik",
                "İznik",
                "Güney Marmara",
                2,
                45,
                "Dönen Çarkta Çini Ustası",
                "Fiziksel Çark & Desen",
                "Asırlık taş fırınlarında kuvars kumu, kobalt mavisi ve efsanevi mercan kırmızısının ateşte sırlandığı Osmanlı çini sanatının kalbi.",
                "Evladım, İznik'te İsmail Efendi'nin taş atölyesine girdiğimde odun fırınının sıcaklığı yüzüme vurmuştu. 'Çamur aceleyi sevmez, elinin merhametini hisseder' demişti. Çark dönerken bileğini yumuşak tut!",
                32.5,
                44.8,
                "#1B4F9C"
        );
    }

    private Hatira iznikHatiraOlustur(Sehir iznik) {
        return new Hatira(
                iznik,
                "Mercan Kırmızısı İznik İbriği",
                "ibrik",
                "Beyaz kuvars hamurundan çarkta çekilmiş, sır altı kobalt mavisi ve kabartma mercan kırmızısı lale motifli İznik ibriği."
        );
    }

    private void haritaGorseliniHazirla() {
        try {
            Path hedefSrc = Path.of("src/main/resources/static/img/harita_arkaplan.jpg");
            Path hedefTarget = Path.of("target/classes/static/img/harita_arkaplan.jpg");

            if (Files.exists(hedefSrc)) {
                Files.createDirectories(hedefTarget.getParent());
                Files.copy(hedefSrc, hedefTarget, StandardCopyOption.REPLACE_EXISTING);
            }
        } catch (Exception ignored) {
        }
    }
}
