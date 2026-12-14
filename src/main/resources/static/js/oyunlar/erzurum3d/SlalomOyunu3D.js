/**
 * ERZURUM 3D SİNEMATİK MİNİ OYUNU: Palandöken Slalom (Three.js)
 * - Sinematik kış güneşi ışıklandırması, hafif dağ sisi, eğimli bembeyaz Ejder Pisti, kenar çam ormanları,
 *   arka planda Palandöken dağ silueti ve ekrana doğru yağan 3D kar parçacıkları
 * - Dinamik 3. şahıs takip kamerası: Kayakçı sağa/sola dönerken (A/D veya Ok tuşları) gövdesi o yöne yatar,
 *   arkasında çift 3D kayak izi ve kar tozu spreyi oluşur
 * - Kırmızı / Mavi 3D Slalom Kapıları (geçince kombo çarpanı + puan + kısa HDR parlama efekti)
 * - 3D Çam Ağaçları ve Kayalar (çarpınca 3 candan 1'i azalır, kamera sarsılır ve 1.5 sn dokunulmazlık verir)
 * - Parlayan 3D Sıcak Çay / Salep Kupaları (5 sn Mavi/Altın Kalkan Aurası + ekstra puan bonusu)
 * - Kayak Ustası Dursun Dadaş sesli tepkileri (mevcut ses.dublajOynat altyapısı ile) ve tam bellek temizliği
 */
import * as THREE from 'three';
import {
    PalandokenOrtam,
    PALANDOKEN_ORTAM_AYARLARI,
    PALANDOKEN_GECE_ORTAM_AYARLARI,
    KarYagisiSistemi,
    ParcacikSistemi,
    hdrRenk
} from './Ortam.js';
import {
    PalandokenPisti,
    pistMerkezX,
    pistYuksekligi,
    pistEgimAcisi,
    ROTA_BOYU,
    PIST_YARI_GENISLIK
} from './Pist.js';
import {
    kayakciOlustur,
    kayakciGuncelle,
    KayakIziSistemi,
    slalomKapisiOlustur,
    slalomKapisiParlat,
    slalomKapisiGuncelle,
    camAgaciOlustur,
    kayaOlustur,
    sicakIcecekOlustur,
    sicakIcecekGuncelle,
    erzurumKaynaklariniTemizle
} from './Modeller.js';

const PIST_MEKAN_DUYURULARI = [
    { z: -15,   baslik: 'EJDER PİSTİ ZİRVESİ · 3176m', alt: 'Kırmızı ve Mavi Slalom Kapılarından Geç' },
    { z: -420,  baslik: 'ÇAMLI YAMAÇ GEÇİDİ',          alt: 'Sıcak Çay ve Salep ile Kalkan Kazan' },
    { z: -920,  baslik: 'PALANDÖKEN DİK İNİŞİ',        alt: 'Hız Artıyor · Komboyu Koru!' },
    { z: -1350, baslik: 'DURSUN DADAŞ DAĞ EVİ',        alt: 'Bitiş Takı Göründü!' }
];

export class SlalomOyunu3D extends window.TemelMiniOyun {
    constructor(canvas, bittiCallback) {
        super(canvas, 'erzurum', bittiCallback);

        this.kapsayici = canvas.parentElement || document.body;
        this.oncekiCanvasStil = {
            position: canvas.style.position,
            zIndex: canvas.style.zIndex,
            background: canvas.style.background
        };
        canvas.style.position = 'relative';
        canvas.style.zIndex = '5';
        canvas.style.background = 'transparent';

        // localStorage üzerinden Gece Modu durumunu kontrol et
        this.geceModu = (() => {
            try {
                return localStorage.getItem('anadolu_gece_modu') === 'true';
            } catch (_) {
                return false;
            }
        })();
        this.hizCarpani = this.geceModu ? 1.15 : 1.0;
        this.altinCarpani = this.geceModu ? 2 : 1;

        // 1) 3D Kış Ortamı (Gündüz veya Yıldızlı Gece + Gece Mavisi Sis + Kafa Lambası), Dağ Pisti ve 3D Kar Yağışı
        const ortamAyarlari = this.geceModu ? PALANDOKEN_GECE_ORTAM_AYARLARI : PALANDOKEN_ORTAM_AYARLARI;
        this.ortam = new PalandokenOrtam(this.kapsayici, ortamAyarlari);
        this.pist = new PalandokenPisti(this.ortam);
        this.karYagisi = new KarYagisiSistemi(this.ortam, 950);
        this.ortam.sahne.add(this.karYagisi.nesne);

        // 2) 3D Kayakçı Karakteri ve Kar Üstü Çift Kayak İzi Sistemi
        this.kayakciMesh = kayakciOlustur(this.geceModu);
        this.ortam.sahne.add(this.kayakciMesh);

        this.kayakIziSistemi = new KayakIziSistemi(165);
        this.ortam.sahne.add(this.kayakIziSistemi.grup);
        this.izZamanlayici = 0;

        const basX = pistMerkezX(0);
        const basY = pistYuksekligi(basX, 0);
        const yanalCarpan = this.geceModu ? 1.10 : 1.0;
        this.kayakci = {
            konum: new THREE.Vector3(basX, basY, 0),
            vx: 0,
            maksVx: 24.5 * yanalCarpan,
            yanalIvme: 82.0 * yanalCarpan,
            hiz: 25.5 * this.hizCarpani,
            baslangicHizi: 25.5 * this.hizCarpani,
            maksHiz: 34.5 * this.hizCarpani,
            yatisAcisi: 0,
            sapmaY: 0,
            egimAcisi: pistEgimAcisi(basX, 0),
            yaricap: 0.72
        };
        this.kayakciMesh.position.copy(this.kayakci.konum);

        // 3) Partikül Sistemleri (Kar Tozu Spreyi, Slalom & Çay Altın Parıltısı, Mavi Kalkan Kıvılcımı)
        this.karTozuSistemi = new ParcacikSistemi(this.ortam, {
            kapasite: 420,
            renk: this.geceModu ? new THREE.Color(0.78, 0.86, 0.98) : new THREE.Color(0.96, 0.98, 1.0),
            katki: false
        });
        this.pariltiSistemi = new ParcacikSistemi(this.ortam, {
            kapasite: 280,
            renk: hdrRenk(0xffe066, 3.6),
            katki: true
        });
        this.kalkanParcacikSistemi = new ParcacikSistemi(this.ortam, {
            kapasite: 220,
            renk: hdrRenk(0x4dabf7, 3.6),
            katki: true
        });
        this.ortam.sahne.add(
            this.karTozuSistemi.nesne,
            this.pariltiSistemi.nesne,
            this.kalkanParcacikSistemi.nesne
        );

        // 4) Kontroller ve Slalom Durumu
        this.tuslar = { sol: false, sag: false };
        this.kombo = 0;
        this.enYuksekKombo = 0;
        this.gecilenKapi = 0;
        this.hataSayisi = 0;

        this.dokunulmazlikSuresi = 0; // Çarpışmada tam 1.5 saniye dokunulmazlık
        this.kalkanSuresi = 0;         // Sıcak Çay / Salep alındığında 5.0 saniye Mavi/Altın kalkan
        this.kalkanTipi = null;

        // 5) Slalom Kapıları, Engeller (Çam & Kaya) ve Güçlendiriciler (Sıcak Çay / Salep)
        this.kapilar = [];
        this.engeller = [];
        this.icecekler = [];

        this.sonrakiKapiZ = -44;
        this.sonKapiOfsetX = 0;
        this.sonrakiKapiRenk = 'kirmizi';

        this.sonrakiEngelZ = -32;
        this.sonrakiIcecekZ = -135;

        // 6) Sinematik Durumlar
        this.perdeDegeri = 1.0;
        this.hasarDegeri = 0;
        this.varisModu = false;
        this.varisSayaci = 0;
        this.dusmeModu = false;
        this.dusmeSayaci = 0;

        this.duyuruIndeks = 0;
        this.aktifDuyuru = null;

        // Diyalogdan kalan bir konuşma sesi varsa oyun başlarken kes (üst üste binmeyi önle)
        if (window.ses) window.ses.konusmayiDurdur();

        // 7) 3. Şahıs Dinamik Takip Kamerası
        this.kameraKonum = new THREE.Vector3(basX + 7.5, basY + 7.2, 14.5);
        this.kameraHedef = new THREE.Vector3(basX, basY + 0.5, -20);
        this.kameraYatayEgilim = 0;
        this.ortam.kamera.position.copy(this.kameraKonum);
        this.ortam.kamera.lookAt(this.kameraHedef);

        this._geciciV = new THREE.Vector3();

        if (this.geceModu) {
            const hedefZ = -30;
            const hedefX = pistMerkezX(hedefZ);
            this.ortam.kafaLambasiTakipEt(
                basX, basY + 2.22, -0.35,
                hedefX, pistYuksekligi(hedefX, hedefZ) + 0.55, hedefZ
            );
        }

        this.baslangicParkurunuKur();
        this.kontrolleriBagla();
        this.cozunurlukAyarla();
    }

