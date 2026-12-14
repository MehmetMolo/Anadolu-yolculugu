/**
 * İSTANBUL 3D SİNEMATİK MİNİ OYUNU: Boğaz'da Vapur Seyri (Three.js)
 * - RDR2 / GTA tarzı gün batımı (Golden Hour) Boğaz atmosferi, HDR su yansımaları ve simge yapılar
 * - 3. şahıs Subway Surfers / takip kamerası ve akıcı dümen-yalpa manevra fiziği
 * - Mevcut TemelMiniOyun, HUD, skor/yıldız/para ve Pasaport API yapısıyla birebir uyumlu
 */
import * as THREE from 'three';
import { SinematikOrtam } from './Ortam.js';
import { BogazSuyu, dalgaOrnekle } from './Su.js';
import { BogazKiyilari, ROTA_BOYU, KANAL_YARI_GENISLIK } from './Kiyilar.js';
import {
    vapurOlustur, bayragiDalgalandir,
    kargoGemisiOlustur, yatOlustur, takaOlustur,
    jetonOlustur, martiOlustur
} from './Tekneler.js';
import { ParcacikSistemi } from './Efektler.js';
import { hdrRenk } from './ModelYardimcilari.js';

const MEKAN_DUYURULARI = [
    { z: -20,   baslik: 'HAYDARPAŞA İSKELESİ',       alt: 'Rota: Üsküdar İskelesi' },
    { z: -260,  baslik: 'TARİHİ YARIMADA & GALATA',  alt: 'İskele Yakası (Avrupa)' },
    { z: -535,  baslik: 'DOLMABAHÇE SARAYI',         alt: 'Beşiktaş Önleri' },
    { z: -815,  baslik: 'BOĞAZİÇİ KÖPRÜSÜ',          alt: 'İki Kıta Arası Geçiş' },
    { z: -1105, baslik: 'ORTAKÖY SAHİLİ',            alt: 'Boğaz Akıntısı Hızlanıyor' },
    { z: -1320, baslik: 'KIZ KULESİ ÖNLERİ',         alt: 'Üsküdar İskelesi Göründü' }
];

const SERITLER = [-40, -20, 0, 20, 40];

export class VapurOyunu3D extends window.TemelMiniOyun {
    constructor(canvas, bittiCallback) {
        super(canvas, 'istanbul', bittiCallback);

        this.kapsayici = canvas.parentElement || document.body;
        this.oncekiCanvasStil = {
            position: canvas.style.position,
            zIndex: canvas.style.zIndex,
            background: canvas.style.background
        };
        canvas.style.position = 'relative';
        canvas.style.zIndex = '5';
        canvas.style.background = 'transparent';

        // 3D Ortam, Su ve Boğaz Kıyıları
        this.ortam = new SinematikOrtam(this.kapsayici);
        this.su = new BogazSuyu(this.ortam);
        this.kiyilar = new BogazKiyilari(this.ortam);

        // Oyuncu Vapuru (localStorage üzerinden seçili mağaza kostümünü uygular)
        let seciliVapurKostum = 'vapur_klasik';
        try {
            seciliVapurKostum = (window.magaza && window.magaza.seciliVapurKostumuGetir)
                ? window.magaza.seciliVapurKostumuGetir()
                : (localStorage.getItem('anadolu_secili_vapur_kostum') || 'vapur_klasik');
        } catch (_) {}
        this.seciliKostum = seciliVapurKostum;
        this.vapurMesh = vapurOlustur(seciliVapurKostum);
        this.ortam.sahne.add(this.vapurMesh);

        this.vapur = {
            konum: new THREE.Vector3(0, 0, 0),
            vx: 0,
            hiz: 32.5,
            tabanHiz: 32.5,
            yon: 0,
            yalpa: 0,
            basKic: 0,
            korumaSuresi: 0
        };

        // Partikül Sistemleri (Baca Dumanı, Pruva/Dümen Köpüğü, Altın Jeton Kıvılcımı)
        const dumanRenk = seciliVapurKostum === 'vapur_neon'
            ? hdrRenk(0x7ee8fa, 1.35)
            : (seciliVapurKostum === 'vapur_kraliyet'
                ? new THREE.Color(0.95, 0.91, 0.80)
                : new THREE.Color(0.86, 0.82, 0.77));
        this.dumanSistemi = new ParcacikSistemi(this.ortam, {
            kapasite: 340,
            renk: dumanRenk,
            katki: seciliVapurKostum === 'vapur_neon'
        });
        this.kopukSistemi = new ParcacikSistemi(this.ortam, {
            kapasite: 400,
            renk: new THREE.Color(0.96, 0.95, 0.92),
            katki: false
        });
        this.pariltiSistemi = new ParcacikSistemi(this.ortam, {
            kapasite: 240,
            renk: hdrRenk(0xffd46b, 3.4),
            katki: true
        });
        this.ortam.sahne.add(
            this.dumanSistemi.nesne,
            this.kopukSistemi.nesne,
            this.pariltiSistemi.nesne
        );

        // 3D Martı Sürüsü
        this.martilar = [];
        this.martilariKur();

        // Kontroller
        this.tuslar = { sol: false, sag: false, ileri: false, geri: false };
        this.fareHedefX = null;
        this.sonFareClientX = null;
        this.dudukBekleme = 0;

        // Trafik, Jetonlar ve Rota Durumu
        this.engeller = [];
        this.jetonlar = [];
        this.sonrakiEngelZ = -135;
        this.sonrakiJetonZ = -85;
        this.sonBosSerit = 2;
        this.yakinGecisler = 0;
        this.hataSayisi = 0;

        // Sinematik Durumlar
        this.perdeDegeri = 1.0;
        this.hasarDegeri = 0;
        this.varisModu = false;
        this.varisSayaci = 0;
        this.batmaModu = false;
        this.batmaSayaci = 0;

        // Duyuru afişi
        this.duyuruIndeks = 0;
        this.aktifDuyuru = null;

        // Kamera takip durumu (3. şahıs Subway Surfers / GTA açısı)
        this.kameraKonum = new THREE.Vector3(14, 15, 32);
        this.kameraHedef = new THREE.Vector3(0, 3.5, -26);
        this.kameraYatayEgilim = 0;
        this.ortam.kamera.position.copy(this.kameraKonum);
        this.ortam.kamera.lookAt(this.kameraHedef);

        // Geçici vektörler (GC baskısını önlemek için)
        this._dalga = { y: 0, ex: 0, ez: 0 };
        this._geciciV = new THREE.Vector3();
        this._bacaDunya = new THREE.Vector3();

        this.baslangicTrafiginiKur();
        this.kontrolleriBagla();
        this.cozunurlukAyarla();

        if (window.ses) window.ses.vapurDudugu();
    }

