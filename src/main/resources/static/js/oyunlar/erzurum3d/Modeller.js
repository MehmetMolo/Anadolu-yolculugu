/**
 * Erzurum (Palandöken) 3D — Kayakçı Karakteri, Çift Kayak İzi, Slalom Kapıları, Engeller ve Güçlendiriciler
 * - 3D Kayakçı: 1968 Anadolu kış montu, ponponlu bere, yansımalı kayak gözlüğü, rüzgârda dalgalanan yün atkı,
 *   çift yarış kayağı, batonlar ve Sıcak Çay / Salep alındığında aktifleşen 3D Mavi/Altın Kalkan Aurası
 * - KayakIziSistemi: Kar zemini üzerinde kayakçının arkasından uzanan ve yumuşakça silinen çift 3D iz şeridi
 * - Slalom Kapıları: Kırmızı ve Mavi esnek 3D bayrak direkleri + geçiş anında parlayan HDR ışık halkası
 * - 3D Engeller: Karlı 3 katmanlı çam ağaçları ve üstü karlı Palandöken bazalt kayaları
 * - Güçlendiriciler: Parlayan 3D İnce Belli Erzurum Çayı ve Tarçınlı Sıcak Salep Kupası (buharlı + haleli)
 */
import * as THREE from 'three';
import { hdrRenk } from './Ortam.js';

