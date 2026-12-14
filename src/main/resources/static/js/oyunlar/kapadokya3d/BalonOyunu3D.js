/**
 * NEVŞEHİR (KAPADOKYA) 3D SİNEMATİK MİNİ OYUNU: Göreme Şafağında Balon Uçuşu (Three.js)
 * - RDR2 / GTA tarzı sinematik gün doğumu atmosferi, sıcak turuncu-pembe gökyüzü, alçak vadi sisi,
 *   arka planda süzülen rengarenk sıcak hava balonları ve stilize 3D peribacaları / kanyon vadisi
 * - 3. şahıs sinematik takip kamerası: Brülör ateşlendiğinde (Space / W / ↑ / Sol Tık) balon yükselir,
 *   brülör alevi ve iç kubbe ışığı parlar; A/D veya ←/→ (veya Fare) ile rüzgâr kanallarında sağa/sola yönlendirilir
 * - Kanyon rüzgâr akımları (termal ve yan rüzgâr tünelleri), peribacası & doğal kaya kemeri engelleri,
 *   ve havada dönen Altın Şafak Halkaları (3 yıldız için >= 10 altın halka uyumlu)
 * - Mevcut TemelMiniOyun, HUD, skor/yıldız/para ve Pasaport API yapısıyla birebir uyumlu
 */
import * as THREE from 'three';
import { KapadokyaOrtam, ParcacikSistemi, hdrRenk } from './Ortam.js';
import {
    oyuncuBalonuOlustur,
    oyuncuBalonuGuncelle,
    safakHalkasiOlustur,
    ruzgarAkimiOlustur,
    guvercinOlustur
} from './BalonModelleri.js';
import {
    KapadokyaVadisi,
    peribacasiOlustur,
    kayaKemeriOlustur,
    vadiMerkezX,
    vadiYuksekligi,
    ROTA_BOYU,
    VADI_YARI_GENISLIK
} from './Vadi.js';

const VADI_MEKAN_DUYURULARI = [
    { z: -18,   baslik: 'GÖREME ŞAFAĞI',            alt: 'Rota: Uçhisar Kalesi · İrtifa Koridoru' },
    { z: -280,  baslik: 'AŞK VADİSİ PERİBACALARI',  alt: 'Şapkalı Tüf Sütunları' },
    { z: -590,  baslik: 'GÜVERCİNLİK KANYONU',      alt: 'Kanyon Rüzgâr Akımları Başlıyor' },
    { z: -910,  baslik: 'KIZILÇUKUR SIRTLARI',      alt: 'Erciyes Ufkunda Gün Doğumu' },
    { z: -1180, baslik: 'UÇHİSAR KAYA KALESİ',      alt: 'İniş Düzlüğü Göründü' }
];

const YATAY_KORIDORLAR = [-24, -12, 0, 12, 24];
const MIN_IRTIFA = 10.5;
const MAKS_IRTIFA = 48.0;

export class BalonOyunu3D extends window.TemelMiniOyun {
    constructor(canvas, bittiCallback) {
        super(canvas, 'kapadokya', bittiCallback);

        this.kapsayici = canvas.parentElement || document.body;
        this.oncekiCanvasStil = {
            position: canvas.style.position,
            zIndex: canvas.style.zIndex,
            background: canvas.style.background
        };
        canvas.style.position = 'relative';
        canvas.style.zIndex = '5';
        canvas.style.background = 'transparent';

        // 1) 3D Gün Doğumu Ortamı ve Kanyon Vadisi
        this.ortam = new KapadokyaOrtam(this.kapsayici);
        this.vadi = new KapadokyaVadisi(this.ortam);

        // 2) Oyuncu Sıcak Hava Balonu (localStorage üzerinden seçili mağaza kostümünü uygular)
        let seciliBalonKostum = 'balon_klasik';
        try {
            seciliBalonKostum = (window.magaza && window.magaza.seciliBalonKostumuGetir)
                ? window.magaza.seciliBalonKostumuGetir()
                : (localStorage.getItem('anadolu_secili_balon_kostum') || 'balon_klasik');
        } catch (_) {}
        this.seciliKostum = seciliBalonKostum;
        this.balonMesh = oyuncuBalonuOlustur(seciliBalonKostum);
        this.ortam.sahne.add(this.balonMesh);

        this.balon = {
            konum: new THREE.Vector3(vadiMerkezX(0), 23.0, 0),
            vx: 0,
            vy: 0,
            hiz: 28.5,
            tabanHiz: 28.5,
            atesYaniyor: false,
            egimZ: 0,
            egimX: 0,
            yonY: 0,
            korumaSuresi: 0
        };
        this.balonMesh.position.copy(this.balon.konum);

        // 3) Partikül Sistemleri (Brülör Alev Kıvılcımları, Altın Halka Parıltısı, Sabah Esintisi Tozcukları)
        this.alevKivilcimSistemi = new ParcacikSistemi(this.ortam, {
            kapasite: 260,
            renk: hdrRenk(0xffa838, 4.2),
            katki: true
        });
        this.halkaPariltiSistemi = new ParcacikSistemi(this.ortam, {
            kapasite: 280,
            renk: hdrRenk(0xffe07d, 3.8),
            katki: true
        });
        this.ruzgarTozSistemi = new ParcacikSistemi(this.ortam, {
            kapasite: 320,
            renk: new THREE.Color(1.0, 0.86, 0.74),
            katki: false
        });
        this.ortam.sahne.add(
            this.alevKivilcimSistemi.nesne,
            this.halkaPariltiSistemi.nesne,
            this.ruzgarTozSistemi.nesne
        );

        // 4) Göreme Vadi Güvercinleri
        this.guvercinler = [];
        this.guvercinleriKur();

        // 5) Kontroller
        this.tuslar = { sol: false, sag: false, yukari: false, asagi: false };
        this.fareBasili = false;
        this.fareHedefOfsetX = null;
        this.sonFareClientX = null;
        this.sonAtesSesZamani = -10;

        // 6) Rüzgâr Akımı Yönetimi
        this.ruzgar = {
            aktifX: 0,
            aktifY: 0,
            hedefX: 0,
            hedefY: 0,
            degisimSayaci: 4.5,
            etiket: 'Sakin Şafak Esintisi',
            akimBolgesinde: false
        };

        // 7) Peribacası Engelleri, Rüzgâr Tünelleri ve Altın Şafak Halkaları
        this.engeller = [];
        this.halkalar = [];
        this.akimlar = [];
        this.sonrakiEngelZ = -95;
        this.sonrakiHalkaZ = -62;
        this.sonrakiAkimZ = -210;
        this.guvenliKoridor = 2;
        this.guvenliIrtifa = 24;
        this.engelTohum = 101;
        this.yakinGecisler = 0;
        this.hataSayisi = 0;

        // 8) Sinematik Geçiş ve Duyurular
        this.perdeDegeri = 1.0;
        this.hasarDegeri = 0;
        this.varisModu = false;
        this.varisSayaci = 0;
        this.dusmeModu = false;
        this.dusmeSayaci = 0;

        this.duyuruIndeks = 0;
        this.aktifDuyuru = null;

        // 9) 3. Şahıs Sinematik Takip Kamerası
        this.kameraKonum = new THREE.Vector3(14, 30, 32);
        this.kameraHedef = new THREE.Vector3(0, 24, -28);
        this.kameraYatayEgilim = 0;
        this.ortam.kamera.position.copy(this.kameraKonum);
        this.ortam.kamera.lookAt(this.kameraHedef);

        this._geciciV = new THREE.Vector3();
        this._brulorDunya = new THREE.Vector3();

        this.baslangicParkurunuKur();
        this.kontrolleriBagla();
        this.cozunurlukAyarla();

        // Havalanış brülör kükremesi
        if (window.ses) window.ses.balonAtesi();
    }