    cozunurlukAyarla() {
        const w = Math.max(640, this.kapsayici ? this.kapsayici.clientWidth : window.innerWidth);
        const h = Math.max(360, this.kapsayici ? this.kapsayici.clientHeight : window.innerHeight);
        this.genislik = 1280;
        this.yukseklik = Math.round(1280 * (h / w));
        super.cozunurlukAyarla();
        if (this.ortam) this.ortam.boyutla();
    }

    martilariKur() {
        for (let i = 0; i < 11; i++) {
            const mesh = martiOlustur();
            this.ortam.sahne.add(mesh);
            this.martilar.push({
                mesh,
                aci: (i / 11) * Math.PI * 2,
                yaricap: 12 + (i % 4) * 7.5,
                yukseklik: 10.5 + (i % 5) * 2.4,
                ileriOfset: -6 - (i % 6) * 7,
                hiz: 0.45 + (i % 3) * 0.16,
                kanatFaz: i * 1.1
            });
        }
    }

    baslangicTrafiginiKur() {
        // İlk 450 metrelik Boğaz hattını baştan canlandır
        while (this.sonrakiJetonZ > -460) {
            this.jetonDizisiUret(this.sonrakiJetonZ);
            this.sonrakiJetonZ -= 78 + Math.random() * 26;
        }
        while (this.sonrakiEngelZ > -520) {
            this.engelDalgasiUret(this.sonrakiEngelZ);
            this.sonrakiEngelZ -= 92 + Math.random() * 24;
        }
    }

    kontrolleriBagla() {
        this.olayEkle(window, 'resize', () => this.cozunurlukAyarla());

        this.olayEkle(window, 'keydown', (e) => {
            if (document.body.classList.contains('sinema-modu')) return;
            const k = e.key;
            if (k === 'ArrowLeft' || k === 'a' || k === 'A') {
                e.preventDefault();
                this.tuslar.sol = true;
                this.fareHedefX = null;
            } else if (k === 'ArrowRight' || k === 'd' || k === 'D') {
                e.preventDefault();
                this.tuslar.sag = true;
                this.fareHedefX = null;
            } else if (k === 'ArrowUp' || k === 'w' || k === 'W') {
                e.preventDefault();
                this.tuslar.ileri = true;
            } else if (k === 'ArrowDown' || k === 's' || k === 'S') {
                e.preventDefault();
                this.tuslar.geri = true;
            } else if (e.code === 'Space' || k === 'h' || k === 'H') {
                e.preventDefault();
                this.vapurDuduguCal();
            }
        });

        this.olayEkle(window, 'keyup', (e) => {
            const k = e.key;
            if (k === 'ArrowLeft' || k === 'a' || k === 'A') this.tuslar.sol = false;
            else if (k === 'ArrowRight' || k === 'd' || k === 'D') this.tuslar.sag = false;
            else if (k === 'ArrowUp' || k === 'w' || k === 'W') this.tuslar.ileri = false;
            else if (k === 'ArrowDown' || k === 's' || k === 'S') this.tuslar.geri = false;
        });

        const fareGuncelle = (clientX, zorla = false) => {
            if (!zorla && this.sonFareClientX === null) {
                this.sonFareClientX = clientX;
                return;
            }
            if (!zorla && Math.abs(clientX - this.sonFareClientX) < 4 && this.fareHedefX === null) {
                return;
            }
            this.sonFareClientX = clientX;
            const rect = this.canvas.getBoundingClientRect();
            if (!rect.width) return;
            const norm = ((clientX - rect.left) / rect.width) * 2 - 1; // -1 .. +1
            const sinir = KANAL_YARI_GENISLIK - 9;
            this.fareHedefX = THREE.MathUtils.clamp(norm * (sinir + 6), -sinir, sinir);
        };

        this.olayEkle(this.canvas, 'mousemove', (e) => fareGuncelle(e.clientX, false));
        this.olayEkle(this.canvas, 'mousedown', (e) => {
            if (e.button === 0) fareGuncelle(e.clientX, true);
        });
        this.olayEkle(this.canvas, 'touchstart', (e) => {
            if (e.touches[0]) fareGuncelle(e.touches[0].clientX, true);
        }, { passive: true });
        this.olayEkle(this.canvas, 'touchmove', (e) => {
            if (e.touches[0]) {
                e.preventDefault();
                fareGuncelle(e.touches[0].clientX, true);
            }
        }, { passive: false });
    }

    vapurDuduguCal() {
        if (this.dudukBekleme > 0) return;
        this.dudukBekleme = 1.6;
        if (window.ses) window.ses.vapurDudugu();

        // Düdük buharı püskürmesi
        this._bacaDunya.copy(this.vapurMesh.userData.bacaUcu);
        this.vapurMesh.userData.govde.localToWorld(this._bacaDunya);
        for (let i = 0; i < 14; i++) {
            this.kopukSistemi.yay({
                x: this._bacaDunya.x + (Math.random() - 0.5) * 0.4,
                y: this._bacaDunya.y + 0.2,
                z: this._bacaDunya.z - 0.4,
                vx: (Math.random() - 0.5) * 3,
                vy: 6 + Math.random() * 5,
                vz: -this.vapur.hiz * 0.4 + (Math.random() - 0.5) * 2,
                omur: 0.7 + Math.random() * 0.4,
                b0: 0.8,
                b1: 2.8,
                a0: 0.75,
                surtunme: 1.8
            });
        }
    }