// ---------------------------------------------------------------------------
// 1) 3D KAYAKÇI KARAKTERİ VE MAVİ/ALTIN KALKAN AURASI
// ---------------------------------------------------------------------------
export function kayakciOlustur(geceModu = false) {
    const kok = new THREE.Group();

    // Eğime ve dönüş yatışına göre eğilen ana gövde grubu
    const egimGrubu = new THREE.Group();
    const yatisGrubu = new THREE.Group();
    egimGrubu.add(yatisGrubu);
    kok.add(egimGrubu);

    const kayakMal = new THREE.MeshStandardMaterial({ color: 0x9b221c, roughness: 0.32, metalness: 0.25 });
    const altinSeritMal = new THREE.MeshStandardMaterial({ color: 0xe8c472, roughness: 0.35, metalness: 0.65 });
    const botMal = new THREE.MeshStandardMaterial({ color: 0x1e252d, roughness: 0.65 });
    const pantolonMal = new THREE.MeshStandardMaterial({ color: 0x182c46, roughness: 0.78 });
    const montMal = new THREE.MeshStandardMaterial({ color: 0x1d4370, roughness: 0.68 });
    const bordoMal = new THREE.MeshStandardMaterial({ color: 0x9e2a22, roughness: 0.72 });
    const kremMal = new THREE.MeshStandardMaterial({ color: 0xf4eee1, roughness: 0.75 });
    const tenMal = new THREE.MeshStandardMaterial({ color: 0xeabfa3, roughness: 0.68 });
    const gozlukMal = new THREE.MeshStandardMaterial({
        color: 0xf59f00,
        emissive: 0x5c3400,
        emissiveIntensity: 0.35,
        roughness: 0.14,
        metalness: 0.85
    });
    const metalMal = new THREE.MeshStandardMaterial({ color: 0xd0dae5, roughness: 0.28, metalness: 0.82 });

    // --- Çift Kayak (sol ve sağ paralel kayaklar + kıvrık ön burunlar)
    const kayaklar = [];
    for (const yan of [-0.34, 0.34]) {
        const kayak = new THREE.Group();
        kayak.position.set(yan, 0.06, 0);

        const tahta = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 2.35), kayakMal);
        tahta.castShadow = true;

        const ustSerit = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.056, 2.15), altinSeritMal);

        // Ön yukarı kıvrık kayak ucu (-Z yönü ileri)
        const burun = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.045, 0.42), kayakMal);
        burun.position.set(0, 0.09, -1.28);
        burun.rotation.x = 0.46;

        // Kayak botu ve bağlaması
        const bot = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.24, 0.44), botMal);
        bot.position.set(0, 0.14, 0.06);

        kayak.add(tahta, ustSerit, burun, bot);
        yatisGrubu.add(kayak);
        kayaklar.push(kayak);
    }

    // --- Atletik Bükülmüş Bacaklar
    const bacakGrubu = new THREE.Group();
    for (const yan of [-0.32, 0.32]) {
        const altBacak = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.11, 0.62, 10), pantolonMal);
        altBacak.position.set(yan, 0.52, 0.02);
        altBacak.rotation.x = -0.18;
        altBacak.castShadow = true;

        const ustBacak = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.60, 10), pantolonMal);
        ustBacak.position.set(yan, 0.98, 0.14);
        ustBacak.rotation.x = 0.34;
        ustBacak.castShadow = true;

        bacakGrubu.add(altBacak, ustBacak);
    }
    yatisGrubu.add(bacakGrubu);

    // --- Üst Gövde (1968 Anadolu Kış Montu: Lacivert gövde, krem göğüs şeridi, bordo omuzlar)
    const ustGovde = new THREE.Group();
    ustGovde.position.set(0, 1.32, 0.12);
    ustGovde.rotation.x = -0.24; // hafif öne eğik aerodinamik slalom duruşu

    const mont = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.31, 0.86, 12), montMal);
    mont.position.y = 0.32;
    mont.scale.set(1.15, 1, 0.82);
    mont.castShadow = true;

    const gogusSeridi = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.35, 0.16, 12), kremMal);
    gogusSeridi.position.y = 0.42;
    gogusSeridi.scale.set(1.16, 1, 0.83);

    const omuzluk = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.38, 0.22, 12), bordoMal);
    omuzluk.position.y = 0.66;
    omuzluk.scale.set(1.18, 1, 0.84);

    ustGovde.add(mont, gogusSeridi, omuzluk);

    // --- Kollar ve Geriye Uzanan Metal Kayak Batonları
    const kollar = [];
    for (const yan of [-1, 1]) {
        const kolGrup = new THREE.Group();
        kolGrup.position.set(yan * 0.45, 0.64, 0);

        const kol = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.09, 0.64, 9), montMal);
        kol.position.set(yan * 0.10, -0.24, -0.10);
        kol.rotation.z = yan * 0.34;
        kol.rotation.x = 0.42;
        kol.castShadow = true;

        const eldiven = new THREE.Mesh(new THREE.SphereGeometry(0.11, 9, 8), bordoMal);
        eldiven.position.set(yan * 0.20, -0.50, -0.24);

        // Kayak batonu (geriye/yukarıya doğru aerodinamik açılı)
        const baton = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.018, 1.55, 6), metalMal);
        baton.position.set(yan * 0.22, -0.34, 0.48);
        baton.rotation.x = 1.24;
        baton.rotation.z = -yan * 0.08;

        const batonHalka = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.016, 6, 10), botMal);
        batonHalka.position.set(yan * 0.27, -0.12, 1.12);

        kolGrup.add(kol, eldiven, baton, batonHalka);
        ustGovde.add(kolGrup);
        kollar.push(kolGrup);
    }

    // --- Baş, Örgü Bere, Ponpon ve Yansımalı Kayak Gözlüğü
    const basGrup = new THREE.Group();
    basGrup.position.set(0, 0.96, -0.05);
    basGrup.rotation.x = 0.20;

    const kafa = new THREE.Mesh(new THREE.SphereGeometry(0.25, 14, 12), tenMal);
    kafa.castShadow = true;

    const bere = new THREE.Mesh(
        new THREE.SphereGeometry(0.265, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.64),
        bordoMal
    );
    bere.position.y = 0.03;
    bere.rotation.x = -0.12;

    const bereBand = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.045, 8, 16), kremMal);
    bereBand.rotation.x = Math.PI / 2 - 0.12;
    bereBand.position.y = 0.05;

    const ponpon = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), kremMal);
    ponpon.position.set(0, 0.31, 0.06);

    const gozluk = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.13, 0.14), gozlukMal);
    gozluk.position.set(0, 0.02, -0.20);

    basGrup.add(kafa, bere, bereBand, ponpon, gozluk);

    // Gece Modunda bere üzerine takılı güçlü 1968 Kafa Lambası & hafif projektör ışık huzmesi
    if (geceModu) {
        const kayisMal = new THREE.MeshStandardMaterial({ color: 0x151a22, roughness: 0.75 });
        const kafaKayisi = new THREE.Mesh(new THREE.TorusGeometry(0.256, 0.022, 6, 18), kayisMal);
        kafaKayisi.rotation.x = Math.PI / 2 - 0.10;
        kafaKayisi.position.y = 0.14;

        const lambaGovde = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.12, 12), metalMal);
        lambaGovde.rotation.x = Math.PI / 2 + 0.12;
        lambaGovde.position.set(0, 0.15, -0.25);

        const lambaMercek = new THREE.Mesh(
            new THREE.CircleGeometry(0.068, 14),
            new THREE.MeshBasicMaterial({ color: hdrRenk(0xfff4cc, 4.6) })
        );
        lambaMercek.position.set(0, 0.142, -0.312);
        lambaMercek.rotation.y = Math.PI;

        // Karda süzülen zarif hacimsel projektör huzmesi (Volumetric Beam Cone)
        const huzmeGeo = new THREE.ConeGeometry(2.4, 11.5, 20, 1, true);
        huzmeGeo.translate(0, -5.75, 0);
        huzmeGeo.rotateX(Math.PI / 2);
        const huzmeMal = new THREE.MeshBasicMaterial({
            color: hdrRenk(0xfff0c2, 1.4),
            transparent: true,
            opacity: 0.055,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            side: THREE.DoubleSide
        });
        const huzmeMesh = new THREE.Mesh(huzmeGeo, huzmeMal);
        huzmeMesh.position.set(0, 0.14, -0.32);
        huzmeMesh.rotation.x = -0.14;

        basGrup.add(kafaKayisi, lambaGovde, lambaMercek, huzmeMesh);
    }

    ustGovde.add(basGrup);

    // --- Rüzgârda Dalgalanan Yün Atkı (Boyundan arkaya +Z yönüne uzanan eklemli parçalar)
    const atkiMal = new THREE.MeshStandardMaterial({
        color: 0xd93829,
        roughness: 0.72,
        emissive: 0x3b0804,
        emissiveIntensity: 0.2
    });
    const boyunAtki = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.075, 8, 14), atkiMal);
    boyunAtki.rotation.x = Math.PI / 2;
    boyunAtki.position.set(0, 0.76, -0.02);
    ustGovde.add(boyunAtki);

    const atkiKok = new THREE.Group();
    atkiKok.position.set(0.08, 0.76, 0.20);
    ustGovde.add(atkiKok);

    const atkiParcalari = [];
    for (let i = 0; i < 5; i++) {
        const parca = new THREE.Mesh(
            new THREE.BoxGeometry(0.17 - i * 0.014, 0.045, 0.26),
            i % 2 === 0 ? atkiMal : kremMal
        );
        parca.position.set(0, 0, i * 0.22 + 0.12);
        atkiKok.add(parca);
        atkiParcalari.push(parca);
    }

    yatisGrubu.add(ustGovde);

    // --- 3D Koruyucu Kalkan Aurası (Mavi & Altın Parlayan Enerji Küresi + İkili Yörünge Halkası)
    const kalkanGrubu = new THREE.Group();
    kalkanGrubu.position.set(0, 1.25, 0);
    kalkanGrubu.visible = false;

    const kalkanKureMal = new THREE.MeshBasicMaterial({
        color: hdrRenk(0x4dabf7, 1.8),
        transparent: true,
        opacity: 0.18,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
    });
    const kalkanKure = new THREE.Mesh(new THREE.SphereGeometry(1.72, 22, 16), kalkanKureMal);

    const altinHalkaMal = new THREE.MeshBasicMaterial({
        color: hdrRenk(0xffd43b, 3.2),
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });
    const maviHalkaMal = new THREE.MeshBasicMaterial({
        color: hdrRenk(0x3bc9db, 3.2),
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });

    const halkaAltin = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.045, 8, 36), altinHalkaMal);
    halkaAltin.rotation.x = Math.PI / 2.3;
    const halkaMavi = new THREE.Mesh(new THREE.TorusGeometry(1.52, 0.04, 8, 36), maviHalkaMal);
    halkaMavi.rotation.x = -Math.PI / 2.6;

    const kalkanIsigi = new THREE.PointLight(0x74c0fc, 0, 14);
    kalkanGrubu.add(kalkanKure, halkaAltin, halkaMavi, kalkanIsigi);
    egimGrubu.add(kalkanGrubu);

    kok.userData = {
        egimGrubu,
        yatisGrubu,
        ustGovde,
        bacakGrubu,
        kollar,
        kayaklar,
        atkiParcalari,
        kalkanGrubu,
        kalkanKureMal,
        halkaAltin,
        halkaMavi,
        kalkanIsigi
    };

    return kok;
}

