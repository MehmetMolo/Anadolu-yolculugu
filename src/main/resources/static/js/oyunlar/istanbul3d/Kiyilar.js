/**
 * İstanbul 3D — Boğaz Kıyıları ve Simge Yapılar
 * Rota: Haydarpaşa (z=0) → Boğaziçi Köprüsü → Ortaköy → Üsküdar İskelesi (z=-ROTA_BOYU)
 * - İki yakada tepeli arazi (vertex renkli), rıhtım duvarı, binlerce ev ve kırmızı kiremitli çatı (instancing)
 * - Servi ağaçları, rıhtım fenerleri + suya düşen kırık ışık yansımaları, tepelerde pencere ışıkları
 * - Haydarpaşa Garı, Galata Kulesi, selatinli camiler (mahyalı), Dolmabahçe cephesi,
 *   Boğaziçi Köprüsü (ışıklı halatlar), Ortaköy Camii, Kız Kulesi, Üsküdar İskelesi
 * Sol yaka (x<0) Avrupa, sağ yaka (x>0) Anadolu.
 */
import * as THREE from 'three';
import { hdrRenk, yumusakAdim } from './ModelYardimcilari.js';
import { isikNoktalariOlustur, parlamaMalzemesi } from './Efektler.js';

export const ROTA_BOYU = 1450;
export const KANAL_YARI_GENISLIK = 62;
const Z_BAS = 420, Z_SON = -2100;

/** Kıyı çizgisinin kanal merkezine uzaklığı. taraf: -1 Avrupa, +1 Anadolu */
export function kiyiUzakligi(taraf, z) {
    const faz = taraf < 0 ? 0.0 : 2.1;
    let d = 96 + 11 * Math.sin(z * 0.0043 + faz) + 6 * Math.sin(z * 0.0127 + faz * 1.7);
    // Köprü ayağında Boğaz daralır, Üsküdar önünde koy açılır
    d -= 10 * Math.exp(-Math.pow((z + 850) / 140, 2));
    if (taraf > 0) d += 22 * Math.exp(-Math.pow((z + 1440) / 120, 2));
    return d;
}

function tepeYuksekligi(taraf, d, z) {
    if (d < 0) return Math.max(-6, d * 0.5) - 0.6;
    const yukselis = Math.pow(yumusakAdim(0, 170, d), 1.25);
    const n = Math.sin(z * 0.006 + taraf * 1.3) * 0.5 + Math.sin(z * 0.017 + d * 0.011) * 0.3 + Math.sin(d * 0.02 - z * 0.003) * 0.2;
    const sirt = 48 + 38 * n + (d > 260 ? (d - 260) * 0.06 : 0);
    return 1.4 + yukselis * sirt + Math.min(d, 10) * 0.12;
}

export function araziYuksekligi(x, z) {
    const taraf = x < 0 ? -1 : 1;
    const d = Math.abs(x) - kiyiUzakligi(taraf, z);
    return tepeYuksekligi(taraf, d, z);
}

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

// ---------------------------------------------------------------------------
// DOKULAR
// ---------------------------------------------------------------------------
function cepheDokulari(rnd) {
    const W = 128, H = 128;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    const e = document.createElement('canvas'); e.width = W; e.height = H;
    const ge = e.getContext('2d');
    g.fillStyle = '#d9cfbf'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 300; i++) {
        g.fillStyle = `rgba(${90 + rnd() * 60},${70 + rnd() * 50},${50 + rnd() * 40},0.06)`;
        g.fillRect(rnd() * W, rnd() * H, 2 + rnd() * 6, 2 + rnd() * 6);
    }
    ge.fillStyle = '#000'; ge.fillRect(0, 0, W, H);
    // Kat silmeleri
    g.fillStyle = 'rgba(80,60,45,0.25)';
    for (let y = 0; y < H; y += 32) g.fillRect(0, y, W, 2);
    for (let y = 8; y < H; y += 32) {
        for (let x = 6; x < W; x += 20) {
            g.fillStyle = '#2d2a2a'; g.fillRect(x, y, 10, 16);
            g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(x, y, 10, 2);
            if (rnd() < 0.42) {
                const sicak = rnd() < 0.8;
                ge.fillStyle = sicak ? `rgb(255,${170 + rnd() * 50 | 0},${80 + rnd() * 40 | 0})` : 'rgb(190,215,255)';
                ge.fillRect(x + 1, y + 1, 8, 14);
                g.fillStyle = '#6b5130'; g.fillRect(x, y, 10, 16);
            }
        }
    }
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
    const emis = new THREE.CanvasTexture(e); emis.colorSpace = THREE.SRGBColorSpace;
    [map, emis].forEach(t => { t.anisotropy = 4; });
    return { map, emis };
}