    ilerlemeOrani() {
        return THREE.MathUtils.clamp(-this.vapur.konum.z / ROTA_BOYU, 0, 1);
    }

    ilerlemeMetni() {
        const yuzde = Math.min(100, Math.round(this.ilerlemeOrani() * 100));
        return `Üsküdar İskelesi %${yuzde}`;
    }

    ekranaYansit(x, y, z) {
        this._geciciV.set(x, y, z).project(this.ortam.kamera);
        return {
            x: THREE.MathUtils.clamp((this._geciciV.x * 0.5 + 0.5) * this.genislik, 120, this.genislik - 120),
            y: THREE.MathUtils.clamp((-this._geciciV.y * 0.5 + 0.5) * this.yukseklik, 95, this.yukseklik - 90)
        };
    }

    engelDalgasiUret(zMerkez) {
        if (zMerkez < -ROTA_BOYU + 95) return;

        const ilerleme = THREE.MathUtils.clamp(-zMerkez / ROTA_BOYU, 0, 1);
        const zorluk = 1 + ilerleme * 0.38;

        // Her dalgada en az 2 şerit açık kalsın (Subway Surfers okunabilirliği)
        const adaySeritler = [0, 1, 2, 3, 4];
        const guvenliSerit = THREE.MathUtils.clamp(
            this.sonBosSerit + Math.floor(Math.random() * 3) - 1,
            0,
            SERITLER.length - 1
        );
        this.sonBosSerit = guvenliSerit;

        const kullanilabilir = adaySeritler.filter(i => i !== guvenliSerit);
        const gemiAdedi = (ilerleme > 0.22 && Math.random() < 0.52) ? 2 : 1;

        for (let n = 0; n < gemiAdedi && kullanilabilir.length > 0; n++) {
            const secimIdx = Math.floor(Math.random() * kullanilabilir.length);
            const seritIdx = kullanilabilir.splice(secimIdx, 1)[0];
            // Kargo gemisi geniş olduğu için yan şeridi de koru
            const zar = Math.random();
            const tip = zar < 0.34 ? 'kargo' : (zar < 0.68 ? 'yat' : 'taka');
            if (tip === 'kargo') {
                for (let k = kullanilabilir.length - 1; k >= 0; k--) {
                    if (Math.abs(kullanilabilir[k] - seritIdx) <= 1) kullanilabilir.splice(k, 1);
                }
            }

            const mesh = tip === 'kargo'
                ? kargoGemisiOlustur()
                : (tip === 'yat' ? yatOlustur() : takaOlustur());

            const karsiYonden = !(tip === 'taka' && Math.random() < 0.30);
            const x = SERITLER[seritIdx] + (Math.random() - 0.5) * 5;
            const z = zMerkez - n * (18 + Math.random() * 16);

            mesh.position.set(x, 0, z);
            const yon = karsiYonden ? Math.PI : 0;
            mesh.rotation.y = yon;
            this.ortam.sahne.add(mesh);

            const hizZ = karsiYonden
                ? (tip === 'kargo' ? 12.5 : tip === 'yat' ? 21.5 : 11.5) * zorluk
                : -11.0;

            const yanalHiz = tip === 'taka' ? (Math.random() - 0.5) * 3.2 : 0;

            this.engeller.push({
                mesh,
                tip,
                vz: hizZ,
                vx: yanalHiz,
                yon,
                faz: Math.random() * 6.28,
                yakinGecildi: false,
                dumanSayac: Math.random() * 0.2
            });
        }
    }

    jetonDizisiUret(zBaslangic) {
        if (zBaslangic < -ROTA_BOYU + 55) return;

        const seritA = this.sonBosSerit;
        const kayma = Math.random() < 0.45 ? (Math.random() < 0.5 ? -1 : 1) : 0;
        const seritB = THREE.MathUtils.clamp(seritA + kayma, 0, SERITLER.length - 1);
        const adet = 3 + Math.floor(Math.random() * 3); // 3..5 altın jetonluk kavisli dizi

        for (let i = 0; i < adet; i++) {
            const t = adet === 1 ? 0 : i / (adet - 1);
            const yumusak = t * t * (3 - 2 * t);
            const x = THREE.MathUtils.lerp(SERITLER[seritA], SERITLER[seritB], yumusak);
            const z = zBaslangic - i * 9.5;
            if (z < -ROTA_BOYU + 25) break;

            const mesh = jetonOlustur(this.ortam.sahne);
            mesh.position.set(x, 1.9, z);
            this.ortam.sahne.add(mesh);

            this.jetonlar.push({
                mesh,
                x,
                z,
                faz: i * 0.55 + Math.random() * 0.5
            });
        }
    }

