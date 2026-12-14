package com.anadolu.yolculuk.service;

import com.anadolu.yolculuk.dto.ApiModelleri.*;
import com.anadolu.yolculuk.model.*;
import com.anadolu.yolculuk.oyun.MiniOyun;
import com.anadolu.yolculuk.oyun.OyunKayitDefteri;
import com.anadolu.yolculuk.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
public class OyunMotoruService {

    private static final DateTimeFormatter TARIH_FORMATI = DateTimeFormatter.ofPattern("dd.MM.yyyy");

    private final KullaniciRepository kullaniciRepo;
    private final SehirRepository sehirRepo;
    private final HatiraRepository hatiraRepo;
    private final SkorRepository skorRepo;
    private final OyunKayitDefteri oyunKayitDefteri;
    private final PasswordEncoder passwordEncoder;

    public OyunMotoruService(
            KullaniciRepository kullaniciRepo,
            SehirRepository sehirRepo,
            HatiraRepository hatiraRepo,
            SkorRepository skorRepo,
            OyunKayitDefteri oyunKayitDefteri,
            PasswordEncoder passwordEncoder
    ) {
        this.kullaniciRepo = kullaniciRepo;
        this.sehirRepo = sehirRepo;
        this.hatiraRepo = hatiraRepo;
        this.skorRepo = skorRepo;
        this.oyunKayitDefteri = oyunKayitDefteri;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public KullaniciOzeti kayitOl(KayitIstegi istek) {
        if (istek == null || istek.kullaniciAdi() == null || istek.kullaniciAdi().trim().length() < 3) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Kullanıcı adı en az 3 karakter olmalıdır.");
        }
        if (istek.sifre() == null || istek.sifre().length() < 4) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Şifre en az 4 karakter olmalıdır.");
        }
        if (istek.guvenlikCevabi() == null || istek.guvenlikCevabi().trim().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Kişiye özel güvenlik cevabı zorunludur.");
        }
        String temizAd = istek.kullaniciAdi().trim();
        if (kullaniciRepo.existsByKullaniciAdiIgnoreCase(temizAd)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Bu kullanıcı adı zaten alınmış.");
        }
        String memleket = (istek.memleket() == null || istek.memleket().isBlank()) ? "İstanbul" : istek.memleket().trim();
        String temizCevap = istek.guvenlikCevabi().trim();
        Kullanici yeni = kullaniciRepo.save(new Kullanici(
                temizAd,
                passwordEncoder.encode(istek.sifre()),
                memleket,
                Rol.OYUNCU,
                temizCevap
        ));
        return kullaniciOzetiOlustur(yeni);
    }

    @Transactional
    public MesajCevabi sifreSifirla(SifreSifirlamaIstegi istek) {
        if (istek == null
                || istek.kullaniciAdi() == null || istek.kullaniciAdi().trim().isEmpty()
                || istek.guvenlikCevabi() == null || istek.guvenlikCevabi().trim().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Kullanıcı adı ve güvenlik cevabı zorunludur.");
        }
        if (istek.yeniSifre() == null || istek.yeniSifre().length() < 4) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Yeni şifre en az 4 karakter olmalıdır.");
        }

        Kullanici kullanici = kullaniciRepo.findByKullaniciAdiIgnoreCase(istek.kullaniciAdi().trim())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Kullanıcı adı veya güvenlik cevabı eşleşmedi."));

        String kayitliCevap = kullanici.getSecurityAnswer();
        if (kayitliCevap == null || kayitliCevap.isBlank() || !guvenlikCevabiEslesiyorMu(kayitliCevap, istek.guvenlikCevabi())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Kullanıcı adı veya güvenlik cevabı eşleşmedi.");
        }

        kullanici.setSifreHash(passwordEncoder.encode(istek.yeniSifre()));
        kullaniciRepo.save(kullanici);
        return new MesajCevabi("Şifreniz başarıyla güncellendi. Yeni şifrenizle giriş yapabilirsiniz.");
    }

    private boolean guvenlikCevabiEslesiyorMu(String kayitli, String girilen) {
        String k = kayitli.trim();
        String g = girilen.trim();
        Locale tr = Locale.forLanguageTag("tr");
        return k.equalsIgnoreCase(g) || k.toLowerCase(tr).equals(g.toLowerCase(tr));
    }

    @Transactional(readOnly = true)
    public KullaniciOzeti girisYap(GirisIstegi istek) {
        if (istek == null || istek.kullaniciAdi() == null || istek.sifre() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Kullanıcı adı ve şifre gereklidir.");
        }
        Kullanici kullanici = kullaniciRepo.findByKullaniciAdiIgnoreCase(istek.kullaniciAdi().trim())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Kullanıcı adı veya şifre hatalı."));
        if (!passwordEncoder.matches(istek.sifre(), kullanici.getSifreHash())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Kullanıcı adı veya şifre hatalı.");
        }
        return kullaniciOzetiOlustur(kullanici);
    }

    @Transactional(readOnly = true)
    public Kullanici kullaniciGetir(Long id) {
        if (id == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Lütfen önce giriş yapın.");
        }
        return kullaniciRepo.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Oturum bulunamadı."));
    }

    @Transactional(readOnly = true)
    public KullaniciOzeti kullaniciOzetiGetir(Long kullaniciId) {
        return kullaniciOzetiOlustur(kullaniciGetir(kullaniciId));
    }

    @Transactional
    public void acilisSahnesiGorulduIsaretle(Long kullaniciId) {
        Kullanici k = kullaniciGetir(kullaniciId);
        k.setAcilisGoruldu(true);
        kullaniciRepo.save(k);
    }

    @Transactional(readOnly = true)
    public List<SehirDurumu> sehirDurumlariniGetir(Long kullaniciId) {
        Kullanici kullanici = kullaniciGetir(kullaniciId);
        List<Sehir> sehirler = sehirRepo.findByAktifTrueOrderBySiraAsc();
        List<Skor> oyuncuSkorlari = skorRepo.findByKullanici(kullanici);

        Map<Long, Integer> enIyiYildizMap = new HashMap<>();
        Map<Long, Integer> enIyiPuanMap = new HashMap<>();
        for (Skor s : oyuncuSkorlari) {
            Long sid = s.getSehir().getId();
            enIyiYildizMap.merge(sid, s.getYildiz(), Math::max);
            enIyiPuanMap.merge(sid, s.getPuan(), Math::max);
        }

        List<SehirDurumu> sonuc = new ArrayList<>();
        boolean oncekiMuhurlu = true;

        for (Sehir sehir : sehirler) {
            int yildiz = enIyiYildizMap.getOrDefault(sehir.getId(), 0);
            int puan = enIyiPuanMap.getOrDefault(sehir.getId(), 0);
            boolean muhurlu = yildiz > 0;
            boolean kilitli = kullanici.getRol() != Rol.ADMIN
                    && sehir.getSira() > 1
                    && !oncekiMuhurlu
                    && !muhurlu;

            Hatira hatira = hatiraRepo.findBySehir(sehir).orElse(null);

            sonuc.add(new SehirDurumu(
                    sehir.getId(),
                    sehir.getKod(),
                    sehir.getAd(),
                    sehir.getBolge(),
                    sehir.getSira(),
                    sehir.getYolUcreti(),
                    sehir.getOyunAdi(),
                    sehir.getOyunTuru(),
                    sehir.getKisaBilgi(),
                    sehir.getDedeNotu(),
                    sehir.getHaritaX(),
                    sehir.getHaritaY(),
                    sehir.getVurguRengi(),
                    kilitli,
                    muhurlu,
                    yildiz,
                    puan,
                    hatira != null ? hatira.getAd() : "",
                    hatira != null ? hatira.getIkonKodu() : ""
            ));

            oncekiMuhurlu = muhurlu;
        }
        return sonuc;
    }

    @Transactional
    public KullaniciOzeti yolculukYap(Long kullaniciId, String sehirKodu) {
        Kullanici kullanici = kullaniciGetir(kullaniciId);
        List<SehirDurumu> durumlar = sehirDurumlariniGetir(kullaniciId);
        SehirDurumu hedef = durumlar.stream()
                .filter(s -> s.kod().equalsIgnoreCase(sehirKodu))
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Şehir bulunamadı."));

        if (hedef.kilitli()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Önce bir önceki şehrin mührünü almalısın.");
        }

        // Daha önce mühürlenmemişse ve ilk şehir değilse bilet ücreti kesilir (tekrar oynamak ücretsizdir)
        if (!hedef.muhurlu() && hedef.yolUcreti() > 0) {
            if (!kullanici.paraHarca(hedef.yolUcreti())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Yol parası yetmiyor! Önceki şehirlerde tekrar oynayarak harçlık kazanabilirsin.");
            }
            kullaniciRepo.save(kullanici);
        }
        return kullaniciOzetiOlustur(kullanici);
    }

    @Transactional
    public OdulCevabi oyunSonucuIsle(Long kullaniciId, String sehirKodu, OyunSonucu sonuc) {
        Kullanici kullanici = kullaniciGetir(kullaniciId);
        Sehir sehir = sehirRepo.findByKodIgnoreCase(sehirKodu)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Şehir bulunamadı."));

        MiniOyun miniOyun = oyunKayitDefteri.oyunBul(sehir.getKod());
        if (!miniOyun.sonucGecerliMi(sonuc)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Geçersiz oyun verisi.");
        }

        boolean oncedenMuhurlu = skorRepo.findByKullaniciAndSehir(kullanici, sehir).stream()
                .anyMatch(s -> s.getYildiz() > 0);

        int yildiz = miniOyun.yildizHesapla(sonuc);
        int kazanilanPara = miniOyun.odulHesapla(yildiz, sonuc);
        int memleketBonusu = 0;

        if (yildiz > 0 && kullanici.getMemleket() != null
                && kullanici.getMemleket().equalsIgnoreCase(sehir.getAd())) {
            memleketBonusu = 30;
            kazanilanPara += memleketBonusu;
        }

        skorRepo.save(new Skor(kullanici, sehir, sonuc.puan(), yildiz, sonuc.sureSn(), sonuc.kalanCan()));
        kullanici.paraEkle(kazanilanPara);
        kullaniciRepo.save(kullanici);

        boolean yeniMuhur = !oncedenMuhurlu && yildiz > 0;
        KullaniciOzeti guncelOzet = kullaniciOzetiOlustur(kullanici);
        boolean tamamlandi = guncelOzet.muhurSayisi() >= guncelOzet.toplamSehirSayisi() && guncelOzet.toplamSehirSayisi() > 0;

        Hatira hatira = hatiraRepo.findBySehir(sehir).orElse(null);

        return new OdulCevabi(
                yildiz > 0,
                yildiz,
                kazanilanPara,
                memleketBonusu,
                kullanici.getPara(),
                yeniMuhur,
                tamamlandi,
                hatira != null ? hatira.getAd() : "",
                hatira != null ? hatira.getIkonKodu() : "",
                hatira != null ? hatira.getAciklama() : "",
                miniOyun.sonucYorumuUret(yildiz)
        );
    }

    @Transactional(readOnly = true)
    public PasaportCevabi pasaportGetir(Long kullaniciId) {
        Kullanici kullanici = kullaniciGetir(kullaniciId);
        List<Sehir> sehirler = sehirRepo.findByAktifTrueOrderBySiraAsc();
        List<Skor> skorlar = skorRepo.findByKullanici(kullanici);

        List<MuhurKaydi> yapraklar = new ArrayList<>();
        int toplamYildiz = 0;
        int muhurSayisi = 0;

        for (Sehir sehir : sehirler) {
            List<Skor> sehirSkorlari = skorlar.stream()
                    .filter(s -> s.getSehir().getId().equals(sehir.getId()))
                    .toList();

            int enIyiYildiz = sehirSkorlari.stream().mapToInt(Skor::getYildiz).max().orElse(0);
            int enIyiPuan = sehirSkorlari.stream().mapToInt(Skor::getPuan).max().orElse(0);
            String tarih = sehirSkorlari.stream()
                    .filter(s -> s.getYildiz() > 0)
                    .max(Comparator.comparing(Skor::getTarih))
                    .map(s -> s.getTarih().format(TARIH_FORMATI))
                    .orElse("-");

            boolean muhurlu = enIyiYildiz > 0;
            if (muhurlu) {
                muhurSayisi++;
                toplamYildiz += enIyiYildiz;
            }

            Hatira hatira = hatiraRepo.findBySehir(sehir).orElse(null);
            yapraklar.add(new MuhurKaydi(
                    sehir.getKod(),
                    sehir.getAd(),
                    sehir.getBolge(),
                    sehir.getVurguRengi(),
                    muhurlu,
                    enIyiYildiz,
                    enIyiPuan,
                    tarih,
                    hatira != null ? hatira.getAd() : "",
                    hatira != null ? hatira.getIkonKodu() : "",
                    hatira != null ? hatira.getAciklama() : ""
            ));
        }

        boolean tamamlandi = !sehirler.isEmpty() && muhurSayisi >= sehirler.size();
        return new PasaportCevabi(
                kullanici.getKullaniciAdi(),
                kullanici.getMemleket(),
                toplamYildiz,
                muhurSayisi,
                sehirler.size(),
                tamamlandi,
                yapraklar
        );
    }

    @Transactional(readOnly = true)
    public List<SiralamaSatiri> siralamaGetir() {
        List<Kullanici> oyuncular = kullaniciRepo.findAll();
        List<Skor> tumSkorlar = skorRepo.findAll();

        record GeciciSkor(String ad, String memleket, int muhur, int yildiz, int puan) {}
        List<GeciciSkor> hesaplananlar = new ArrayList<>();

        for (Kullanici k : oyuncular) {
            Map<Long, Integer> sehirEnIyiYildiz = new HashMap<>();
            Map<Long, Integer> sehirEnIyiPuan = new HashMap<>();

            for (Skor s : tumSkorlar) {
                if (s.getKullanici().getId().equals(k.getId())) {
                    Long sid = s.getSehir().getId();
                    sehirEnIyiYildiz.merge(sid, s.getYildiz(), Math::max);
                    sehirEnIyiPuan.merge(sid, s.getPuan(), Math::max);
                }
            }

            int muhur = (int) sehirEnIyiYildiz.values().stream().filter(y -> y > 0).count();
            int yildiz = sehirEnIyiYildiz.values().stream().mapToInt(Integer::intValue).sum();
            int puan = sehirEnIyiPuan.values().stream().mapToInt(Integer::intValue).sum();

            if (puan > 0 || k.getRol() == Rol.OYUNCU) {
                hesaplananlar.add(new GeciciSkor(k.getKullaniciAdi(), k.getMemleket(), muhur, yildiz, puan));
            }
        }

        hesaplananlar.sort(Comparator
                .comparingInt(GeciciSkor::yildiz).reversed()
                .thenComparing(Comparator.comparingInt(GeciciSkor::puan).reversed()));

        List<SiralamaSatiri> tablo = new ArrayList<>();
        int limit = Math.min(15, hesaplananlar.size());
        for (int i = 0; i < limit; i++) {
            GeciciSkor g = hesaplananlar.get(i);
            tablo.add(new SiralamaSatiri(i + 1, g.ad(), g.memleket(), g.muhur(), g.yildiz(), g.puan()));
        }
        return tablo;
    }

    @Transactional
    public Sehir sehirGuncelleAdmin(Long kullaniciId, Long sehirId, SehirGuncellemeIstegi istek) {
        adminKontrol(kullaniciId);
        Sehir sehir = sehirRepo.findById(sehirId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Şehir bulunamadı."));
        if (istek.ad() != null && !istek.ad().isBlank()) sehir.setAd(istek.ad().trim());
        if (istek.yolUcreti() >= 0) sehir.setYolUcreti(istek.yolUcreti());
        if (istek.oyunAdi() != null && !istek.oyunAdi().isBlank()) sehir.setOyunAdi(istek.oyunAdi().trim());
        if (istek.kisaBilgi() != null && !istek.kisaBilgi().isBlank()) sehir.setKisaBilgi(istek.kisaBilgi().trim());
        if (istek.dedeNotu() != null && !istek.dedeNotu().isBlank()) sehir.setDedeNotu(istek.dedeNotu().trim());
        return sehirRepo.save(sehir);
    }

    @Transactional(readOnly = true)
    public List<Sehir> tumSehirlerAdmin(Long kullaniciId) {
        adminKontrol(kullaniciId);
        return sehirRepo.findAllByOrderBySiraAsc();
    }

    @Transactional(readOnly = true)
    public AdminIstatistikCevabi adminIstatistikGetir(Long kullaniciId) {
        adminKontrol(kullaniciId);
        List<Sehir> sehirler = sehirRepo.findAllByOrderBySiraAsc();
        List<SehirIstatistik> liste = new ArrayList<>();
        for (Sehir s : sehirler) {
            List<Skor> skorlar = skorRepo.findBySehir(s);
            int adet = skorlar.size();
            double ortYildiz = skorlar.stream().mapToInt(Skor::getYildiz).average().orElse(0.0);
            int maxPuan = skorlar.stream().mapToInt(Skor::getPuan).max().orElse(0);
            liste.add(new SehirIstatistik(s.getAd(), adet, Math.round(ortYildiz * 100.0) / 100.0, maxPuan));
        }
        return new AdminIstatistikCevabi(kullaniciRepo.count(), skorRepo.count(), liste);
    }

    private void adminKontrol(Long kullaniciId) {
        Kullanici k = kullaniciGetir(kullaniciId);
        if (k.getRol() != Rol.ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Bu alan yalnızca yönetici yetkisine açıktır.");
        }
    }

    private KullaniciOzeti kullaniciOzetiOlustur(Kullanici k) {
        List<Sehir> aktifSehirler = sehirRepo.findByAktifTrueOrderBySiraAsc();
        List<Skor> skorlar = skorRepo.findByKullanici(k);
        Map<Long, Integer> enIyi = new HashMap<>();
        for (Skor s : skorlar) {
            enIyi.merge(s.getSehir().getId(), s.getYildiz(), Math::max);
        }
        int toplamYildiz = enIyi.values().stream().mapToInt(Integer::intValue).sum();
        int muhurSayisi = (int) enIyi.values().stream().filter(y -> y > 0).count();
        return new KullaniciOzeti(
                k.getId(),
                k.getKullaniciAdi(),
                k.getMemleket(),
                k.getPara(),
                k.getRol().name(),
                k.isAcilisGoruldu(),
                toplamYildiz,
                muhurSayisi,
                aktifSehirler.size()
        );
    }
}