    cozunurlukAyarla() {
        const w = Math.max(640, this.kapsayici ? this.kapsayici.clientWidth : window.innerWidth);
        const h = Math.max(360, this.kapsayici ? this.kapsayici.clientHeight : window.innerHeight);
        this.genislik = 1280;
        this.yukseklik = Math.round(1280 * (h / w));
        super.cozunurlukAyarla();
        if (this.ortam) this.ortam.boyutla();
    }

    kontrolleriBagla() {
        this.olayEkle(window, 'resize', () => this.cozunurlukAyarla());

        this.olayEkle(window, 'keydown', (e) => {
            if (document.body.classList.contains('sinema-modu')) return;
            if (e.code === 'ArrowLeft' || e.code === 'KeyA' || e.key === 'a' || e.key === 'A') {
                this.tuslar.sol = true;
                if (e.code === 'ArrowLeft') e.preventDefault();
            } else if (e.code === 'ArrowRight' || e.code === 'KeyD' || e.key === 'd' || e.key === 'D') {
                this.tuslar.sag = true;
                if (e.code === 'ArrowRight') e.preventDefault();
            }
        });

        this.olayEkle(window, 'keyup', (e) => {
            if (e.code === 'ArrowLeft' || e.code === 'KeyA' || e.key === 'a' || e.key === 'A') {
                this.tuslar.sol = false;
            } else if (e.code === 'ArrowRight' || e.code === 'KeyD' || e.key === 'd' || e.key === 'D') {
                this.tuslar.sag = false;
            }
        });

        this.olayEkle(window, 'blur', () => {
            this.tuslar.sol = false;
            this.tuslar.sag = false;
        });
    }

    komboCarpaniGetir() {
        if (this.kombo <= 1) return 1;
        return Math.min(5, this.kombo);
    }

    ilerlemeOrani() {
        return THREE.MathUtils.clamp(-this.kayakci.konum.z / ROTA_BOYU, 0, 1);
    }

    ilerlemeMetni() {
        const yuzde = Math.min(100, Math.round(this.ilerlemeOrani() * 100));
        const carpan = this.komboCarpaniGetir();
        const kalkanMetni = this.kalkanSuresi > 0 ? ` · 🛡️ ${this.kalkanSuresi.toFixed(1)}sn` : '';
        return `Ejder Pisti %${yuzde} · x${carpan}${kalkanMetni}`;
    }

    ekranaYansit(x, y, z) {
        this._geciciV.set(x, y, z).project(this.ortam.kamera);
        return {
            x: THREE.MathUtils.clamp((this._geciciV.x * 0.5 + 0.5) * this.genislik, 140, this.genislik - 140),
            y: THREE.MathUtils.clamp((-this._geciciV.y * 0.5 + 0.5) * this.yukseklik, 100, this.yukseklik - 95)
        };
    }

    // -----------------------------------------------------------------------
    // PARKUR ÜRETİMİ: Slalom Kapıları, 3D Çam/Kaya Engelleri ve Sıcak Çay/Salep
    // -----------------------------------------------------------------------
    baslangicParkurunuKur() {
        while (this.sonrakiKapiZ > -420) {
            this.slalomKapisiUret(this.sonrakiKapiZ);
            this.sonrakiKapiZ -= 38;
        }
        while (this.sonrakiEngelZ > -420) {
            this.engelDalgasiUret(this.sonrakiEngelZ);
            this.sonrakiEngelZ -= 21;
        }
        while (this.sonrakiIcecekZ > -450) {
            this.sicakIcecekUret(this.sonrakiIcecekZ);
            this.sonrakiIcecekZ -= 185 + Math.random() * 45;
        }
    }

    slalomKapisiUret(zKonum) {
        if (zKonum < -ROTA_BOYU + 42) return;

        const genislik = 7.6;
        const maksOfset = PIST_YARI_GENISLIK - 7.0;

        // Bir önceki kapının ters yönüne kıvrılarak akıcı S-slalom ritmi oluşturur
        const yon = this.sonKapiOfsetX > 0 ? -1 : 1;
        const sapma = (5.5 + Math.random() * 7.5) * (Math.random() < 0.82 ? yon : -yon);
        const ofsetX = THREE.MathUtils.clamp(this.sonKapiOfsetX + sapma, -maksOfset, maksOfset);
        this.sonKapiOfsetX = ofsetX;

        const mx = pistMerkezX(zKonum) + ofsetX;
        const my = pistYuksekligi(mx, zKonum);
        const renk = this.sonrakiKapiRenk;
        this.sonrakiKapiRenk = renk === 'kirmizi' ? 'mavi' : 'kirmizi';

        const mesh = slalomKapisiOlustur(this.ortam.sahne, renk, genislik, pistYuksekligi, mx, zKonum);
        mesh.position.set(mx, my, zKonum);
        this.ortam.sahne.add(mesh);

        this.kapilar.push({
            mesh,
            x: mx,
            y: my,
            z: zKonum,
            genislik,
            renk,
            faz: Math.random() * Math.PI * 2,
            kontrolEdildi: false
        });
    }