    guncelle(dt) {
        if (!this.ortam) return;
        this._sonDt = dt;
        const zaman = this.gecenSure;

        // Açılış siyah perde açılması
        if (this.perdeDegeri > 0 && !this.varisModu && !this.batmaModu) {
            this.perdeDegeri = Math.max(0, this.perdeDegeri - dt * 0.95);
            this.ortam.perde = this.perdeDegeri;
        }

        if (this.hasarDegeri > 0) {
            this.hasarDegeri = Math.max(0, this.hasarDegeri - dt * 1.65);
            this.ortam.hasar = this.hasarDegeri;
        }

        if (this.dudukBekleme > 0) this.dudukBekleme -= dt;

        // Varış (Üsküdar İskelesine yanaşma) sekansı
        if (this.varisModu) {
            this.varisSayaci += dt;
            this.vapur.hiz = THREE.MathUtils.lerp(this.vapur.hiz, 12, Math.min(1, dt * 2.4));
            this.vapur.vx = THREE.MathUtils.lerp(this.vapur.vx, 10, Math.min(1, dt * 1.8));
            this.vapur.konum.z -= this.vapur.hiz * dt;
            this.vapur.konum.x = Math.min(KANAL_YARI_GENISLIK - 6, this.vapur.konum.x + this.vapur.vx * dt);
            this.vapuruDalgaUstundeGuncelle(dt, zaman);
            this.dunyaVeEfektleriGuncelle(dt, zaman);
            this.kamerayiGuncelle(dt, zaman);

            if (this.varisSayaci >= 1.45) {
                this.puan += this.can * 60 + this.yakinGecisler * 10;
                this.bitir(true, {
                    dogruTur: this.yakinGecisler,
                    hataSayisi: this.hataSayisi
                });
            }
            return;
        }

        // Can bitince kısa dramatik yavaşlama
        if (this.batmaModu) {
            this.batmaSayaci += dt;
            this.vapur.hiz = Math.max(0, this.vapur.hiz - dt * 28);
            this.vapur.konum.z -= this.vapur.hiz * dt;
            this.perdeDegeri = Math.min(0.65, this.batmaSayaci * 0.7);
            this.ortam.perde = this.perdeDegeri;
            this.vapuruDalgaUstundeGuncelle(dt, zaman);
            this.dunyaVeEfektleriGuncelle(dt, zaman);
            this.kamerayiGuncelle(dt, zaman);

            if (this.batmaSayaci >= 0.75) {
                this.bitir(false, {
                    dogruTur: this.yakinGecisler,
                    hataSayisi: this.hataSayisi
                });
            }
            return;
        }

        // Rota tamamlandı mı? (Üsküdar şamandıra kapısı: z <= -ROTA_BOYU)
        if (this.vapur.konum.z <= -ROTA_BOYU) {
            this.varisModu = true;
            this.varisSayaci = 0;
            if (window.ses) window.ses.vapurDudugu();
            const p = this.ekranaYansit(this.vapur.konum.x, 7, this.vapur.konum.z - 12);
            this.ucanYaziEkle('ÜSKÜDAR İSKELESİNE VARDIK! ⚓', p.x, p.y, '#FFE699');
            return;
        }

        // --- Hız (Tam Yol / Yarım Yol) ve FOV kontrolü
        let hedefHiz = this.vapur.tabanHiz + this.ilerlemeOrani() * 3.5;
        let hedefFov = 60;
        if (this.tuslar.ileri) {
            hedefHiz += 7.5;
            hedefFov = 64.5;
        } else if (this.tuslar.geri) {
            hedefHiz -= 8.0;
            hedefFov = 57.5;
        }
        this.vapur.hiz = THREE.MathUtils.lerp(this.vapur.hiz, hedefHiz, 1 - Math.exp(-dt * 4.2));
        this.ortam.fovAyarla(THREE.MathUtils.lerp(this.ortam.kamera.fov, hedefFov, 1 - Math.exp(-dt * 4.5)));

        // --- Akıcı Yanal Dümen Manevrası (Klavye A/D, ←/→ veya Fare/Dokunmatik)
        let dumenGiris = 0;
        if (this.tuslar.sol) dumenGiris -= 1;
        if (this.tuslar.sag) dumenGiris += 1;

        let hedefVx = 0;
        if (dumenGiris !== 0) {
            hedefVx = dumenGiris * 31.0;
        } else if (this.fareHedefX !== null) {
            const farkX = this.fareHedefX - this.vapur.konum.x;
            hedefVx = THREE.MathUtils.clamp(farkX * 3.4, -31.0, 31.0);
        }

        this.vapur.vx = THREE.MathUtils.lerp(this.vapur.vx, hedefVx, 1 - Math.exp(-dt * 7.2));
        this.vapur.konum.x += this.vapur.vx * dt;
        this.vapur.konum.z -= this.vapur.hiz * dt;

        // Kanal kenarı yumuşak yastıklama (kıyı duvarına veya Kız Kulesi'ne girmesin)
        const kanalSiniri = KANAL_YARI_GENISLIK - 6.5;
        if (this.vapur.konum.x < -kanalSiniri) {
            this.vapur.konum.x = -kanalSiniri;
            if (this.vapur.vx < 0) this.vapur.vx *= 0.25;
        } else if (this.vapur.konum.x > kanalSiniri) {
            this.vapur.konum.x = kanalSiniri;
            if (this.vapur.vx > 0) this.vapur.vx *= 0.25;
        }

        if (this.vapur.korumaSuresi > 0) this.vapur.korumaSuresi -= dt;

        // Seyir puanı
        this.puan += dt * 9.5;

        // Mekan duyurularını kontrol et
        this.duyurulariKontrolEt(dt);

        // Yeni gemi ve jeton üretimi
        const uretimUfku = this.vapur.konum.z - 520;
        while (this.sonrakiEngelZ > uretimUfku) {
            this.engelDalgasiUret(this.sonrakiEngelZ);
            const siklik = THREE.MathUtils.lerp(94, 72, this.ilerlemeOrani());
            this.sonrakiEngelZ -= siklik + Math.random() * 20;
        }
        while (this.sonrakiJetonZ > uretimUfku) {
            this.jetonDizisiUret(this.sonrakiJetonZ);
            this.sonrakiJetonZ -= 74 + Math.random() * 24;
        }

        // Vapur dalga ve gövde fiziği
        this.vapuruDalgaUstundeGuncelle(dt, zaman);

        // Trafik ve jeton çarpışma kontrolleri
        this.engelleriGuncelle(dt, zaman);
        this.jetonlariGuncelle(dt, zaman);

        // Su, kıyılar, duman, köpük, martılar ve kamera
        this.dunyaVeEfektleriGuncelle(dt, zaman);
        this.kamerayiGuncelle(dt, zaman);
    }

