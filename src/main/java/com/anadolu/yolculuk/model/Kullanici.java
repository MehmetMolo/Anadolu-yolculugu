package com.anadolu.yolculuk.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "kullanicilar")
public class Kullanici {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 40)
    private String kullaniciAdi;

    @Column(nullable = false)
    private String sifreHash;

    @Column(length = 50)
    private String memleket;

    @Column(name = "security_answer", length = 120)
    private String securityAnswer;

    @Column(nullable = false)
    private int para = 120;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 15)
    private Rol rol = Rol.OYUNCU;

    @Column(nullable = false)
    private boolean acilisGoruldu = false;

    @Column(nullable = false)
    private LocalDateTime olusturmaTarihi = LocalDateTime.now();

    public Kullanici() {
    }

    public Kullanici(String kullaniciAdi, String sifreHash, String memleket, Rol rol) {
        this(kullaniciAdi, sifreHash, memleket, rol, null);
    }

    public Kullanici(String kullaniciAdi, String sifreHash, String memleket, Rol rol, String securityAnswer) {
        this.kullaniciAdi = kullaniciAdi;
        this.sifreHash = sifreHash;
        this.memleket = memleket;
        this.securityAnswer = securityAnswer;
        this.rol = rol;
        this.para = 120;
        this.acilisGoruldu = false;
        this.olusturmaTarihi = LocalDateTime.now();
    }

    public void paraEkle(int miktar) {
        if (miktar > 0) {
            this.para += miktar;
        }
    }

    public boolean paraHarca(int miktar) {
        if (miktar < 0 || this.para < miktar) {
            return false;
        }
        this.para -= miktar;
        return true;
    }

    public Long getId() { return id; }
    public String getKullaniciAdi() { return kullaniciAdi; }
    public void setKullaniciAdi(String kullaniciAdi) { this.kullaniciAdi = kullaniciAdi; }
    public String getSifreHash() { return sifreHash; }
    public void setSifreHash(String sifreHash) { this.sifreHash = sifreHash; }
    public String getMemleket() { return memleket; }
    public void setMemleket(String memleket) { this.memleket = memleket; }
    public String getSecurityAnswer() { return securityAnswer; }
    public void setSecurityAnswer(String securityAnswer) { this.securityAnswer = securityAnswer; }
    public int getPara() { return para; }
    public void setPara(int para) { this.para = para; }
    public Rol getRol() { return rol; }
    public void setRol(Rol rol) { this.rol = rol; }
    public boolean isAcilisGoruldu() { return acilisGoruldu; }
    public void setAcilisGoruldu(boolean acilisGoruldu) { this.acilisGoruldu = acilisGoruldu; }
    public LocalDateTime getOlusturmaTarihi() { return olusturmaTarihi; }
}