/** Kayakçının dönüş yatışını, atkı dalgalanmasını ve Mavi/Altın kalkan aurasını günceller */
export function kayakciGuncelle(kayakciMesh, dt, zaman, durum) {
    const u = kayakciMesh.userData;
    const { egimAcisi, yatisAcisi, sapmaY, hizOrani, kalkanSuresi, kalkanTipi, dokunulmazlikSuresi } = durum;

    // Pist eğimine uyum ve dönüş yönüne (sol/sağ) gövde yatışı (carving lean)
    u.egimGrubu.rotation.x = egimAcisi;
    u.yatisGrubu.rotation.z = yatisAcisi;
    kayakciMesh.rotation.y = sapmaY;

    // Dönüş sırasında dizlerde hafif yaylanma ve kolların denge açısı
    const mutlakYatis = Math.abs(yatisAcisi);
    u.ustGovde.position.y = 1.32 - mutlakYatis * 0.14 + Math.sin(zaman * 9) * 0.015;
    u.kollar[0].rotation.z = -0.12 - yatisAcisi * 0.35;
    u.kollar[1].rotation.z = 0.12 - yatisAcisi * 0.35;

    // Rüzgârda dalgalanan yün atkı
    const ruzgarHizi = 9.5 + hizOrani * 6.5;
    for (let i = 0; i < u.atkiParcalari.length; i++) {
        const p = u.atkiParcalari[i];
        const t = (i + 1) / u.atkiParcalari.length;
        p.position.x = Math.sin(zaman * ruzgarHizi - i * 0.85) * 0.14 * t - yatisAcisi * 0.38 * t;
        p.position.y = Math.cos(zaman * (ruzgarHizi * 0.8) - i * 0.7) * 0.08 * t + 0.05 * t;
        p.rotation.y = Math.sin(zaman * ruzgarHizi - i) * 0.25 * t;
    }

    // Dokunulmazlık (invulnerability) süresinde yanıp sönme
    if (dokunulmazlikSuresi > 0) {
        u.yatisGrubu.visible = Math.floor(dokunulmazlikSuresi * 13) % 2 === 0;
    } else {
        u.yatisGrubu.visible = true;
    }

    // 5 Saniyelik Koruyucu Kalkan (Mavi / Altın Aura)
    if (kalkanSuresi > 0) {
        u.kalkanGrubu.visible = true;
        const nabiz = 1 + Math.sin(zaman * 7.5) * 0.055;
        const bitisTitreme = kalkanSuresi < 1.1 ? (0.45 + 0.55 * Math.abs(Math.sin(zaman * 18))) : 1.0;
        u.kalkanGrubu.scale.setScalar(nabiz);
        u.halkaAltin.rotation.z = zaman * 2.8;
        u.halkaAltin.rotation.y = Math.sin(zaman * 1.6) * 0.45;
        u.halkaMavi.rotation.z = -zaman * 3.2;
        u.halkaMavi.rotation.y = Math.cos(zaman * 1.9) * 0.45;

        // Çay ise sıcak altın-mavi, Salep ise buz mavisi-altın ağırlıklı parıltı
        if (kalkanTipi === 'cay') {
            u.kalkanKureMal.color.copy(hdrRenk(0xffbe3d, 1.7));
            u.kalkanIsigi.color.setHex(0xffc048);
        } else {
            u.kalkanKureMal.color.copy(hdrRenk(0x4dabf7, 1.9));
            u.kalkanIsigi.color.setHex(0x66d9e8);
        }
        u.kalkanKureMal.opacity = 0.17 * bitisTitreme;
        u.kalkanIsigi.intensity = 8.5 * bitisTitreme;
    } else {
        u.kalkanGrubu.visible = false;
        u.kalkanIsigi.intensity = 0;
    }
}

