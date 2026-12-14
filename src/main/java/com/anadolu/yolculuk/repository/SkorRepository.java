package com.anadolu.yolculuk.repository;

import com.anadolu.yolculuk.model.Kullanici;
import com.anadolu.yolculuk.model.Sehir;
import com.anadolu.yolculuk.model.Skor;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface SkorRepository extends JpaRepository<Skor, Long> {
    List<Skor> findByKullanici(Kullanici kullanici);
    List<Skor> findByKullaniciAndSehir(Kullanici kullanici, Sehir sehir);
    List<Skor> findBySehir(Sehir sehir);
}
