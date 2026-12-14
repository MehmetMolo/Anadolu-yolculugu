package com.anadolu.yolculuk.repository;

import com.anadolu.yolculuk.model.Sehir;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface SehirRepository extends JpaRepository<Sehir, Long> {
    List<Sehir> findByAktifTrueOrderBySiraAsc();
    List<Sehir> findAllByOrderBySiraAsc();
    Optional<Sehir> findByKodIgnoreCase(String kod);
}
