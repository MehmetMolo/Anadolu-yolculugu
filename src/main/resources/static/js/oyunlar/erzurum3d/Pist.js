/**
 * Erzurum (Palandöken) 3D — Eğimli Kar Pisti, Kenar Çam Ormanları, Palandöken Dağ Silueti ve Bitiş Dağ Evi
 * - Ejder Pisti (z = 0 -> z = -ROTA_BOYU): Gerçek 3D yokuş aşağı eğim, hafif menderesli slalom koridoru
 * - Pist kenarlarında yüzlerce karlı 3D çam ağacı (InstancedMesh ile yüksek FPS) ve güvenlik direkleri
 * - Ufukta heybetli Palandöken / Ejder Zirvesi sıra dağları silueti ve telesiyej hattı
 * - Bitişte 1968 Palandöken Dağ Evi, dama desenli bitiş takı, bakır semaver ve Kayak Ustası Dursun Dadaş
 */
import * as THREE from 'three';
import { hdrRenk, yumusakAdim } from './Ortam.js';

export const ROTA_BOYU = 1520;
export const PIST_YARI_GENISLIK = 23;
export const PIST_EGIMI = 0.22; // -Z yönünde her metrede ~0.22m doğal iniş eğimi (~12.4 derece)

const Z_BAS = 90;
const Z_SON = -1820;