// ---------------------------------------------------------------------------
// ARAZİ
// ---------------------------------------------------------------------------
function araziOlustur(taraf, rnd) {
    const dDizi = [];
    for (let i = 0; i <= 46; i++) dDizi.push(-24 + Math.pow(i / 46, 1.9) * 1300);
    const zBolum = 260;
    const nD = dDizi.length, nZ = zBolum + 1;
    const konum = new Float32Array(nD * nZ * 3);
    const renk = new Float32Array(nD * nZ * 3);
    const tas = new THREE.Color(0x6b6256), cim = new THREE.Color(0x2c3a22), koyu = new THREE.Color(0x1d2a1c), toprak = new THREE.Color(0x4f4232);
    const c = new THREE.Color();
    for (let j = 0; j < nZ; j++) {
        const z = Z_BAS + (Z_SON - Z_BAS) * (j / zBolum);
        const kx = kiyiUzakligi(taraf, z);
        for (let i = 0; i < nD; i++) {
            const d = dDizi[i];
            const k = (j * nD + i) * 3;
            const y = tepeYuksekligi(taraf, d, z);
            konum[k] = taraf * (kx + d);
            konum[k + 1] = y;
            konum[k + 2] = z;
            if (d < 4) c.copy(tas);
            else {
                c.copy(cim).lerp(koyu, Math.min(1, Math.max(0, Math.sin(z * 0.03 + d * 0.05) * 0.5 + 0.5)));
                c.lerp(toprak, yumusakAdim(40, 110, y) * 0.5);
            }
            const v = 0.85 + rnd() * 0.3;
            renk[k] = c.r * v; renk[k + 1] = c.g * v; renk[k + 2] = c.b * v;
        }
    }
    const indeks = [];
    for (let j = 0; j < zBolum; j++) {
        for (let i = 0; i < nD - 1; i++) {
            const a = j * nD + i, b = a + 1, cc = a + nD, dd = cc + 1;
            if (taraf > 0) indeks.push(a, b, cc, b, dd, cc);
            else indeks.push(a, cc, b, b, cc, dd);
        }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(konum, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(renk, 3));
    geo.setIndex(indeks);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }));
    mesh.receiveShadow = true;
    return mesh;
}

// ---------------------------------------------------------------------------
// SİMGE YAPILAR
// ---------------------------------------------------------------------------
const TAS = () => new THREE.MeshStandardMaterial({ color: 0xcdbfa6, roughness: 0.85 });
const KURSUN = () => new THREE.MeshStandardMaterial({ color: 0x7c8a8f, roughness: 0.45, metalness: 0.55 });

function minareOlustur(yukseklik, mTas, mKursun, isiklar, dunyaKonum) {
    const g = new THREE.Group();
    const govde = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.25, yukseklik, 12), mTas);
    govde.position.y = yukseklik / 2;
    g.add(govde);
    [0.62, 0.8].forEach(oran => {
        const serefe = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.3, 0.8, 14), mTas);
        serefe.position.y = yukseklik * oran;
        g.add(serefe);
        if (isiklar && dunyaKonum) {
            for (let a = 0; a < 6; a++) {
                const t = (a / 6) * Math.PI * 2;
                isiklar.push({
                    x: dunyaKonum.x + Math.cos(t) * 1.8, y: dunyaKonum.y + yukseklik * oran + 0.6, z: dunyaKonum.z + Math.sin(t) * 1.8,
                    boyut: 1.3, renk: hdrRenk(0xffd9a0, 3)
                });
            }
        }
    });
    const kulah = new THREE.Mesh(new THREE.ConeGeometry(1.15, yukseklik * 0.22, 12), mKursun);
    kulah.position.y = yukseklik + yukseklik * 0.11;
    g.add(kulah);
    const alem = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), new THREE.MeshStandardMaterial({ color: 0xd8a640, metalness: 1, roughness: 0.3 }));
    alem.position.y = yukseklik * 1.23;
    g.add(alem);
    return g;
}

