package com.anadolu.yolculuk.oyun;

import com.anadolu.yolculuk.dto.ApiModelleri.OyunSonucu;

/**
 * Soyut Temel Sinif (Abstract Base Class):
 * Ortak oyun kurallarini ve dogrulama mantigini kapsuller;
 * sehir bazli ozel yildiz hesaplamasini alt siniflara (polimorfizm) birakir.
 */
public abstract class MiniOyun implements Puanlanabilir {

    protected final String sehirKodu;
    protected final int tabanOdul;

    protected MiniOyun(String sehirKodu, int tabanOdul) {
        this.sehirKodu = sehirKodu;
        this.tabanOdul = tabanOdul;
    }

    @Override
    public String getSehirKodu() {
        return sehirKodu;
    }

    public boolean sonucGecerliMi(OyunSonucu sonuc) {
        if (sonuc == null) return false;
        return sonuc.puan() >= 0
                && sonuc.sureSn() >= 1
                && sonuc.sureSn() <= 600
                && sonuc.kalanCan() >= 0
                && sonuc.kalanCan() <= 5;
    }

    @Override
    public int odulHesapla(int yildiz, OyunSonucu sonuc) {
        if (yildiz <= 0) {
            return 15; // Teselli harcligi (oyuncunun yolda kalmamasi icin)
        }
        return (yildiz * tabanOdul) + ozelBonusHesapla(sonuc);
    }

    protected int ozelBonusHesapla(OyunSonucu sonuc) {
        return Math.min(40, sonuc.puan() / 25);
    }
}