    kapiKoridorundaMi(x, z, tamponX = 5.4, tamponZ = 10.5) {
        for (let i = 0; i < this.kapilar.length; i++) {
            const k = this.kapilar[i];
            if (Math.abs(k.z - z) < tamponZ && Math.abs(k.x - x) < (k.genislik * 0.5 + tamponX)) {
                return true;
            }
        }
        return false;
    }

    engelDalgasiUret(zKonum) {
        if (zKonum < -ROTA_BOYU + 48) return;

        const ilerleme = THREE.MathUtils.clamp(-zKonum / ROTA_BOYU, 0, 1);
        const adet = (ilerleme > 0.25 && Math.random() < 0.55) ? 2 : 1;
        const pistMerkezi = pistMerkezX(zKonum);

        for (let n = 0; n < adet; n++) {
            let secilenX = null;
            const z = zKonum - n * (5 + Math.random() * 6);

            for (let deneme = 0; deneme < 9; deneme++) {
                const ofset = (Math.random() * 2 - 1) * (PIST_YARI_GENISLIK - 3.4);
                const adayX = pistMerkezi + ofset;
                if (this.kapiKoridorundaMi(adayX, z, 4.8, 11.5)) continue;
                const engelYakin = this.engeller.some(e => Math.hypot(e.x - adayX, e.z - z) < 6.5);
                if (!engelYakin) {
                    secilenX = adayX;
                    break;
                }
            }
            if (secilenX === null) continue;

            const camMi = Math.random() < 0.60;
            const olcek = 0.88 + Math.random() * 0.30;
            const varyant = Math.floor(Math.random() * 4);
            const mesh = camMi
                ? camAgaciOlustur(this.ortam.sahne, olcek)
                : kayaOlustur(this.ortam.sahne, olcek, varyant);

            const y = pistYuksekligi(secilenX, z) - 0.15;
            mesh.position.set(secilenX, y, z);
            mesh.rotation.y = Math.random() * Math.PI * 2;
            this.ortam.sahne.add(mesh);

            this.engeller.push({
                mesh,
                tip: camMi ? 'cam' : 'kaya',
                x: secilenX,
                y,
                z,
                yaricap: (camMi ? 1.25 : 1.38) * olcek,
                carpildi: false
            });
        }
    }

    sicakIcecekUret(zKonum) {
        if (zKonum < -ROTA_BOYU + 65) return;

        const pistMerkezi = pistMerkezX(zKonum);
        let secilenX = pistMerkezi;

        for (let deneme = 0; deneme < 10; deneme++) {
            const adayX = pistMerkezi + (Math.random() * 2 - 1) * (PIST_YARI_GENISLIK - 6.5);
            const engelYakin = this.engeller.some(e => Math.hypot(e.x - adayX, e.z - zKonum) < 5.5);
            if (!engelYakin) {
                secilenX = adayX;
                break;
            }
        }

        const tip = Math.random() < 0.54 ? 'cay' : 'salep';
        const y = pistYuksekligi(secilenX, zKonum);
        const mesh = sicakIcecekOlustur(this.ortam.sahne, tip);
        mesh.position.set(secilenX, y, zKonum);
        this.ortam.sahne.add(mesh);

        this.icecekler.push({
            mesh,
            tip,
            x: secilenX,
            y,
            z: zKonum,
            faz: Math.random() * Math.PI * 2,
            alindi: false
        });
    }

    engelBelleginiTemizle(engel) {
        if (engel && engel.mesh && engel.mesh.userData && engel.mesh.userData._ozelKayaGeo) {
            engel.mesh.userData._ozelKayaGeo.forEach(g => g.dispose());
            engel.mesh.userData._ozelKayaGeo = null;
        }
    }

    kapiBelleginiTemizle(kapi) {
        if (!kapi || !kapi.mesh || !kapi.mesh.userData) return;
        const u = kapi.mesh.userData;
        if (u.bayrakMeshleri) {
            u.bayrakMeshleri.forEach(b => { if (b.mesh && b.mesh.geometry) b.mesh.geometry.dispose(); });
        }
        if (u.seritMal) u.seritMal.dispose();
        if (u.parlamaMal) u.parlamaMal.dispose();
    }

