/**
 * Kapadokya 3D — Göreme Kanyon Vadisi, Stilize 3D Peribacaları, Kaya Kemerleri ve Alçak Vadi Sisi
 * - Rota: Göreme Kalkış Meydanı (z=0) -> Aşk Vadisi -> Güvercinlik Kanyonu -> Kızılçukur -> Uçhisar Kalesi (z=-ROTA_BOYU)
 * - Kanyon arazisi: Vertex-color katmanlı pembe/krem/kızıl volkanik tüf dokusu, sağ ve solda yükselen kanyon duvarları
 * - Stilize 3D Peribacaları: Organik konik tüf gövde + üstte koyu bazalt/andezit şapka kayası + oyma mağara pencereleri ve güvercinlikler (bazıları sıcak kandil ışıklı!)
 * - Doğal tüf kaya kemerleri (altından veya üstünden geçilen 3D kanyon köprüleri)
 * - Ufukta karlı Erciyes Dağı, Uçhisar Kaya Kalesi silüeti, alçak vadi sisi katmanı ve arka planda süzülen 26+ rengarenk sıcak hava balonu
 */
import * as THREE from 'three';
import { hdrRenk, yumusakAdim } from './Ortam.js';
import { arkaplanBalonuOlustur, ARKAPLAN_BALON_PALETLERI } from './BalonModelleri.js';

export const ROTA_BOYU = 1320;
export const VADI_YARI_GENISLIK = 42;
const Z_BAS = 220;
const Z_SON = -1820;

function rastgeleUret(tohum) {
    let s = tohum >>> 0;
    return () => {
        s = (s + 0x6D2B79F5) >>> 0;
        let t = s;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/** Z konumuna göre kanyon kıvrımı (hafif menderesli doğal vadi aksı) */
export function vadiMerkezX(z) {
    return Math.sin(z * 0.0042) * 8.5 + Math.sin(z * 0.011) * 3.2;
}

/** Verilen (x, z) noktasındaki kanyon taban ve yamaç yüksekliği */
export function vadiYuksekligi(x, z) {
    const mx = vadiMerkezX(z);
    const d = Math.abs(x - mx);

    // Kanyon tabanı hafif dalgalı (y = -1.5 .. +3.2)
    const tabanDalga = Math.sin(z * 0.018 + x * 0.04) * 1.35 + Math.cos(z * 0.009 - x * 0.025) * 1.1;

    // Vadi kenarlarından (d > 44) itibaren kademeli yükselen Kızılçukur teraslı kanyon duvarları
    const duvarT = yumusakAdim(40, 145, d);
    const teras = Math.sin(duvarT * Math.PI * 3.5) * 3.4 * duvarT;
    const sirtDalga = 0.72 + 0.28 * Math.sin(z * 0.0085 + (x > mx ? 1.7 : 0.2)) + 0.16 * Math.cos(z * 0.023 + d * 0.02);
    const duvarYuk = Math.pow(duvarT, 1.35) * 88 * sirtDalga + teras;

    // Uzak dış platolar
    const disPlato = d > 155 ? (d - 155) * 0.08 : 0;

    return tabanDalga + duvarYuk + disPlato;
}

/** Tüf kaya gövde dokusu (ince yatay sediman çizgili sıcak krem-pembe-terrakotta) */
function tufKayaDokusu() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');

    const grad = g.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, '#efd3b8');
    grad.addColorStop(0.35, '#e2b18d');
    grad.addColorStop(0.70, '#cf8f6b');
    grad.addColorStop(1.0, '#9f6348');
    g.fillStyle = grad;
    g.fillRect(0, 0, 256, 256);

    const rnd = rastgeleUret(196803);
    for (let y = 0; y < 256; y += 3) {
        const a = 0.04 + rnd() * 0.09;
        g.fillStyle = rnd() < 0.5 ? `rgba(255, 236, 214, ${a})` : `rgba(110, 56, 36, ${a})`;
        g.fillRect(0, y, 256, 1 + rnd() * 2.5);
    }
    for (let i = 0; i < 420; i++) {
        g.fillStyle = `rgba(85, 45, 28, ${0.04 + rnd() * 0.08})`;
        g.fillRect(rnd() * 256, rnd() * 256, 2 + rnd() * 5, 1 + rnd() * 3);
    }

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    return t;
}