// ---------------------------------------------------------------------------
// 2) KAR ÜZERİNDE 3D ÇİFT KAYAK İZİ ŞERİDİ SİSTEMİ
// ---------------------------------------------------------------------------
export class KayakIziSistemi {
    constructor(maksNokta = 160) {
        this.maksNokta = maksNokta;
        this.noktalar = []; // { solX, solY, solZ, sagX, sagY, sagZ, yonX, yonZ, yas }

        const olusturSerit = () => {
            const koseSayisi = maksNokta * 2;
            const geo = new THREE.BufferGeometry();
            const pos = new Float32Array(koseSayisi * 3);
            const alfa = new Float32Array(koseSayisi);
            const indeksler = [];
            for (let i = 0; i < maksNokta - 1; i++) {
                const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
                indeksler.push(a, b, c, b, d, c);
            }
            geo.setIndex(indeksler);
            geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
            geo.setAttribute('aAlfa', new THREE.BufferAttribute(alfa, 1).setUsage(THREE.DynamicDrawUsage));
            geo.setDrawRange(0, 0);

            const mal = new THREE.ShaderMaterial({
                vertexShader: /* glsl */`
                    attribute float aAlfa;
                    varying float vAlfa;
                    void main() {
                        vAlfa = aAlfa;
                        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                    }`,
                fragmentShader: /* glsl */`
                    varying float vAlfa;
                    void main() {
                        if (vAlfa <= 0.01) discard;
                        gl_FragColor = vec4(0.56, 0.70, 0.85, vAlfa * 0.58);
                    }`,
                transparent: true,
                depthWrite: false,
                side: THREE.DoubleSide
            });

            const mesh = new THREE.Mesh(geo, mal);
            mesh.frustumCulled = false;
            mesh.renderOrder = 2;
            return mesh;
        };

        this.solMesh = olusturSerit();
        this.sagMesh = olusturSerit();
        this.grup = new THREE.Group();
        this.grup.add(this.solMesh, this.sagMesh);
    }

    noktaEkle(x, z, sapmaY, yukseklikFn) {
        const cosY = Math.cos(sapmaY);
        const sinY = Math.sin(sapmaY);
        const kayakAralik = 0.34;

        // Kayakların arka kuyruk noktaları (+Z yönünde hafif geride)
        const solX = x - cosY * kayakAralik + sinY * 0.55;
        const solZ = z + sinY * kayakAralik + cosY * 0.55;
        const sagX = x + cosY * kayakAralik + sinY * 0.55;
        const sagZ = z - sinY * kayakAralik + cosY * 0.55;

        this.noktalar.push({
            solX,
            solY: yukseklikFn(solX, solZ) + 0.045,
            solZ,
            sagX,
            sagY: yukseklikFn(sagX, sagZ) + 0.045,
            sagZ,
            dikX: cosY,
            dikZ: -sinY,
            yas: 0
        });

        if (this.noktalar.length > this.maksNokta) {
            this.noktalar.shift();
        }
    }

    guncelle(dt) {
        const omur = 3.2;
        for (let i = this.noktalar.length - 1; i >= 0; i--) {
            this.noktalar[i].yas += dt;
            if (this.noktalar[i].yas > omur) {
                this.noktalar.splice(i, 1);
            }
        }

        const n = this.noktalar.length;
        if (n < 2) {
            this.solMesh.geometry.setDrawRange(0, 0);
            this.sagMesh.geometry.setDrawRange(0, 0);
            return;
        }

        const izYariKalinlik = 0.095;
        const solPos = this.solMesh.geometry.attributes.position.array;
        const solAlfa = this.solMesh.geometry.attributes.aAlfa.array;
        const sagPos = this.sagMesh.geometry.attributes.position.array;
        const sagAlfa = this.sagMesh.geometry.attributes.aAlfa.array;

        for (let i = 0; i < n; i++) {
            const p = this.noktalar[i];
            const a = Math.max(0, 1 - p.yas / omur) * Math.min(1, i / 4);
            const dx = p.dikX * izYariKalinlik;
            const dz = p.dikZ * izYariKalinlik;

            const v0 = i * 6;
            solPos[v0] = p.solX - dx;
            solPos[v0 + 1] = p.solY;
            solPos[v0 + 2] = p.solZ - dz;
            solPos[v0 + 3] = p.solX + dx;
            solPos[v0 + 4] = p.solY;
            solPos[v0 + 5] = p.solZ + dz;

            sagPos[v0] = p.sagX - dx;
            sagPos[v0 + 1] = p.sagY;
            sagPos[v0 + 2] = p.sagZ - dz;
            sagPos[v0 + 3] = p.sagX + dx;
            sagPos[v0 + 4] = p.sagY;
            sagPos[v0 + 5] = p.sagZ + dz;

            solAlfa[i * 2] = a;
            solAlfa[i * 2 + 1] = a;
            sagAlfa[i * 2] = a;
            sagAlfa[i * 2 + 1] = a;
        }

        const indeksSayisi = (n - 1) * 6;
        this.solMesh.geometry.setDrawRange(0, indeksSayisi);
        this.sagMesh.geometry.setDrawRange(0, indeksSayisi);
        this.solMesh.geometry.attributes.position.needsUpdate = true;
        this.solMesh.geometry.attributes.aAlfa.needsUpdate = true;
        this.sagMesh.geometry.attributes.position.needsUpdate = true;
        this.sagMesh.geometry.attributes.aAlfa.needsUpdate = true;
    }
}