    // -----------------------------------------------------------------------
    // ANA OYUN DÖNGÜSÜ VE KAYAK FİZİĞİ
    // -----------------------------------------------------------------------
    guncelle(dt) {
        if (!this.ortam) return;
        this._sonDt = dt;
        const zaman = this.gecenSure;

        // Açılış siyah perde açılması
        if (this.perdeDegeri > 0 && !this.varisModu && !this.dusmeModu) {
            this.perdeDegeri = Math.max(0, this.perdeDegeri - dt * 1.05);
            this.ortam.perde = this.perdeDegeri;
        }

        if (this.hasarDegeri > 0) {
            this.hasarDegeri = Math.max(0, this.hasarDegeri - dt * 1.75);
            this.ortam.hasar = this.hasarDegeri;
        }

        if (this.dokunulmazlikSuresi > 0) {
            this.dokunulmazlikSuresi = Math.max(0, this.dokunulmazlikSuresi - dt);
        }
        if (this.kalkanSuresi > 0) {
            this.kalkanSuresi = Math.max(0, this.kalkanSuresi - dt);
            if (this.kalkanSuresi <= 0) this.kalkanTipi = null;
        }
        this.ortam.kalkan = this.kalkanSuresi > 0 ? Math.min(1, this.kalkanSuresi * 0.8) : 0;

        // Bitiş Dağ Evi Varış Sekansı
        if (this.varisModu) {
            this.varisSayaci += dt;
            this.kayakci.hiz = THREE.MathUtils.lerp(this.kayakci.hiz, 6.5, Math.min(1, dt * 2.5));
            this.kayakci.vx = THREE.MathUtils.lerp(this.kayakci.vx, 0, Math.min(1, dt * 3.5));
            this.kayakci.konum.z -= this.kayakci.hiz * dt;
            this.kayakci.konum.x += this.kayakci.vx * dt;
            this.kayakci.konum.y = pistYuksekligi(this.kayakci.konum.x, this.kayakci.konum.z);

            this.kayakciyiGorselGuncelle(dt, zaman);
            this.dunyaVeEfektleriGuncelle(dt, zaman);
            this.kamerayiGuncelle(dt, zaman);

            if (this.varisSayaci >= 1.55) {
                this.puan += this.can * 75;
                if (window.ses) window.ses.zafer();
                this.oyunuBitirSonucla(true);
            }
            return;
        }

        // Can Bittiğinde Dramatik Yavaşlama
        if (this.dusmeModu) {
            this.dusmeSayaci += dt;
            this.kayakci.hiz = Math.max(0, this.kayakci.hiz - dt * 32);
            this.kayakci.konum.z -= this.kayakci.hiz * dt;
            this.kayakci.konum.y = pistYuksekligi(this.kayakci.konum.x, this.kayakci.konum.z);
            this.perdeDegeri = Math.min(0.68, this.dusmeSayaci * 0.82);
            this.ortam.perde = this.perdeDegeri;

            this.kayakciyiGorselGuncelle(dt, zaman);
            this.dunyaVeEfektleriGuncelle(dt, zaman);
            this.kamerayiGuncelle(dt, zaman);

            if (this.dusmeSayaci >= 0.82) {
                this.oyunuBitirSonucla(false);
            }
            return;
        }

        // Bitiş Takına Ulaşıldı mı?
        if (this.kayakci.konum.z <= -ROTA_BOYU) {
            this.varisModu = true;
            this.varisSayaci = 0;
            const p = this.ekranaYansit(this.kayakci.konum.x, this.kayakci.konum.y + 3.2, this.kayakci.konum.z - 6);
            this.ucanYaziEkle('✦ PALANDÖKEN BİTİŞ HATTINA VARDIN! ✦', p.x, p.y, '#FFE066');
            return;
        }

        // --- 1) İNİŞ HIZI VE DİNAMİK FOV (Gece Modunda +%15 daha hızlı ve zorlu)
        const ilerleme = this.ilerlemeOrani();
        const kalkanHizBonusu = (this.kalkanSuresi > 0 ? 2.2 : 0) * this.hizCarpani;
        const hedefHiz = this.kayakci.baslangicHizi + ilerleme * (this.kayakci.maksHiz - this.kayakci.baslangicHizi) + kalkanHizBonusu;
        this.kayakci.hiz = THREE.MathUtils.lerp(this.kayakci.hiz, hedefHiz, 1 - Math.exp(-dt * 3.5));

        const hedefFov = 60 + ilerleme * 3.5 + (this.kalkanSuresi > 0 ? 1.8 : 0) + (this.geceModu ? 1.5 : 0);
        this.ortam.fovAyarla(THREE.MathUtils.lerp(this.ortam.kamera.fov, hedefFov, 1 - Math.exp(-dt * 4.0)));

        // --- 2) SAĞA / SOLA SLALOM HAREKETİ VE GÖVDE YATIŞI
        const yon = (this.tuslar.sag ? 1 : 0) - (this.tuslar.sol ? 1 : 0);
        if (yon !== 0) {
            this.kayakci.vx += yon * this.kayakci.yanalIvme * dt;
        } else {
            this.kayakci.vx *= Math.exp(-dt * 7.2);
            if (Math.abs(this.kayakci.vx) < 0.15) this.kayakci.vx = 0;
        }
        this.kayakci.vx = THREE.MathUtils.clamp(this.kayakci.vx, -this.kayakci.maksVx, this.kayakci.maksVx);

        this.kayakci.konum.x += this.kayakci.vx * dt;
        this.kayakci.konum.z -= this.kayakci.hiz * dt;

        // Pist kenarı yumuşak sınır tutucu
        const pistMerkezi = pistMerkezX(this.kayakci.konum.z);
        const maksKenar = PIST_YARI_GENISLIK - 2.2;
        const farkX = this.kayakci.konum.x - pistMerkezi;
        if (farkX < -maksKenar) {
            this.kayakci.konum.x = pistMerkezi - maksKenar;
            this.kayakci.vx = Math.max(0, this.kayakci.vx * -0.25);
        } else if (farkX > maksKenar) {
            this.kayakci.konum.x = pistMerkezi + maksKenar;
            this.kayakci.vx = Math.min(0, this.kayakci.vx * -0.25);
        }

        this.kayakci.konum.y = pistYuksekligi(this.kayakci.konum.x, this.kayakci.konum.z);

        // Kayma mesafesi sürekli akış puanı
        this.puan += dt * 7.5 * this.komboCarpaniGetir();

        // Mekan duyuruları
        this.duyurulariKontrolEt(dt);

        // İlerideki parkur elemanlarını üret
        const uretimUfku = this.kayakci.konum.z - 420;
        while (this.sonrakiKapiZ > uretimUfku) {
            this.slalomKapisiUret(this.sonrakiKapiZ);
            this.sonrakiKapiZ -= THREE.MathUtils.lerp(39, 33, ilerleme);
        }
        while (this.sonrakiEngelZ > uretimUfku) {
            this.engelDalgasiUret(this.sonrakiEngelZ);
            this.sonrakiEngelZ -= THREE.MathUtils.lerp(22, 16.5, ilerleme);
        }
        while (this.sonrakiIcecekZ > uretimUfku) {
            this.sicakIcecekUret(this.sonrakiIcecekZ);
            this.sonrakiIcecekZ -= 185 + Math.random() * 45;
        }

        // Kayakçı görsel yatışı, slalom kapıları, engeller ve sıcak içecek kontrolleri
        this.kayakciyiGorselGuncelle(dt, zaman);
        this.slalomKapilariniGuncelle(dt, zaman);
        this.engelleriKontrolEt();
        if (this.dusmeModu) return;
        this.sicakIcecekleriGuncelle(zaman);

        // Kayak izi, kar tozu spreyi, yağan kar ve takip kamerası
        this.dunyaVeEfektleriGuncelle(dt, zaman);
        this.kamerayiGuncelle(dt, zaman);
    }

    oyunuBitirSonucla(basarili) {
        const hamToplananAltin = this.toplananAltin;
        const altinCarpani = this.geceModu ? 2 : 1;
        this.toplananAltin = hamToplananAltin * altinCarpani;
        this.bitir(basarili, {
            dogruTur: this.gecilenKapi,
            hataSayisi: this.hataSayisi,
            geceModu: this.geceModu,
            altinCarpani,
            hamToplananAltin
        });
    }

    duyurulariKontrolEt(dt) {
        while (
            this.duyuruIndeks < PIST_MEKAN_DUYURULARI.length &&
            this.kayakci.konum.z <= PIST_MEKAN_DUYURULARI[this.duyuruIndeks].z
        ) {
            const idx = this.duyuruIndeks++;
            const m = PIST_MEKAN_DUYURULARI[idx];
            const baslik = (this.geceModu && idx === 0)
                ? 'EJDER PİSTİ GECE KAYAĞI · 3176m'
                : m.baslik;
            const alt = (this.geceModu && idx === 0)
                ? 'Kafa Lambası Aktif · +%15 Hız · 2x Altın Ödülü'
                : m.alt;
            this.aktifDuyuru = { baslik, alt, sure: 0, toplam: 3.4 };
        }
        if (this.aktifDuyuru) {
            this.aktifDuyuru.sure += dt;
            if (this.aktifDuyuru.sure >= this.aktifDuyuru.toplam) {
                this.aktifDuyuru = null;
            }
        }
    }

