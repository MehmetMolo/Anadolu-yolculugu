package com.anadolu.yolculuk.oyun;

import com.anadolu.yolculuk.dto.ApiModelleri.OyunSonucu;
import org.springframework.stereotype.Component;

@Component
public class KapadokyaBalonOyunu extends MiniOyun {

    public KapadokyaBalonOyunu() {
        super("kapadokya", 55);
    }

    @Override
    public int yildizHesapla(OyunSonucu sonuc) {
        if (!sonuc.basarili()) return 0;
        if (sonuc.kalanCan() >= 3 && sonuc.toplananAltin() >= 10) return 3;
        if (sonuc.kalanCan() >= 2 || sonuc.toplananAltin() >= 7) return 2;
        return 1;
    }

    @Override
    protected int ozelBonusHesapla(OyunSonucu sonuc) {
        return sonuc.toplananAltin() * 5;
    }

    @Override
    public String sonucYorumuUret(int yildiz) {
        return switch (yildiz) {
            case 3 -> "Gün doğumunda kuş gibi süzüldün! Peribacalarının üzerinden tek çizik almadan geçtin.";
            case 2 -> "Harika bir uçuştu! Vadinin rüzgârını çok iyi yakaladın.";
            case 1 -> "Biraz sallantılı da olsa balonu güvenle vadinin sonuna indirdin.";
            default -> "Vadi rüzgârı bugün sert esti; ateşi harlayıp yeniden havalan!";
        };
    }
}
