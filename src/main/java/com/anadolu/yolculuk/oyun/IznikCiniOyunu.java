package com.anadolu.yolculuk.oyun;

import com.anadolu.yolculuk.dto.ApiModelleri.OyunSonucu;
import org.springframework.stereotype.Component;

/**
 * Iznik Sehir Mini Oyunu (Polimorfik Alt Sinif):
 * Donen carkta islak kuvars kilinden sekillendirme simetrisini,
 * kobalt mavisi / firuze / mercan kirmizisi sir alti desen kusaklarini
 * ve kalan cani degerlendirerek yildiz ve odul hesaplar.
 */
@Component
public class IznikCiniOyunu extends MiniOyun {

    public IznikCiniOyunu() {
        super("iznik", 55);
    }

    @Override
    public int yildizHesapla(OyunSonucu sonuc) {
        if (!sonuc.basarili()) return 0;
        if (sonuc.dogruTur() >= 2 && sonuc.kalanCan() >= 3 && sonuc.puan() >= 420) return 3;
        if (sonuc.dogruTur() >= 2 && sonuc.kalanCan() >= 2) return 2;
        return 1;
    }

    @Override
    protected int ozelBonusHesapla(OyunSonucu sonuc) {
        int kusakBonusu = sonuc.toplananAltin() * 6;
        int ustalikBonusu = Math.max(0, (sonuc.kalanCan() * 10) - (sonuc.hataSayisi() * 5));
        return Math.min(55, kusakBonusu + ustalikBonusu);
    }

    @Override
    public String sonucYorumuUret(int yildiz) {
        return switch (yildiz) {
            case 3 -> "Maşallah çırak! Kuvars hamuru avucunda su gibi aktı; mercan kırmızısı laleler tıpkı 16. yüzyıl saray çinileri gibi parlıyor!";
            case 2 -> "Eline koluna sağlık! Çarkın dengesini güzel kurdun, fırından alnının akıyla çıktı.";
            case 1 -> "Kil biraz yalpalasa da çiniyi çatlatmadan sırlayıp fırından çıkarmayı başardın.";
            default -> "Çarkın hızıyla inatlaşılmaz evladım; bileğini yumuşak tutup ıslak süngerle yeniden deneyelim!";
        };
    }
}