    kayakciyiGorselGuncelle(dt, zaman) {
        const k = this.kayakci;
        this.kayakciMesh.position.copy(k.konum);

        // Dönüş yönüne doğru doğal gövde yatışı (sağa dönerken sağa -Z roll, sola dönerken sola +Z roll)
        const normVx = k.vx / k.maksVx;
        const hedefYatis = -normVx * 0.44;
        const hedefSapmaY = -normVx * 0.34;
        const hedefEgim = pistEgimAcisi(k.konum.x, k.konum.z);

        k.yatisAcisi = THREE.MathUtils.lerp(k.yatisAcisi, hedefYatis, 1 - Math.exp(-dt * 10.5));
        k.sapmaY = THREE.MathUtils.lerp(k.sapmaY, hedefSapmaY, 1 - Math.exp(-dt * 9.5));
        k.egimAcisi = THREE.MathUtils.lerp(k.egimAcisi, hedefEgim, 1 - Math.exp(-dt * 8.0));

        const hizOrani = (k.hiz - k.baslangicHizi) / Math.max(1, k.maksHiz - k.baslangicHizi);
        kayakciGuncelle(this.kayakciMesh, dt, zaman, {
            egimAcisi: k.egimAcisi,
            yatisAcisi: k.yatisAcisi,
            sapmaY: k.sapmaY,
            hizOrani,
            kalkanSuresi: this.kalkanSuresi,
            kalkanTipi: this.kalkanTipi,
            dokunulmazlikSuresi: this.dokunulmazlikSuresi
        });
    }

    slalomKapilariniGuncelle(dt, zaman) {
        const kx = this.kayakci.konum.x;
        const kz = this.kayakci.konum.z;

        for (let i = this.kapilar.length - 1; i >= 0; i--) {
            const kapi = this.kapilar[i];

            if (kapi.z > kz + 28) {
                this.ortam.sahne.remove(kapi.mesh);
                this.kapiBelleginiTemizle(kapi);
                this.kapilar.splice(i, 1);
                continue;
            }

            slalomKapisiGuncelle(kapi.mesh, dt, zaman, kapi.faz);

            // Kayakçı kapı hizasını geçtiğinde slalom geçiş kontrolü
            if (!kapi.kontrolEdildi && kz <= kapi.z) {
                kapi.kontrolEdildi = true;
                const yariAralik = kapi.genislik * 0.5 + 0.55;

                if (Math.abs(kx - kapi.x) <= yariAralik) {
                    this.kombo++;
                    this.enYuksekKombo = Math.max(this.enYuksekKombo, this.kombo);
                    this.gecilenKapi++;

                    const carpan = this.komboCarpaniGetir();
                    const kazanilan = 50 * carpan;
                    this.puan += kazanilan;

                    // 1) Kapıda kısa 3D HDR parlama halkası efekti
                    slalomKapisiParlat(kapi.mesh, carpan);

                    // 2) Kıvılcım patlaması
                    for (let p = 0; p < 18; p++) {
                        const a = (p / 18) * Math.PI * 2;
                        const h = 3.5 + Math.random() * 6.5;
                        this.pariltiSistemi.yay({
                            x: kx + Math.cos(a) * 0.8,
                            y: this.kayakci.konum.y + 1.3,
                            z: kapi.z,
                            vx: Math.cos(a) * h,
                            vy: 2.2 + Math.random() * 4.5,
                            vz: Math.sin(a) * 2.5 - this.kayakci.hiz * 0.35,
                            omur: 0.48 + Math.random() * 0.25,
                            b0: 0.95,
                            b1: 0.20,
                            a0: 1.0,
                            yercekimi: 6
                        });
                    }

                    if (window.ses) window.ses.kaseNotasi(Math.min(4, carpan - 1));

                    const ekran = this.ekranaYansit(kx, this.kayakci.konum.y + 2.6, kz - 2);
                    const etiket = carpan > 1 ? `+${kazanilan} · x${carpan} KOMBO!` : `+${kazanilan} Slalom!`;
                    this.ucanYaziEkle(etiket, ekran.x, ekran.y, carpan >= 3 ? '#FFE066' : '#8CE99A');
                } else {
                    if (this.kombo > 1) {
                        const ekran = this.ekranaYansit(kx, this.kayakci.konum.y + 2.4, kz - 2);
                        this.ucanYaziEkle('Kapı Kaçtı · Kombo Sıfırlandı', ekran.x, ekran.y, '#FFC078');
                    }
                    this.kombo = 0;
                }
            }
        }
    }