/** Selatin camii: kare gövde, ana kubbe, yarım kubbeler, çok şerefeli minareler ve mahya. */
function camiOlustur(konum, olcek, minareSayisi, isiklar, { mahya = null, yon = 0 } = {}) {
    const g = new THREE.Group();
    const mTas = TAS(), mKursun = KURSUN();
    const s = olcek;
    const govde = new THREE.Mesh(new THREE.BoxGeometry(30 * s, 16 * s, 30 * s), mTas);
    govde.position.y = 8 * s;
    g.add(govde);
    const kasnak = new THREE.Mesh(new THREE.CylinderGeometry(11 * s, 11.5 * s, 4 * s, 24), mTas);
    kasnak.position.y = 18 * s;
    g.add(kasnak);
    const kubbe = new THREE.Mesh(new THREE.SphereGeometry(11 * s, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), mKursun);
    kubbe.position.y = 20 * s;
    kubbe.scale.y = 0.85;
    g.add(kubbe);
    // Kubbe kasnağı pencereleri — sıcak ışık
    for (let a = 0; a < 16; a++) {
        const t = (a / 16) * Math.PI * 2;
        isiklar.push({
            x: konum.x + Math.cos(t + yon) * 11.6 * s, y: konum.y + 18 * s, z: konum.z + Math.sin(t + yon) * 11.6 * s,
            boyut: 1.6 * s, renk: hdrRenk(0xffc070, 2.2)
        });
    }
    [[0, 15], [0, -15], [15, 0], [-15, 0]].forEach(([x, z]) => {
        const yarim = new THREE.Mesh(new THREE.SphereGeometry(7 * s, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), mKursun);
        yarim.position.set(x * s, 15 * s, z * s);
        yarim.scale.y = 0.75;
        g.add(yarim);
    });
    [[-11, -11], [11, -11], [-11, 11], [11, 11]].forEach(([x, z]) => {
        const k = new THREE.Mesh(new THREE.SphereGeometry(3.2 * s, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mKursun);
        k.position.set(x * s, 16 * s, z * s);
        g.add(k);
    });
    const avlu = new THREE.Mesh(new THREE.BoxGeometry(30 * s, 5 * s, 26 * s), mTas);
    avlu.position.set(0, 2.5 * s, 28 * s);
    g.add(avlu);

    const minareKonum = [[-17, -17], [17, -17], [-17, 17], [17, 17], [-17, 42], [17, 42]].slice(0, minareSayisi);
    const cos = Math.cos(yon), sin = Math.sin(yon);
    const minareDunya = [];
    minareKonum.forEach(([x, z]) => {
        const wx = konum.x + (x * cos + z * sin) * s;
        const wz = konum.z + (-x * sin + z * cos) * s;
        const m = minareOlustur(52 * s, mTas, mKursun, isiklar, new THREE.Vector3(wx, konum.y, wz));
        m.position.set(x * s, 0, z * s);
        g.add(m);
        minareDunya.push(new THREE.Vector3(wx, konum.y + 52 * s * 0.8 + 1.2, wz));
    });
    // Mahya: iki minare arasına gerilmiş kandil dizisi
    if (mahya && minareDunya.length >= 2) {
        const [a, b] = [minareDunya[0], minareDunya[1]];
        const n = 40;
        for (let i = 1; i < n; i++) {
            const t = i / n;
            isiklar.push({
                x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t - Math.sin(t * Math.PI) * 2.2 * s, z: a.z + (b.z - a.z) * t,
                boyut: 1.1, renk: hdrRenk(0xfff0c8, 3.2)
            });
        }
    }
    g.position.copy(konum);
    g.rotation.y = yon;
    return g;
}

function galataKulesiOlustur(konum, isiklar) {
    const g = new THREE.Group();
    const tas = new THREE.MeshStandardMaterial({ color: 0xb8a58a, roughness: 0.9 });
    const govde = new THREE.Mesh(new THREE.CylinderGeometry(5.4, 6.2, 44, 24), tas);
    govde.position.y = 22;
    g.add(govde);
    const balkon = new THREE.Mesh(new THREE.CylinderGeometry(6.6, 5.6, 1.2, 24), tas);
    balkon.position.y = 44.6;
    g.add(balkon);
    const ust = new THREE.Mesh(new THREE.CylinderGeometry(5.0, 5.0, 6, 24), new THREE.MeshStandardMaterial({ color: 0xa8957a, roughness: 0.8, emissive: new THREE.Color(1, 0.6, 0.28), emissiveIntensity: 0.18 }));
    ust.position.y = 48.2;
    g.add(ust);
    const kulah = new THREE.Mesh(new THREE.ConeGeometry(5.6, 16, 24), KURSUN());
    kulah.position.y = 59;
    g.add(kulah);
    for (let a = 0; a < 12; a++) {
        const t = (a / 12) * Math.PI * 2;
        isiklar.push({ x: konum.x + Math.cos(t) * 5.2, y: konum.y + 48.5, z: konum.z + Math.sin(t) * 5.2, boyut: 2.2, renk: hdrRenk(0xffc878, 3.4) });
    }
    isiklar.push({ x: konum.x, y: konum.y + 68, z: konum.z, boyut: 2.4, renk: hdrRenk(0xff3a2a, 4) });
    g.position.copy(konum);
    return g;
}

function haydarpasaOlustur(konum, isiklar) {
    const g = new THREE.Group();
    const tas = new THREE.MeshStandardMaterial({ color: 0xc9b392, roughness: 0.85 });
    const cati = new THREE.MeshStandardMaterial({ color: 0x5d2a20, roughness: 0.7 });
    const ana = new THREE.Mesh(new THREE.BoxGeometry(26, 22, 70), tas);
    ana.position.y = 11;
    g.add(ana);
    const anaCati = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 15, 9, 4, 1), cati);
    anaCati.position.y = 26.5;
    anaCati.rotation.y = Math.PI / 4;
    anaCati.scale.set(1, 1, 2.6);
    g.add(anaCati);
    [-34, 34].forEach(z => {
        const kule = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 30, 16), tas);
        kule.position.set(-6, 15, z);
        g.add(kule);
        const k = new THREE.Mesh(new THREE.ConeGeometry(6.8, 13, 16), cati);
        k.position.set(-6, 36.5, z);
        g.add(k);
    });
    for (let kat = 0; kat < 4; kat++) {
        for (let z = -30; z <= 30; z += 4) {
            if (Math.random() < 0.7) isiklar.push({ x: konum.x - 13.3, y: konum.y + 3 + kat * 5, z: konum.z + z, boyut: 1.5, renk: hdrRenk(0xffc070, 1.8) });
        }
    }
    g.position.copy(konum);
    return g;
}