/** Alçak vadi sisi için yumuşak bulut lekesi dokusu */
function sisBulutDokusu() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');
    const r = g.createRadialGradient(128, 128, 12, 128, 128, 124);
    r.addColorStop(0.0, 'rgba(255, 224, 198, 0.52)');
    r.addColorStop(0.45, 'rgba(252, 198, 174, 0.24)');
    r.addColorStop(1.0, 'rgba(252, 198, 174, 0.0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
}

let _paylasilanKayaKaynak = null;

function kayaKaynaklariniAl() {
    if (_paylasilanKayaKaynak) return _paylasilanKayaKaynak;
    const tufDoku = tufKayaDokusu();
    _paylasilanKayaKaynak = {
        tufMal: new THREE.MeshStandardMaterial({
            map: tufDoku,
            roughness: 0.90,
            metalness: 0.02
        }),
        pembeTufMal: new THREE.MeshStandardMaterial({
            map: tufDoku,
            color: 0xf4c2b2,
            roughness: 0.90,
            metalness: 0.02
        }),
        bazaltSapkaMal: new THREE.MeshStandardMaterial({
            color: 0x5c392b,
            roughness: 0.86,
            metalness: 0.06
        }),
        oyukKaranlikMal: new THREE.MeshBasicMaterial({
            color: 0x1e110c
        }),
        oyukIsikliMal: new THREE.MeshBasicMaterial({
            color: hdrRenk(0xffb454, 2.8)
        }),
        pencereGeo: new THREE.BoxGeometry(0.95, 1.45, 0.7),
        guvercinlikGeo: new THREE.BoxGeometry(0.45, 0.58, 0.5)
    };
    return _paylasilanKayaKaynak;
}

// ---------------------------------------------------------------------------
// STİLİZE 3D PERİBACASI (Oyun İçi Engel veya Vadi Dekoru)
// ---------------------------------------------------------------------------
/**
 * Tekli veya ikiz şapkalı 3D Kapadokya peribacası üretir.
 * Tabanı y = 0'dır, toplam yüksekliği `boy` kadardır.
 */