    cozunurlukAyarla() {
        const w = Math.max(640, this.kapsayici ? this.kapsayici.clientWidth : window.innerWidth);
        const h = Math.max(360, this.kapsayici ? this.kapsayici.clientHeight : window.innerHeight);
        this.genislik = 1280;
        this.yukseklik = Math.round(1280 * (h / w));
        super.cozunurlukAyarla();
        if (this.ortam) this.ortam.boyutla();
    }

    guvercinleriKur() {
        for (let i = 0; i < 10; i++) {
            const mesh = guvercinOlustur();
            this.ortam.sahne.add(mesh);
            this.guvercinler.push({
                mesh,
                aci: (i / 10) * Math.PI * 2,
                yaricap: 14 + (i % 4) * 6.5,
                yukseklikOfset: -2 + (i % 5) * 3.2,
                ileriOfset: -10 - (i % 5) * 8,
                hiz: 0.55 + (i % 3) * 0.18,
                kanatFaz: i * 0.9
            });
        }
    }

    baslangicParkurunuKur() {
        while (this.sonrakiEngelZ > -460) {
            this.engelGrubuUret(this.sonrakiEngelZ);
            this.sonrakiEngelZ -= 74 + Math.random() * 18;
        }
        while (this.sonrakiHalkaZ > -460) {
            this.halkaDizisiUret(this.sonrakiHalkaZ);
            this.sonrakiHalkaZ -= 56 + Math.random() * 16;
        }
        while (this.sonrakiAkimZ > -520) {
            this.ruzgarAkimiUret(this.sonrakiAkimZ);
            this.sonrakiAkimZ -= 185 + Math.random() * 55;
        }
    }

    atesSesiTetikle() {
        if (this.gecenSure - this.sonAtesSesZamani > 0.55) {
            this.sonAtesSesZamani = this.gecenSure;
            if (window.ses) window.ses.balonAtesi();
        }
    }

    kontrolleriBagla() {
        this.olayEkle(window, 'resize', () => this.cozunurlukAyarla());

        this.olayEkle(window, 'keydown', (e) => {
            if (document.body.classList.contains('sinema-modu')) return;
            const k = e.key;
            if (e.code === 'Space' || k === 'ArrowUp' || k === 'w' || k === 'W') {
                e.preventDefault();
                if (!this.tuslar.yukari) this.atesSesiTetikle();
                this.tuslar.yukari = true;
            } else if (k === 'ArrowDown' || k === 's' || k === 'S') {
                e.preventDefault();
                this.tuslar.asagi = true;
            } else if (k === 'ArrowLeft' || k === 'a' || k === 'A') {
                e.preventDefault();
                this.tuslar.sol = true;
                this.fareHedefOfsetX = null;
            } else if (k === 'ArrowRight' || k === 'd' || k === 'D') {
                e.preventDefault();
                this.tuslar.sag = true;
                this.fareHedefOfsetX = null;
            }
        });

        this.olayEkle(window, 'keyup', (e) => {
            const k = e.key;
            if (e.code === 'Space' || k === 'ArrowUp' || k === 'w' || k === 'W') this.tuslar.yukari = false;
            else if (k === 'ArrowDown' || k === 's' || k === 'S') this.tuslar.asagi = false;
            else if (k === 'ArrowLeft' || k === 'a' || k === 'A') this.tuslar.sol = false;
            else if (k === 'ArrowRight' || k === 'd' || k === 'D') this.tuslar.sag = false;
        });

        const fareYatayGuncelle = (clientX, zorla = false) => {
            if (!zorla && this.sonFareClientX === null) {
                this.sonFareClientX = clientX;
                return;
            }
            if (!zorla && Math.abs(clientX - this.sonFareClientX) < 5 && this.fareHedefOfsetX === null) {
                return;
            }
            this.sonFareClientX = clientX;
            const rect = this.canvas.getBoundingClientRect();
            if (!rect.width) return;
            const norm = ((clientX - rect.left) / rect.width) * 2 - 1;
            const sinir = VADI_YARI_GENISLIK - 9;
            this.fareHedefOfsetX = THREE.MathUtils.clamp(norm * (sinir + 4), -sinir, sinir);
        };

        this.olayEkle(this.canvas, 'mousemove', (e) => fareYatayGuncelle(e.clientX, false));
        this.olayEkle(this.canvas, 'mousedown', (e) => {
            if (e.button === 0) {
                if (!this.fareBasili) this.atesSesiTetikle();
                this.fareBasili = true;
                fareYatayGuncelle(e.clientX, false);
            }
        });
        this.olayEkle(window, 'mouseup', () => { this.fareBasili = false; });

        this.olayEkle(this.canvas, 'touchstart', (e) => {
            e.preventDefault();
            if (!this.fareBasili) this.atesSesiTetikle();
            this.fareBasili = true;
            if (e.touches[0]) fareYatayGuncelle(e.touches[0].clientX, true);
        }, { passive: false });

        this.olayEkle(this.canvas, 'touchmove', (e) => {
            if (e.touches[0]) {
                e.preventDefault();
                fareYatayGuncelle(e.touches[0].clientX, true);
            }
        }, { passive: false });

        this.olayEkle(window, 'touchend', () => { this.fareBasili = false; });
    }

    ilerlemeOrani() {
        return THREE.MathUtils.clamp(-this.balon.konum.z / ROTA_BOYU, 0, 1);
    }

    ilerlemeMetni() {
        const yuzde = Math.min(100, Math.round(this.ilerlemeOrani() * 100));
        return `Göreme Vadisi %${yuzde}`;
    }

    ekranaYansit(x, y, z) {
        this._geciciV.set(x, y, z).project(this.ortam.kamera);
        return {
            x: THREE.MathUtils.clamp((this._geciciV.x * 0.5 + 0.5) * this.genislik, 130, this.genislik - 130),
            y: THREE.MathUtils.clamp((-this._geciciV.y * 0.5 + 0.5) * this.yukseklik, 95, this.yukseklik - 95)
        };
    }