function sarayCephesiOlustur(konum, isiklar) {
    const g = new THREE.Group();
    const beyaz = new THREE.MeshStandardMaterial({ color: 0xece4d4, roughness: 0.6 });
    const govde = new THREE.Mesh(new THREE.BoxGeometry(18, 16, 160), beyaz);
    govde.position.y = 8;
    g.add(govde);
    const orta = new THREE.Mesh(new THREE.BoxGeometry(22, 24, 30), beyaz);
    orta.position.y = 12;
    g.add(orta);
    const kubbe = new THREE.Mesh(new THREE.SphereGeometry(8, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), KURSUN());
    kubbe.position.y = 24;
    g.add(kubbe);
    for (let kat = 0; kat < 2; kat++) {
        for (let z = -76; z <= 76; z += 3.2) {
            isiklar.push({ x: konum.x + 9.3, y: konum.y + 4 + kat * 6.5, z: konum.z + z, boyut: 1.6, renk: hdrRenk(0xffd59a, 2.2) });
        }
    }
    g.position.copy(konum);
    return g;
}

function kizKulesiOlustur(konum, isiklar) {
    const g = new THREE.Group();
    const kaya = new THREE.Mesh(new THREE.CylinderGeometry(13, 16, 5, 10), new THREE.MeshStandardMaterial({ color: 0x5f5850, roughness: 1, flatShading: true }));
    kaya.position.y = 0.5;
    g.add(kaya);
    const beyaz = new THREE.MeshStandardMaterial({ color: 0xf1ebdf, roughness: 0.6 });
    const bina = new THREE.Mesh(new THREE.BoxGeometry(14, 7, 10), beyaz);
    bina.position.set(0, 6.5, 2);
    g.add(bina);
    const kule = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.2, 18, 8), beyaz);
    kule.position.set(0, 14, -3);
    g.add(kule);
    const kosk = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.0, 3.2, 8), new THREE.MeshStandardMaterial({ color: 0xf1ebdf, emissive: new THREE.Color(1, 0.7, 0.35), emissiveIntensity: 0.5 }));
    kosk.position.set(0, 24.6, -3);
    g.add(kosk);
    const kulah = new THREE.Mesh(new THREE.ConeGeometry(3.8, 7, 8), KURSUN());
    kulah.position.set(0, 29.7, -3);
    g.add(kulah);
    isiklar.push({ x: konum.x, y: konum.y + 34, z: konum.z - 3, boyut: 4, renk: hdrRenk(0xfff1cc, 6) });
    for (let a = 0; a < 8; a++) {
        const t = (a / 8) * Math.PI * 2;
        isiklar.push({ x: konum.x + Math.cos(t) * 3.5, y: konum.y + 24.6, z: konum.z - 3 + Math.sin(t) * 3.5, boyut: 1.8, renk: hdrRenk(0xffc878, 3) });
    }
    g.position.copy(konum);
    return g;
}