export function peribacasiOlustur({
    boy = 32,
    tabanYaricap = 6.2,
    pembeTon = false,
    ikizMi = false,
    isikliMagara = true,
    tohum = 1
} = {}) {
    const kaynak = kayaKaynaklariniAl();
    const rnd = rastgeleUret(tohum);
    const kok = new THREE.Group();

    const sutunEkle = (ofsetX, ofsetZ, sBoy, sTaban, egimX, egimZ) => {
        const sutunGrup = new THREE.Group();
        sutunGrup.position.set(ofsetX, 0, ofsetZ);

        const govdeBoy = sBoy * 0.87;
        const boyunR = sTaban * 0.30;

        // Konik-organik peribacası gövdesi (Lathe + hafif dikey yiv/erozyon bozulması)
        const profil = [
            [sTaban * 1.12, -2.0],
            [sTaban * 1.00, 0.0],
            [sTaban * 0.82, govdeBoy * 0.24],
            [sTaban * 0.62, govdeBoy * 0.52],
            [sTaban * 0.44, govdeBoy * 0.78],
            [boyunR,        govdeBoy * 0.94],
            [boyunR * 1.12, govdeBoy * 1.00]
        ].map(([r, y]) => new THREE.Vector2(r, y));

        const noktalar = new THREE.SplineCurve(profil).getPoints(16);
        const geo = new THREE.LatheGeometry(noktalar, 15);
        const pos = geo.attributes.position;
        const faz1 = rnd() * 6.28;
        const faz2 = rnd() * 6.28;

        for (let i = 0; i < pos.count; i++) {
            let vx = pos.getX(i);
            const vy = pos.getY(i);
            let vz = pos.getZ(i);
            const yOran = Math.max(0, vy / govdeBoy);
            const aci = Math.atan2(vz, vx);
            // Rüzgâr erozyonu dalgalanması
            const erozyon = 1 + 0.085 * Math.sin(aci * 4 + faz1) + 0.055 * Math.cos(vy * 0.38 + faz2);
            vx = vx * erozyon + egimX * yOran * yOran;
            vz = vz * erozyon + egimZ * yOran * yOran;
            pos.setXYZ(i, vx, vy, vz);
        }
        geo.computeVertexNormals();

        const govdeMesh = new THREE.Mesh(geo, pembeTon ? kaynak.pembeTufMal : kaynak.tufMal);
        govdeMesh.castShadow = true;
        govdeMesh.receiveShadow = true;
        sutunGrup.add(govdeMesh);

        // Üst Bazalt / Andezit Şapka Kayası (mantar başlığı)
        const sapkaR = boyunR * (1.72 + rnd() * 0.32);
        const sapkaBoy = sBoy * 0.16;
        const sapkaGeo = new THREE.DodecahedronGeometry(sapkaR, 1);
        const sPos = sapkaGeo.attributes.position;
        for (let i = 0; i < sPos.count; i++) {
            const sx = sPos.getX(i);
            const sy = sPos.getY(i);
            const sz = sPos.getZ(i);
            const ustDaralma = sy > 0 ? (1 - 0.28 * (sy / sapkaR)) : 1.06;
            const puruz = 0.90 + 0.18 * Math.sin(sx * 1.7 + sz * 2.1 + faz1);
            sPos.setXYZ(
                i,
                sx * ustDaralma * puruz,
                sy * (sapkaBoy / sapkaR) * 0.92,
                sz * ustDaralma * puruz
            );
        }
        sapkaGeo.computeVertexNormals();

        const sapkaMesh = new THREE.Mesh(sapkaGeo, kaynak.bazaltSapkaMal);
        sapkaMesh.position.set(egimX, govdeBoy + sapkaBoy * 0.36, egimZ);
        sapkaMesh.rotation.set((rnd() - 0.5) * 0.18, rnd() * Math.PI, (rnd() - 0.5) * 0.20);
        sapkaMesh.castShadow = true;
        sapkaMesh.receiveShadow = true;
        sutunGrup.add(sapkaMesh);

        // Oyma Mağara Ev Pencereleri ve Güvercinlik Nişleri (+Z kameraya bakan cephelerde ağırlıklı)
        const pencereAdet = sBoy > 22 ? 3 : 2;
        for (let p = 0; p < pencereAdet; p++) {
            const yOran = 0.26 + p * 0.22;
            const py = govdeBoy * yOran;
            const rYuzey = THREE.MathUtils.lerp(sTaban * 0.88, boyunR * 1.1, yOran);
            const aci = (rnd() - 0.5) * 1.5 + Math.PI * 0.5; // +Z (kameraya doğru) yönelimli
            const isikli = isikliMagara && (p === 0 && rnd() < 0.55);
            const pMesh = new THREE.Mesh(
                kaynak.pencereGeo,
                isikli ? kaynak.oyukIsikliMal : kaynak.oyukKaranlikMal
            );
            pMesh.position.set(
                Math.cos(aci) * (rYuzey * 0.92) + egimX * yOran * yOran,
                py,
                Math.sin(aci) * (rYuzey * 0.92) + egimZ * yOran * yOran
            );
            pMesh.lookAt(ofsetX, py, ofsetZ + 40);
            sutunGrup.add(pMesh);
        }

        // Üst gövdede küçük sıralı güvercinlik delikleri
        if (sBoy > 24) {
            const gy = govdeBoy * 0.68;
            const gr = THREE.MathUtils.lerp(sTaban * 0.85, boyunR, 0.68) * 0.93;
            for (let k = -1; k <= 1; k++) {
                const aci = Math.PI * 0.5 + k * 0.24;
                const delik = new THREE.Mesh(kaynak.guvercinlikGeo, kaynak.oyukKaranlikMal);
                delik.position.set(
                    Math.cos(aci) * gr + egimX * 0.46,
                    gy,
                    Math.sin(aci) * gr + egimZ * 0.46
                );
                sutunGrup.add(delik);
            }
        }

        kok.add(sutunGrup);
    };

    const anaEgimX = (rnd() - 0.5) * 1.4;
    sutunEkle(0, 0, boy, tabanYaricap, anaEgimX, (rnd() - 0.5) * 0.9);

    if (ikizMi) {
        const yanTaraf = rnd() < 0.5 ? -1 : 1;
        sutunEkle(
            yanTaraf * tabanYaricap * 0.78,
            (rnd() - 0.5) * 2.2,
            boy * (0.66 + rnd() * 0.16),
            tabanYaricap * 0.68,
            yanTaraf * 0.8,
            0
        );
    }

    kok.userData = {
        tip: 'peribacasi',
        boy,
        tabanYaricap: ikizMi ? tabanYaricap * 1.32 : tabanYaricap,
        tepeYaricap: tabanYaricap * 0.62
    };
    return kok;
}

