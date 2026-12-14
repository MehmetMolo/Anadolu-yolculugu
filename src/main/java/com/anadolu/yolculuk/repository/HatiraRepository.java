package com.anadolu.yolculuk.repository;

import com.anadolu.yolculuk.model.Hatira;
import com.anadolu.yolculuk.model.Sehir;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface HatiraRepository extends JpaRepository<Hatira, Long> {
    Optional<Hatira> findBySehir(Sehir sehir);
}