function iskeleOlustur(konum, isiklar) {
    const g = new THREE.Group();
    const ahsap = new THREE.MeshStandardMaterial({ color: 0x5b4632, roughness: 0.9 });
    const beyaz = new THREE.MeshStandardMaterial({ color: 0xefe7d6, roughness: 0.6 });
    const platform = new THREE.Mesh(new THREE.BoxGeometry(34, 1.2, 18), ahsap);
    platform.position.y = 1.4;
    g.add(platform);
    const bina = new THREE.Mesh(new THREE.BoxGeometry(14, 7, 12), beyaz);
    bina.position.set(6, 5.5, 0);
    g.add(bina);
    const cati = new THREE.Mesh(new THREE.ConeGeometry(10.5, 4, 4), new THREE.MeshStandardMaterial({ color: 0x6b2c22, roughness: 0.7 }));
    cati.position.set(6, 11, 0);
    cati.rotation.y = Math.PI / 4;
    cati.scale.z = 0.85;
    g.add(cati);
    const kazik = new THREE.CylinderGeometry(0.4, 0.4, 6, 6);
    for (let x = -16; x <= 16; x += 4) {
        [-8.5, 8.5].forEach(z => {
            const k = new THREE.Mesh(kazik, ahsap);
            k.position.set(x, -1.5, z);
            g.add(k);
        });
    }
    for (let x = -16; x <= 16; x += 4) {
        isiklar.push({ x: konum.x + x, y: konum.y + 4.2, z: konum.z - 9, boyut: 2, renk: hdrRenk(0xffcf86, 4) });
    }
    g.position.copy(konum);
    return g;
}

function kopruOlustur(zKopru, isiklar, kablolar) {
    const g = new THREE.Group();
    const celik = new THREE.MeshStandardMaterial({ color: 0x9aa1a6, roughness: 0.45, metalness: 0.6 });
    const KULE_X = 118, KULE_Y = 108, TABLIYE_Y = 64, UC_X = 330;
    [-1, 1].forEach(t => {
        [-8, 8].forEach(dz => {
            const ayak = new THREE.Mesh(new THREE.BoxGeometry(4.2, KULE_Y, 4.2), celik);
            ayak.position.set(t * KULE_X, KULE_Y / 2 - 4, zKopru + dz);
            g.add(ayak);
        });
        [36, 74, 104].forEach(y => {
            const kiris = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.4, 16), celik);
            kiris.position.set(t * KULE_X, y, zKopru);
            g.add(kiris);
        });
        isiklar.push({ x: t * KULE_X, y: KULE_Y + 1, z: zKopru - 8, boyut: 3, renk: hdrRenk(0xff3020, 6) });
        isiklar.push({ x: t * KULE_X, y: KULE_Y + 1, z: zKopru + 8, boyut: 3, renk: hdrRenk(0xff3020, 6) });
    });
    const tabliye = new THREE.Mesh(new THREE.BoxGeometry(UC_X * 2, 3.2, 20), celik);
    tabliye.position.set(0, TABLIYE_Y, zKopru);
    g.add(tabliye);
    const alt = new THREE.Mesh(new THREE.BoxGeometry(UC_X * 2, 1.2, 15), new THREE.MeshStandardMaterial({ color: 0x5c6166, roughness: 0.7, metalness: 0.4 }));
    alt.position.set(0, TABLIYE_Y - 2, zKopru);
    g.add(alt);

    // Asma halatlar: kule tepeleri arası sarkma + yan açıklıklar
    const halatY = (x) => {
        const ax = Math.abs(x);
        if (ax <= KULE_X) return TABLIYE_Y + 4 + (KULE_Y - TABLIYE_Y - 4) * Math.pow(ax / KULE_X, 2);
        const t = (ax - KULE_X) / (UC_X - KULE_X);
        return KULE_Y + (TABLIYE_Y + 3 - KULE_Y) * t - Math.sin(t * Math.PI) * 6;
    };
    const halatMal = new THREE.MeshStandardMaterial({ color: 0xc9ced2, roughness: 0.35, metalness: 0.7 });
    const askiNokta = [];
    [-8.5, 8.5].forEach(dz => {
        const noktalar = [];
        for (let x = -UC_X; x <= UC_X; x += 6) noktalar.push(new THREE.Vector3(x, halatY(x), zKopru + dz));
        const egri = new THREE.CatmullRomCurve3(noktalar);
        g.add(new THREE.Mesh(new THREE.TubeGeometry(egri, 220, 0.55, 6, false), halatMal));
        for (let x = -UC_X + 6; x < UC_X; x += 7) {
            const y = halatY(x);
            if (y - TABLIYE_Y > 2) askiNokta.push(x, y, zKopru + dz, x, TABLIYE_Y + 1.5, zKopru + dz);
            // Halat boyunca renk değiştiren LED ışıkları
            kablolar.push({ x, y: y + 0.6, z: zKopru + dz, boyut: 1.7, renk: new THREE.Color(1, 1, 1) });
        }
    });
    const askiGeo = new THREE.BufferGeometry();
    askiGeo.setAttribute('position', new THREE.Float32BufferAttribute(askiNokta, 3));
    g.add(new THREE.LineSegments(askiGeo, new THREE.LineBasicMaterial({ color: 0x8c9399, transparent: true, opacity: 0.75 })));
    // Tabliye aydınlatması
    for (let x = -UC_X; x <= UC_X; x += 9) {
        [-10.5, 10.5].forEach(dz => isiklar.push({ x, y: TABLIYE_Y + 2.6, z: zKopru + dz, boyut: 1.9, renk: hdrRenk(0xffd08a, 3.2) }));
    }
    return g;
}