    // -----------------------------------------------------------------------
    // PARKUR ÜRETİMİ: Peribacaları, Kaya Kemerleri, Altın Halkalar ve Rüzgâr Tünelleri
    // -----------------------------------------------------------------------
    engelGrubuUret(zMerkez) {
        if (zMerkez < -ROTA_BOYU + 85) return;

        const mx = vadiMerkezX(zMerkez);
        const ilerleme = THREE.MathUtils.clamp(-zMerkez / ROTA_BOYU, 0, 1);

        // Güvenli uçuş koridorunu bir öncekiyle yumuşak bağlantılı seç
        const yeniKoridor = THREE.MathUtils.clamp(
            this.guvenliKoridor + Math.floor(Math.random() * 3) - 1,
            0,
            YATAY_KORIDORLAR.length - 1
        );
        this.guvenliKoridor = yeniKoridor;

        // %22 ihtimalle doğal tüf kaya kemeri (altından veya üstünden geçilebilir!)
        if (ilerleme > 0.14 && Math.random() < 0.22) {
            const kemerX = mx + YATAY_KORIDORLAR[yeniKoridor] * 0.45;
            const zeminY = vadiYuksekligi(kemerX, zMerkez);
            const kemerYuk = 27 + Math.random() * 6;
            const aciklik = 24 + Math.random() * 4;
            const mesh = kayaKemeriOlustur({
                aciklik,
                kemerYukseklik: kemerYuk,
                kalinlik: 4.4,
                tohum: this.engelTohum++
            });
            mesh.position.set(kemerX, zeminY, zMerkez);
            this.ortam.sahne.add(mesh);

            // Kemerin altından ( ~14-18m ) ya da üstünden ( ~38-44m ) güvenli irtifa bırak
            this.guvenliIrtifa = Math.random() < 0.65
                ? zeminY + kemerYuk * 0.46
                : Math.min(MAKS_IRTIFA - 4, zeminY + kemerYuk + 11);

            this.engeller.push({
                tip: 'kemer',
                mesh,
                x: kemerX,
                z: zMerkez,
                tabanY: zeminY,
                kemerYuk,
                yariAcik: aciklik * 0.5,
                kalinlik: 4.4,
                yakinGecildi: false
            });
            return;
        }

        // Vadi içine 2 veya 3 adet stilize 3D peribacası yerleştir
        // Güvenli koridorda bile alçak bir peribacası olabilir (üstünden alev basarak aşılır!)
        const adaylar = [0, 1, 2, 3, 4];
        const bacaSayisi = ilerleme > 0.25 ? 3 : 2;

        for (let n = 0; n < bacaSayisi && adaylar.length > 0; n++) {
            const idx = Math.floor(Math.random() * adaylar.length);
            const koridorIdx = adaylar.splice(idx, 1)[0];
            const guvenliKoridordaMi = koridorIdx === yeniKoridor;

            // Güvenli koridordaysa alçak peribacası (boy 14..20m -> üstünden uçulur),
            // diğer koridorlarda yüksek şapkalı peribacası (boy 25..42m -> yanından veya üstünden kaçılır)
            if (guvenliKoridordaMi && Math.random() < 0.55) continue;

            const x = mx + YATAY_KORIDORLAR[koridorIdx] + (Math.random() - 0.5) * 4.5;
            const z = zMerkez + (Math.random() - 0.5) * 14;
            const zeminY = vadiYuksekligi(x, z);
            const boy = guvenliKoridordaMi
                ? (13 + Math.random() * 6.5)
                : (23 + Math.random() * 18);
            const tabanR = guvenliKoridordaMi ? 4.4 : (5.0 + Math.random() * 1.8);
            const ikizMi = !guvenliKoridordaMi && Math.random() < 0.26;

            const mesh = peribacasiOlustur({
                boy,
                tabanYaricap: tabanR,
                pembeTon: Math.random() < 0.45,
                ikizMi,
                isikliMagara: Math.random() < 0.55,
                tohum: this.engelTohum++
            });
            mesh.position.set(x, zeminY - 1.0, z);
            this.ortam.sahne.add(mesh);

            if (guvenliKoridordaMi) {
                this.guvenliIrtifa = Math.min(MAKS_IRTIFA - 5, zeminY + boy + 10);
            } else {
                this.guvenliIrtifa = THREE.MathUtils.clamp(
                    this.guvenliIrtifa + (Math.random() - 0.5) * 12,
                    16,
                    39
                );
            }

            this.engeller.push({
                tip: 'peribacasi',
                mesh,
                x,
                z,
                tabanY: zeminY - 1.0,
                tepeY: zeminY - 1.0 + boy,
                tabanR: mesh.userData.tabanYaricap,
                tepeR: mesh.userData.tepeYaricap,
                yakinGecildi: false
            });
        }
    }

    /** Üretilecek bir halkanın herhangi bir peribacası/kemer ile çakışmadığından emin olur */
    noktaEngeldenTemizMi(x, y, z) {
        for (let i = 0; i < this.engeller.length; i++) {
            const e = this.engeller[i];
            if (Math.abs(e.z - z) > 13) continue;
            if (e.tip === 'peribacasi') {
                if (y < e.tepeY + 5.5 && Math.abs(e.x - x) < e.tabanR + 5.5) {
                    return false;
                }
            } else if (e.tip === 'kemer') {
                // Kemer gövdesine çok yakın olmasın (tam iç açıklık ortası serbesttir)
                const icAciklikta = Math.abs(x - e.x) < e.yariAcik * 0.52 && y < e.tabanY + e.kemerYuk - 7;
                const ustunde = y > e.tabanY + e.kemerYuk + 7;
                if (!icAciklikta && !ustunde) return false;
            }
        }
        return true;
    }

    halkaDizisiUret(zBaslangic) {
        if (zBaslangic < -ROTA_BOYU + 45) return;

        // 2 veya 3 altın halkalık zarif yükselen/alçalan uçuş yayı (toplam ~48-55 halka üretilir; 10+ toplamak çok keyifli)
        const adet = Math.random() < 0.65 ? 3 : 2;
        const koridorA = this.guvenliKoridor;
        const koridorB = THREE.MathUtils.clamp(
            koridorA + (Math.random() < 0.5 ? -1 : 1),
            0,
            YATAY_KORIDORLAR.length - 1
        );
        const yBas = THREE.MathUtils.clamp(this.guvenliIrtifa + (Math.random() - 0.5) * 8, 15, 41);
        const yBit = THREE.MathUtils.clamp(yBas + (Math.random() - 0.45) * 13, 15, 42);

        for (let i = 0; i < adet; i++) {
            const t = adet === 1 ? 0 : i / (adet - 1);
            const z = zBaslangic - i * 13.5;
            if (z < -ROTA_BOYU + 25) break;

            const mx = vadiMerkezX(z);
            let x = mx + THREE.MathUtils.lerp(YATAY_KORIDORLAR[koridorA], YATAY_KORIDORLAR[koridorB], t);
            let y = THREE.MathUtils.lerp(yBas, yBit, t);

            // Eğer bir peribacasına yakınsa güvenli şekilde yukarı kaldır
            if (!this.noktaEngeldenTemizMi(x, y, z)) {
                y = Math.min(MAKS_IRTIFA - 3, y + 14);
                if (!this.noktaEngeldenTemizMi(x, y, z)) continue;
            }

            const buyukBonus = (i === adet - 1 && Math.random() < 0.28);
            const mesh = safakHalkasiOlustur(this.ortam.sahne, buyukBonus);
            mesh.position.set(x, y, z);
            this.ortam.sahne.add(mesh);

            this.halkalar.push({
                mesh,
                x,
                y,
                z,
                buyukBonus,
                faz: i * 0.7 + Math.random()
            });
        }
    }

    ruzgarAkimiUret(zKonum) {
        if (zKonum < -ROTA_BOYU + 90) return;
        const mx = vadiMerkezX(zKonum);
        const x = mx + (Math.random() - 0.5) * 24;
        const y = 18 + Math.random() * 18;
        const termalMi = Math.random() < 0.55;
        const yonX = termalMi ? (Math.random() - 0.5) * 4 : (Math.random() < 0.5 ? -8.5 : 8.5);
        const yonY = termalMi ? 7.5 : (Math.random() - 0.5) * 2.5;

        const mesh = ruzgarAkimiOlustur(yonX, yonY);
        mesh.position.set(x, y, zKonum);
        this.ortam.sahne.add(mesh);

        this.akimlar.push({
            mesh,
            x,
            y,
            z: zKonum,
            itmeX: yonX,
            itmeY: yonY,
            hizBonus: 5.5,
            termalMi,
            puanVerildi: false
        });
    }