    duyurulariKontrolEt(dt) {
        while (
            this.duyuruIndeks < MEKAN_DUYURULARI.length &&
            this.vapur.konum.z <= MEKAN_DUYURULARI[this.duyuruIndeks].z
        ) {
            const m = MEKAN_DUYURULARI[this.duyuruIndeks++];
            this.aktifDuyuru = { baslik: m.baslik, alt: m.alt, sure: 0, toplam: 3.4 };
        }
        if (this.aktifDuyuru) {
            this.aktifDuyuru.sure += dt;
            if (this.aktifDuyuru.sure >= this.aktifDuyuru.toplam) {
                this.aktifDuyuru = null;
            }
        }
    }

    vapuruDalgaUstundeGuncelle(dt, zaman) {
        const d = dalgaOrnekle(this.vapur.konum.x, this.vapur.konum.z, zaman, this._dalga);
        this.vapur.konum.y = d.y;

        // Pruva yönü (-vx / hiz: sola giderken +yon, sağa giderken -yon)
        const hedefYon = THREE.MathUtils.clamp((-this.vapur.vx / Math.max(18, this.vapur.hiz)) * 0.78, -0.44, 0.44);
        this.vapur.yon = THREE.MathUtils.lerp(this.vapur.yon, hedefYon, 1 - Math.exp(-dt * 6.5));

        this.vapurMesh.position.copy(this.vapur.konum);
        this.vapurMesh.rotation.y = this.vapur.yon;

        // Gövde yalpa (roll) ve baş-kıç vurma (pitch)
        const hedefYalpa = d.ex * 0.62 - this.vapur.vx * 0.0044;
        const hedefBasKic = -d.ez * 0.58 + (this.vapur.hiz - this.vapur.tabanHiz) * 0.0038;
        this.vapur.yalpa = THREE.MathUtils.lerp(this.vapur.yalpa, hedefYalpa, 1 - Math.exp(-dt * 7.0));
        this.vapur.basKic = THREE.MathUtils.lerp(this.vapur.basKic, hedefBasKic, 1 - Math.exp(-dt * 6.0));

        const govde = this.vapurMesh.userData.govde;
        govde.rotation.z = this.vapur.yalpa;
        govde.rotation.x = this.vapur.basKic;

        // Hasar koruma süresinde hafif yanıp sönme uyarısı
        if (this.vapur.korumaSuresi > 0) {
            this.vapurMesh.visible = Math.floor(this.vapur.korumaSuresi * 12) % 2 === 0;
        } else {
            this.vapurMesh.visible = true;
        }

        bayragiDalgalandir(this.vapurMesh, zaman);
    }

    engelleriGuncelle(dt, zaman) {
        const vx = this.vapur.konum.x;
        const vz = this.vapur.konum.z;
        const vCarp = this.vapurMesh.userData.carpisma;

        for (let i = this.engeller.length - 1; i >= 0; i--) {
            const g = this.engeller[i];
            g.mesh.position.z += g.vz * dt;
            g.mesh.position.x += g.vx * dt;

            // Kanal sınırında takaların geri dönmesi
            const sinir = KANAL_YARI_GENISLIK - 10;
            if (Math.abs(g.mesh.position.x) > sinir) {
                g.mesh.position.x = THREE.MathUtils.clamp(g.mesh.position.x, -sinir, sinir);
                g.vx = -g.vx;
            }

            // Kamera arkasına geçen gemileri temizle
            if (g.mesh.position.z > vz + 85) {
                this.ortam.sahne.remove(g.mesh);
                this.engeller.splice(i, 1);
                continue;
            }

            // Dalga üzerinde salınım
            const d = dalgaOrnekle(g.mesh.position.x, g.mesh.position.z, zaman, this._dalga);
            g.mesh.position.y = d.y;
            const govde = g.mesh.userData.govde;
            const carpan = g.tip === 'kargo' ? 0.32 : (g.tip === 'yat' ? 0.58 : 0.85);
            govde.rotation.z = d.ex * carpan + Math.sin(zaman * 2.1 + g.faz) * 0.025;
            govde.rotation.x = -d.ez * carpan;

            // Balıkçı takası lüks lambası titreşimi
            if (g.mesh.userData.fener) {
                g.mesh.userData.fener.intensity = 4.6 + Math.sin(zaman * 13 + g.faz) * 0.8;
            }

            // Kargo gemisi baca dumanı
            if (g.tip === 'kargo' && g.mesh.userData.bacaUcu && Math.abs(g.mesh.position.z - vz) < 340) {
                g.dumanSayac -= dt;
                if (g.dumanSayac <= 0) {
                    g.dumanSayac = 0.14;
                    this._bacaDunya.copy(g.mesh.userData.bacaUcu);
                    govde.localToWorld(this._bacaDunya);
                    this.dumanSistemi.yay({
                        x: this._bacaDunya.x + (Math.random() - 0.5) * 0.8,
                        y: this._bacaDunya.y,
                        z: this._bacaDunya.z + (Math.random() - 0.5) * 0.8,
                        vx: 1.5 + (Math.random() - 0.5) * 1.4,
                        vy: 3.4 + Math.random() * 1.8,
                        vz: g.vz * 0.25 - 2.0,
                        omur: 2.6,
                        b0: 1.8,
                        b1: 6.4,
                        a0: 0.30,
                        surtunme: 0.4
                    });
                }
            }

            // Çarpışma ve Teğet Geçiş (Near-Miss) kontrolü
            const gCarp = g.mesh.userData.carpisma;
            const dx = Math.abs(g.mesh.position.x - vx);
            const dz = Math.abs(g.mesh.position.z - vz);
            const sinirX = (vCarp.yariEn + gCarp.yariEn) * 0.78;
            const sinirZ = (vCarp.yariBoy + gCarp.yariBoy) * 0.78;

            if (dx < sinirX && dz < sinirZ) {
                if (this.vapur.korumaSuresi <= 0) {
                    this.carpismayiIsle(g);
                    if (this.batmaModu) return;
                }
            } else if (
                !g.yakinGecildi &&
                this.vapur.korumaSuresi <= 0 &&
                dz < sinirZ * 0.85 &&
                dx < sinirX + 5.2
            ) {
                g.yakinGecildi = true;
                this.yakinGecisler++;
                this.puan += 25;
                const ekran = this.ekranaYansit(this.vapur.konum.x, 5.5, this.vapur.konum.z - 6);
                this.ucanYaziEkle('USTA MANEVRA! +25', ekran.x, ekran.y, '#9EF0D8');
            }
        }
    }

