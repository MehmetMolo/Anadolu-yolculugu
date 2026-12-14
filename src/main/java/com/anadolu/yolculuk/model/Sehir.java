package com.anadolu.yolculuk.model;

import jakarta.persistence.*;

@Entity
@Table(name = "sehirler")
public class Sehir {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 30)
    private String kod;

    @Column(nullable = false, length = 50)
    private String ad;

    @Column(nullable = false, length = 40)
    private String bolge;

    @Column(nullable = false)
    private int sira;

    @Column(nullable = false)
    private int yolUcreti;

    @Column(nullable = false, length = 80)
    private String oyunAdi;

    @Column(nullable = false, length = 40)
    private String oyunTuru;

    @Column(nullable = false, length = 600)
    private String kisaBilgi;

    @Column(nullable = false, length = 800)
    private String dedeNotu;

    @Column(nullable = false)
    private double haritaX;

    @Column(nullable = false)
    private double haritaY;

    @Column(nullable = false, length = 20)
    private String vurguRengi;

    @Column(nullable = false)
    private boolean aktif = true;

    public Sehir() {
    }

    public Sehir(String kod, String ad, String bolge, int sira, int yolUcreti,
                 String oyunAdi, String oyunTuru, String kisaBilgi, String dedeNotu,
                 double haritaX, double haritaY, String vurguRengi) {
        this.kod = kod;
        this.ad = ad;
        this.bolge = bolge;
        this.sira = sira;
        this.yolUcreti = yolUcreti;
        this.oyunAdi = oyunAdi;
        this.oyunTuru = oyunTuru;
        this.kisaBilgi = kisaBilgi;
        this.dedeNotu = dedeNotu;
        this.haritaX = haritaX;
        this.haritaY = haritaY;
        this.vurguRengi = vurguRengi;
        this.aktif = true;
    }

    public Long getId() { return id; }
    public String getKod() { return kod; }
    public void setKod(String kod) { this.kod = kod; }
    public String getAd() { return ad; }
    public void setAd(String ad) { this.ad = ad; }
    public String getBolge() { return bolge; }
    public void setBolge(String bolge) { this.bolge = bolge; }
    public int getSira() { return sira; }
    public void setSira(int sira) { this.sira = sira; }
    public int getYolUcreti() { return yolUcreti; }
    public void setYolUcreti(int yolUcreti) { this.yolUcreti = yolUcreti; }
    public String getOyunAdi() { return oyunAdi; }
    public void setOyunAdi(String oyunAdi) { this.oyunAdi = oyunAdi; }
    public String getOyunTuru() { return oyunTuru; }
    public void setOyunTuru(String oyunTuru) { this.oyunTuru = oyunTuru; }
    public String getKisaBilgi() { return kisaBilgi; }
    public void setKisaBilgi(String kisaBilgi) { this.kisaBilgi = kisaBilgi; }
    public String getDedeNotu() { return dedeNotu; }
    public void setDedeNotu(String dedeNotu) { this.dedeNotu = dedeNotu; }
    public double getHaritaX() { return haritaX; }
    public void setHaritaX(double haritaX) { this.haritaX = haritaX; }
    public double getHaritaY() { return haritaY; }
    public void setHaritaY(double haritaY) { this.haritaY = haritaY; }
    public String getVurguRengi() { return vurguRengi; }
    public void setVurguRengi(String vurguRengi) { this.vurguRengi = vurguRengi; }
    public boolean isAktif() { return aktif; }
    public void setAktif(boolean aktif) { this.aktif = aktif; }
}
