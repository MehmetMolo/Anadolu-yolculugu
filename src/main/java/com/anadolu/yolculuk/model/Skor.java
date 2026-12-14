package com.anadolu.yolculuk.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "skorlar")
public class Skor {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "kullanici_id", nullable = false)
    private Kullanici kullanici;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "sehir_id", nullable = false)
    private Sehir sehir;

    @Column(nullable = false)
    private int puan;

    @Column(nullable = false)
    private int yildiz;

    @Column(nullable = false)
    private int sureSn;

    @Column(nullable = false)
    private int kalanCan;

    @Column(nullable = false)
    private LocalDateTime tarih = LocalDateTime.now();

    public Skor() {
    }

    public Skor(Kullanici kullanici, Sehir sehir, int puan, int yildiz, int sureSn, int kalanCan) {
        this.kullanici = kullanici;
        this.sehir = sehir;
        this.puan = puan;
        this.yildiz = yildiz;
        this.sureSn = sureSn;
        this.kalanCan = kalanCan;
        this.tarih = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public Kullanici getKullanici() { return kullanici; }
    public Sehir getSehir() { return sehir; }
    public int getPuan() { return puan; }
    public int getYildiz() { return yildiz; }
    public int getSureSn() { return sureSn; }
    public int getKalanCan() { return kalanCan; }
    public LocalDateTime getTarih() { return tarih; }
}