// ---------------------------------------------------------------------------
// ANA KURULUM
// ---------------------------------------------------------------------------
export class BogazKiyilari {
    constructor(ortam) {
        this.ortam = ortam;
        this.grup = new THREE.Group();
        ortam.sahne.add(this.grup);
        const rnd = rastgeleUret(1968);
        const isiklar = [];
        this.yansimaKaynaklari = [];
        this.engelBolgeleri = []; // simge yapıların çevresine ev konmasın

        // --- Arazi
        this.grup.add(araziOlustur(-1, rnd), araziOlustur(1, rnd));

        // --- Simge yapılar
        const yer = (taraf, z, d) => {
            const x = taraf * (kiyiUzakligi(taraf, z) + d);
            return new THREE.Vector3(x, araziYuksekligi(x, z) - 0.6, z);
        };
        const ekle = (nesne, konum, yaricap) => {
            this.grup.add(nesne);
            this.engelBolgeleri.push({ x: konum.x, z: konum.z, r: yaricap });
        };
        let p;
        p = yer(1, 60, 22); ekle(haydarpasaOlustur(p, isiklar), p, 50);
        p = yer(-1, -110, 70); ekle(camiOlustur(p, 1.15, 6, isiklar, { mahya: true, yon: 0.3 }), p, 55);
        p = yer(-1, -40, 150); ekle(camiOlustur(p, 1.0, 4, isiklar, { yon: -0.2 }), p, 45);
        p = yer(-1, -290, 85); ekle(galataKulesiOlustur(p, isiklar), p, 16);
        p = yer(1, -330, 60); ekle(camiOlustur(p, 0.8, 2, isiklar, { mahya: true, yon: 0.6 }), p, 35);
        p = yer(-1, -560, 14); ekle(sarayCephesiOlustur(p, isiklar), p, 85);
        p = yer(-1, -1130, 9); ekle(camiOlustur(p, 0.55, 2, isiklar, { yon: Math.PI / 2 }), p, 26);
        p = yer(1, -1430, 55); ekle(camiOlustur(p, 0.9, 2, isiklar, { mahya: true, yon: -0.4 }), p, 40);
        p = yer(1, -1700, 120); ekle(camiOlustur(p, 0.95, 4, isiklar, { yon: 0.1 }), p, 45);

        const kizKonum = new THREE.Vector3(KANAL_YARI_GENISLIK + 30, 0, -1365);
        this.grup.add(kizKulesiOlustur(kizKonum, isiklar));
        this.kizKulesi = { x: kizKonum.x, z: kizKonum.z, r: 17 };

        const iskeleZ = -ROTA_BOYU - 10;
        const iskeleKonum = new THREE.Vector3(kiyiUzakligi(1, iskeleZ) - 14, 0, iskeleZ);
        this.grup.add(iskeleOlustur(iskeleKonum, isiklar));

        const kabloIsiklari = [];
        this.grup.add(kopruOlustur(-850, isiklar, kabloIsiklari));

        // --- Rıhtım duvarı, evler, çatılar, serviler
        this.rihtimVeYapilariKur(rnd, isiklar);

        // --- Işık katmanları
        this.isikNesnesi = isikNoktalariOlustur(ortam, isiklar, { titresim: 0.12 });
        this.grup.add(this.isikNesnesi);
        this.kabloNesnesi = isikNoktalariOlustur(ortam, kabloIsiklari);
        this.kabloRenkleri = this.kabloNesnesi.geometry.attributes.aRenk;
        this.kabloX = kabloIsiklari.map(k => k.x);
        this.grup.add(this.kabloNesnesi);

        this.yansimalariKur();
        this.bitisSamandiralariKur(isiklar);
    }

