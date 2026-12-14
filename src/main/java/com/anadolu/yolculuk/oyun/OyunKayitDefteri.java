package com.anadolu.yolculuk.oyun;

import org.springframework.stereotype.Component;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Component
public class OyunKayitDefteri {

    private final Map<String, MiniOyun> oyunHaritasi = new HashMap<>();

    public OyunKayitDefteri(List<MiniOyun> tumOyunlar) {
        for (MiniOyun oyun : tumOyunlar) {
            oyunHaritasi.put(oyun.getSehirKodu().toLowerCase(Locale.ROOT), oyun);
        }
    }

    public MiniOyun oyunBul(String sehirKodu) {
        if (sehirKodu == null) {
            throw new IllegalArgumentException("Şehir kodu boş olamaz.");
        }
        MiniOyun oyun = oyunHaritasi.get(sehirKodu.toLowerCase(Locale.ROOT));
        if (oyun == null) {
            throw new IllegalArgumentException("Bu şehir için tanımlı mini oyun bulunamadı: " + sehirKodu);
        }
        return oyun;
    }
}