    carpismayiIsle(engel) {
        this.can--;
        this.hataSayisi++;
        this.vapur.korumaSuresi = 2.0;
        this.hasarDegeri = 0.95;
        this.ortam.hasar = this.hasarDegeri;
        this.sarsintiTetikle(12, 0.42);
        if (window.ses) window.ses.hasar();

        // Geminin yanına doğru esnek sekme (iç içe kalmayı önler)
        const itmeYonu = this.vapur.konum.x >= engel.mesh.position.x ? 1 : -1;
        this.vapur.vx = itmeYonu * 22;
        this.vapur.hiz = Math.max(20, this.vapur.hiz * 0.72);

        // Su sıçrama patlaması
        const cx = (this.vapur.konum.x + engel.mesh.position.x) * 0.5;
        const cz = (this.vapur.konum.z + engel.mesh.position.z) * 0.5;
        for (let k = 0; k < 28; k++) {
            const a = Math.random() * Math.PI * 2;
            const h = 4 + Math.random() * 11;
            this.kopukSistemi.yay({
                x: cx + (Math.random() - 0.5) * 3,
                y: 0.8 + Math.random() * 1.2,
                z: cz + (Math.random() - 0.5) * 4,
                vx: Math.cos(a) * h,
                vy: 5 + Math.random() * 9,
                vz: Math.sin(a) * h,
                omur: 0.75 + Math.random() * 0.45,
                b0: 1.2,
                b1: 3.4,
                a0: 0.85,
                yercekimi: 16,
                zeminY: 0.1
            });
        }

        const ekran = this.ekranaYansit(this.vapur.konum.x, 6.5, this.vapur.konum.z);
        this.ucanYaziEkle('DALGA ÇARPMASI! -1 ♥', ekran.x, ekran.y, '#FF948A');

        if (this.can <= 0) {
            this.vapurMesh.visible = true;
            this.batmaModu = true;
            this.batmaSayaci = 0;
        }
    }

    jetonlariGuncelle(dt, zaman) {
        const vx = this.vapur.konum.x;
        const vz = this.vapur.konum.z;

        for (let i = this.jetonlar.length - 1; i >= 0; i--) {
            const j = this.jetonlar[i];

            if (j.z > vz + 35) {
                this.ortam.sahne.remove(j.mesh);
                this.jetonlar.splice(i, 1);
                continue;
            }

            const d = dalgaOrnekle(j.x, j.z, zaman, this._dalga);
            j.mesh.position.y = d.y + 2.0 + Math.sin(zaman * 3.4 + j.faz) * 0.35;
            j.mesh.rotation.y = zaman * 2.6 + j.faz;

            // Vapur gövdesine yakınlık kontrolü
            const dx = j.x - vx;
            const dz = j.z - vz;
            if (Math.abs(dx) < 5.6 && Math.abs(dz) < 12.2) {
                this.toplananAltin++;
                this.puan += 35;
                if (window.ses) window.ses.altin();

                // Altın kıvılcım patlaması
                for (let k = 0; k < 18; k++) {
                    const a = Math.random() * Math.PI * 2;
                    const r = 3 + Math.random() * 8;
                    this.pariltiSistemi.yay({
                        x: j.x,
                        y: j.mesh.position.y,
                        z: j.z,
                        vx: Math.cos(a) * r,
                        vy: 2.5 + Math.random() * 6.5,
                        vz: Math.sin(a) * r - this.vapur.hiz * 0.35,
                        omur: 0.55 + Math.random() * 0.35,
                        b0: 1.1,
                        b1: 0.2,
                        a0: 1.0,
                        yercekimi: 9
                    });
                }

                const ekran = this.ekranaYansit(j.x, j.mesh.position.y + 2.2, j.z);
                this.ucanYaziEkle('+35 Boğaz Jetonu ✦', ekran.x, ekran.y, '#FFE699');

                this.ortam.sahne.remove(j.mesh);
                this.jetonlar.splice(i, 1);
            }
        }
    }