    // -----------------------------------------------------------------------
    // OYUN DÖNGÜSÜ VE FİZİK
    // -----------------------------------------------------------------------
    guncelle(dt) {
        if (!this.ortam) return;
        this._sonDt = dt;
        const zaman = this.gecenSure;

        // Açılış siyah perde açılışı
        if (this.perdeDegeri > 0 && !this.varisModu && !this.dusmeModu) {
            this.perdeDegeri = Math.max(0, this.perdeDegeri - dt * 0.95);
            this.ortam.perde = this.perdeDegeri;
        }

        if (this.hasarDegeri > 0) {
            this.hasarDegeri = Math.max(0, this.hasarDegeri - dt * 1.65);
            this.ortam.hasar = this.hasarDegeri;
        }

        // Uçhisar Kalesi Varış Sekansı
        if (this.varisModu) {
            this.varisSayaci += dt;
            this.balon.atesYaniyor = this.varisSayaci < 0.7;
            this.balon.hiz = THREE.MathUtils.lerp(this.balon.hiz, 11, Math.min(1, dt * 2.2));
            this.balon.vy = THREE.MathUtils.lerp(this.balon.vy, 2.2, Math.min(1, dt * 2.0));
            this.balon.konum.z -= this.balon.hiz * dt;
            this.balon.konum.y += this.balon.vy * dt;
            this.balonuGorselGuncelle(dt, zaman);
            this.dunyaVeEfektleriGuncelle(dt, zaman);
            this.kamerayiGuncelle(dt, zaman);

            if (this.varisSayaci >= 1.55) {
                this.puan += this.can * 60 + this.yakinGecisler * 15;
                this.bitir(true, {
                    dogruTur: this.yakinGecisler,
                    hataSayisi: this.hataSayisi
                });
            }
            return;
        }

        // Can biterse kısa dramatik iniş/kararma
        if (this.dusmeModu) {
            this.dusmeSayaci += dt;
            this.balon.atesYaniyor = false;
            this.balon.hiz = Math.max(4, this.balon.hiz - dt * 22);
            this.balon.konum.z -= this.balon.hiz * dt;
            this.balon.konum.y = Math.max(8, this.balon.konum.y - dt * 7);
            this.perdeDegeri = Math.min(0.68, this.dusmeSayaci * 0.75);
            this.ortam.perde = this.perdeDegeri;
            this.balonuGorselGuncelle(dt, zaman);
            this.dunyaVeEfektleriGuncelle(dt, zaman);
            this.kamerayiGuncelle(dt, zaman);

            if (this.dusmeSayaci >= 0.80) {
                this.bitir(false, {
                    dogruTur: this.yakinGecisler,
                    hataSayisi: this.hataSayisi
                });
            }
            return;
        }

        // Rota sonuna (Uçhisar Kalesi önü) ulaşıldı mı?
        if (this.balon.konum.z <= -ROTA_BOYU) {
            this.varisModu = true;
            this.varisSayaci = 0;
            if (window.ses) window.ses.balonAtesi();
            const p = this.ekranaYansit(this.balon.konum.x, this.balon.konum.y + 8, this.balon.konum.z - 10);
            this.ucanYaziEkle('UÇHİSAR ŞAFAĞINA ULAŞTIK! 🎈', p.x, p.y, '#FFE699');
            return;
        }

        // --- 1) BRÜLÖR VE İRTİFA (YÜKSELME / SÜZÜLME) FİZİĞİ
        this.balon.atesYaniyor = this.tuslar.yukari || this.fareBasili;
        if (this.balon.atesYaniyor) {
            this.atesSesiTetikle();
        }

        // Alev yanarken güçlü sıcak hava kaldırma kuvveti, bırakınca yumuşak yerçekimi süzülüşü, S/↓ ile hızlı hava tahliyesi
        let dikeyIvme = this.balon.atesYaniyor ? 28.5 : -17.5;
        if (this.tuslar.asagi && !this.balon.atesYaniyor) {
            dikeyIvme = -30.0;
        }

        // --- 2) KANYON RÜZGÂR AKIMLARI (Ortam Esintisi + Rüzgâr Tünelleri)
        this.ruzgarGuncelle(dt);

        this.balon.vy += (dikeyIvme + this.ruzgar.aktifY) * dt;
        // Hava direnci ile yumuşak terminal hız (gerçekçi sıcak hava balonu ataleti)
        this.balon.vy *= (1 - dt * 1.15);
        this.balon.vy = THREE.MathUtils.clamp(this.balon.vy, -17.5, 19.5);
        this.balon.konum.y += this.balon.vy * dt;

        // Vadi tabanı ve üst irtifa tavanı yumuşak koruma yastığı
        const altZeminY = vadiYuksekligi(this.balon.konum.x, this.balon.konum.z) + 6.2;
        const altSinir = Math.max(MIN_IRTIFA, altZeminY);
        if (this.balon.konum.y < altSinir) {
            this.balon.konum.y = altSinir;
            if (this.balon.vy < 0) this.balon.vy = 2.5;
        } else if (this.balon.konum.y > MAKS_IRTIFA) {
            this.balon.konum.y = MAKS_IRTIFA;
            if (this.balon.vy > 0) this.balon.vy = 0;
        }

        // --- 3) YATAY YÖNLENDİRME (A/D, ←/→ veya Fare + Rüzgâr Kayması)
        const vadiX = vadiMerkezX(this.balon.konum.z);
        let yatayGiris = 0;
        if (this.tuslar.sol) yatayGiris -= 1;
        if (this.tuslar.sag) yatayGiris += 1;

        let hedefVx = 0;
        if (yatayGiris !== 0) {
            hedefVx = yatayGiris * 23.5;
        } else if (this.fareHedefOfsetX !== null) {
            const hedefDunyaX = vadiX + this.fareHedefOfsetX;
            hedefVx = THREE.MathUtils.clamp((hedefDunyaX - this.balon.konum.x) * 3.1, -23.5, 23.5);
        }

        this.balon.vx = THREE.MathUtils.lerp(
            this.balon.vx,
            hedefVx + this.ruzgar.aktifX,
            1 - Math.exp(-dt * 5.8)
        );
        this.balon.konum.x += this.balon.vx * dt;

        // Kanyon yan duvarlarından yumuşak geri itme (kanyon dışına taşmasın)
        const kanyonSinir = VADI_YARI_GENISLIK - 5.5;
        const farkMerkez = this.balon.konum.x - vadiX;
        if (farkMerkez < -kanyonSinir) {
            this.balon.konum.x = vadiX - kanyonSinir;
            if (this.balon.vx < 0) this.balon.vx *= 0.2;
        } else if (farkMerkez > kanyonSinir) {
            this.balon.konum.x = vadiX + kanyonSinir;
            if (this.balon.vx > 0) this.balon.vx *= 0.2;
        }

        // --- 4) İLERİ SEYİR HIZI VE DİNAMİK FOV
        const akimHizEk = this.ruzgar.akimBolgesinde ? 5.5 : 0;
        const hedefHiz = this.balon.tabanHiz + this.ilerlemeOrani() * 4.5 + (this.balon.atesYaniyor ? 1.8 : 0) + akimHizEk;
        this.balon.hiz = THREE.MathUtils.lerp(this.balon.hiz, hedefHiz, 1 - Math.exp(-dt * 3.6));
        this.balon.konum.z -= this.balon.hiz * dt;

        const hedefFov = 60 + (this.balon.atesYaniyor ? 2.4 : 0) + (this.ruzgar.akimBolgesinde ? 3.0 : 0);
        this.ortam.fovAyarla(THREE.MathUtils.lerp(this.ortam.kamera.fov, hedefFov, 1 - Math.exp(-dt * 4.0)));

        if (this.balon.korumaSuresi > 0) this.balon.korumaSuresi -= dt;

        // Uçuş mesafesi puanı
        this.puan += dt * 10.0;

        // Mekan duyuruları
        this.duyurulariKontrolEt(dt);

        // İlerideki parkur elemanlarını üret
        const uretimUfku = this.balon.konum.z - 500;
        while (this.sonrakiEngelZ > uretimUfku) {
            this.engelGrubuUret(this.sonrakiEngelZ);
            const aralik = THREE.MathUtils.lerp(76, 60, this.ilerlemeOrani());
            this.sonrakiEngelZ -= aralik + Math.random() * 16;
        }
        while (this.sonrakiHalkaZ > uretimUfku) {
            this.halkaDizisiUret(this.sonrakiHalkaZ);
            this.sonrakiHalkaZ -= 54 + Math.random() * 16;
        }
        while (this.sonrakiAkimZ > uretimUfku) {
            this.ruzgarAkimiUret(this.sonrakiAkimZ);
            this.sonrakiAkimZ -= 180 + Math.random() * 55;
        }

        // Görsel balon salınımı & brülör ışığı
        this.balonuGorselGuncelle(dt, zaman);

        // Çarpışma, halka toplama ve rüzgâr tüneli kontrolleri
        this.engelleriKontrolEt();
        if (this.dusmeModu) return;
        this.halkalariGuncelle(dt, zaman);
        this.ruzgarAkimlariniGuncelle(dt, zaman);

        // Vadi, partiküller, güvercinler ve kamera
        this.dunyaVeEfektleriGuncelle(dt, zaman);
        this.kamerayiGuncelle(dt, zaman);
    }

