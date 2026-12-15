package com.anadolu.yolculuk.config;

import com.zaxxer.hikari.HikariDataSource;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.DriverManager;

/**
 * Akilli veritabani yapilandirmasi:
 * 1) Bilgisayarda MySQL calisiyorsa ve erisilebiliyorsa dogrudan MySQL kullanir.
 * 2) MySQL kurulu/acik degilse, .env olusturulmamissa veya bulut (Docker/Render)
 *    ortaminda DB_MODE=h2 secilmisse hicbir ayar gerektirmeden gomulu dosya tabanli
 *    SQL veritabanini (H2 - MySQL uyumluluk modu) otomatik devreye alir.
 */
@Configuration
public class VeritabaniYapilandirmasi {

    private static final Logger log = LoggerFactory.getLogger(VeritabaniYapilandirmasi.class);

    private static final String GOMULU_H2_URL =
            "jdbc:h2:file:./veri/anadolu_yolculugu;MODE=MySQL;DATABASE_TO_LOWER=TRUE;DEFAULT_NULL_ORDERING=HIGH";

    @Bean
    @Primary
    public DataSource dataSource(
            @Value("${DB_MODE:auto}") String dbModu,
            @Value("${spring.datasource.url:jdbc:mysql://localhost:3306/anadolu_yolculugu?createDatabaseIfNotExist=true&useUnicode=true&characterEncoding=utf8&serverTimezone=Europe/Istanbul}") String mysqlUrl,
            @Value("${DB_USERNAME:root}") String mysqlKullanici,
            @Value("${DB_PASSWORD:}") String mysqlSifre
    ) {
        if (!"h2".equalsIgnoreCase(dbModu) && mysqlErisilebilirMi(mysqlUrl, mysqlKullanici, mysqlSifre)) {
            log.info("[Anadolu Yolculugu] MySQL veritabani baglantisi aktif.");
            HikariDataSource ds = new HikariDataSource();
            ds.setDriverClassName("com.mysql.cj.jdbc.Driver");
            ds.setJdbcUrl(mysqlUrl);
            ds.setUsername(mysqlKullanici);
            ds.setPassword(mysqlSifre);
            ds.setPoolName("AnadoluMySQLPool");
            return ds;
        }

        if ("mysql".equalsIgnoreCase(dbModu)) {
            throw new IllegalStateException("DB_MODE=mysql secildi ancak MySQL sunucusuna baglanilamadi. Lutfen MySQL servisini ve .env sifresini kontrol edin.");
        }

        log.info("[Anadolu Yolculugu] Sifir ayar modu aktif: Gomulu SQL veritabani (./veri/anadolu_yolculugu) kullaniliyor.");
        HikariDataSource h2 = new HikariDataSource();
        h2.setDriverClassName("org.h2.Driver");
        h2.setJdbcUrl(GOMULU_H2_URL);
        h2.setUsername("sa");
        h2.setPassword("");
        h2.setPoolName("AnadoluGomuluPool");
        return h2;
    }

    private boolean mysqlErisilebilirMi(String mysqlUrl, String kullanici, String sifre) {
        try {
            Class.forName("com.mysql.cj.jdbc.Driver");
            String testUrl = mysqlUrl.contains("connectTimeout=")
                    ? mysqlUrl
                    : mysqlUrl + (mysqlUrl.contains("?") ? "&" : "?") + "connectTimeout=2000&socketTimeout=4000";
            DriverManager.setLoginTimeout(2);
            try (Connection ignored = DriverManager.getConnection(testUrl, kullanici, sifre)) {
                return true;
            }
        } catch (Exception e) {
            return false;
        }
    }
}