    dunyaVeEfektleriGuncelle(dt, zaman) {
        // Vapur baca dumanı
        if (Math.random() < Math.min(0.95, dt * 34)) {
            this._bacaDunya.copy(this.vapurMesh.userData.bacaUcu);
            this.vapurMesh.userData.govde.localToWorld(this._bacaDunya);
            const yogunluk = this.tuslar.ileri ? 1.35 : 1.0;
            this.dumanSistemi.yay({
                x: this._bacaDunya.x + (Math.random() - 0.5) * 0.35,
                y: this._bacaDunya.y,
                z: this._bacaDunya.z + (Math.random() - 0.5) * 0.35,
                vx: 1.4 + (Math.random() - 0.5) * 1.6,
                vy: (3.2 + Math.random() * 1.8) * yogunluk,
                vz: 4.5 + Math.random() * 3.0,
                omur: 1.9 + Math.random() * 0.8,
                b0: 0.95,
                b1: 4.4 * yogunluk,
                a0: 0.34,
                surtunme: 0.55
            });
        }

        // Pruva ve borda su serpintisi
        if (this.vapur.hiz > 12 && Math.random() < Math.min(0.95, dt * 42)) {
            const taraf = Math.random() < 0.5 ? -1 : 1;
            const sinY = Math.sin(this.vapur.yon);
            const cosY = Math.cos(this.vapur.yon);
            const yerelX = taraf * 2.6;
            const yerelZ = -9.4 + Math.random() * 3.0;
            const wx = this.vapur.konum.x + yerelX * cosY + yerelZ * sinY;
            const wz = this.vapur.konum.z - yerelX * sinY + yerelZ * cosY;

            this.kopukSistemi.yay({
                x: wx,
                y: this.vapur.konum.y + 0.35,
                z: wz,
                vx: taraf * (2.6 + Math.random() * 2.4) + this.vapur.vx * 0.25,
                vy: 1.8 + Math.random() * 2.2,
                vz: 3.5 + Math.random() * 2.5,
                omur: 0.55 + Math.random() * 0.3,
                b0: 0.65,
                b1: 1.9,
                a0: 0.58,
                yercekimi: 9.8,
                zeminY: 0.05
            });
        }

        // Vapur etrafında süzülen 3D Martılar
        for (let i = 0; i < this.martilar.length; i++) {
            const m = this.martilar[i];
            m.aci += m.hiz * dt;
            m.kanatFaz += dt * (6.2 + (i % 3) * 0.8);

            const mx = this.vapur.konum.x * 0.75 + Math.cos(m.aci) * m.yaricap;
            const mz = this.vapur.konum.z + m.ileriOfset + Math.sin(m.aci) * (m.yaricap * 0.65);
            const my = m.yukseklik + Math.sin(zaman * 1.6 + i) * 1.1;

            const dx = -Math.sin(m.aci) * m.yaricap * m.hiz;
            const dz = Math.cos(m.aci) * (m.yaricap * 0.65) * m.hiz - this.vapur.hiz;
            m.mesh.position.set(mx, my, mz);
            m.mesh.rotation.y = Math.atan2(-dx, -dz);
            m.mesh.rotation.z = Math.sin(m.aci) * 0.18;

            const kanatAci = Math.sin(m.kanatFaz) * 0.52;
            const [solK, sagK] = m.mesh.userData.kanatlar;
            solK.rotation.z = -kanatAci;
            sagK.rotation.z = kanatAci;
        }

        this.dumanSistemi.guncelle(dt);
        this.kopukSistemi.guncelle(dt);
        this.pariltiSistemi.guncelle(dt);

        // Güneş gölge kutusu, su ızgarası ve kıyı yansımaları
        this.ortam.isiklariTakipEt(this.vapur.konum);
        this.su.guncelle(zaman, this.vapur.konum, this.vapur);
        this.kiyilar.guncelle(zaman, this.ortam.kamera, (x, z) => dalgaOrnekle(x, z, zaman, this._dalga));
    }

    kamerayiGuncelle(dt, zaman) {
        const girisOran = yumusakGecis(0, 1.9, zaman);

        let arzuEdilenX, arzuEdilenY, arzuEdilenZ;
        let bakisX, bakisY, bakisZ;

        if (this.varisModu) {
            // Üsküdar İskelesi & Kız Kulesi final panoraması
            arzuEdilenX = this.vapur.konum.x - 12;
            arzuEdilenY = 14.5;
            arzuEdilenZ = this.vapur.konum.z + 30;
            bakisX = this.vapur.konum.x + 16;
            bakisY = 4.5;
            bakisZ = this.vapur.konum.z - 22;
        } else {
            // Subway Surfers / GTA 3. Şahıs Takip Kamerası
            const takipX = this.vapur.konum.x * 0.86 - this.vapur.vx * 0.09;
            const takipY = 11.2 + (this.tuslar.ileri ? 0.45 : 0);
            const takipZ = this.vapur.konum.z + 25.5 + (this.vapur.hiz - this.vapur.tabanHiz) * 0.22;

            // İlk 1.9 saniyede Haydarpaşa önünden yumuşak sinematik kavisle arkaya yerleşir
            arzuEdilenX = THREE.MathUtils.lerp(this.vapur.konum.x + 13, takipX, girisOran);
            arzuEdilenY = THREE.MathUtils.lerp(14.8, takipY, girisOran);
            arzuEdilenZ = THREE.MathUtils.lerp(this.vapur.konum.z + 31, takipZ, girisOran);

            bakisX = this.vapur.konum.x * 0.72 + this.vapur.vx * 0.22;
            bakisY = 3.6;
            bakisZ = this.vapur.konum.z - 32;
        }

        const yumusatma = 1 - Math.exp(-dt * 6.2);
        this.kameraKonum.x = THREE.MathUtils.lerp(this.kameraKonum.x, arzuEdilenX, yumusatma);
        this.kameraKonum.y = THREE.MathUtils.lerp(this.kameraKonum.y, arzuEdilenY, yumusatma);
        this.kameraKonum.z = arzuEdilenZ; // İleri eksende gecikmesiz net takip

        const bakisYumusatma = 1 - Math.exp(-dt * 8.0);
        this.kameraHedef.x = THREE.MathUtils.lerp(this.kameraHedef.x, bakisX, bakisYumusatma);
        this.kameraHedef.y = THREE.MathUtils.lerp(this.kameraHedef.y, bakisY, bakisYumusatma);
        this.kameraHedef.z = bakisZ;

        this.ortam.kamera.position.copy(this.kameraKonum);

        // Çarpışma anında 3D kamera sarsıntısı
        if (this.sarsintiSuresi > 0) {
            const s = (this.sarsintiSiddeti / 12) * (this.sarsintiSuresi / 0.42);
            this.ortam.kamera.position.x += (Math.random() - 0.5) * 1.4 * s;
            this.ortam.kamera.position.y += (Math.random() - 0.5) * 1.1 * s;
        }

        this.ortam.kamera.lookAt(this.kameraHedef);

        // Dönüşlerde hafif sinematik kamera yatışı
        const hedefKameraEgilim = THREE.MathUtils.clamp(-this.vapur.vx * 0.0014, -0.045, 0.045);
        this.kameraYatayEgilim = THREE.MathUtils.lerp(this.kameraYatayEgilim, hedefKameraEgilim, 1 - Math.exp(-dt * 5.5));
        this.ortam.kamera.rotateZ(this.kameraYatayEgilim);
    }