    engelleriKontrolEt() {
        const kx = this.kayakci.konum.x;
        const kz = this.kayakci.konum.z;

        for (let i = this.engeller.length - 1; i >= 0; i--) {
            const e = this.engeller[i];

            if (e.z > kz + 26) {
                this.ortam.sahne.remove(e.mesh);
                this.engelBelleginiTemizle(e);
                this.engeller.splice(i, 1);
                continue;
            }

            if (e.carpildi) continue;
            const dz = Math.abs(e.z - kz);
            if (dz > 2.8) continue;

            const mesafe = Math.hypot(e.x - kx, e.z - kz);
            if (mesafe <= this.kayakci.yaricap + e.yaricap * 0.78) {
                if (this.kalkanSuresi > 0) {
                    // 5 sn Mavi/Altın Kalkan aktif: engeli savuşturur ve bonus puan verir!
                    e.carpildi = true;
                    this.puan += 35;
                    if (window.ses) window.ses.tiklama();

                    for (let p = 0; p < 20; p++) {
                        const a = Math.random() * Math.PI * 2;
                        const h = 4 + Math.random() * 8;
                        this.kalkanParcacikSistemi.yay({
                            x: e.x,
                            y: e.y + 1.4,
                            z: e.z,
                            vx: Math.cos(a) * h,
                            vy: 2.5 + Math.random() * 5.5,
                            vz: Math.sin(a) * h,
                            omur: 0.55 + Math.random() * 0.25,
                            b0: 1.1,
                            b1: 0.25,
                            a0: 1.0,
                            yercekimi: 8
                        });
                    }

                    const ekran = this.ekranaYansit(kx, this.kayakci.konum.y + 2.8, kz);
                    this.ucanYaziEkle('🛡️ Kalkan Korudu! +35', ekran.x, ekran.y, '#74C0FC');

                    this.ortam.sahne.remove(e.mesh);
                    this.engelBelleginiTemizle(e);
                    this.engeller.splice(i, 1);
                } else if (this.dokunulmazlikSuresi <= 0) {
                    // Çarpışma: 3 candan 1'i azalır, kamera hafifçe sarsılır ve 1.5 sn dokunulmazlık verilir
                    e.carpildi = true;
                    this.can--;
                    this.hataSayisi++;
                    this.kombo = 0;
                    this.dokunulmazlikSuresi = 1.5;
                    this.hasarDegeri = 0.88;
                    this.ortam.hasar = this.hasarDegeri;
                    this.sarsintiTetikle(10, 0.36);

                    // Engelin yanına doğru yumuşak sekme
                    const itmeYonu = kx >= e.x ? 1 : -1;
                    this.kayakci.vx = itmeYonu * 13.5;
                    this.kayakci.hiz = Math.max(18.5 * this.hizCarpani, this.kayakci.hiz * 0.78);

                    if (window.ses) window.ses.hasar();

                    // Kar saçılma patlaması
                    for (let p = 0; p < 26; p++) {
                        const a = Math.random() * Math.PI * 2;
                        const h = 3.5 + Math.random() * 8.5;
                        this.karTozuSistemi.yay({
                            x: kx,
                            y: this.kayakci.konum.y + 1.0,
                            z: kz,
                            vx: Math.cos(a) * h,
                            vy: 2.8 + Math.random() * 5.8,
                            vz: Math.sin(a) * h,
                            omur: 0.65 + Math.random() * 0.35,
                            b0: 0.85,
                            b1: 2.1,
                            a0: 0.9,
                            yercekimi: 12
                        });
                    }

                    const ekran = this.ekranaYansit(kx, this.kayakci.konum.y + 2.8, kz);
                    this.ucanYaziEkle('Çarpışma! -1 ♥', ekran.x, ekran.y, '#FF8787');

                    if (this.can <= 0) {
                        this.kayakciMesh.userData.yatisGrubu.visible = true;
                        this.dusmeModu = true;
                        this.dusmeSayaci = 0;
                        return;
                    }
                }
            }
        }
    }

    sicakIcecekleriGuncelle(zaman) {
        const kx = this.kayakci.konum.x;
        const kz = this.kayakci.konum.z;

        for (let i = this.icecekler.length - 1; i >= 0; i--) {
            const ic = this.icecekler[i];

            if (ic.z > kz + 24) {
                this.ortam.sahne.remove(ic.mesh);
                this.icecekler.splice(i, 1);
                continue;
            }

            sicakIcecekGuncelle(ic.mesh, zaman, ic.faz);

            if (!ic.alindi && Math.hypot(ic.x - kx, ic.z - kz) <= 2.35) {
                ic.alindi = true;
                this.kalkanSuresi = 5.0; // 5 saniyelik Mavi / Altın koruyucu kalkan aurası
                this.kalkanTipi = ic.tip;

                const carpan = this.komboCarpaniGetir();
                const bonus = (ic.tip === 'cay' ? 100 : 160) * carpan;
                this.puan += bonus;
                this.toplananAltin += ic.tip === 'cay' ? 3 : 5;

                if (window.ses) window.ses.altin();

                // Mavi ve altın aura kıvılcım patlaması
                for (let p = 0; p < 22; p++) {
                    const a = (p / 22) * Math.PI * 2;
                    const h = 3.5 + Math.random() * 6.5;
                    const sistem = p % 2 === 0 ? this.pariltiSistemi : this.kalkanParcacikSistemi;
                    sistem.yay({
                        x: ic.x,
                        y: ic.y + 1.1,
                        z: ic.z,
                        vx: Math.cos(a) * h,
                        vy: 2.5 + Math.random() * 5.0,
                        vz: Math.sin(a) * h - this.kayakci.hiz * 0.35,
                        omur: 0.58 + Math.random() * 0.3,
                        b0: 1.05,
                        b1: 0.22,
                        a0: 1.0,
                        yercekimi: 5
                    });
                }

                const ekran = this.ekranaYansit(ic.x, ic.y + 2.8, ic.z);
                const metin = ic.tip === 'cay'
                    ? `☕ Erzurum Çayı! 5sn Kalkan +${bonus}`
                    : `🥛 Sıcak Salep! 5sn Kalkan +${bonus}`;
                this.ucanYaziEkle(metin, ekran.x, ekran.y, '#FFE066');

                this.ortam.sahne.remove(ic.mesh);
                this.icecekler.splice(i, 1);
            }
        }
    }

    // -----------------------------------------------------------------------
    // KAYAK İZİ, KAR TOZU EFEKTİ, 3D KAR YAĞIŞI VE DİNAMİK 3. ŞAHIS KAMERA
    // -----------------------------------------------------------------------
    dunyaVeEfektleriGuncelle(dt, zaman) {
        const k = this.kayakci;

        // 1) Kar üzerinde çift 3D kayak izi noktası ekle
        this.izZamanlayici -= dt;
        if (this.izZamanlayici <= 0 && k.hiz > 4) {
            this.izZamanlayici = 0.028;
            this.kayakIziSistemi.noktaEkle(k.konum.x, k.konum.z, k.sapmaY, pistYuksekligi);
        }
        this.kayakIziSistemi.guncelle(dt);

        // 2) Kayakların arkasından ve keskin dönüş kenarlarından savrulan 3D Kar Tozu Spreyi
        const donusSiddeti = Math.abs(k.vx) / k.maksVx;
        const spreyIhtimali = dt * (22 + donusSiddeti * 55);
        if (k.hiz > 8 && Math.random() < Math.min(0.96, spreyIhtimali)) {
            const spreyYon = k.vx >= 0 ? -1 : 1; // dönüşün dış kenarına doğru kar tozu savrulur
            const adet = donusSiddeti > 0.35 ? 2 : 1;
            for (let s = 0; s < adet; s++) {
                const yanKayma = donusSiddeti > 0.2 ? spreyYon * 0.35 : (Math.random() < 0.5 ? -0.34 : 0.34);
                this.karTozuSistemi.yay({
                    x: k.konum.x + yanKayma + (Math.random() - 0.5) * 0.25,
                    y: k.konum.y + 0.16,
                    z: k.konum.z + 0.85 + Math.random() * 0.35,
                    vx: spreyYon * (1.2 + donusSiddeti * 5.8) + (Math.random() - 0.5) * 1.4,
                    vy: 1.1 + donusSiddeti * 2.4 + Math.random() * 1.4,
                    vz: 2.5 + Math.random() * 3.0,
                    omur: 0.42 + Math.random() * 0.26,
                    b0: 0.45 + donusSiddeti * 0.35,
                    b1: 1.35 + donusSiddeti * 0.85,
                    a0: 0.48 + donusSiddeti * 0.34,
                    yercekimi: 7.5
                });
            }
        }

        // Kalkan aktifken kayakçı etrafında süzülen mavi-altın enerji parıltıları
        if (this.kalkanSuresi > 0 && Math.random() < Math.min(0.9, dt * 26)) {
            const a = Math.random() * Math.PI * 2;
            const sistem = Math.random() < 0.5 ? this.kalkanParcacikSistemi : this.pariltiSistemi;
            sistem.yay({
                x: k.konum.x + Math.cos(a) * 1.3,
                y: k.konum.y + 0.7 + Math.random() * 1.2,
                z: k.konum.z + Math.sin(a) * 1.3,
                vx: (Math.random() - 0.5) * 1.5,
                vy: 1.8 + Math.random() * 2.0,
                vz: -k.hiz * 0.5,
                omur: 0.38 + Math.random() * 0.2,
                b0: 0.55,
                b1: 0.15,
                a0: 0.85
            });
        }

        this.karTozuSistemi.guncelle(dt);
        this.pariltiSistemi.guncelle(dt);
        this.kalkanParcacikSistemi.guncelle(dt);

        // 3) Ekrana doğru yağan 3D kar parçacıkları, dağ silueti, güneş/ay ve kafa lambası takibi
        this.karYagisi.guncelle(dt, zaman, this.ortam.kamera.position);
        this.pist.guncelle(zaman, k.konum);
        this.ortam.isiklariTakipEt(k.konum);

        if (this.geceModu) {
            const kaynakX = k.konum.x - Math.sin(k.sapmaY) * 0.24;
            const kaynakY = k.konum.y + 2.22;
            const kaynakZ = k.konum.z - 0.34;

            const hedefZ = k.konum.z - 32.0;
            const yanalBakis = -Math.sin(k.sapmaY) * 24.0 + (k.vx / k.maksVx) * 5.0;
            const hedefX = k.konum.x + yanalBakis;
            const hedefY = pistYuksekligi(hedefX, hedefZ) + 0.55;

            this.ortam.kafaLambasiTakipEt(kaynakX, kaynakY, kaynakZ, hedefX, hedefY, hedefZ);
        }
    }