    ruzgarGuncelle(dt) {
        this.ruzgar.degisimSayaci -= dt;
        if (this.ruzgar.degisimSayaci <= 0) {
            this.ruzgar.degisimSayaci = 5.5 + Math.random() * 4.5;
            const ilerleme = this.ilerlemeOrani();
            if (ilerleme < 0.15) {
                this.ruzgar.hedefX = 0;
                this.ruzgar.hedefY = 0;
                this.ruzgar.etiket = 'Sakin Şafak Havası';
            } else {
                const zar = Math.random();
                if (zar < 0.36) {
                    this.ruzgar.hedefX = 4.2 + ilerleme * 2.4;
                    this.ruzgar.hedefY = 0.6;
                    this.ruzgar.etiket = 'Batı Esintisi →';
                } else if (zar < 0.72) {
                    this.ruzgar.hedefX = -(4.2 + ilerleme * 2.4);
                    this.ruzgar.hedefY = 0.6;
                    this.ruzgar.etiket = '← Erciyes Esintisi';
                } else {
                    this.ruzgar.hedefX = 0;
                    this.ruzgar.hedefY = 2.6;
                    this.ruzgar.etiket = '↑ Sıcak Vadi Termali';
                }
            }
        }

        // Tünel içindeyse tünel akımı baskın olur
        let ekX = 0;
        let ekY = 0;
        this.ruzgar.akimBolgesinde = false;
        for (let i = 0; i < this.akimlar.length; i++) {
            const a = this.akimlar[i];
            const dz = Math.abs(this.balon.konum.z - (a.z - 6));
            const dxy = Math.hypot(this.balon.konum.x - a.x, (this.balon.konum.y + 3) - a.y);
            if (dz < 14 && dxy < 9.5) {
                ekX = a.itmeX;
                ekY = a.itmeY;
                this.ruzgar.akimBolgesinde = true;
                if (!a.puanVerildi) {
                    a.puanVerildi = true;
                    this.puan += 20;
                    const p = this.ekranaYansit(a.x, a.y + 4, a.z);
                    this.ucanYaziEkle(
                        a.termalMi ? 'TERMAL AKIM! +20 ↑' : 'KANYON RÜZGÂRI! +20 彡',
                        p.x, p.y, '#9EF0FF'
                    );
                }
                break;
            }
        }

        this.ruzgar.aktifX = THREE.MathUtils.lerp(this.ruzgar.aktifX, this.ruzgar.hedefX + ekX, 1 - Math.exp(-dt * 2.5));
        this.ruzgar.aktifY = THREE.MathUtils.lerp(this.ruzgar.aktifY, this.ruzgar.hedefY + ekY, 1 - Math.exp(-dt * 2.5));
    }

    duyurulariKontrolEt(dt) {
        while (
            this.duyuruIndeks < VADI_MEKAN_DUYURULARI.length &&
            this.balon.konum.z <= VADI_MEKAN_DUYURULARI[this.duyuruIndeks].z
        ) {
            const m = VADI_MEKAN_DUYURULARI[this.duyuruIndeks++];
            this.aktifDuyuru = { baslik: m.baslik, alt: m.alt, sure: 0, toplam: 3.5 };
        }
        if (this.aktifDuyuru) {
            this.aktifDuyuru.sure += dt;
            if (this.aktifDuyuru.sure >= this.aktifDuyuru.toplam) {
                this.aktifDuyuru = null;
            }
        }
    }

    balonuGorselGuncelle(dt, zaman) {
        this.balonMesh.position.copy(this.balon.konum);

        // Sarkaç fiziği: sepet ve kubbe rüzgâr/manevra yönünde yumuşakça salınır
        const hedefEgimZ = THREE.MathUtils.clamp(-this.balon.vx * 0.0085, -0.20, 0.20) + Math.sin(zaman * 1.4) * 0.018;
        const hedefEgimX = THREE.MathUtils.clamp(-0.04 - this.balon.vy * 0.0035, -0.14, 0.08) + Math.cos(zaman * 1.1) * 0.015;
        const hedefYonY = THREE.MathUtils.clamp(-this.balon.vx * 0.012, -0.28, 0.28);

        this.balon.egimZ = THREE.MathUtils.lerp(this.balon.egimZ, hedefEgimZ, 1 - Math.exp(-dt * 5.0));
        this.balon.egimX = THREE.MathUtils.lerp(this.balon.egimX, hedefEgimX, 1 - Math.exp(-dt * 5.0));
        this.balon.yonY = THREE.MathUtils.lerp(this.balon.yonY, hedefYonY, 1 - Math.exp(-dt * 4.5));

        const govde = this.balonMesh.userData.govde;
        govde.rotation.z = this.balon.egimZ;
        govde.rotation.x = this.balon.egimX;
        this.balonMesh.rotation.y = this.balon.yonY;

        // Hasar dokunulmazlığında yanıp sönme
        if (this.balon.korumaSuresi > 0) {
            this.balonMesh.visible = Math.floor(this.balon.korumaSuresi * 12) % 2 === 0;
        } else {
            this.balonMesh.visible = true;
        }

        // Brülör alevi, iç kubbe aydınlanması ve PointLight güncellemesi
        oyuncuBalonuGuncelle(this.balonMesh, dt, zaman, this.balon.atesYaniyor, this.balon.hiz / 28.5);
        this.ortam.brulorSicaklik = this.balonMesh.userData.atesGucu;
    }

