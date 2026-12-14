package com.anadolu.yolculuk.oyun;

import com.anadolu.yolculuk.dto.ApiModelleri.OyunSonucu;

/**
 * Nesne Tabanli Programlama (OOP) Arayuzu:
 * Tum sehir mini oyunlarinin uymasi gereken puanlama ve dogrulama sozlesmesi.
 */
public interface Puanlanabilir {
    String getSehirKodu();
    int yildizHesapla(OyunSonucu sonuc);
    int odulHesapla(int yildiz, OyunSonucu sonuc);
    String sonucYorumuUret(int yildiz);
}