    kamerayiGuncelle(dt, zaman) {
        const girisOran = yumusakGecis(0, 1.8, zaman);
        const k = this.kayakci;

        let hedefKamX, hedefKamY, hedefKamZ;
        let bakisX, bakisY, bakisZ;

        if (this.varisModu) {
            // Bitiş Dağ Evi & Dursun Dadaş zafer panoraması
            hedefKamX = k.konum.x - 5.5;
            hedefKamY = k.konum.y + 4.8;
            hedefKamZ = k.konum.z + 11.5;
            bakisX = k.konum.x + 3.5;
            bakisY = k.konum.y + 2.2;
            bakisZ = k.konum.z - 12.0;
        } else {
            // Kayakçının arkasından takip eden dinamik 3. şahıs iniş kamerası
            const takipX = k.konum.x - k.vx * 0.085;
            const takipZ = k.konum.z + 9.6 + (k.hiz - k.baslangicHizi) * 0.14;
            const takipY = k.konum.y + 4.65;

            hedefKamX = THREE.MathUtils.lerp(k.konum.x + 6.5, takipX, girisOran);
            hedefKamY = THREE.MathUtils.lerp(k.konum.y + 6.8, takipY, girisOran);
            hedefKamZ = THREE.MathUtils.lerp(k.konum.z + 13.5, takipZ, girisOran);

            bakisZ = k.konum.z - 19.0;
            bakisX = k.konum.x + k.vx * 0.20;
            bakisY = pistYuksekligi(bakisX, bakisZ) + 2.1;
        }

        const yumusatma = 1 - Math.exp(-dt * 7.2);
        this.kameraKonum.x = THREE.MathUtils.lerp(this.kameraKonum.x, hedefKamX, yumusatma);
        this.kameraKonum.y = THREE.MathUtils.lerp(this.kameraKonum.y, hedefKamY, yumusatma);
        this.kameraKonum.z = hedefKamZ;

        const bakisYumusatma = 1 - Math.exp(-dt * 8.5);
        this.kameraHedef.x = THREE.MathUtils.lerp(this.kameraHedef.x, bakisX, bakisYumusatma);
        this.kameraHedef.y = THREE.MathUtils.lerp(this.kameraHedef.y, bakisY, bakisYumusatma);
        this.kameraHedef.z = bakisZ;

        this.ortam.kamera.position.copy(this.kameraKonum);

        // Çarpışma anında hafif 3D kamera sarsıntısı
        if (this.sarsintiSuresi > 0) {
            const s = (this.sarsintiSiddeti / 10) * (this.sarsintiSuresi / 0.36);
            this.ortam.kamera.position.x += (Math.random() - 0.5) * 0.95 * s;
            this.ortam.kamera.position.y += (Math.random() - 0.5) * 0.80 * s;
        }

        this.ortam.kamera.lookAt(this.kameraHedef);

        // Slalom dönüşlerinde sinematik hafif kamera yatışı
        const hedefEgilim = THREE.MathUtils.clamp(-k.vx * 0.0022, -0.055, 0.055);
        this.kameraYatayEgilim = THREE.MathUtils.lerp(this.kameraYatayEgilim, hedefEgilim, 1 - Math.exp(-dt * 6.0));
        this.ortam.kamera.rotateZ(this.kameraYatayEgilim);
    }

    // -----------------------------------------------------------------------
    // RENDER & ŞEFFAF 2D HUD KATMANI (İstanbul & Kapadokya 3D Standartlarında)
    // -----------------------------------------------------------------------
    ciz(ctx) {
        if (!this.ortam) return;
        // 1) Three.js HDR Post-Processing (Sky + Sis + 3D Kar + Bloom + ACES + Kış Shader)
        this.ortam.render(this._sonDt || (1 / 60), this.gecenSure);

        // 2) Şeffaf 2D HUD Katmanı
        ctx.clearRect(-40, -40, this.genislik + 80, this.yukseklik + 80);

        this.altRotaCubuguCiz(ctx);
        this.mekanDuyurusuCiz(ctx);
        this.sagUstSlalomGostergesiCiz(ctx);
    }

