package com.anadolu.yolculuk.dto;

import java.util.List;

public final class ApiModelleri {

    private ApiModelleri() {}

    public record KayitIstegi(String kullaniciAdi, String sifre, String memleket, String guvenlikCevabi) {}

    public record GirisIstegi(String kullaniciAdi, String sifre) {}

    public record SifreSifirlamaIstegi(String kullaniciAdi, String guvenlikCevabi, String yeniSifre) {}

    public record MesajCevabi(String mesaj) {}

    public record KullaniciOzeti(
            Long id,
            String kullaniciAdi,
            String memleket,
            int para,
            String rol,
            boolean acilisGoruldu,
            int toplamYildiz,
            int muhurSayisi,
            int toplamSehirSayisi
    ) {}

    public record SehirDurumu(
            Long id,
            String kod,
            String ad,
            String bolge,
            int sira,
            int yolUcreti,
            String oyunAdi,
            String oyunTuru,
            String kisaBilgi,
            String dedeNotu,
            double haritaX,
            double haritaY,
            String vurguRengi,
            boolean kilitli,
            boolean muhurlu,
            int enIyiYildiz,
            int enYuksekPuan,
            String hatiraAdi,
            String hatiraIkonu
    ) {}

    public record OyunSonucu(
            boolean basarili,
            int puan,
            int sureSn,
            int kalanCan,
            int toplananAltin,
            int dogruTur,
            int hataSayisi
    ) {}

    public record OdulCevabi(
            boolean basarili,
            int yildiz,
            int kazanilanPara,
            int memleketBonusu,
            int guncelPara,
            boolean yeniMuhur,
            boolean yolculukTamamlandi,
            String hatiraAdi,
            String hatiraIkonu,
            String hatiraAciklamasi,
            String ustaYorumu
    ) {}

    public record MuhurKaydi(
            String sehirKodu,
            String sehirAdi,
            String bolge,
            String vurguRengi,
            boolean muhurlu,
            int enIyiYildiz,
            int enYuksekPuan,
            String sonTarih,
            String hatiraAdi,
            String hatiraIkonu,
            String hatiraAciklamasi
    ) {}

    public record PasaportCevabi(
            String oyuncuAdi,
            String memleket,
            int toplamYildiz,
            int muhurSayisi,
            int toplamSehirSayisi,
            boolean yolculukTamamlandi,
            List<MuhurKaydi> yapraklar
    ) {}

    public record SiralamaSatiri(
            int siraNo,
            String kullaniciAdi,
            String memleket,
            int muhurSayisi,
            int toplamYildiz,
            int toplamPuan
    ) {}

    public record SehirGuncellemeIstegi(
            String ad,
            int yolUcreti,
            String oyunAdi,
            String kisaBilgi,
            String dedeNotu
    ) {}

    public record SehirIstatistik(
            String sehirAdi,
            int oynanmaSayisi,
            double ortalamaYildiz,
            int enYuksekPuan
    ) {}

    public record AdminIstatistikCevabi(
            long toplamOyuncu,
            long toplamOyunSayisi,
            List<SehirIstatistik> sehirBazli
    ) {}
}