    rihtimVeYapilariKur(rnd, isiklar) {
        const rihtimGeo = new THREE.BoxGeometry(3.2, 3.6, 10.6);
        const rihtimMal = new THREE.MeshStandardMaterial({ color: 0x8a8070, roughness: 0.95 });
        const ADIM = 10;
        const adetZ = Math.ceil((Z_BAS - Z_SON) / ADIM);
        const rihtim = new THREE.InstancedMesh(rihtimGeo, rihtimMal, adetZ * 2);
        const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3();
        const yukari = new THREE.Vector3(0, 1, 0);
        let k = 0;
        [-1, 1].forEach(taraf => {
            for (let i = 0; i < adetZ; i++) {
                const z = Z_BAS - i * ADIM - ADIM / 2;
                const x = taraf * (kiyiUzakligi(taraf, z) + 0.6);
                const egim = (kiyiUzakligi(taraf, z - 1) - kiyiUzakligi(taraf, z + 1)) / 2 * taraf;
                q.setFromAxisAngle(yukari, Math.atan(egim));
                m.compose(v.set(x, 0.3, z), q, s);
                rihtim.setMatrixAt(k++, m);
                // Rıhtım fenerleri (+ su yansıması)
                if (i % 2 === 0) {
                    const fx = taraf * (kiyiUzakligi(taraf, z) + 2.2);
                    const sicak = rnd() < 0.85;
                    const renk = sicak ? hdrRenk(0xffc06a, 4.2) : hdrRenk(0xd6e6ff, 3.2);
                    isiklar.push({ x: fx, y: 5.4, z, boyut: 2.0, renk });
                    this.yansimaKaynaklari.push({ x: taraf * kiyiUzakligi(taraf, z), z, renk: renk.clone().multiplyScalar(0.12) });
                }
            }
        });
        rihtim.count = k;
        rihtim.receiveShadow = true;
        this.grup.add(rihtim);

        // Evler
        const { map, emis } = cepheDokulari(rnd);
        const evGeo = new THREE.BoxGeometry(1, 1, 1);
        evGeo.translate(0, 0.5, 0);
        const evMal = new THREE.MeshStandardMaterial({
            map, emissiveMap: emis, emissive: new THREE.Color(1, 1, 1), emissiveIntensity: 1.5, roughness: 0.85
        });
        const catiGeo = new THREE.ConeGeometry(0.75, 1, 4, 1);
        catiGeo.rotateY(Math.PI / 4);
        catiGeo.translate(0, 0.5, 0);
        const catiMal = new THREE.MeshStandardMaterial({ color: 0x8e3b2a, roughness: 0.8 });
        const EV_ADET = 3200;
        const evler = new THREE.InstancedMesh(evGeo, evMal, EV_ADET);
        const catilar = new THREE.InstancedMesh(catiGeo, catiMal, EV_ADET);
        const serviGeo = new THREE.ConeGeometry(1, 1, 7, 1);
        serviGeo.translate(0, 0.5, 0);
        const SERVI_ADET = 1500;
        const serviler = new THREE.InstancedMesh(serviGeo, new THREE.MeshStandardMaterial({ color: 0x1b2b1a, roughness: 1 }), SERVI_ADET);
        const renk = new THREE.Color();
        const evRenkleri = [0xf2e6d0, 0xe8cfa8, 0xd9a77f, 0xc8d0c0, 0xf0d9b5, 0xe3c2c2, 0xd8d0b8, 0xb9c6cc];
        const engelde = (x, z) => this.engelBolgeleri.some(b => (x - b.x) ** 2 + (z - b.z) ** 2 < b.r * b.r);

        let ev = 0, servi = 0, deneme = 0;
        while ((ev < EV_ADET || servi < SERVI_ADET) && deneme < 40000) {
            deneme++;
            const taraf = rnd() < 0.5 ? -1 : 1;
            const z = Z_BAS + (Z_SON - Z_BAS) * rnd();
            const d = 7 + Math.pow(rnd(), 1.7) * 330;
            const x = taraf * (kiyiUzakligi(taraf, z) + d);
            if (engelde(x, z)) continue;
            const y = araziYuksekligi(x, z) - 0.8;
            if (ev < EV_ADET && rnd() < 0.72) {
                const gen = 6 + rnd() * 8, der = 6 + rnd() * 8;
                const yuk = (d < 40 ? 9 : 6) + rnd() * (d < 40 ? 13 : 9);
                q.setFromAxisAngle(yukari, (rnd() - 0.5) * 0.5);
                m.compose(v.set(x, y, z), q, s.set(gen, yuk, der));
                evler.setMatrixAt(ev, m);
                evler.setColorAt(ev, renk.setHex(evRenkleri[(rnd() * evRenkleri.length) | 0]));
                m.compose(v.set(x, y + yuk, z), q, s.set(gen * 1.05, 2.2 + rnd() * 1.6, der * 1.05));
                catilar.setMatrixAt(ev, m);
                ev++;
                if (rnd() < 0.25) {
                    isiklar.push({
                        x: x + (rnd() - 0.5) * gen, y: y + 2 + rnd() * yuk, z: z + (rnd() - 0.5) * der,
                        boyut: 1.2 + rnd(), renk: hdrRenk(rnd() < 0.85 ? 0xffb860 : 0xcfe0ff, 1.6 + rnd() * 1.6)
                    });
                }
            } else if (servi < SERVI_ADET) {
                const h = 9 + rnd() * 9;
                m.compose(v.set(x, y, z), q.identity(), s.set(1.4 + rnd() * 0.8, h, 1.4 + rnd() * 0.8));
                serviler.setMatrixAt(servi++, m);
            }
        }
        evler.count = ev; catilar.count = ev; serviler.count = servi;
        if (evler.instanceColor) evler.instanceColor.needsUpdate = true;
        [evler, catilar, serviler].forEach(o => { o.computeBoundingSphere(); this.grup.add(o); });
    }