export function rastgeleUret(tohum) {
    let s = tohum >>> 0;
    return () => {
        s = (s + 0x6D2B79F5) >>> 0;
        let t = s;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/** Z konumuna göre pistin doğal slalom kıvrımı */
export function pistMerkezX(z) {
    return Math.sin(z * 0.0046) * 9.0 + Math.sin(z * 0.0115) * 3.0;
}

/** Pist merkez hattının Z noktasındaki yokuş yüksekliği */
export function pistMerkezY(z) {
    // z azaldıkça (-Z ileri) y aşağı doğru iner: z=0 -> 0, z=-1520 -> ~ -334m
    return z * PIST_EGIMI + Math.sin(z * 0.015) * 1.35 + Math.cos(z * 0.0075) * 0.95;
}

/** Verilen (x, z) noktasındaki kar zemini ve yan yamaç yüksekliği */
export function pistYuksekligi(x, z) {
    const mx = pistMerkezX(z);
    const u = x - mx;
    const d = Math.abs(u);
    const bazY = pistMerkezY(z);

    // Pist içi hafif ezilmiş kar dalgası, pist dışından (d > 23) itibaren yükselen toz kar yamaçları
    const pistIciDalga = Math.sin(z * 0.035 + x * 0.14) * 0.10;
    const yamacT = yumusakAdim(PIST_YARI_GENISLIK - 1.0, 108, d);
    const sirtDalga = 0.80 + 0.20 * Math.sin(z * 0.014 + (u > 0 ? 1.5 : 0.3)) + 0.12 * Math.cos(z * 0.031 + d * 0.04);
    const yamacYuk = Math.pow(yamacT, 1.32) * 52 * sirtDalga;

    return bazY + pistIciDalga + yamacYuk;
}

/** Pistin Z noktasındaki ileri iniş eğim açısı (radyan, kayakçıyı zemine paralel yatırmak için) */
export function pistEgimAcisi(x, z) {
    const yGeride = pistYuksekligi(x, z + 1.5);
    const yIleride = pistYuksekligi(x, z - 1.5);
    return Math.atan2(yIleride - yGeride, 3.0);
}

/** Ezilmiş kar ve kristal ışıltılı pist dokusu */
function karZeminDokusu() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');

    g.fillStyle = '#f6faff';
    g.fillRect(0, 0, 256, 256);

    // Hafif kar ezme (pist makinesi / kayak izi) boyuna ince dokusu
    const rnd = rastgeleUret(196825);
    for (let x = 0; x < 256; x += 4) {
        const ton = x % 8 === 0 ? 'rgba(205, 224, 242, 0.22)' : 'rgba(255, 255, 255, 0.35)';
        g.fillStyle = ton;
        g.fillRect(x, 0, 2, 256);
    }

    // Yumuşak kar tümseği gölgeleri ve güneş kristali benekleri
    for (let i = 0; i < 420; i++) {
        const px = rnd() * 256;
        const py = rnd() * 256;
        if (rnd() < 0.55) {
            g.fillStyle = `rgba(186, 212, 236, ${0.06 + rnd() * 0.10})`;
            g.beginPath();
            g.ellipse(px, py, 4 + rnd() * 12, 2 + rnd() * 4, 0, 0, Math.PI * 2);
            g.fill();
        } else {
            g.fillStyle = `rgba(255, 255, 255, ${0.5 + rnd() * 0.5})`;
            g.fillRect(px, py, 1.8, 1.8);
        }
    }

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(18, 140);
    t.anisotropy = 4;
    return t;
}

function turkBayragiDokusu() {
    const c = document.createElement('canvas');
    c.width = 240;
    c.height = 160;
    const g = c.getContext('2d');
    g.fillStyle = '#E30A17';
    g.fillRect(0, 0, 240, 160);
    g.fillStyle = '#FFFFFF';
    g.beginPath();
    g.arc(90, 80, 40, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#E30A17';
    g.beginPath();
    g.arc(100, 80, 32, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#FFFFFF';
    g.beginPath();
    for (let k = 0; k < 10; k++) {
        const r = k % 2 === 0 ? 18 : 7.2;
        const a = -Math.PI / 2 - 0.3 + (k * Math.PI) / 5;
        const px = 142 + Math.cos(a) * r;
        const py = 80 + Math.sin(a) * r;
        if (k === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
    }
    g.closePath();
    g.fill();
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
}

function bitisPankartDokusu() {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 160;
    const g = c.getContext('2d');

    g.fillStyle = '#102136';
    g.fillRect(0, 0, 1024, 160);

    g.strokeStyle = '#E5BE6B';
    g.lineWidth = 8;
    g.strokeRect(8, 8, 1008, 144);

    // Sol ve sağ dama şeritleri
    for (let r = 0; r < 4; r++) {
        for (let col = 0; col < 3; col++) {
            g.fillStyle = (r + col) % 2 === 0 ? '#FAF6EE' : '#C92A2A';
            g.fillRect(20 + col * 26, 20 + r * 30, 26, 30);
            g.fillRect(1024 - 98 + col * 26, 20 + r * 30, 26, 30);
        }
    }

    g.fillStyle = '#FAF5EB';
    g.font = '700 44px Georgia, serif';
    g.textAlign = 'center';
    g.fillText('✦ PALANDÖKEN EJDER PİSTİ · BİTİŞ ✦', 512, 82);

    g.fillStyle = '#F2C96B';
    g.font = '600 24px sans-serif';
    g.fillText('ERZURUM 1968 · DURSUN DADAŞ KAYAK EVİ', 512, 124);

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
}

export class PalandokenPisti {
    constructor(ortam) {
        this.ortam = ortam;
        this.grup = new THREE.Group();
        this.bayraklar = [];
        this.semaverBuharNoktasi = new THREE.Vector3();

        this.araziyiKur();
        this.kenarOrmaniKur();
        this.sinirDirekleriVeTelesiyejKur();
        this.palandokenDaglariKur();
        this.bitisAlaniKur();

        this.ortam.sahne.add(this.grup);
    }

    araziyiKur() {
        const segX = 76;
        const segZ = 340;
        const genX = 240;
        const boyZ = Z_BAS - Z_SON;

        const geo = new THREE.PlaneGeometry(genX, boyZ, segX, segZ);
        geo.rotateX(-Math.PI / 2);

        const pos = geo.attributes.position;
        const renkler = new Float32Array(pos.count * 3);
        const merkezZ = (Z_BAS + Z_SON) * 0.5;

        for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i);
            const z = pos.getZ(i) + merkezZ;
            const y = pistYuksekligi(x, z);
            pos.setXYZ(i, x, y, z);

            const d = Math.abs(x - pistMerkezX(z));
            // Pist ortası parlak bembeyaz kar, kenar sınır çizgisi hafif yarış mavisi/kırmızısı izi, yamaçlar soğuk gölgeli toz kar
            let r = 0.98, gg = 0.99, b = 1.0;
            if (Math.abs(d - (PIST_YARI_GENISLIK - 1.4)) < 0.75) {
                // Pist kenarı hafif mavi-kırmızı yarış şeridi izi
                const kirmiziBolge = Math.sin(z * 0.35) > 0;
                if (kirmiziBolge) {
                    r = 0.92; gg = 0.68; b = 0.68;
                } else {
                    r = 0.68; gg = 0.80; b = 0.95;
                }
            } else if (d > PIST_YARI_GENISLIK) {
                const disOran = yumusakAdim(PIST_YARI_GENISLIK, 95, d);
                r = THREE.MathUtils.lerp(0.95, 0.82, disOran);
                gg = THREE.MathUtils.lerp(0.97, 0.89, disOran);
                b = THREE.MathUtils.lerp(1.00, 0.97, disOran);
            }

            renkler[i * 3] = r;
            renkler[i * 3 + 1] = gg;
            renkler[i * 3 + 2] = b;
        }

        geo.setAttribute('color', new THREE.BufferAttribute(renkler, 3));
        geo.computeVertexNormals();

        const mal = new THREE.MeshStandardMaterial({
            map: karZeminDokusu(),
            vertexColors: true,
            roughness: 0.66,
            metalness: 0.04
        });

        const araziMesh = new THREE.Mesh(geo, mal);
        araziMesh.receiveShadow = true;
        this.grup.add(araziMesh);
    }

    /** Pistin sağ ve sol yamaçları boyunca karlı 3D çam ormanı (InstancedMesh ile süper akıcı) */
    kenarOrmaniKur() {
        const rnd = rastgeleUret(196899);
        const agacKonumlari = [];

        for (let z = Z_BAS - 15; z > Z_SON + 40; z -= 8.5) {
            const mx = pistMerkezX(z);
            // Sol ve sağ yamaçlara 2-3 sıra doğal dağılımlı çam ağacı
            for (const yan of [-1, 1]) {
                const siraSayisi = 2 + (rnd() < 0.55 ? 1 : 0);
                for (let s = 0; s < siraSayisi; s++) {
                    const mesafe = PIST_YARI_GENISLIK + 3.8 + s * 11.5 + rnd() * 7.5;
                    const x = mx + yan * mesafe;
                    const az = z + (rnd() - 0.5) * 6.5;
                    // Bitiş dağ evi meydanını açık bırak
                    if (Math.abs(az - (-ROTA_BOYU - 18)) < 28 && Math.abs(x - mx) < 34) continue;
                    const y = pistYuksekligi(x, az) - 0.35;
                    const olcek = 0.85 + rnd() * 0.65;
                    const rotY = rnd() * Math.PI * 2;
                    agacKonumlari.push({ x, y, z: az, olcek, rotY });
                }
            }
        }

        const n = agacKonumlari.length;
        const govdeGeo = new THREE.CylinderGeometry(0.24, 0.38, 2.2, 7);
        govdeGeo.translate(0, 1.1, 0);
        const govdeMal = new THREE.MeshStandardMaterial({ color: 0x4b2e1e, roughness: 0.92 });

        const yaprakAltGeo = new THREE.ConeGeometry(2.35, 3.6, 8);
        yaprakAltGeo.translate(0, 3.4, 0);
        const yaprakUstGeo = new THREE.ConeGeometry(1.65, 3.1, 8);
        yaprakUstGeo.translate(0, 5.4, 0);
        const yaprakMal = new THREE.MeshStandardMaterial({ color: 0x183d30, roughness: 0.85 });

        const karAltGeo = new THREE.ConeGeometry(2.05, 1.55, 8);
        karAltGeo.translate(0, 4.35, 0);
        const karUstGeo = new THREE.ConeGeometry(1.38, 1.45, 8);
        karUstGeo.translate(0, 6.28, 0);
        const karMal = new THREE.MeshStandardMaterial({ color: 0xf4f9ff, roughness: 0.62 });

        const instGovde = new THREE.InstancedMesh(govdeGeo, govdeMal, n);
        const instYaprakAlt = new THREE.InstancedMesh(yaprakAltGeo, yaprakMal, n);
        const instYaprakUst = new THREE.InstancedMesh(yaprakUstGeo, yaprakMal, n);
        const instKarAlt = new THREE.InstancedMesh(karAltGeo, karMal, n);
        const instKarUst = new THREE.InstancedMesh(karUstGeo, karMal, n);

        [instGovde, instYaprakAlt, instYaprakUst, instKarAlt, instKarUst].forEach(im => {
            im.castShadow = true;
            im.receiveShadow = true;
        });

        const matris = new THREE.Matrix4();
        const pos = new THREE.Vector3();
        const quat = new THREE.Quaternion();
        const olc = new THREE.Vector3();
        const eksenY = new THREE.Vector3(0, 1, 0);

        for (let i = 0; i < n; i++) {
            const a = agacKonumlari[i];
            pos.set(a.x, a.y, a.z);
            quat.setFromAxisAngle(eksenY, a.rotY);
            olc.set(a.olcek, a.olcek * (0.95 + (i % 3) * 0.08), a.olcek);
            matris.compose(pos, quat, olc);

            instGovde.setMatrixAt(i, matris);
            instYaprakAlt.setMatrixAt(i, matris);
            instYaprakUst.setMatrixAt(i, matris);
            instKarAlt.setMatrixAt(i, matris);
            instKarUst.setMatrixAt(i, matris);
        }

        this.grup.add(instGovde, instYaprakAlt, instYaprakUst, instKarAlt, instKarUst);
    }

    /** Pist kenarı güvenlik direkleri ve sağ sırt boyunca uzanan 1968 Palandöken telesiyej hattı */
    sinirDirekleriVeTelesiyejKur() {
        const direkKonumlari = [];
        for (let z = 0; z > -ROTA_BOYU + 25; z -= 26) {
            const mx = pistMerkezX(z);
            for (const yan of [-1, 1]) {
                const x = mx + yan * (PIST_YARI_GENISLIK - 0.8);
                const y = pistYuksekligi(x, z);
                direkKonumlari.push({ x, y, z, kirmizi: yan < 0 });
            }
        }

        const direkGeo = new THREE.CylinderGeometry(0.08, 0.09, 2.3, 6);
        direkGeo.translate(0, 1.15, 0);
        const solMal = new THREE.MeshStandardMaterial({ color: 0xd63230, roughness: 0.5 });
        const sagMal = new THREE.MeshStandardMaterial({ color: 0x1d64b8, roughness: 0.5 });

        const solAdet = direkKonumlari.filter(d => d.kirmizi).length;
        const sagAdet = direkKonumlari.length - solAdet;
        const solInst = new THREE.InstancedMesh(direkGeo, solMal, solAdet);
        const sagInst = new THREE.InstancedMesh(direkGeo, sagMal, sagAdet);

        const m = new THREE.Matrix4();
        let si = 0, sgi = 0;
        direkKonumlari.forEach(d => {
            m.makeTranslation(d.x, d.y, d.z);
            if (d.kirmizi) solInst.setMatrixAt(si++, m);
            else sagInst.setMatrixAt(sgi++, m);
        });
        this.grup.add(solInst, sagInst);

        // Sağ yamaçta telesiyej direkleri ve çelik halatı
        const kuleMal = new THREE.MeshStandardMaterial({ color: 0x455464, roughness: 0.6, metalness: 0.5 });
        const halatNoktalari = [];
        for (let z = 20; z >= -ROTA_BOYU - 40; z -= 115) {
            const x = pistMerkezX(z) + PIST_YARI_GENISLIK + 22;
            const y = pistYuksekligi(x, z);

            const kule = new THREE.Group();
            kule.position.set(x, y, z);

            const dikme = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.52, 13.5, 8), kuleMal);
            dikme.position.y = 6.75;
            dikme.castShadow = true;

            const ustKol = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.45, 0.55), kuleMal);
            ustKol.position.y = 13.3;

            kule.add(dikme, ustKol);
            this.grup.add(kule);

            halatNoktalari.push(new THREE.Vector3(x - 2.3, y + 13.1, z));
        }

        if (halatNoktalari.length > 1) {
            const halatEgrisi = new THREE.CatmullRomCurve3(halatNoktalari);
            const halatGeo = new THREE.TubeGeometry(halatEgrisi, 140, 0.06, 5, false);
            const halatMal = new THREE.MeshBasicMaterial({ color: 0x2a343f });
            this.grup.add(new THREE.Mesh(halatGeo, halatMal));
        }
    }

    /** Arka planda yükselen görkemli Palandöken (Ejder 3200) sıra dağları silueti */
    palandokenDaglariKur() {
        this.dagSiluetGrup = new THREE.Group();
        const rnd = rastgeleUret(3176); // Palandöken rakımı 3176m!

        const zirveler = [
            { x: -620, z: -1350, r: 440, h: 520 },
            { x: -260, z: -1520, r: 490, h: 650 },
            { x: 95,   z: -1620, r: 540, h: 740 }, // Ejder Zirvesi ana silueti
            { x: 470,  z: -1480, r: 460, h: 590 },
            { x: 820,  z: -1320, r: 410, h: 480 },
            { x: -920, z: -1120, r: 380, h: 430 },
            { x: 1060, z: -1080, r: 390, h: 440 }
        ];

        zirveler.forEach((zv, idx) => {
            const geo = new THREE.ConeGeometry(zv.r, zv.h, 11, 6);
            const pos = geo.attributes.position;
            const renkler = new Float32Array(pos.count * 3);

            for (let i = 0; i < pos.count; i++) {
                let vx = pos.getX(i);
                let vy = pos.getY(i);
                let vz = pos.getZ(i);
                const yNorm = (vy + zv.h * 0.5) / zv.h; // 0 taban .. 1 zirve
                const aci = Math.atan2(vz, vx);

                // Sarp kayalık sırt kırılmaları
                if (yNorm < 0.96) {
                    const sirt = 1 + 0.16 * Math.sin(aci * 4 + idx * 1.7) + 0.09 * Math.cos(yNorm * 9 + aci * 3);
                    vx *= sirt;
                    vz *= sirt;
                }
                pos.setXYZ(i, vx, vy, vz);

                // Alt etekler sarp bazalt-mavi gölgeli kaya, orta kuşak buzullu sırt, üst %55 bembeyaz Palandöken karı
                const karOrani = yumusakAdim(0.32, 0.62, yNorm + 0.08 * Math.sin(aci * 5));
                const r = THREE.MathUtils.lerp(0.36, 0.98, karOrani);
                const gg = THREE.MathUtils.lerp(0.45, 0.99, karOrani);
                const b = THREE.MathUtils.lerp(0.58, 1.00, karOrani);
                renkler[i * 3] = r;
                renkler[i * 3 + 1] = gg;
                renkler[i * 3 + 2] = b;
            }
            geo.setAttribute('color', new THREE.BufferAttribute(renkler, 3));
            geo.computeVertexNormals();

            const mal = new THREE.MeshStandardMaterial({
                vertexColors: true,
                roughness: 0.86,
                metalness: 0.02,
                flatShading: true
            });

            const dag = new THREE.Mesh(geo, mal);
            dag.position.set(zv.x + (rnd() - 0.5) * 30, zv.h * 0.30 - 95, zv.z);
            dag.rotation.y = rnd() * Math.PI;
            this.dagSiluetGrup.add(dag);
        });

        this.grup.add(this.dagSiluetGrup);
    }

    /** Bitiş hattı: Dama çizgisi, Bitiş Takı, 1968 Dağ Evi, Semaver ve Kayak Ustası Dursun Dadaş */
    bitisAlaniKur() {
        const bz = -ROTA_BOYU;
        const mx = pistMerkezX(bz);
        const my = pistYuksekligi(mx, bz);

        const bitisGrup = new THREE.Group();
        bitisGrup.position.set(mx, my, bz);

        // 1) Kar üstünde dama desenli bitiş şeridi
        const damaC = document.createElement('canvas');
        damaC.width = 256;
        damaC.height = 32;
        const dg = damaC.getContext('2d');
        for (let r = 0; r < 2; r++) {
            for (let c = 0; c < 16; c++) {
                dg.fillStyle = (r + c) % 2 === 0 ? '#182432' : '#FFFFFF';
                dg.fillRect(c * 16, r * 16, 16, 16);
            }
        }
        const damaDoku = new THREE.CanvasTexture(damaC);
        damaDoku.colorSpace = THREE.SRGBColorSpace;
        const damaSerit = new THREE.Mesh(
            new THREE.PlaneGeometry(34, 3.4),
            new THREE.MeshBasicMaterial({ map: damaDoku, transparent: true, opacity: 0.92 })
        );
        damaSerit.rotation.x = -Math.PI / 2 - PIST_EGIMI;
        damaSerit.position.y = 0.10;
        bitisGrup.add(damaSerit);

        // 2) Ahşap & Bordo Bitiş Takı ve Pankartı
        const ahsapMal = new THREE.MeshStandardMaterial({ color: 0x6e231c, roughness: 0.72 });
        const altinMal = new THREE.MeshStandardMaterial({ color: 0xe2be74, roughness: 0.35, metalness: 0.65 });

        for (const yan of [-1, 1]) {
            const sutun = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.46, 9.8, 10), ahsapMal);
            sutun.position.set(yan * 15.5, 4.9, 0);
            sutun.castShadow = true;

            const kaide = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.9, 0.9, 10), altinMal);
            kaide.position.set(yan * 15.5, 0.45, 0);
            bitisGrup.add(sutun, kaide);

            // Direk tepelerinde dalgalanan Türk bayrakları
            const bDirek = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 6), altinMal);
            bDirek.position.set(yan * 15.5, 11.0, 0);
            const bayrakGeo = new THREE.PlaneGeometry(2.4, 1.55, 8, 4);
            const bayrakMesh = new THREE.Mesh(
                bayrakGeo,
                new THREE.MeshStandardMaterial({
                    map: turkBayragiDokusu(),
                    side: THREE.DoubleSide,
                    roughness: 0.65
                })
            );
            bayrakMesh.position.set(yan * 15.5 + 1.25, 11.5, 0);
            this.bayraklar.push({ mesh: bayrakMesh, faz: yan * 1.2 });
            bitisGrup.add(bDirek, bayrakMesh);
        }

        const pankartMesh = new THREE.Mesh(
            new THREE.BoxGeometry(32.2, 2.8, 0.45),
            new THREE.MeshStandardMaterial({ map: bitisPankartDokusu(), roughness: 0.5 })
        );
        pankartMesh.position.set(0, 8.6, 0);
        pankartMesh.castShadow = true;
        bitisGrup.add(pankartMesh);

        // 3) Sağ tarafta sıcak ışıklı 1968 Palandöken Taş-Ahşap Dağ Evi (Chalet)
        const dagEvi = new THREE.Group();
        dagEvi.position.set(17.5, -2.6, -20);
        dagEvi.rotation.y = -0.38;

        const govde = new THREE.Mesh(
            new THREE.BoxGeometry(11, 6.2, 9),
            new THREE.MeshStandardMaterial({ color: 0x5c3c24, roughness: 0.88 })
        );
        govde.position.y = 3.1;
        govde.castShadow = true;

        const cati = new THREE.Mesh(
            new THREE.ConeGeometry(8.8, 4.6, 4),
            new THREE.MeshStandardMaterial({ color: 0xf4f9ff, roughness: 0.62 })
        );
        cati.position.y = 8.4;
        cati.rotation.y = Math.PI / 4;
        cati.castShadow = true;

        const sicakPencereMal = new THREE.MeshBasicMaterial({ color: hdrRenk(0xffbe5c, 2.8) });
        for (const px of [-2.6, 2.6]) {
            const pencere = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.8), sicakPencereMal);
            pencere.position.set(px, 3.4, 4.55);
            dagEvi.add(pencere);
        }

        const evIsigi = new THREE.PointLight(0xffaa44, 18, 28);
        evIsigi.position.set(0, 4.0, 6.5);
        dagEvi.add(govde, cati, evIsigi);
        bitisGrup.add(dagEvi);

        // 4) Bitiş çizgisi yanında el sallayan Kayak Ustası Dursun Dadaş ve Bakır Semaver
        const dadas = new THREE.Group();
        dadas.position.set(10.5, 0.1, -6.5);
        dadas.rotation.y = -0.45;

        const paltoMal = new THREE.MeshStandardMaterial({ color: 0x283848, roughness: 0.8 });
        const kalpakMal = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.9 });
        const tenMal = new THREE.MeshStandardMaterial({ color: 0xe6b89c, roughness: 0.7 });
        const atkiMal = new THREE.MeshStandardMaterial({ color: 0xb8291e, roughness: 0.75 });

        const dGovde = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.56, 1.65, 10), paltoMal);
        dGovde.position.y = 1.35;
        const dBas = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), tenMal);
        dBas.position.y = 2.42;
        const kalpak = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.36, 0.38, 12), kalpakMal);
        kalpak.position.y = 2.70;
        const dAtki = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.11, 8, 14), atkiMal);
        dAtki.rotation.x = Math.PI / 2;
        dAtki.position.y = 2.12;

        // Sağ kolu havada gezgini selamlar
        this.dadasKol = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.14, 0.95, 8), paltoMal);
        this.dadasKol.position.set(0.62, 2.15, 0);
        this.dadasKol.rotation.z = -0.65;

        dadas.add(dGovde, dBas, kalpak, dAtki, this.dadasKol);

        // Yanında kor ateşli Erzurum Bakır Semaveri
        const bakirMal = new THREE.MeshStandardMaterial({ color: 0xc87538, roughness: 0.32, metalness: 0.78 });
        const semaver = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.34, 1.05, 12), bakirMal);
        semaver.position.set(1.45, 0.85, 0.35);
        const demlik = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), bakirMal);
        demlik.position.set(1.45, 1.52, 0.35);
        dadas.add(semaver, demlik);

        bitisGrup.add(dadas);
        this.semaverDunyaBaz = new THREE.Vector3(mx + 11.8, my + 1.8, bz - 6.2);

        this.grup.add(bitisGrup);
    }

    /** Dağ silueti paralaksını ve bitişteki Türk bayrakları / Dursun Dadaş selamını günceller */
    guncelle(zaman, kayakciKonum) {
        if (this.dagSiluetGrup) {
            // Dağ silueti ufukta heybetini koruması için kayakçıyla birlikte kısmi paralaksla ilerler
            this.dagSiluetGrup.position.z = kayakciKonum.z * 0.72;
            this.dagSiluetGrup.position.y = kayakciKonum.y * 0.88;
        }

        if (this.dadasKol) {
            this.dadasKol.rotation.z = -0.65 + Math.sin(zaman * 5.2) * 0.28;
        }

        for (let i = 0; i < this.bayraklar.length; i++) {
            const b = this.bayraklar[i];
            const pos = b.mesh.geometry.attributes.position;
            for (let v = 0; v < pos.count; v++) {
                const vx = pos.getX(v);
                const t = (vx + 1.2) / 2.4;
                pos.setZ(v, Math.sin(zaman * 6.5 - t * 4.2 + b.faz) * 0.22 * t);
            }
            pos.needsUpdate = true;
        }
    }
}
