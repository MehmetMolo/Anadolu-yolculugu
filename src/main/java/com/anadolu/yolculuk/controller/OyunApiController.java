package com.anadolu.yolculuk.controller;

import com.anadolu.yolculuk.dto.ApiModelleri.*;
import com.anadolu.yolculuk.model.Sehir;
import com.anadolu.yolculuk.service.OyunMotoruService;
import jakarta.servlet.http.HttpSession;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class OyunApiController {

    private static final String OTURUM_ANAHTARI = "aktifKullaniciId";

    private final OyunMotoruService servis;

    public OyunApiController(OyunMotoruService servis) {
        this.servis = servis;
    }

    @PostMapping("/auth/kayit")
    public KullaniciOzeti kayit(@RequestBody KayitIstegi istek, HttpSession oturum) {
        KullaniciOzeti ozet = servis.kayitOl(istek);
        oturum.setAttribute(OTURUM_ANAHTARI, ozet.id());
        return ozet;
    }

    @PostMapping("/auth/giris")
    public KullaniciOzeti giris(@RequestBody GirisIstegi istek, HttpSession oturum) {
        KullaniciOzeti ozet = servis.girisYap(istek);
        oturum.setAttribute(OTURUM_ANAHTARI, ozet.id());
        return ozet;
    }

    @PostMapping("/auth/sifre-sifirla")
    public MesajCevabi sifreSifirla(@RequestBody SifreSifirlamaIstegi istek) {
        return servis.sifreSifirla(istek);
    }

    @PostMapping("/auth/cikis")
    public void cikis(HttpSession oturum) {
        oturum.invalidate();
    }

    @GetMapping("/ben")
    public KullaniciOzeti ben(HttpSession oturum) {
        return servis.kullaniciOzetiGetir((Long) oturum.getAttribute(OTURUM_ANAHTARI));
    }

    @PostMapping("/ben/acilis-goruldu")
    public void acilisGoruldu(HttpSession oturum) {
        servis.acilisSahnesiGorulduIsaretle((Long) oturum.getAttribute(OTURUM_ANAHTARI));
    }

    @GetMapping("/sehirler")
    public List<SehirDurumu> sehirler(HttpSession oturum) {
        return servis.sehirDurumlariniGetir((Long) oturum.getAttribute(OTURUM_ANAHTARI));
    }

    @PostMapping("/sehirler/{kod}/yolculuk")
    public KullaniciOzeti yolculuk(@PathVariable String kod, HttpSession oturum) {
        return servis.yolculukYap((Long) oturum.getAttribute(OTURUM_ANAHTARI), kod);
    }

    @PostMapping("/oyun/{kod}/sonuc")
    public OdulCevabi oyunSonucu(@PathVariable String kod, @RequestBody OyunSonucu sonuc, HttpSession oturum) {
        return servis.oyunSonucuIsle((Long) oturum.getAttribute(OTURUM_ANAHTARI), kod, sonuc);
    }

    @GetMapping("/pasaport")
    public PasaportCevabi pasaport(HttpSession oturum) {
        return servis.pasaportGetir((Long) oturum.getAttribute(OTURUM_ANAHTARI));
    }

    @GetMapping("/siralama")
    public List<SiralamaSatiri> siralama() {
        return servis.siralamaGetir();
    }

    @GetMapping("/admin/sehirler")
    public List<Sehir> adminSehirler(HttpSession oturum) {
        return servis.tumSehirlerAdmin((Long) oturum.getAttribute(OTURUM_ANAHTARI));
    }

    @PutMapping("/admin/sehirler/{id}")
    public Sehir adminSehirGuncelle(@PathVariable Long id, @RequestBody SehirGuncellemeIstegi istek, HttpSession oturum) {
        return servis.sehirGuncelleAdmin((Long) oturum.getAttribute(OTURUM_ANAHTARI), id, istek);
    }

    @GetMapping("/admin/istatistik")
    public AdminIstatistikCevabi adminIstatistik(HttpSession oturum) {
        return servis.adminIstatistikGetir((Long) oturum.getAttribute(OTURUM_ANAHTARI));
    }
}