    engelleriKontrolEt() {
        const bx = this.balon.konum.x;
        const by = this.balon.konum.y;
        const bz = this.balon.konum.z;
        const u = this.balonMesh.userData;

        // Balonun iki kritik çarpışma küresi: Alt Sepet (y - 3.4, r = 1.3) ve Üst Kubbe (y + 7.6, r = 4.6)
        const sepetY = by - 3.4;
        const kubbeY = by + 7.4;

        for (let i = this.engeller.length - 1; i >= 0; i--) {
            const e = this.engeller[i];

            // Kamera arkasına geçen peribacalarını temizle
            if (e.z > bz + 55) {
                this.ortam.sahne.remove(e.mesh);
                this.engeller.splice(i, 1);
                continue;
            }

            const dz = Math.abs(e.z - bz);
            if (dz > 12) continue;

            if (e.tip === 'peribacasi') {
                const dYatay = Math.hypot(e.x - bx, e.z - bz);

                // Balon peribacasının tepesinin tamamen üstündeyse güvenle aşar
                if (sepetY > e.tepeY + 0.9) {
                    if (!e.yakinGecildi && dz < 4.5 && dYatay < e.tepeR + 4.5 && sepetY < e.tepeY + 6.5) {
                        e.yakinGecildi = true;
                        this.yakinGecisler++;
                        this.puan += 25;
                        const p = this.ekranaYansit(bx, by - 2, bz - 4);
                        this.ucanYaziEkle('ŞAPKAYI SIYIRDIK! +25', p.x, p.y, '#FFE39E');
                    }
                    continue;
                }

                // Sepet ve kubbe seviyesindeki konik peribacası yarıçapı
                const tSepet = THREE.MathUtils.clamp((sepetY - e.tabanY) / Math.max(1, e.tepeY - e.tabanY), 0, 1);
                const rBacaSepet = THREE.MathUtils.lerp(e.tabanR, e.tepeR, tSepet) * 0.84;

                const tKubbe = THREE.MathUtils.clamp((kubbeY - e.tabanY) / Math.max(1, e.tepeY - e.tabanY), 0, 1);
                const rBacaKubbe = kubbeY <= e.tepeY + 2.0
                    ? THREE.MathUtils.lerp(e.tabanR, e.tepeR, tKubbe) * 0.84
                    : 0;

                const sepetCarpti = sepetY <= e.tepeY + 0.6 && dYatay < (rBacaSepet + 1.25);
                const kubbeCarpti = rBacaKubbe > 0 && dYatay < (rBacaKubbe + u.kubbeYaricap * 0.78);

                if (sepetCarpti || kubbeCarpti) {
                    if (this.balon.korumaSuresi <= 0) {
                        this.carpismayiIsle(e.x, e.tepeY);
                        if (this.dusmeModu) return;
                    }
                } else if (
                    !e.yakinGecildi &&
                    this.balon.korumaSuresi <= 0 &&
                    dz < 4.5 &&
                    dYatay < rBacaKubbe + u.kubbeYaricap + 4.2
                ) {
                    e.yakinGecildi = true;
                    this.yakinGecisler++;
                    this.puan += 25;
                    const p = this.ekranaYansit(bx, by + 5, bz - 5);
                    this.ucanYaziEkle('USTA PİLOT! +25', p.x, p.y, '#9EF0D8');
                }
            } else if (e.tip === 'kemer') {
                if (dz > e.kalinlik + 3.2) continue;

                const kemerTavanY = e.tabanY + e.kemerYuk;
                // Kemerin tamamen üstündeyse serbest
                if (sepetY > kemerTavanY + e.kalinlik * 0.75) continue;

                // Kemer açıklığının (yarım elips kemer eğrisi) içindeyse serbest!
                const yatayOran = Math.abs(bx - e.x) / Math.max(1, e.yariAcik - 3.8);
                if (yatayOran < 0.92) {
                    const icTavanY = e.tabanY + e.kemerYuk * Math.sqrt(Math.max(0, 1 - yatayOran * yatayOran)) - e.kalinlik * 0.85;
                    if (kubbeY + 4.2 < icTavanY) {
                        if (!e.yakinGecildi && dz < 3.5) {
                            e.yakinGecildi = true;
                            this.yakinGecisler++;
                            this.puan += 40;
                            const p = this.ekranaYansit(bx, by + 6, bz - 6);
                            this.ucanYaziEkle('KEMER ALTI GEÇİŞ! +40 ✦', p.x, p.y, '#FFE699');
                        }
                        continue;
                    }
                }

                // Kemer ayaklarının dışından yeterince uzaksa serbest
                if (Math.abs(bx - e.x) > e.yariAcik * 1.28 + e.kalinlik + 4.2) continue;

                if (this.balon.korumaSuresi <= 0) {
                    this.carpismayiIsle(e.x, kemerTavanY);
                    if (this.dusmeModu) return;
                }
            }
        }
    }

    carpismayiIsle(engelX, engelTepeY) {
        this.can--;
        this.hataSayisi++;
        this.balon.korumaSuresi = 1.85;
        this.hasarDegeri = 0.92;
        this.ortam.hasar = this.hasarDegeri;
        this.sarsintiTetikle(11, 0.38);
        if (window.ses) window.ses.hasar();

        // Kayadan yumuşak sekme ve yukarı kurtarma itkisi
        const yon = this.balon.konum.x >= engelX ? 1 : -1;
        this.balon.vx = yon * 16;
        if (this.balon.konum.y < engelTepeY + 4) {
            this.balon.vy = Math.max(this.balon.vy, 9.5);
        }

        // Tüf tozu ve kıvılcım saçılması
        for (let k = 0; k < 24; k++) {
            const a = Math.random() * Math.PI * 2;
            const r = 3 + Math.random() * 9;
            this.ruzgarTozSistemi.yay({
                x: this.balon.konum.x + (Math.random() - 0.5) * 3,
                y: this.balon.konum.y + 2 + (Math.random() - 0.5) * 4,
                z: this.balon.konum.z - 2,
                vx: Math.cos(a) * r,
                vy: 2 + Math.random() * 6,
                vz: Math.sin(a) * r,
                omur: 0.7 + Math.random() * 0.4,
                b0: 1.4,
                b1: 3.8,
                a0: 0.75,
                yercekimi: 6
            });
        }

        const ekran = this.ekranaYansit(this.balon.konum.x, this.balon.konum.y + 6, this.balon.konum.z);
        this.ucanYaziEkle('KAYAYA SÜRTTÜ! -1 ♥', ekran.x, ekran.y, '#FF948A');

        if (this.can <= 0) {
            this.balonMesh.visible = true;
            this.dusmeModu = true;
            this.dusmeSayaci = 0;
        }
    }

    halkalariGuncelle(dt, zaman) {
        const bx = this.balon.konum.x;
        const by = this.balon.konum.y + 3.6; // Sepet ile kubbe arası balon gövde merkezi
        const bz = this.balon.konum.z;

        for (let i = this.halkalar.length - 1; i >= 0; i--) {
            const h = this.halkalar[i];

            if (h.z > bz + 32) {
                this.ortam.sahne.remove(h.mesh);
                this.halkalar.splice(i, 1);
                continue;
            }

            // Halkanın zarif salınımı ve merkez güneş kristalinin dönüşü
            h.mesh.position.y = h.y + Math.sin(zaman * 2.8 + h.faz) * 0.55;
            h.mesh.userData.halkaGrup.rotation.z = zaman * 0.85 + h.faz;
            h.mesh.userData.merkez.rotation.y = zaman * 2.6 + h.faz;
            h.mesh.userData.merkez.rotation.x = zaman * 1.7;

            // Halka içinden / yakınından geçiş kontrolü (kubbe veya sepet yakalarsa toplanır)
            const dz = Math.abs(h.z - bz);
            const dx = Math.abs(h.x - bx);
            const dy = Math.abs(h.mesh.position.y - by);

            if (dz < 6.4 && dx < 6.8 && dy < 8.6) {
                const altinDegeri = h.buyukBonus ? 2 : 1;
                const puanDegeri = h.buyukBonus ? 60 : 35;
                this.toplananAltin += altinDegeri;
                this.puan += puanDegeri;
                if (window.ses) window.ses.altin();

                // Altın halka geçiş parıltı patlaması
                for (let k = 0; k < 22; k++) {
                    const a = (k / 22) * Math.PI * 2;
                    const r = 4.5 + Math.random() * 6.5;
                    this.halkaPariltiSistemi.yay({
                        x: h.x + Math.cos(a) * 2.8,
                        y: h.mesh.position.y + Math.sin(a) * 2.8,
                        z: h.z,
                        vx: Math.cos(a) * r,
                        vy: Math.sin(a) * r + 2.0,
                        vz: -this.balon.hiz * 0.45 + (Math.random() - 0.5) * 4,
                        omur: 0.65 + Math.random() * 0.35,
                        b0: 1.35,
                        b1: 0.25,
                        a0: 1.0,
                        yercekimi: 3.5
                    });
                }

                const ekran = this.ekranaYansit(h.x, h.mesh.position.y + 3, h.z);
                this.ucanYaziEkle(
                    h.buyukBonus ? `+${puanDegeri} Kraliyet Şafak Halkası ✦✦` : `+${puanDegeri} Şafak Halkası ✦`,
                    ekran.x,
                    ekran.y,
                    '#FFE699'
                );

                this.ortam.sahne.remove(h.mesh);
                this.halkalar.splice(i, 1);
            }
        }
    }