// ---------------------------------------------------------------------------
// ORTAK PAYLAŞILAN GEOMETRİ & MALZEME ÖNBELLEĞİ (dispose ile sıfır sızıntı)
// ---------------------------------------------------------------------------
function erzurumKaynaklariniAl(sahne) {
    if (sahne.userData._erzurumKaynak) return sahne.userData._erzurumKaynak;

    // Bayrak kumaş dokuları (Kırmızı ve Mavi yarış şeritli)
    const bayrakDokusuUret = (anaHex, acikHex) => {
        const c = document.createElement('canvas');
        c.width = 128;
        c.height = 96;
        const g = c.getContext('2d');
        g.fillStyle = anaHex;
        g.fillRect(0, 0, 128, 96);
        g.fillStyle = '#FFFFFF';
        g.fillRect(0, 38, 128, 20);
        g.fillStyle = acikHex;
        g.strokeStyle = '#FFFFFF';
        g.lineWidth = 4;
        g.strokeRect(4, 4, 120, 88);
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        return t;
    };

    // İnce belli çay bardağı profili
    const cayProfili = [
        [0.00, 0.00],
        [0.36, 0.00],
        [0.38, 0.16],
        [0.24, 0.48], // ince bel
        [0.42, 0.92],
        [0.46, 1.06]
    ].map(([r, y]) => new THREE.Vector2(r, y));

    const k = {
        direkGeo: new THREE.CylinderGeometry(0.075, 0.09, 3.3, 8),
        tabanHalkaGeo: new THREE.CylinderGeometry(0.28, 0.34, 0.10, 10),
        parlamaHalkaGeo: new THREE.TorusGeometry(2.6, 0.11, 8, 28),

        kirmiziDirekMal: new THREE.MeshStandardMaterial({
            color: 0xe03131,
            emissive: 0x5c0c0c,
            emissiveIntensity: 0.35,
            roughness: 0.38
        }),
        maviDirekMal: new THREE.MeshStandardMaterial({
            color: 0x1971c2,
            emissive: 0x082a52,
            emissiveIntensity: 0.35,
            roughness: 0.38
        }),
        kirmiziBayrakMal: new THREE.MeshStandardMaterial({
            map: bayrakDokusuUret('#D92B2B', '#FF6B6B'),
            side: THREE.DoubleSide,
            roughness: 0.55
        }),
        maviBayrakMal: new THREE.MeshStandardMaterial({
            map: bayrakDokusuUret('#1864AB', '#4DABF7'),
            side: THREE.DoubleSide,
            roughness: 0.55
        }),

        // Çam ağacı geometrileri ve malzemeleri
        agacGovdeGeo: new THREE.CylinderGeometry(0.24, 0.38, 2.0, 8),
        agacKat1Geo: new THREE.ConeGeometry(2.15, 3.0, 9),
        agacKat2Geo: new THREE.ConeGeometry(1.65, 2.6, 9),
        agacKat3Geo: new THREE.ConeGeometry(1.12, 2.1, 9),
        karKat1Geo: new THREE.ConeGeometry(1.82, 1.25, 9),
        karKat2Geo: new THREE.ConeGeometry(1.38, 1.15, 9),
        karKat3Geo: new THREE.ConeGeometry(0.95, 1.05, 9),
        agacGovdeMal: new THREE.MeshStandardMaterial({ color: 0x4b2e1e, roughness: 0.92 }),
        agacYaprakMal: new THREE.MeshStandardMaterial({ color: 0x1a4335, roughness: 0.84 }),
        karOrtuMal: new THREE.MeshStandardMaterial({ color: 0xf6faff, roughness: 0.58 }),

        // Kaya malzemeleri
        kayaKoyuMal: new THREE.MeshStandardMaterial({ color: 0x4c5866, roughness: 0.88, flatShading: true }),
        kayaAcikMal: new THREE.MeshStandardMaterial({ color: 0x5c6b7a, roughness: 0.86, flatShading: true }),

        // Sıcak Çay & Salep geometrileri ve malzemeleri
        cayBardakGeo: new THREE.LatheGeometry(new THREE.SplineCurve(cayProfili).getPoints(18), 18),
        cayTabakGeo: new THREE.CylinderGeometry(0.72, 0.44, 0.11, 18),
        salepKupaGeo: new THREE.CylinderGeometry(0.48, 0.40, 1.02, 18),
        salepKulpGeo: new THREE.TorusGeometry(0.25, 0.06, 8, 14, Math.PI),
        buharHalkaGeo: new THREE.TorusGeometry(0.18, 0.032, 6, 14),
        haleHalkaGeo: new THREE.TorusGeometry(1.08, 0.048, 8, 28),

        cayDemMal: new THREE.MeshStandardMaterial({
            color: 0xc92a2a,
            emissive: 0x9e1c14,
            emissiveIntensity: 0.85,
            roughness: 0.16,
            metalness: 0.1,
            transparent: true,
            opacity: 0.92
        }),
        porselenTabakMal: new THREE.MeshStandardMaterial({ color: 0xfffaf2, roughness: 0.25 }),
        kirmiziDesenMal: new THREE.MeshStandardMaterial({ color: 0xc92a2a, roughness: 0.35 }),
        salepKupaMal: new THREE.MeshStandardMaterial({
            color: 0xfff4de,
            emissive: 0x523814,
            emissiveIntensity: 0.25,
            roughness: 0.32
        }),
        salepKopukMal: new THREE.MeshStandardMaterial({
            color: 0xfff9eb,
            emissive: 0x664b1c,
            emissiveIntensity: 0.35,
            roughness: 0.55
        }),
        tarcinMal: new THREE.MeshStandardMaterial({ color: 0x9c4a1a, roughness: 0.85 }),
        altinHaleMal: new THREE.MeshBasicMaterial({
            color: hdrRenk(0xffd43b, 3.4),
            transparent: true,
            opacity: 0.88,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        }),
        maviHaleMal: new THREE.MeshBasicMaterial({
            color: hdrRenk(0x4dabf7, 3.2),
            transparent: true,
            opacity: 0.82,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        }),
        buharMal: new THREE.MeshBasicMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.55,
            depthWrite: false
        })
    };

    sahne.userData._erzurumKaynak = k;
    return k;
}

