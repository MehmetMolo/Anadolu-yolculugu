package com.anadolu.yolculuk.repository;

import com.anadolu.yolculuk.model.Kullanici;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface KullaniciRepository extends JpaRepository<Kullanici, Long> {
    Optional<Kullanici> findByKullaniciAdiIgnoreCase(String kullaniciAdi);
    boolean existsByKullaniciAdiIgnoreCase(String kullaniciAdi);
}
