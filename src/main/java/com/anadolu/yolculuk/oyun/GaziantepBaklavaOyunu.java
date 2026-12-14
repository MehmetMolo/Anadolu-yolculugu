package com.anadolu.yolculuk.oyun;

import com.anadolu.yolculuk.dto.ApiModelleri.OyunSonucu;
import org.springframework.stereotype.Component;

@Component
public class GaziantepBaklavaOyunu extends MiniOyun {

    public GaziantepBaklavaOyunu() {
        super("gaziantep", 65);
    }

    @Override
    public int yildizHesapla(OyunSonucu sonuc) {
        if (!sonuc.basarili()) return 0;
        if (sonuc.dogruTur() >= 5 && sonuc.hataSayisi() == 0) return 3;
        if (sonuc.dogruTur() >= 4 && sonuc.hataSayisi() <= 1) return 2;
        return 1;
    }

    @Override
    protected int ozelBonusHesapla(OyunSonucu sonuc) {
        return Math.max(0, (sonuc.dogruTur() * 12) - (sonuc.hataSayisi() * 5));
    }

    @Override
    public String sonucYorumuUret(int yildiz) {
        return switch (yildiz) {
            case 3 -> "Maşallah çırak! Kırk kat yufkayı da boz fıstıkla altın gibi dizdin; tam Antep işi oldu!";
            case 2 -> "Eline sağlık! Şerbetin kıvamı yerinde, tepsi nar gibi kızardı.";
            case 1 -> "Ufak tefek sıra karışsa da baklavayı fırından çıkarmayı başardın.";
            default -> "Şerbet biraz erken döküldü çırak; ustanın ellerini dikkatle izleyip tekrar dene!";
        };
    }
}