// ---------------------------------------------------------------------------
// DOĞAL TÜF KAYA KEMERİ (Üstten Bağlı Kanyon Kemeri — Altından veya Üstünden Süzülme)
// ---------------------------------------------------------------------------
export function kayaKemeriOlustur({
    aciklik = 22,
    kemerYukseklik = 30,
    kalinlik = 4.6,
    tohum = 7
} = {}) {
    const kaynak = kayaKaynaklariniAl();
    const rnd = rastgeleUret(tohum);
    const kok = new THREE.Group();

    // Sol ve sağ kaya ayakları + üst doğal kemer köprüsü (CatmullRom TubeGeometry)
    const yariAcik = aciklik * 0.5;
    const noktalar = [
        new THREE.Vector3(-yariAcik * 1.28, -2, 0),
        new THREE.Vector3(-yariAcik * 1.08, kemerYukseklik * 0.45, (rnd() - 0.5) * 1.5),
        new THREE.Vector3(-yariAcik * 0.68, kemerYukseklik * 0.86, (rnd() - 0.5) * 1.5),
        new THREE.Vector3(0, kemerYukseklik, 0),
        new THREE.Vector3(yariAcik * 0.68, kemerYukseklik * 0.86, (rnd() - 0.5) * 1.5),
        new THREE.Vector3(yariAcik * 1.08, kemerYukseklik * 0.45, (rnd() - 0.5) * 1.5),
        new THREE.Vector3(yariAcik * 1.28, -2, 0)
    ];

    const egri = new THREE.CatmullRomCurve3(noktalar);
    const geo = new THREE.TubeGeometry(egri, 30, kalinlik, 10, false);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vy = pos.getY(i);
        const vz = pos.getZ(i);
        const puruz = 1 + 0.14 * Math.sin(vx * 0.35 + vy * 0.42) + 0.08 * Math.cos(vz * 0.7 - vy * 0.25);
        pos.setXYZ(i, vx, vy * puruz, vz * puruz);
    }
    geo.computeVertexNormals();

    const kemerMesh = new THREE.Mesh(geo, kaynak.pembeTufMal);
    kemerMesh.castShadow = true;
    kemerMesh.receiveShadow = true;
    kok.add(kemerMesh);

    kok.userData = {
        tip: 'kemer',
        yariAciklik: yariAcik,
        kemerYukseklik,
        kalinlik
    };
    return kok;
}

// ---------------------------------------------------------------------------
// KAPADOKYA KANYON VADİSİ YÖNETİCİSİ (Arazi, Kenar Peribacaları, Erciyes, Uçhisar, Sis ve Uzak Balonlar)
// ---------------------------------------------------------------------------
export class KapadokyaVadisi {
    constructor(ortam) {
        this.ortam = ortam;
        this.kok = new THREE.Group();
        this.rnd = rastgeleUret(501968);

        this.araziyiKur();
        this.kenarPeribacalariniKur();
        this.uchisarVeErciyesiKur();
        this.vadiSisiniKur();
        this.arkaplanBalonlariniKur();

        ortam.sahne.add(this.kok);
    }