export function erzurumKaynaklariniTemizle(sahne) {
    const k = sahne && sahne.userData && sahne.userData._erzurumKaynak;
    if (!k) return;
    Object.values(k).forEach(nesne => {
        if (!nesne) return;
        if (nesne.isBufferGeometry) nesne.dispose();
        else if (nesne.isMaterial) {
            if (nesne.map) nesne.map.dispose();
            nesne.dispose();
        }
    });
    sahne.userData._erzurumKaynak = null;
}

// ---------------------------------------------------------------------------
// 3) KIRMIZI / MAVİ 3D SLALOM KAPILARI (Geçişte Parlama Efektli)
// ---------------------------------------------------------------------------
export function slalomKapisiOlustur(sahne, renk = 'kirmizi', genislik = 7.6, yukseklikFn = null, merkezX = 0, merkezZ = 0) {
    const k = erzurumKaynaklariniAl(sahne);
    const kirmiziMi = renk === 'kirmizi';
    const grup = new THREE.Group();

    const yariGen = genislik * 0.5;
    const direkMal = kirmiziMi ? k.kirmiziDirekMal : k.maviDirekMal;
    const bayrakMal = kirmiziMi ? k.kirmiziBayrakMal : k.maviBayrakMal;

    const bayrakMeshleri = [];
    const direkGruplari = [];

    for (const yan of [-1, 1]) {
        const dx = yan * yariGen;
        const dy = yukseklikFn ? (yukseklikFn(merkezX + dx, merkezZ) - yukseklikFn(merkezX, merkezZ)) : 0;

        const direkGrup = new THREE.Group();
        direkGrup.position.set(dx, dy, 0);

        const taban = new THREE.Mesh(k.tabanHalkaGeo, direkMal);
        taban.position.y = 0.05;

        const direk = new THREE.Mesh(k.direkGeo, direkMal);
        direk.position.y = 1.65;
        direk.castShadow = true;

        // Dalgalanan 3D Slalom Bayrağı (içeriye doğru bakan yarış bayrağı)
        const bayrakGeo = new THREE.PlaneGeometry(1.35, 0.92, 6, 3);
        const bayrak = new THREE.Mesh(bayrakGeo, bayrakMal);
        const icYon = -yan; // sol direğin bayrağı sağa (+1), sağ direğinki sola (-1) bakar
        bayrak.position.set(icYon * 0.72, 2.68, 0);
        bayrakMeshleri.push({ mesh: bayrak, icYon });

        direkGrup.add(taban, direk, bayrak);
        grup.add(direkGrup);
        direkGruplari.push(direkGrup);
    }

    // İki direk arasındaki kar üstü rehber geçiş şeridi (geçişte parlak HDR yeşile/altına dönüşür!)
    const seritMal = new THREE.MeshBasicMaterial({
        color: kirmiziMi ? 0xff5252 : 0x339af0,
        transparent: true,
        opacity: 0.42,
        depthWrite: false
    });
    const rehberSerit = new THREE.Mesh(new THREE.PlaneGeometry(genislik - 0.5, 0.42), seritMal);
    rehberSerit.rotation.x = -Math.PI / 2 - 0.22;
    rehberSerit.position.y = 0.08;
    grup.add(rehberSerit);

    // Başarılı geçişte büyüyüp parlayan 3D Bloom Işık Halkası
    const parlamaMal = new THREE.MeshBasicMaterial({
        color: hdrRenk(kirmiziMi ? 0xff922b : 0x4dabf7, 4.2),
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });
    const parlamaHalkasi = new THREE.Mesh(k.parlamaHalkaGeo, parlamaMal);
    parlamaHalkasi.position.set(0, 1.5, 0);
    parlamaHalkasi.visible = false;
    grup.add(parlamaHalkasi);

    grup.userData = {
        bayrakMeshleri,
        direkGruplari,
        seritMal,
        parlamaHalkasi,
        parlamaMal,
        parlamaSuresi: 0
    };

    return grup;
}

