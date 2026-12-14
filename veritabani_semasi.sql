-- Anadolu Yolculugu - MySQL Veritabani Semasi (Referans / Workbench icin)
-- Not: Spring Boot acildiginda bu veritabanini ve tablolari otomatik olusturur.

CREATE DATABASE IF NOT EXISTS anadolu_yolculugu
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_turkish_ci;

USE anadolu_yolculugu;

CREATE TABLE IF NOT EXISTS kullanicilar (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    kullanici_adi VARCHAR(40) NOT NULL UNIQUE,
    sifre_hash VARCHAR(255) NOT NULL,
    memleket VARCHAR(50),
    security_answer VARCHAR(120),
    para INT NOT NULL DEFAULT 120,
    rol VARCHAR(15) NOT NULL DEFAULT 'OYUNCU',
    acilis_goruldu BIT(1) NOT NULL DEFAULT 0,
    olusturma_tarihi DATETIME NOT NULL
);

-- Mevcut veritabaninda sutun yoksa (uygulama acilisinda otomatik de calisir):
-- ALTER TABLE kullanicilar ADD COLUMN security_answer VARCHAR(120) NULL;

CREATE TABLE IF NOT EXISTS sehirler (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    kod VARCHAR(30) NOT NULL UNIQUE,
    ad VARCHAR(50) NOT NULL,
    bolge VARCHAR(40) NOT NULL,
    sira INT NOT NULL,
    yol_ucreti INT NOT NULL,
    oyun_adi VARCHAR(80) NOT NULL,
    oyun_turu VARCHAR(40) NOT NULL,
    kisa_bilgi VARCHAR(600) NOT NULL,
    dede_notu VARCHAR(800) NOT NULL,
    harita_x DOUBLE NOT NULL,
    harita_y DOUBLE NOT NULL,
    vurgu_rengi VARCHAR(20) NOT NULL,
    aktif BIT(1) NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS hatiralar (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    sehir_id BIGINT NOT NULL UNIQUE,
    ad VARCHAR(80) NOT NULL,
    ikon_kodu VARCHAR(30) NOT NULL,
    aciklama VARCHAR(300) NOT NULL,
    CONSTRAINT fk_hatira_sehir FOREIGN KEY (sehir_id) REFERENCES sehirler(id)
);

CREATE TABLE IF NOT EXISTS skorlar (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    kullanici_id BIGINT NOT NULL,
    sehir_id BIGINT NOT NULL,
    puan INT NOT NULL,
    yildiz INT NOT NULL,
    sure_sn INT NOT NULL,
    kalan_can INT NOT NULL,
    tarih DATETIME NOT NULL,
    CONSTRAINT fk_skor_kullanici FOREIGN KEY (kullanici_id) REFERENCES kullanicilar(id),
    CONSTRAINT fk_skor_sehir FOREIGN KEY (sehir_id) REFERENCES sehirler(id)
);