    araziyiKur() {
        // Kanyon zemin ve iki yamaç tek parça yüksek performanslı vertex-colored BufferGeometry
        const xBolum = 68;
        const zBolum = 230;
        const nX = xBolum + 1;
        const nZ = zBolum + 1;

        // X örneklemesi: vadi merkezinde sık, uzak platolarda geniş (-360 .. +360)
        const xOfsetler = [];
        for (let i = 0; i <= xBolum; i++) {
            const u = (i / xBolum) * 2 - 1; // -1 .. +1
            xOfsetler.push(Math.sign(u) * Math.pow(Math.abs(u), 1.65) * 380);
        }

        const konum = new Float32Array(nX * nZ * 3);
        const renk = new Float32Array(nX * nZ * 3);

        const kumKrem = new THREE.Color(0xdcb48e);
        const gulTuf = new THREE.Color(0xd98a70);
        const kizilKanyon = new THREE.Color(0xb65d47);
        const koyuSirt = new THREE.Color(0x7c463b);
        const yesilVadi = new THREE.Color(0x6e7346); // Vadi tabanında seyrek kavak/bağ yeşili
        const c = new THREE.Color();

        for (let j = 0; j < nZ; j++) {
            const z = Z_BAS + (Z_SON - Z_BAS) * (j / zBolum);
            const mx = vadiMerkezX(z);
            for (let i = 0; i < nX; i++) {
                const x = mx + xOfsetler[i];
                const y = vadiYuksekligi(x, z);
                const k = (j * nX + i) * 3;
                konum[k] = x;
                konum[k + 1] = y;
                konum[k + 2] = z;

                // Yüksekliğe göre Kapadokya Kızılçukur / Göreme tortul kayaç kuşakları
                if (y < 3.5) {
                    const bagOran = Math.max(0, Math.sin(z * 0.03 + x * 0.08)) * 0.35;
                    c.copy(kumKrem).lerp(yesilVadi, bagOran);
                } else if (y < 24) {
                    const kusak = 0.5 + 0.5 * Math.sin(y * 0.55 + z * 0.01);
                    c.copy(kumKrem).lerp(gulTuf, kusak * 0.85);
                } else if (y < 58) {
                    const kusak = 0.5 + 0.5 * Math.sin(y * 0.38);
                    c.copy(gulTuf).lerp(kizilKanyon, 0.35 + kusak * 0.6);
                } else {
                    c.copy(kizilKanyon).lerp(koyuSirt, yumusakAdim(58, 96, y));
                }

                const varyasyon = 0.90 + this.rnd() * 0.18;
                renk[k] = c.r * varyasyon;
                renk[k + 1] = c.g * varyasyon;
                renk[k + 2] = c.b * varyasyon;
            }
        }

        const indeks = [];
        for (let j = 0; j < zBolum; j++) {
            for (let i = 0; i < xBolum; i++) {
                const a = j * nX + i;
                const b = a + 1;
                const cc = a + nX;
                const dd = cc + 1;
                // z azaldığı için (Z_BAS -> Z_SON), yukarı (+Y) normal için sarım sırası:
                indeks.push(a, b, cc, b, dd, cc);
            }
        }

        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(konum, 3));
        geo.setAttribute('color', new THREE.BufferAttribute(renk, 3));
        geo.setIndex(indeks);
        geo.computeVertexNormals();