export function slalomKapisiParlat(kapiMesh, komboCarpani = 1) {
    const u = kapiMesh.userData;
    u.parlamaSuresi = 0.65;
    u.parlamaHalkasi.visible = true;
    u.parlamaHalkasi.scale.setScalar(0.65);
    u.parlamaMal.color.copy(komboCarpani >= 3 ? hdrRenk(0xffe066, 4.8) : hdrRenk(0x69db7c, 4.4));
    u.parlamaMal.opacity = 0.95;
    u.seritMal.color.copy(hdrRenk(0x69db7c, 3.2));
    u.seritMal.opacity = 0.85;
}

export function slalomKapisiGuncelle(kapiMesh, dt, zaman, faz = 0) {
    const u = kapiMesh.userData;

    // Rüzgârda dalgalanan slalom bayrakları
    for (let i = 0; i < u.bayrakMeshleri.length; i++) {
        const { mesh, icYon } = u.bayrakMeshleri[i];
        const pos = mesh.geometry.attributes.position;
        for (let v = 0; v < pos.count; v++) {
            const vx = pos.getX(v);
            // Direğe bağlı kenar sabit, uç kenar dalgalanır
            const uzaklik = Math.abs(vx - (-icYon * 0.675)) / 1.35;
            pos.setZ(v, Math.sin(zaman * 7.5 - uzaklik * 4.0 + faz + i) * 0.20 * uzaklik);
        }
        pos.needsUpdate = true;
    }

    // Geçiş anındaki kısa parlama (flash) animasyonu
    if (u.parlamaSuresi > 0) {
        u.parlamaSuresi = Math.max(0, u.parlamaSuresi - dt);
        const ilerleme = 1 - (u.parlamaSuresi / 0.65);
        u.parlamaHalkasi.scale.setScalar(0.65 + ilerleme * 1.15);
        u.parlamaMal.opacity = (1 - ilerleme) * 0.95;

        // Esnek slalom direkleri kayakçı geçişiyle hafifçe titreşir
        const esneme = Math.sin(ilerleme * Math.PI * 3) * (1 - ilerleme) * 0.14;
        u.direkGruplari[0].rotation.x = -esneme;
        u.direkGruplari[1].rotation.x = -esneme;

        if (u.parlamaSuresi <= 0) {
            u.parlamaHalkasi.visible = false;
        }
    }
}

// ---------------------------------------------------------------------------
// 4) 3D ENGELLER: KARLI ÇAM AĞACI VE PALANDÖKEN KAYASI
// ---------------------------------------------------------------------------
export function camAgaciOlustur(sahne, olcek = 1) {
    const k = erzurumKaynaklariniAl(sahne);
    const grup = new THREE.Group();

    const govde = new THREE.Mesh(k.agacGovdeGeo, k.agacGovdeMal);
    govde.position.y = 1.0;
    govde.castShadow = true;

    const kat1 = new THREE.Mesh(k.agacKat1Geo, k.agacYaprakMal);
    kat1.position.y = 2.8;
    kat1.castShadow = true;
    const kar1 = new THREE.Mesh(k.karKat1Geo, k.karOrtuMal);
    kar1.position.y = 3.55;

    const kat2 = new THREE.Mesh(k.agacKat2Geo, k.agacYaprakMal);
    kat2.position.y = 4.45;
    kat2.castShadow = true;
    const kar2 = new THREE.Mesh(k.karKat2Geo, k.karOrtuMal);
    kar2.position.y = 5.08;

    const kat3 = new THREE.Mesh(k.agacKat3Geo, k.agacYaprakMal);
    kat3.position.y = 5.85;
    kat3.castShadow = true;
    const kar3 = new THREE.Mesh(k.karKat3Geo, k.karOrtuMal);
    kar3.position.y = 6.32;

    grup.add(govde, kat1, kar1, kat2, kar2, kat3, kar3);
    grup.scale.setScalar(olcek);
    return grup;
}