    altRotaCubuguCiz(ctx) {
        const oran = this.ilerlemeOrani();
        const barGen = 390;
        const barX = this.genislik / 2 - barGen / 2;
        const barY = this.yukseklik - 82;

        ctx.save();
        ctx.fillStyle = 'rgba(10, 14, 22, 0.74)';
        ctx.strokeStyle = 'rgba(165, 216, 255, 0.42)';
        ctx.lineWidth = 1.1;
        yuvarlakKutu(ctx, barX - 14, barY - 8, barGen + 28, 30, 8);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
        yuvarlakKutu(ctx, barX, barY + 9, barGen, 5, 2.5);
        ctx.fill();

        const grad = ctx.createLinearGradient(barX, 0, barX + barGen, 0);
        grad.addColorStop(0, '#339AF0');
        grad.addColorStop(0.55, '#74C0FC');
        grad.addColorStop(1, '#FFE066');
        ctx.fillStyle = grad;
        yuvarlakKutu(ctx, barX, barY + 9, Math.max(8, barGen * oran), 5, 2.5);
        ctx.fill();

        const imlecX = barX + barGen * oran;
        ctx.fillStyle = this.kalkanSuresi > 0 ? '#FFE066' : '#FFFFFF';
        ctx.beginPath();
        ctx.arc(imlecX, barY + 11.5, 5.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#1864AB';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        ctx.font = '600 10.5px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = 'rgba(235, 245, 255, 0.88)';
        ctx.textAlign = 'left';
        ctx.fillText('EJDER ZİRVESİ (3176m)', barX, barY + 3);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#FFE066';
        ctx.fillText('PALANDÖKEN DAĞ EVİ', barX + barGen, barY + 3);
        ctx.restore();
    }

    mekanDuyurusuCiz(ctx) {
        if (!this.aktifDuyuru) return;
        const { baslik, alt, sure, toplam } = this.aktifDuyuru;
        const giris = yumusakGecis(0, 0.45, sure);
        const cikis = 1 - yumusakGecis(toplam - 0.65, toplam, sure);
        const alfa = Math.min(giris, cikis);
        if (alfa <= 0.01) return;

        const cx = this.genislik / 2;
        const cy = 148 + (1 - giris) * 10;

        ctx.save();
        ctx.globalAlpha = alfa;
        ctx.textAlign = 'center';

        ctx.strokeStyle = 'rgba(165, 216, 255, 0.72)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx - 155, cy - 20);
        ctx.lineTo(cx + 155, cy - 20);
        ctx.stroke();

        ctx.font = '700 25px "Cormorant Garamond", Georgia, serif';
        ctx.fillStyle = 'rgba(8, 14, 24, 0.84)';
        ctx.fillText(baslik, cx + 1.5, cy + 1.5);
        ctx.fillStyle = '#F8FBFF';
        ctx.fillText(baslik, cx, cy);

        ctx.font = '600 11.5px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = '#FFE066';
        ctx.fillText(alt.toLocaleUpperCase('tr-TR'), cx, cy + 19);
        ctx.restore();
    }

    sagUstSlalomGostergesiCiz(ctx) {
        const x = this.genislik - 22;
        const y = 96;
        const carpan = this.komboCarpaniGetir();
        const kmSaat = Math.round(this.kayakci.hiz * 2.4);
        const kalanMetre = Math.max(0, Math.round((1 - this.ilerlemeOrani()) * 2400));
        let kutuBoy = 72;
        if (this.kalkanSuresi > 0) kutuBoy += 20;
        if (this.geceModu) kutuBoy += 20;

        ctx.save();
        ctx.textAlign = 'right';
        ctx.fillStyle = this.geceModu ? 'rgba(6, 14, 30, 0.82)' : 'rgba(10, 16, 26, 0.72)';
        ctx.strokeStyle = this.kalkanSuresi > 0
            ? 'rgba(116, 192, 252, 0.88)'
            : (this.geceModu || carpan >= 3 ? 'rgba(255, 224, 102, 0.78)' : 'rgba(226, 190, 116, 0.38)');
        ctx.lineWidth = 1.3;
        yuvarlakKutu(ctx, x - 246, y - 24, 246, kutuBoy, 9);
        ctx.fill();
        ctx.stroke();

        ctx.font = '700 14px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = carpan > 1 ? '#FFE066' : '#FAF5EB';
        ctx.fillText(`🎿 Geçilen Kapı: ${this.gecilenKapi} · x${carpan} Kombo`, x - 14, y - 3);

        ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = '#A5D8FF';
        ctx.fillText(`Mesafe: ${kalanMetre} m · ${kmSaat} km/s`, x - 14, y + 16);

        ctx.font = '500 11px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = 'rgba(245, 240, 225, 0.82)';
        ctx.fillText(`En Yüksek Kombo: x${Math.min(5, Math.max(1, this.enYuksekKombo))}`, x - 14, y + 34);

        let satirY = y + 54;
        if (this.geceModu) {
            ctx.font = '700 11.5px "Plus Jakarta Sans", sans-serif';
            ctx.fillStyle = '#FFE066';
            ctx.fillText('🌙 Gece Kayağı: +%15 Hız · 2x Altın', x - 14, satirY);
            satirY += 19;
        }

        if (this.kalkanSuresi > 0) {
            const etiket = this.kalkanTipi === 'salep' ? '🥛 Salep Kalkanı' : '☕ Erzurum Çayı Kalkanı';
            ctx.font = '700 11.5px "Plus Jakarta Sans", sans-serif';
            ctx.fillStyle = '#74C0FC';
            ctx.fillText(`🛡️ ${etiket}: ${this.kalkanSuresi.toFixed(1)} sn`, x - 14, satirY);
        }
        ctx.restore();
    }

    sinematikEfektleriCiz(ctx) {
        // Vinyet, kalkan aurası ve kırmızı hasar flaşı PalandokenOrtam WebGL shader'ında işlenir;
        // burada yalnızca keskin 2D uçuşan puan/kombo yazıları çizilir.
        this.ucanYazilar.forEach(u => {
            ctx.save();
            ctx.globalAlpha = Math.max(0, u.omur);
            ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
            ctx.textAlign = 'center';
            ctx.strokeStyle = 'rgba(10, 16, 26, 0.86)';
            ctx.lineWidth = 4;
            ctx.strokeText(u.metin, u.x, u.y);
            ctx.fillStyle = u.renk;
            ctx.fillText(u.metin, u.x, u.y);
            ctx.restore();
        });
    }

    durdur() {
        super.durdur();

        // Sahneden çıkarken çalan herhangi bir seslendirme dosyasını mutlaka durdur!
        if (window.ses) {
            window.ses.konusmayiDurdur();
        }

        if (this.ortam) {
            this.engeller.forEach(e => this.engelBelleginiTemizle(e));
            this.kapilar.forEach(k => this.kapiBelleginiTemizle(k));
            this.engeller = [];
            this.kapilar = [];
            this.icecekler = [];

            erzurumKaynaklariniTemizle(this.ortam.sahne);
            this.ortam.dispose();
            this.ortam = null;
        }

        if (this.canvas) {
            this.ctx.clearRect(0, 0, this.genislik, this.yukseklik);
            this.canvas.style.position = this.oncekiCanvasStil.position;
            this.canvas.style.zIndex = this.oncekiCanvasStil.zIndex;
            this.canvas.style.background = this.oncekiCanvasStil.background;
        }
    }
}

function yumusakGecis(a, b, x) {
    const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
}

function yuvarlakKutu(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}

window.SlalomOyunu3D = SlalomOyunu3D;