        const araziMesh = new THREE.Mesh(
            geo,
            new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0.0 })
        );
        araziMesh.receiveShadow = true;
        this.kok.add(araziMesh);

        // Vadi yamaçlarındaki seyrek bozkır çalıları / kavak kümeleri (InstancedMesh)
        const agacAdet = 240;
        const agacGeo = new THREE.ConeGeometry(1.6, 5.2, 7);
        agacGeo.translate(0, 2.6, 0);
        const agacMal = new THREE.MeshStandardMaterial({ color: 0x5c683d, roughness: 0.92 });
        const agacInst = new THREE.InstancedMesh(agacGeo, agacMal, agacAdet);
        const mat = new THREE.Matrix4();
        const pos = new THREE.Vector3();
        const quat = new THREE.Quaternion();
        const scl = new THREE.Vector3();
        let sayac = 0;

        for (let n = 0; n < agacAdet * 2 && sayac < agacAdet; n++) {
            const z = 60 - this.rnd() * (ROTA_BOYU + 260);
            const taraf = this.rnd() < 0.5 ? -1 : 1;
            const x = vadiMerkezX(z) + taraf * (24 + this.rnd() * 68);
            const y = vadiYuksekligi(x, z);
            if (y > 26) continue;
            const s = 0.7 + this.rnd() * 1.1;
            pos.set(x, y - 0.3, z);
            quat.setFromAxisAngle(new THREE.Vector3(0, 1, 0), this.rnd() * Math.PI * 2);
            scl.set(s, s * (0.85 + this.rnd() * 0.5), s);
            mat.compose(pos, quat, scl);
            agacInst.setMatrixAt(sayac++, mat);
        }
        agacInst.count = sayac;
        agacInst.castShadow = true;
        this.kok.add(agacInst);
    }

    kenarPeribacalariniKur() {
        // Kanyonun iki yakası boyunca dizilen zengin dekoratif peribacası ormanı (Paşabağ & Aşk Vadisi silüeti)
        let tohum = 900;
        for (let z = 35; z > -ROTA_BOYU - 220; z -= 26) {
            const mx = vadiMerkezX(z);
            [-1, 1].forEach(taraf => {
                if (this.rnd() < 0.22) return;
                const d = VADI_YARI_GENISLIK + 9 + this.rnd() * 46;
                const x = mx + taraf * d;
                const y = vadiYuksekligi(x, z);
                const boy = 22 + this.rnd() * 30;
                const baca = peribacasiOlustur({
                    boy,
                    tabanYaricap: 4.5 + this.rnd() * 3.0,
                    pembeTon: this.rnd() < 0.45,
                    ikizMi: this.rnd() < 0.28,
                    isikliMagara: this.rnd() < 0.65,
                    tohum: tohum++
                });
                baca.position.set(x, y - 1.5, z + (this.rnd() - 0.5) * 10);
                this.kok.add(baca);
            });
        }
    }

    uchisarVeErciyesiKur() {
        const kaynak = kayaKaynaklariniAl();

        // 1) Rota sonunda yükselen görkemli Uçhisar Kaya Kalesi (z = -ROTA_BOYU - 145)
        const kaleGrup = new THREE.Group();
        const kz = -ROTA_BOYU - 155;
        const kx = vadiMerkezX(kz) - 24;
        kaleGrup.position.set(kx, vadiYuksekligi(kx, kz) - 3, kz);

        const anaKaya = new THREE.Mesh(
            new THREE.CylinderGeometry(18, 36, 86, 14),
            kaynak.tufMal
        );
        anaKaya.position.y = 43;
        anaKaya.castShadow = true;
        kaleGrup.add(anaKaya);

        const burc1 = new THREE.Mesh(new THREE.CylinderGeometry(9, 15, 98, 12), kaynak.pembeTufMal);
        burc1.position.set(8, 49, 5);
        const burc2 = new THREE.Mesh(new THREE.CylinderGeometry(11, 18, 72, 12), kaynak.tufMal);
        burc2.position.set(-14, 36, 8);
        kaleGrup.add(burc1, burc2);

        // Uçhisar Kalesi ışıklı oyma mağara pencereleri
        for (let i = 0; i < 28; i++) {
            const katY = 14 + (i % 7) * 10 + this.rnd() * 4;
            const aci = (this.rnd() - 0.5) * 2.0 + Math.PI * 0.5;
            const r = THREE.MathUtils.lerp(33, 17, katY / 86);
            const p = new THREE.Mesh(
                kaynak.pencereGeo,
                this.rnd() < 0.55 ? kaynak.oyukIsikliMal : kaynak.oyukKaranlikMal
            );
            p.scale.setScalar(1.6);
            p.position.set(Math.cos(aci) * r, katY, Math.sin(aci) * r);
            kaleGrup.add(p);
        }
        this.kok.add(kaleGrup);

        // 2) Sağ-ön ufukta doğan güneşin önünde heybetli karlı Erciyes Dağı silüeti
        const erciyesGrup = new THREE.Group();
        erciyesGrup.position.set(420, -10, -2350);

        const dagAlt = new THREE.Mesh(
            new THREE.ConeGeometry(520, 310, 24),
            new THREE.MeshStandardMaterial({ color: 0x7d5d68, roughness: 0.95 })
        );
        dagAlt.position.y = 155;

        const karZirve = new THREE.Mesh(
            new THREE.ConeGeometry(215, 135, 24),
            new THREE.MeshStandardMaterial({
                color: 0xffe4d6,
                roughness: 0.7,
                emissive: new THREE.Color(0.45, 0.22, 0.16),
                emissiveIntensity: 0.35
            })
        );
        karZirve.position.y = 244;

        const yanZirve = new THREE.Mesh(
            new THREE.ConeGeometry(340, 210, 18),
            new THREE.MeshStandardMaterial({ color: 0x745562, roughness: 0.95 })
        );
        yanZirve.position.set(-250, 105, 80);

        erciyesGrup.add(dagAlt, karZirve, yanZirve);
        this.kok.add(erciyesGrup);
    }

    vadiSisiniKur() {
        // Kanyon tabanında süzülen yumuşak şafak sisi katmanları
        const doku = sisBulutDokusu();
        const mal = new THREE.MeshBasicMaterial({
            map: doku,
            transparent: true,
            opacity: 0.36,
            depthWrite: false,
            blending: THREE.NormalBlending,
            side: THREE.DoubleSide
        });
        const geo = new THREE.PlaneGeometry(92, 92);
        geo.rotateX(-Math.PI / 2);

        this.sisTabakalari = [];
        for (let z = 30; z > -ROTA_BOYU - 140; z -= 44) {
            const mx = vadiMerkezX(z);
            for (let k = -1; k <= 1; k += 2) {
                const m = new THREE.Mesh(geo, mal);
                const x = mx + k * (14 + this.rnd() * 18);
                const y = 3.2 + this.rnd() * 6.5;
                m.position.set(x, y, z);
                m.rotation.y = this.rnd() * Math.PI * 2;
                m.scale.set(0.85 + this.rnd() * 0.65, 1, 0.85 + this.rnd() * 0.65);
                this.kok.add(m);
                this.sisTabakalari.push({
                    mesh: m,
                    bazX: x,
                    bazY: y,
                    faz: this.rnd() * 6.28
                });
            }
        }
    }

    arkaplanBalonlariniKur() {
        // Kapadokya şafağının imzası: Vadi ufku boyunca farklı irtifalarda süzülen 28 rengarenk sıcak hava balonu
        this.uzakBalonlar = [];
        const adet = 28;
        for (let i = 0; i < adet; i++) {
            const mesh = arkaplanBalonuOlustur(i % ARKAPLAN_BALON_PALETLERI.length);
            const taraf = i % 2 === 0 ? -1 : 1;
            const z = -40 - (i / adet) * (ROTA_BOYU + 380) + (this.rnd() - 0.5) * 60;
            const uzaklik = 58 + this.rnd() * 145;
            const x = vadiMerkezX(z) + taraf * uzaklik;
            const tabanY = Math.max(18, vadiYuksekligi(x, z) + 12);
            const y = tabanY + 8 + this.rnd() * 52;
            const olcek = 0.72 + this.rnd() * 0.48;

            mesh.position.set(x, y, z);
            mesh.scale.setScalar(olcek);
            mesh.rotation.y = this.rnd() * Math.PI * 2;
            this.kok.add(mesh);

            this.uzakBalonlar.push({
                mesh,
                bazY: y,
                bazX: x,
                faz: this.rnd() * Math.PI * 2,
                salinimHiz: 0.45 + this.rnd() * 0.45,
                brulorPeriyot: 4.5 + this.rnd() * 6.0,
                brulorFaz: this.rnd() * 10
            });
        }
    }

    guncelle(zaman) {
        // Alçak vadi sisinin sabah esintisiyle yavaşça salınımı
        for (let i = 0; i < this.sisTabakalari.length; i++) {
            const s = this.sisTabakalari[i];
            s.mesh.position.x = s.bazX + Math.sin(zaman * 0.25 + s.faz) * 4.5;
            s.mesh.position.y = s.bazY + Math.cos(zaman * 0.32 + s.faz) * 0.75;
        }

        // Arka plandaki sıcak hava balonlarının süzülüşü ve ara sıra parlayan brülör ateşleri
        for (let i = 0; i < this.uzakBalonlar.length; i++) {
            const b = this.uzakBalonlar[i];
            b.mesh.position.y = b.bazY + Math.sin(zaman * b.salinimHiz + b.faz) * 2.8;
            b.mesh.position.x = b.bazX + Math.cos(zaman * 0.22 + b.faz) * 2.2;
            b.mesh.rotation.y += 0.0015;

            // Her balon kendi ritminde brülör yakıp kubbesini sıcakça aydınlatır
            const dongu = (zaman + b.brulorFaz) % b.brulorPeriyot;
            const yaniyor = dongu < 1.15 ? Math.sin((dongu / 1.15) * Math.PI) : 0;
            b.mesh.userData.kubbeMal.emissiveIntensity = 0.20 + yaniyor * 1.95;
            b.mesh.userData.alev.material.opacity = 0.08 + yaniyor * 0.85;
        }
    }
}