    ciz(ctx) {
        if (!this.ortam) return;
        // 1) Three.js Post-Processing (Sky + HDR Su + Bloom + ACES + Sinematik Shader)
        this.ortam.render(this._sonDt || (1 / 60), this.gecenSure);

        // 2) Şeffaf 2D HUD Katmanı (RDR2 tarzı rota çubuğu, mekan afişi, jeton sayacı)
        ctx.clearRect(-40, -40, this.genislik + 80, this.yukseklik + 80);

        this.ustRotaCubuguCiz(ctx);
        this.mekanDuyurusuCiz(ctx);
        this.altSeyirGostergesiCiz(ctx);
    }

    ustRotaCubuguCiz(ctx) {
        const oran = this.ilerlemeOrani();
        const barGen = 390;
        const barX = this.genislik / 2 - barGen / 2;
        const barY = this.yukseklik - 82;

        ctx.save();
        // Alt ipucu çubuğunun hemen üstünde ince zarif rota göstergesi (gökyüzünü hiç kapatmaz)
        ctx.fillStyle = 'rgba(10, 10, 12, 0.72)';
        ctx.strokeStyle = 'rgba(226, 190, 116, 0.40)';
        ctx.lineWidth = 1.1;
        yuvarlakKutu(ctx, barX - 14, barY - 8, barGen + 28, 30, 8);
        ctx.fill();
        ctx.stroke();

        // Rota izi
        ctx.fillStyle = 'rgba(255, 245, 220, 0.16)';
        yuvarlakKutu(ctx, barX, barY + 9, barGen, 5, 2.5);
        ctx.fill();

        // Altın ilerleme dolgusu
        const grad = ctx.createLinearGradient(barX, 0, barX + barGen, 0);
        grad.addColorStop(0, '#B88428');
        grad.addColorStop(0.6, '#E8BA54');
        grad.addColorStop(1, '#FFF0B8');
        ctx.fillStyle = grad;
        yuvarlakKutu(ctx, barX, barY + 9, Math.max(8, barGen * oran), 5, 2.5);
        ctx.fill();

        // Vapur ikonu imleci
        const imlecX = barX + barGen * oran;
        ctx.fillStyle = '#FFF6DA';
        ctx.beginPath();
        ctx.arc(imlecX, barY + 11.5, 5.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#6E4B0E';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        // Başlangıç / Varış etiketleri
        ctx.font = '600 10.5px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = 'rgba(250, 242, 225, 0.84)';
        ctx.textAlign = 'left';
        ctx.fillText('HAYDARPAŞA', barX, barY + 3);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#FFE39E';
        ctx.fillText('ÜSKÜDAR İSKELESİ', barX + barGen, barY + 3);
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

        // İnce altın çizgiler
        ctx.strokeStyle = 'rgba(226, 190, 116, 0.65)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx - 145, cy - 20);
        ctx.lineTo(cx + 145, cy - 20);
        ctx.stroke();

        ctx.font = '700 25px "Cormorant Garamond", Georgia, serif';
        ctx.fillStyle = 'rgba(10, 14, 18, 0.82)';
        ctx.fillText(baslik, cx + 1.5, cy + 1.5);
        ctx.fillStyle = '#FAF2DF';
        ctx.fillText(baslik, cx, cy);

        ctx.font = '600 11.5px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = '#E6BE70';
        ctx.fillText(alt.toLocaleUpperCase('tr-TR'), cx, cy + 19);
        ctx.restore();
    }

    altSeyirGostergesiCiz(ctx) {
        // Sağ üstte (oyun-ic-hud-cubugu ile aynı hizada, çakışmasız) altın jeton ve hız rozeti
        const x = this.genislik - 22;
        const y = 96;
        const knot = Math.round(this.vapur.hiz * 0.54);
        const jetonHedefTamam = this.toplananAltin >= 6;

        ctx.save();
        ctx.textAlign = 'right';
        ctx.fillStyle = 'rgba(10, 12, 16, 0.66)';
        ctx.strokeStyle = jetonHedefTamam ? 'rgba(242, 200, 92, 0.75)' : 'rgba(226, 190, 116, 0.36)';
        ctx.lineWidth = 1.2;
        yuvarlakKutu(ctx, x - 206, y - 24, 206, 54, 9);
        ctx.fill();
        ctx.stroke();

        ctx.font = '700 14px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = jetonHedefTamam ? '#FFE680' : '#FAF3E3';
        ctx.fillText(`✦ Boğaz Jetonu: ${this.toplananAltin} / 6`, x - 14, y - 3);

        ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = 'rgba(226, 190, 116, 0.88)';
        const mod = this.tuslar.ileri ? 'TAM YOL' : (this.tuslar.geri ? 'YARIM YOL' : 'SEYİR');
        ctx.fillText(`${mod} · ${knot} KNOT`, x - 14, y + 17);
        ctx.restore();
    }

    sinematikEfektleriCiz(ctx) {
        // Vinyet ve kırmızı hasar flaşı SinematikOrtam WebGL shader'ında işleniyor;
        // burada yalnızca keskin 2D uçuşan puan/uyarı yazılarını çiziyoruz.
        this.ucanYazilar.forEach(u => {
            ctx.save();
            ctx.globalAlpha = Math.max(0, u.omur);
            ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
            ctx.textAlign = 'center';
            ctx.strokeStyle = 'rgba(10, 16, 24, 0.85)';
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
            if (sahne && sahne.userData && sahne.userData._jetonKaynak) {
                const jk = sahne.userData._jetonKaynak;
                if (jk.geo) jk.geo.dispose();
                if (jk.yuz) {
                    if (jk.yuz.map) jk.yuz.map.dispose();
                    jk.yuz.dispose();
                }
                if (jk.kenar) jk.kenar.dispose();
                sahne.userData._jetonKaynak = null;
            }
            if (this.ortam._noktaDokusu) {
                this.ortam._noktaDokusu.dispose();
                this.ortam._noktaDokusu = null;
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

window.VapurOyunu3D = VapurOyunu3D;