    ruzgarAkimlariniGuncelle(dt, zaman) {
        const bz = this.balon.konum.z;
        for (let i = this.akimlar.length - 1; i >= 0; i--) {
            const a = this.akimlar[i];
            if (a.z > bz + 40) {
                this.ortam.sahne.remove(a.mesh);
                this.akimlar.splice(i, 1);
                continue;
            }
            const seritler = a.mesh.userData.seritler;
            for (let s = 0; s < seritler.length; s++) {
                seritler[s].rotation.z = zaman * 2.4 + s * 1.4;
            }
            a.mesh.userData.ok.position.y = Math.sin(zaman * 4.0) * 0.6;
        }
    }

    dunyaVeEfektleriGuncelle(dt, zaman) {
        // 1) Brülör ateşlendiğinde kubbe içine yükselen parlak ateş kıvılcımları
        if (this.balon.atesYaniyor && Math.random() < Math.min(0.95, dt * 48)) {
            this._brulorDunya.set(0, -0.4, 0);
            this.balonMesh.userData.govde.localToWorld(this._brulorDunya);
            this.alevKivilcimSistemi.yay({
                x: this._brulorDunya.x + (Math.random() - 0.5) * 0.45,
                y: this._brulorDunya.y,
                z: this._brulorDunya.z + (Math.random() - 0.5) * 0.45,
                vx: this.balon.vx * 0.35 + (Math.random() - 0.5) * 2.2,
                vy: 7.5 + Math.random() * 5.5 + this.balon.vy * 0.4,
                vz: -this.balon.hiz * 0.75 + (Math.random() - 0.5) * 2.0,
                omur: 0.42 + Math.random() * 0.25,
                b0: 1.15,
                b1: 0.25,
                a0: 0.95
            });
        }

        // 2) Şafak rüzgârında uçuşan altın-pembe vadi toz zerrecikleri (hız ve rüzgâr hissini güçlendirir)
        if (Math.random() < Math.min(0.95, dt * 28)) {
            this.ruzgarTozSistemi.yay({
                x: this.balon.konum.x + (Math.random() - 0.5) * 46,
                y: this.balon.konum.y + (Math.random() - 0.5) * 24,
                z: this.balon.konum.z - 42 - Math.random() * 30,
                vx: this.ruzgar.aktifX * 1.3 + (Math.random() - 0.5) * 2,
                vy: this.ruzgar.aktifY * 0.6 + (Math.random() - 0.5) * 1.2,
                vz: 8 + Math.random() * 6,
                omur: 1.6 + Math.random() * 0.9,
                b0: 0.45,
                b1: 0.75,
                a0: 0.45
            });
        }

        // 3) Balon çevresinde süzülen Göreme güvercin sürüsü
        for (let i = 0; i < this.guvercinler.length; i++) {
            const g = this.guvercinler[i];
            g.aci += g.hiz * dt;
            g.kanatFaz += dt * (7.5 + (i % 3) * 1.1);

            const gx = this.balon.konum.x * 0.7 + Math.cos(g.aci) * g.yaricap;
            const gz = this.balon.konum.z + g.ileriOfset + Math.sin(g.aci) * (g.yaricap * 0.6);
            const gy = Math.max(12, this.balon.konum.y * 0.8 + 6 + g.yukseklikOfset + Math.sin(zaman * 1.8 + i) * 1.2);

            const dx = -Math.sin(g.aci) * g.yaricap * g.hiz;
            const dz = Math.cos(g.aci) * (g.yaricap * 0.6) * g.hiz - this.balon.hiz;
            g.mesh.position.set(gx, gy, gz);
            g.mesh.rotation.y = Math.atan2(-dx, -dz);
            g.mesh.rotation.z = Math.sin(g.aci) * 0.22;

            const kanatAci = Math.sin(g.kanatFaz) * 0.55;
            const [solK, sagK] = g.mesh.userData.kanatlar;
            solK.rotation.z = -kanatAci;
            sagK.rotation.z = kanatAci;
        }

        this.alevKivilcimSistemi.guncelle(dt);
        this.halkaPariltiSistemi.guncelle(dt);
        this.ruzgarTozSistemi.guncelle(dt);

        this.vadi.guncelle(zaman);
        this.ortam.isiklariTakipEt(this.balon.konum);
    }

    kamerayiGuncelle(dt, zaman) {
        const girisOran = yumusakGecis(0, 2.0, zaman);

        let hedefKamX, hedefKamY, hedefKamZ;
        let bakisX, bakisY, bakisZ;

        if (this.varisModu) {
            // Uçhisar Kalesi & Erciyes Dağı şafak final panoraması
            hedefKamX = this.balon.konum.x + 15;
            hedefKamY = this.balon.konum.y + 8;
            hedefKamZ = this.balon.konum.z + 32;
            bakisX = this.balon.konum.x - 10;
            bakisY = this.balon.konum.y + 6;
            bakisZ = this.balon.konum.z - 35;
        } else {
            // 3. Şahıs RDR2 / GTA Sinematik Takip Kamerası:
            // Hem sepeti/brülör alevini hem kubbeyi hem de önümüzdeki kanyon peribacalarını net çerçeveler
            const takipX = this.balon.konum.x * 0.88 - this.balon.vx * 0.11;
            const takipY = this.balon.konum.y + 6.2 - this.balon.vy * 0.12;
            const takipZ = this.balon.konum.z + 27.5 + (this.balon.atesYaniyor ? 1.4 : 0);

            // İlk 2 saniyede yandan kavisle balonun arkasına yerleşir
            hedefKamX = THREE.MathUtils.lerp(this.balon.konum.x + 16, takipX, girisOran);
            hedefKamY = THREE.MathUtils.lerp(this.balon.konum.y + 11, takipY, girisOran);
            hedefKamZ = THREE.MathUtils.lerp(this.balon.konum.z + 34, takipZ, girisOran);

            bakisX = this.balon.konum.x * 0.82 + this.balon.vx * 0.24;
            bakisY = this.balon.konum.y + 3.6 + this.balon.vy * 0.18;
            bakisZ = this.balon.konum.z - 32;
        }

        const yumusatma = 1 - Math.exp(-dt * 5.8);
        this.kameraKonum.x = THREE.MathUtils.lerp(this.kameraKonum.x, hedefKamX, yumusatma);
        this.kameraKonum.y = THREE.MathUtils.lerp(this.kameraKonum.y, hedefKamY, yumusatma);
        this.kameraKonum.z = hedefKamZ;

        const bakisYumusatma = 1 - Math.exp(-dt * 7.5);
        this.kameraHedef.x = THREE.MathUtils.lerp(this.kameraHedef.x, bakisX, bakisYumusatma);
        this.kameraHedef.y = THREE.MathUtils.lerp(this.kameraHedef.y, bakisY, bakisYumusatma);
        this.kameraHedef.z = bakisZ;

        this.ortam.kamera.position.copy(this.kameraKonum);

        // Kaya sürtmesinde 3D kamera sarsıntısı
        if (this.sarsintiSuresi > 0) {
            const s = (this.sarsintiSiddeti / 11) * (this.sarsintiSuresi / 0.38);
            this.ortam.kamera.position.x += (Math.random() - 0.5) * 1.4 * s;
            this.ortam.kamera.position.y += (Math.random() - 0.5) * 1.2 * s;
        }

        this.ortam.kamera.lookAt(this.kameraHedef);

        // Yanal rüzgâr ve dönüşlerde hafif sinematik kamera yatışı
        const hedefEgilim = THREE.MathUtils.clamp(-this.balon.vx * 0.0016, -0.048, 0.048);
        this.kameraYatayEgilim = THREE.MathUtils.lerp(this.kameraYatayEgilim, hedefEgilim, 1 - Math.exp(-dt * 5.0));
        this.ortam.kamera.rotateZ(this.kameraYatayEgilim);
    }

