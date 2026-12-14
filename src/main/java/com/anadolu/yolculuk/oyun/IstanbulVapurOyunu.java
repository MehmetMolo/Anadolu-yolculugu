package com.anadolu.yolculuk.oyun;

import com.anadolu.yolculuk.dto.ApiModelleri.OyunSonucu;
import org.springframework.stereotype.Component;

@Component
public class IstanbulVapurOyunu extends MiniOyun {

    public IstanbulVapurOyunu() {
        super("istanbul", 45);
    }

    @Override
    public int yildizHesapla(OyunSonucu sonuc) {
        if (!sonuc.basarili()) return 0;
        if (sonuc.kalanCan() >= 3 && sonuc.toplananAltin() >= 6) return 3;
        if (sonuc.kalanCan() >= 2) return 2;
        return 1;
    }

    @Override
    protected int ozelBonusHesapla(OyunSonucu sonuc) {
        return sonuc.kalanCan() * 10 + sonuc.toplananAltin() * 4;
    }

    @Override
    public String sonucYorumuUret(int yildiz) {
        return switch (yildiz) {
            case 3 -> "Usta kaptan! Boğaz'ın akıntısını da martıları da avucunun içi gibi biliyorsun.";
            case 2 -> "Güzel seyir! Üsküdar İskelesi'ne sağ salim yanaştık, çaylar demli.";
            case 1 -> "Dalgalar biraz zorladı ama vapuru karşı kıyıya ulaştırmayı başardın.";
            default -> "Boğaz bugün çok sertti kaptan; dümen kırıp tekrar deneyelim!";
        };
    }
}