export function kayaOlustur(sahne, olcek = 1, varyant = 0) {
    const k = erzurumKaynaklariniAl(sahne);
    const grup = new THREE.Group();

    const kayaGeo = new THREE.DodecahedronGeometry(1.55, 0);
    const pos = kayaGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vy = pos.getY(i);
        const vz = pos.getZ(i);
        const basiklik = vy > 0 ? 0.78 : 0.55;
        const girinti = 0.92 + 0.16 * Math.sin(vx * 2.1 + vz * 1.7 + varyant * 2.3);
        pos.setXYZ(i, vx * 1.18 * girinti, vy * basiklik + 0.72, vz * 0.96 * girinti);
    }
    kayaGeo.computeVertexNormals();

    const kayaMesh = new THREE.Mesh(kayaGeo, varyant % 2 === 0 ? k.kayaKoyuMal : k.kayaAcikMal);
    kayaMesh.castShadow = true;
    kayaMesh.receiveShadow = true;

    // Kayanın üst yüzeyini örten beyaz kar şapkası
    const karSapkaGeo = new THREE.SphereGeometry(1.32, 9, 6, 0, Math.PI * 2, 0, Math.PI * 0.48);
    karSapkaGeo.scale(1.16, 0.52, 0.94);
    const karSapka = new THREE.Mesh(karSapkaGeo, k.karOrtuMal);
    karSapka.position.y = 1.18;
    karSapka.receiveShadow = true;

    grup.add(kayaMesh, karSapka);
    grup.scale.setScalar(olcek);
    grup.userData._ozelKayaGeo = [kayaGeo, karSapkaGeo];
    return grup;
}

// ---------------------------------------------------------------------------
// 5) GÜÇLENDİRİCİ: PARLAYAN 3D ERZURUM ÇAYI VE SICAK SALEP KUPASI
// ---------------------------------------------------------------------------
export function sicakIcecekOlustur(sahne, tip = 'cay') {
    const k = erzurumKaynaklariniAl(sahne);
    const grup = new THREE.Group();
    const icGrup = new THREE.Group();
    grup.add(icGrup);

    if (tip === 'cay') {
        // Kırmızı desenli porselen çay tabağı + tavşan kanı ince belli Erzurum çayı
        const tabak = new THREE.Mesh(k.cayTabakGeo, k.porselenTabakMal);
        tabak.position.y = 0.06;
        const tabakSerit = new THREE.Mesh(
            new THREE.CylinderGeometry(0.68, 0.65, 0.03, 18),
            k.kirmiziDesenMal
        );
        tabakSerit.position.y = 0.11;

        const bardak = new THREE.Mesh(k.cayBardakGeo, k.cayDemMal);
        bardak.position.y = 0.11;
        bardak.castShadow = true;

        icGrup.add(tabak, tabakSerit, bardak);
    } else {
        // Tarçınlı Sıcak Salep Kupası
        const kupa = new THREE.Mesh(k.salepKupaGeo, k.salepKupaMal);
        kupa.position.y = 0.55;
        kupa.castShadow = true;

        const kulp = new THREE.Mesh(k.salepKulpGeo, k.altinHaleMal);
        kulp.position.set(0.46, 0.56, 0);
        kulp.rotation.z = -Math.PI / 2;

        const kopuk = new THREE.Mesh(new THREE.SphereGeometry(0.45, 14, 8), k.salepKopukMal);
        kopuk.scale.set(1, 0.35, 1);
        kopuk.position.y = 1.04;

        const tarcin = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 12), k.tarcinMal);
        tarcin.position.y = 1.16;

        icGrup.add(kupa, kulp, kopuk, tarcin);
    }

    icGrup.scale.setScalar(1.28);

    // Yükselen 3D Sıcak Buhar Halkaları
    const buharlar = [];
    for (let i = 0; i < 3; i++) {
        const b = new THREE.Mesh(k.buharHalkaGeo, k.buharMal);
        b.rotation.x = Math.PI / 2;
        b.position.y = 1.55 + i * 0.38;
        grup.add(b);
        buharlar.push(b);
    }

    // Parlayan Mavi & Altın 3D Aura Halkaları (uzaktan net seçilir ve Bloom ile ışıldar)
    const disHale = new THREE.Mesh(k.haleHalkaGeo, tip === 'cay' ? k.altinHaleMal : k.maviHaleMal);
    disHale.position.y = 0.78;
    const yatayHale = new THREE.Mesh(k.haleHalkaGeo, tip === 'cay' ? k.maviHaleMal : k.altinHaleMal);
    yatayHale.rotation.x = Math.PI / 2;
    yatayHale.position.y = 0.22;

    grup.add(disHale, yatayHale);

    grup.userData = {
        icGrup,
        buharlar,
        disHale,
        yatayHale
    };

    return grup;
}

export function sicakIcecekGuncelle(icecekMesh, zaman, faz = 0) {
    const u = icecekMesh.userData;
    u.icGrup.position.y = 0.22 + Math.sin(zaman * 3.4 + faz) * 0.16;
    u.icGrup.rotation.y = zaman * 1.9 + faz;

    u.disHale.rotation.y = -zaman * 2.2;
    u.disHale.rotation.x = Math.sin(zaman * 1.8 + faz) * 0.35;
    u.yatayHale.scale.setScalar(0.92 + Math.sin(zaman * 4.2 + faz) * 0.08);

    for (let i = 0; i < u.buharlar.length; i++) {
        const b = u.buharlar[i];
        const t = ((zaman * 0.85 + i * 0.33 + faz) % 1);
        b.position.y = 1.55 + t * 1.05;
        b.position.x = Math.sin(zaman * 3.0 + i * 1.7) * 0.14;
        b.scale.setScalar(0.55 + t * 0.95);
    }
}