    // -----------------------------------------------------------------------
    // RENDER & RDR2 STİLİ 2D ŞEFFAF HUD KATMANI
    // -----------------------------------------------------------------------
    ciz(ctx) {
        if (!this.ortam) return;
        // 1) Three.js HDR Post-Processing (Sky + Sis + Bloom + ACES + Şafak Shader)
        this.ortam.render(this._sonDt || (1 / 60), this.gecenSure);

        // 2) Şeffaf 2D HUD Katmanı
        ctx.clearRect(-40, -40, this.genislik + 80, this.yukseklik + 80);

        this.altRotaCubuguCiz(ctx);
        this.mekanDuyurusuCiz(ctx);
        this.sagUstUcusGostergesiCiz(ctx);
    }

    altRotaCubuguCiz(ctx) {
        const oran = this.ilerlemeOrani();
        const barGen = 390;
        const barX = this.genislik / 2 - barGen / 2;
        const barY = this.yukseklik - 82;

        ctx.save();
        ctx.fillStyle = 'rgba(12, 10, 12, 0.72)';
        ctx.strokeStyle = 'rgba(235, 184, 112, 0.42)';
        ctx.lineWidth = 1.1;
        yuvarlakKutu(ctx, barX - 14, barY - 8, barGen + 28, 30, 8);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = 'rgba(255, 240, 220, 0.16)';
        yuvarlakKutu(ctx, barX, barY + 9, barGen, 5, 2.5);
        ctx.fill();

        const grad = ctx.createLinearGradient(barX, 0, barX + barGen, 0);
        grad.addColorStop(0, '#C85A32');
        grad.addColorStop(0.55, '#EE9B4B');
        grad.addColorStop(1, '#FFE8A3');
        ctx.fillStyle = grad;
        yuvarlakKutu(ctx, barX, barY + 9, Math.max(8, barGen * oran), 5, 2.5);
        ctx.fill();

        const imlecX = barX + barGen * oran;
        ctx.fillStyle = this.balon.atesYaniyor ? '#FFB74D' : '#FFF6DA';
        ctx.beginPath();
        ctx.arc(imlecX, barY + 11.5, 5.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#6E3214';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        ctx.font = '600 10.5px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = 'rgba(250, 240, 225, 0.85)';
        ctx.textAlign = 'left';
        ctx.fillText('GÖREME VADİSİ', barX, barY + 3);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#FFD99E';
        ctx.fillText('UÇHİSAR KALESİ', barX + barGen, barY + 3);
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

        ctx.strokeStyle = 'rgba(236, 186, 118, 0.68)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx - 150, cy - 20);
        ctx.lineTo(cx + 150, cy - 20);
        ctx.stroke();

        ctx.font = '700 25px "Cormorant Garamond", Georgia, serif';
        ctx.fillStyle = 'rgba(14, 10, 14, 0.82)';
        ctx.fillText(baslik, cx + 1.5, cy + 1.5);
        ctx.fillStyle = '#FAF2DF';
        ctx.fillText(baslik, cx, cy);

        ctx.font = '600 11.5px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = '#F0B874';
        ctx.fillText(alt.toLocaleUpperCase('tr-TR'), cx, cy + 19);
        ctx.restore();
    }

    sagUstUcusGostergesiCiz(ctx) {
        // Sağ üstte altın halka sayacı (3 yıldız hedefi: 10), irtifa, brülör ve rüzgâr göstergesi
        const x = this.genislik - 22;
        const y = 96;
        const irtifaMetre = Math.round(this.balon.konum.y * 8.5);
        const halkaTamam = this.toplananAltin >= 10;

        ctx.save();
        ctx.textAlign = 'right';
        ctx.fillStyle = 'rgba(12, 10, 14, 0.68)';
        ctx.strokeStyle = this.balon.atesYaniyor
            ? 'rgba(255, 162, 68, 0.85)'
            : (halkaTamam ? 'rgba(242, 200, 92, 0.75)' : 'rgba(226, 190, 116, 0.36)');
        ctx.lineWidth = 1.2;
        yuvarlakKutu(ctx, x - 232, y - 24, 232, 72, 9);
        ctx.fill();
        ctx.stroke();

        ctx.font = '700 14px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = halkaTamam ? '#FFE680' : '#FAF3E3';
        ctx.fillText(`✦ Şafak Halkası: ${this.toplananAltin} / 10`, x - 14, y - 3);

        ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = this.balon.atesYaniyor ? '#FFB25C' : 'rgba(235, 198, 134, 0.90)';
        const brulorDurum = this.balon.atesYaniyor ? '🔥 BRÜLÖR AÇIK' : 'SÜZÜLÜŞ';
        ctx.fillText(`${brulorDurum} · ${irtifaMetre} m`, x - 14, y + 16);

        ctx.font = '500 11px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = this.ruzgar.akimBolgesinde ? '#9EF0FF' : 'rgba(245, 220, 195, 0.78)';
        const ruzgarMetin = this.ruzgar.akimBolgesinde ? '彡 Kanyon Akımı Aktif!' : this.ruzgar.etiket;
        ctx.fillText(ruzgarMetin, x - 14, y + 34);
        ctx.restore();
    }

    sinematikEfektleriCiz(ctx) {
        // Vinyet ve kırmızı hasar flaşı KapadokyaOrtam WebGL shader'ında işleniyor;
        // burada yalnızca keskin 2D uçuşan puan/uyarı yazılarını çiziyoruz.
        this.ucanYazilar.forEach(u => {
            ctx.save();
            ctx.globalAlpha = Math.max(0, u.omur);
            ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
            ctx.textAlign = 'center';
            ctx.strokeStyle = 'rgba(14, 10, 14, 0.85)';
            ctx.lineWidth = 4;
            ctx.strokeText(u.metin, u.x, u.y);
            ctx.fillStyle = u.renk;
            ctx.fillText(u.metin, u.x, u.y);
            ctx.restore();
        });
    }

    durdur() {
        super.durdur();

        if (this.ortam) {
            const sahne = this.ortam.sahne;
            if (sahne && sahne.userData && sahne.userData._halkaKaynak) {
                const hk = sahne.userData._halkaKaynak;
                if (hk.disHalkaGeo) hk.disHalkaGeo.dispose();
                if (hk.icHalkaGeo) hk.icHalkaGeo.dispose();
                if (hk.merkezGeo) hk.merkezGeo.dispose();
                if (hk.boncukGeo) hk.boncukGeo.dispose();
                if (hk.altinMal) hk.altinMal.dispose();
                if (hk.parlakMal) hk.parlakMal.dispose();
                if (hk.bonusMal) hk.bonusMal.dispose();
                sahne.userData._halkaKaynak = null;
            }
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

window.BalonOyunu3D = BalonOyunu3D;