    yansimalariKur() {
        const kaynak = this.yansimaKaynaklari;
        const geo = new THREE.PlaneGeometry(2.6, 34);
        geo.rotateX(-Math.PI / 2);
        geo.translate(0, 0, 17); // yerel +Z boyunca uzanır
        this.yansimaMal = parlamaMalzemesi(this.ortam, new THREE.Color(1, 1, 1));
        this.yansimalar = new THREE.InstancedMesh(geo, this.yansimaMal, kaynak.length);
        const renk = new THREE.Color();
        kaynak.forEach((k, i) => this.yansimalar.setColorAt(i, renk.copy(k.renk)));
        this.yansimalar.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        this.yansimalar.frustumCulled = false;
        this.yansimalar.renderOrder = 3;
        this.grup.add(this.yansimalar);
        this._m = new THREE.Matrix4();
        this._q = new THREE.Quaternion();
        this._v = new THREE.Vector3();
        this._s = new THREE.Vector3(1, 1, 1);
        this._y = new THREE.Vector3(0, 1, 0);
    }

    bitisSamandiralariKur(isiklar) {
        const z = -ROTA_BOYU;
        const govdeMal = new THREE.MeshStandardMaterial({ color: 0xc8a032, roughness: 0.5, metalness: 0.3 });
        this.samandiralar = [];
        [-KANAL_YARI_GENISLIK + 8, KANAL_YARI_GENISLIK - 8].forEach((x, i) => {
            const g = new THREE.Group();
            const govde = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.6, 3.2, 12), govdeMal);
            govde.position.y = 0.6;
            const tepe = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.8, 12), new THREE.MeshStandardMaterial({ color: i === 0 ? 0xb3241c : 0x1f7a3a }));
            tepe.position.y = 3.1;
            g.add(govde, tepe);
            g.position.set(x, 0, z);
            this.grup.add(g);
            this.samandiralar.push(g);
            isiklar.push({ x, y: 4.5, z, boyut: 3.2, renk: hdrRenk(i === 0 ? 0xff3a2a : 0x3aff6a, 6) });
        });
    }

    guncelle(zaman, kamera, dalgaFn) {
        this.isikNesnesi.material.uniforms.uZaman.value = zaman;
        this.yansimaMal.uniforms.uZaman.value = zaman;

        // Köprü halatlarında akan mor-mavi-altın ışık dalgası
        const rr = this.kabloRenkleri;
        const c = new THREE.Color();
        for (let i = 0; i < this.kabloX.length; i++) {
            const t = Math.sin(this.kabloX[i] * 0.02 - zaman * 1.4) * 0.5 + 0.5;
            c.setRGB(0.55 + 0.6 * t, 0.25 + 0.35 * (1 - t), 1.2 - 0.6 * t).multiplyScalar(2.6);
            rr.setXYZ(i, c.r, c.g, c.b);
        }
        rr.needsUpdate = true;

        // Fener yansımaları: her zaman kameraya doğru uzanan kırık ışık şeritleri
        const kx = kamera.position.x, kz = kamera.position.z;
        const kaynak = this.yansimaKaynaklari;
        for (let i = 0; i < kaynak.length; i++) {
            const k = kaynak[i];
            const dx = kx - k.x, dz = kz - k.z;
            const uz = Math.hypot(dx, dz);
            const olcek = uz > 900 ? 0.0001 : Math.min(1.6, 0.6 + uz / 260);
            this._q.setFromAxisAngle(this._y, Math.atan2(dx, dz));
            this._s.set(1, 1, olcek);
            this._m.compose(this._v.set(k.x, 0.12, k.z), this._q, this._s);
            this.yansimalar.setMatrixAt(i, this._m);
        }
        this.yansimalar.instanceMatrix.needsUpdate = true;

        if (dalgaFn) {
            this.samandiralar.forEach((s, i) => {
                const d = dalgaFn(s.position.x, s.position.z);
                s.position.y = d.y - 0.4;
                s.rotation.z = -d.ex * 0.8 + Math.sin(zaman * 1.3 + i) * 0.05;
                s.rotation.x = d.ez * 0.8;
            });
        }
    }
}
