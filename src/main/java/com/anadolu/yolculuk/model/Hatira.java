package com.anadolu.yolculuk.model;

import jakarta.persistence.*;

@Entity
@Table(name = "hatiralar")
public class Hatira {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "sehir_id", nullable = false, unique = true)
    private Sehir sehir;

    @Column(nullable = false, length = 80)
    private String ad;

    @Column(nullable = false, length = 30)
    private String ikonKodu;

    @Column(nullable = false, length = 300)
    private String aciklama;

    public Hatira() {
    }

    public Hatira(Sehir sehir, String ad, String ikonKodu, String aciklama) {
        this.sehir = sehir;
        this.ad = ad;
        this.ikonKodu = ikonKodu;
        this.aciklama = aciklama;
    }

    public Long getId() { return id; }
    public Sehir getSehir() { return sehir; }
    public String getAd() { return ad; }
    public void setAd(String ad) { this.ad = ad; }
    public String getIkonKodu() { return ikonKodu; }
    public void setIkonKodu(String ikonKodu) { this.ikonKodu = ikonKodu; }
    public String getAciklama() { return aciklama; }
    public void setAciklama(String aciklama) { this.aciklama = aciklama; }
}
