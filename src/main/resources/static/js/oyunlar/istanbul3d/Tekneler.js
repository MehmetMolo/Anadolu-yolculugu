/**
 * İstanbul 3D — Tekne Modelleri (tamamen prosedürel, harici dosya gerektirmez)
 * - Şehir Hatları vapuru (oyuncu): beyaz salonlar, sarı-siyah baca, can simitleri, bayrak, seyir fenerleri
 * - Konteyner gemisi, Boğaz yatı, fenerli balıkçı takası (engeller)
 * - Altın Boğaz jetonu ve martılar
 * Tüm tekneler pruvası -Z'ye bakar, su hattı y=0'dır. Her model `carpisma` (yarı en / yarı boy) bilgisi taşır.
 */
import * as THREE from 'three';
import {
    govdeSekli, govdeGeometrisi, ustYapiGeo, kupesteOlustur, hdrRenk,
    tahtaDokusu, simitDokusu, turkBayragiDokusu, isimDokusu, konteynerDokusu, jetonDokusu
} from './ModelYardimcilari.js';

const golgeAc = (kok) => {
    kok.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    return kok;
};

function guverteGeo(sekil, olcek = 0.985) {
    const geo = new THREE.ShapeGeometry(sekil, 14);
    geo.rotateX(-Math.PI / 2);
    geo.scale(olcek, 1, olcek);
    return geo;
}

/** Sıra halinde ışıklı pencereler (InstancedMesh, HDR emissive → bloom). */
function pencereSirasi(noktalar, gen, yuk, renk, yonler) {
    const geo = new THREE.PlaneGeometry(gen, yuk);
    const mal = new THREE.MeshBasicMaterial({ color: renk, side: THREE.DoubleSide });
    const mesh = new THREE.InstancedMesh(geo, mal, noktalar.length);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3(1, 1, 1);
    const ust = new THREE.Vector3(0, 1, 0);
    noktalar.forEach((p, i) => {
        q.setFromAxisAngle(ust, yonler[i]);
        m.compose(p, q, s);
        mesh.setMatrixAt(i, m);
    });
    return mesh;
}

// ---------------------------------------------------------------------------
// ŞEHİR HATLARI VAPURU & MAĞAZA KOSTÜM VARYASYONLARI
// ('vapur_klasik' | 'vapur_kraliyet' | 'vapur_neon')
// ---------------------------------------------------------------------------
function neonSeritOlustur(sekil, y, renkHdr, { olcek = 0.98, kalinlik = 0.065, noktaSayisi = 96 } = {}) {
    const noktalar = sekil.getSpacedPoints(noktaSayisi).slice(0, -1)
        .map(p => new THREE.Vector3(p.x * olcek, y, -p.y * olcek));
    const egri = new THREE.CatmullRomCurve3(noktalar, true);
    const geo = new THREE.TubeGeometry(egri, noktaSayisi * 2, kalinlik, 6, true);
    return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: renkHdr }));
}

export function vapurOlustur(kostumId = 'vapur_klasik') {
    const kok = new THREE.Group();
    kok.name = 'vapur';
    const govde = new THREE.Group(); // yalpa / baş-kıç vurma bu grupta uygulanır
    kok.add(govde);

    const kraliyetMi = kostumId === 'vapur_kraliyet';
    const neonMu = kostumId === 'vapur_neon';

    const BOY = 24, EN = 6.4, YUK = 3.0, BATMA = 1.05;
    const g = govdeSekli(BOY, EN, { pruvaOrani: 0.30, kicYuvarlak: 0.16 });

    let govdeBantlari;
    let govdeMal;

    if (kraliyetMi) {
        govdeBantlari = [
            { ust: 0.95, renk: 0x6e1419 },   // imparatorluk bordosu karina
            { ust: 1.18, renk: 0xf6d365 },   // parlak altın su hattı şeridi
            { ust: 2.58, renk: 0xfbf5e6 },   // sedef fildişi borda
            { ust: 3.0,  renk: 0xd9a438 }    // 24 ayar altın küpeşte kuşağı
        ];
        govdeMal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.24 });
    } else if (neonMu) {
        govdeBantlari = [
            { ust: 0.88, renk: 0x050811 },   // obsidyen gizli karina
            { ust: 1.12, renk: 0x00e5ff },   // elektrik camgöbeği su hattı
            { ust: 2.60, renk: 0x0b111e },   // gece karbon-lacivert gövde
            { ust: 3.0,  renk: 0x1e293b }    // titanyum üst borda
        ];
        govdeMal = new THREE.MeshPhysicalMaterial({
            vertexColors: true, roughness: 0.18, metalness: 0.48, clearcoat: 1.0, clearcoatRoughness: 0.08
        });
    } else {
        govdeBantlari = [
            { ust: 0.95, renk: 0x7d1a14 },   // karina kırmızısı
            { ust: 1.12, renk: 0xf1ede4 },   // su hattı beyaz şerit
            { ust: 2.62, renk: 0x15181d },   // koyu lacivert-siyah borda
            { ust: 3.0,  renk: 0xf3efe6 }    // beyaz küpeşte bandı
        ];
        govdeMal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.12 });
    }

    const gGeo = govdeGeometrisi(g.sekil, YUK, govdeBantlari);
    const gMesh = new THREE.Mesh(gGeo, govdeMal);
    gMesh.position.y = -BATMA;
    govde.add(gMesh);

    const guverteY = YUK - BATMA;
    const tahta = tahtaDokusu();
    const guverteMal = neonMu
        ? new THREE.MeshStandardMaterial({ map: tahta, color: 0x56637a, roughness: 0.48, metalness: 0.25 })
        : (kraliyetMi
            ? new THREE.MeshStandardMaterial({ map: tahta, color: 0xf3d9ab, roughness: 0.65, metalness: 0.08 })
            : new THREE.MeshStandardMaterial({ map: tahta, roughness: 0.8 }));
    const guverte = new THREE.Mesh(guverteGeo(g.sekil, 0.97), guverteMal);
    guverte.position.y = guverteY + 0.01;
    govde.add(guverte);

    const salonDuvarMal = neonMu
        ? new THREE.MeshPhysicalMaterial({ color: 0x111827, roughness: 0.22, metalness: 0.65, clearcoat: 0.9 })
        : (kraliyetMi
            ? new THREE.MeshStandardMaterial({ color: 0xfffcf2, roughness: 0.36, metalness: 0.08 })
            : new THREE.MeshStandardMaterial({ color: 0xf6f2e8, roughness: 0.5, metalness: 0.05 }));

    const tavanMal = neonMu
        ? new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.28, metalness: 0.72 })
        : (kraliyetMi
            ? new THREE.MeshStandardMaterial({
                color: 0xe5b546, roughness: 0.20, metalness: 0.88,
                emissive: new THREE.Color(0.22, 0.14, 0.02), emissiveIntensity: 0.6
            })
            : new THREE.MeshStandardMaterial({ color: 0xe9e1cf, roughness: 0.55 }));

    const metal = neonMu
        ? new THREE.MeshStandardMaterial({ color: 0x7dd3fc, roughness: 0.22, metalness: 0.85 })
        : (kraliyetMi
            ? new THREE.MeshStandardMaterial({ color: 0xf0c456, roughness: 0.22, metalness: 0.90 })
            : new THREE.MeshStandardMaterial({ color: 0xd9d4c8, roughness: 0.35, metalness: 0.6 }));

    const koyu = new THREE.MeshStandardMaterial({ color: 0x1b1f24, roughness: 0.6 });

    // Ana salon (alt kat)
    const salon = new THREE.Mesh(ustYapiGeo(2.65, 8.6, -6.2, 2.25), salonDuvarMal);
    salon.position.y = guverteY;
    govde.add(salon);
    // Üst güverte tabanı (salon tavanı) - hafif taşkın saçak
    const tavan1 = new THREE.Mesh(ustYapiGeo(2.95, 9.4, -6.6, 0.16, 0.02), tavanMal);
    tavan1.position.y = guverteY + 2.25;
    govde.add(tavan1);

    // Üst salon (ikinci kat)
    const ustSalon = new THREE.Mesh(ustYapiGeo(2.15, 5.6, -3.4, 1.85), salonDuvarMal);
    ustSalon.position.y = guverteY + 2.41;
    govde.add(ustSalon);
    const tavan2 = new THREE.Mesh(ustYapiGeo(2.4, 6.2, -3.8, 0.14, 0.02), tavanMal);
    tavan2.position.y = guverteY + 4.26;
    govde.add(tavan2);

    // Kaptan köşkü (iki yana açılan kanatlı)
    const kosk = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.5, 2.0), salonDuvarMal);
    kosk.position.set(0, guverteY + 5.15, -2.4);
    govde.add(kosk);
    const koskCati = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.14, 2.4), tavanMal);
    koskCati.position.set(0, guverteY + 5.97, -2.4);
    govde.add(koskCati);
    const koskCam = new THREE.Mesh(new THREE.BoxGeometry(5.62, 0.55, 2.02), new THREE.MeshStandardMaterial({
        color: neonMu ? 0x041e2e : 0x0d1a22,
        roughness: 0.08,
        metalness: 0.9,
        emissive: neonMu ? new THREE.Color(0.0, 0.85, 1.0) : new THREE.Color(1.0, 0.62, 0.3),
        emissiveIntensity: neonMu ? 0.55 : (kraliyetMi ? 0.38 : 0.25)
    }));
    koskCam.position.set(0, guverteY + 5.35, -2.4);
    govde.add(koskCam);

    // Üst güvertede küpeşte (salon tavanı kenarı boyunca)
    const tavanSekli = new THREE.Shape();
    tavanSekli.moveTo(-2.85, -9.2); tavanSekli.lineTo(2.85, -9.2); tavanSekli.lineTo(2.85, 6.4);
    tavanSekli.absarc(0, 6.4, 2.85, 0, Math.PI, false); tavanSekli.lineTo(-2.85, -9.2);
    govde.add(kupesteOlustur(tavanSekli, guverteY + 2.41, 0.85, metal, { noktaSayisi: 70, direkAraligi: 2 }));

    // Ana güverte küpeştesi (gövde kenarı)
    govde.add(kupesteOlustur(g.sekil, guverteY, 0.95, metal, { olcek: 0.965, noktaSayisi: 110 }));

    // Gece Neon / Kraliyet Özel Işık & Dekor Şeritleri
    if (neonMu) {
        // Borda çevresi elektrik camgöbeği neon LED tüpü + üst kat macenta LED kuşağı
        govde.add(neonSeritOlustur(g.sekil, guverteY + 0.05, hdrRenk(0x00f0ff, 4.2), { olcek: 0.99, kalinlik: 0.07 }));
        govde.add(neonSeritOlustur(tavanSekli, guverteY + 2.35, hdrRenk(0xd946ef, 3.8), { olcek: 1.01, kalinlik: 0.06 }));
        const koskNeon = new THREE.Mesh(
            new THREE.BoxGeometry(6.08, 0.08, 2.48),
            new THREE.MeshBasicMaterial({ color: hdrRenk(0x00f0ff, 4.0) })
        );
        koskNeon.position.set(0, guverteY + 6.02, -2.4);
        govde.add(koskNeon);
    } else if (kraliyetMi) {
        // Kraliyet borda altın varak kordonu
        govde.add(neonSeritOlustur(g.sekil, guverteY + 0.04, hdrRenk(0xffd666, 1.8), { olcek: 0.99, kalinlik: 0.055 }));
    }

    // Baca (Klasik Sarı-Siyah / Kraliyet Altın-Bordo / Neon Karbon-LED Kule)
    const bacaGrup = new THREE.Group();
    bacaGrup.position.set(0, guverteY + 4.4, 1.2);
    const bacaGovdeMal = neonMu
        ? new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25, metalness: 0.78 })
        : (kraliyetMi
            ? new THREE.MeshStandardMaterial({ color: 0xe6b645, roughness: 0.18, metalness: 0.90 })
            : new THREE.MeshStandardMaterial({ color: 0xd99a22, roughness: 0.45, metalness: 0.15 }));
    const bacaUstMal = neonMu
        ? new THREE.MeshBasicMaterial({ color: hdrRenk(0xd946ef, 3.5) })
        : (kraliyetMi
            ? new THREE.MeshStandardMaterial({ color: 0x6e1419, roughness: 0.35, metalness: 0.35 })
            : koyu);

    const bacaAlt = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.86, 2.6, 24), bacaGovdeMal);
    bacaAlt.position.y = 1.3;
    bacaAlt.scale.z = 1.25;
    const bacaUst = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.78, 0.75, 24), bacaUstMal);
    bacaUst.position.y = 2.95;
    bacaUst.scale.z = 1.25;
    bacaGrup.add(bacaAlt, bacaUst);

    if (kraliyetMi || neonMu) {
        const bilezik = new THREE.Mesh(
            new THREE.TorusGeometry(0.81, 0.06, 8, 24),
            neonMu
                ? new THREE.MeshBasicMaterial({ color: hdrRenk(0x00f0ff, 4.2) })
                : new THREE.MeshStandardMaterial({ color: 0xfff0a8, roughness: 0.15, metalness: 0.95 })
        );
        bilezik.rotation.x = Math.PI / 2;
        bilezik.position.y = 2.58;
        bilezik.scale.y = 1.25;
        bacaGrup.add(bilezik);
    }

    bacaGrup.rotation.x = neonMu ? -0.20 : -0.12; // geriye yatık baca
    govde.add(bacaGrup);
    kok.userData.bacaUcu = new THREE.Vector3(0, guverteY + 7.75, 1.75);

    // Işıklı salon pencereleri (alt ve üst kat)
    const pencereRenk = neonMu
        ? hdrRenk(0x38bdf8, 2.8)
        : (kraliyetMi ? hdrRenk(0xffe07d, 2.9) : hdrRenk(0xffc46e, 2.4));
    const pNokta = [], pYon = [];
    for (let z = 7.6; z >= -5.0; z -= 1.15) {
        [-1, 1].forEach(t => {
            pNokta.push(new THREE.Vector3(t * 2.67, guverteY + 1.25, z));
            pYon.push(Math.PI / 2);
        });
    }
    for (let z = 4.8; z >= -2.4; z -= 1.2) {
        [-1, 1].forEach(t => {
            pNokta.push(new THREE.Vector3(t * 2.17, guverteY + 3.45, z));
            pYon.push(Math.PI / 2);
        });
    }
    govde.add(pencereSirasi(pNokta, 0.78, 0.82, pencereRenk, pYon));
    // Gövde lombozları
    const lombozRenk = neonMu
        ? hdrRenk(0xe879f9, 2.6)
        : (kraliyetMi ? hdrRenk(0xffe596, 2.1) : hdrRenk(0xffd08a, 1.6));
    const lNokta = [], lYon = [];
    for (let z = 6.2; z >= -4.4; z -= 1.5) {
        [-1, 1].forEach(t => { lNokta.push(new THREE.Vector3(t * 3.22, 0.85, z)); lYon.push(Math.PI / 2); });
    }
    govde.add(pencereSirasi(lNokta, 0.32, 0.32, lombozRenk, lYon));

    // Can simitleri
    const simitMal = neonMu
        ? new THREE.MeshStandardMaterial({ color: 0x00e5ff, roughness: 0.3, metalness: 0.5, emissive: new THREE.Color(0x006688) })
        : (kraliyetMi
            ? new THREE.MeshStandardMaterial({ color: 0xe8b948, roughness: 0.25, metalness: 0.82 })
            : new THREE.MeshStandardMaterial({ map: simitDokusu(), roughness: 0.6 }));
    const simitGeo = new THREE.TorusGeometry(0.36, 0.1, 8, 20);
    [-4, 1.5, 6].forEach(z => {
        [-1, 1].forEach(t => {
            const s = new THREE.Mesh(simitGeo, simitMal);
            s.position.set(t * 2.7, guverteY + 1.25, z + 0.55);
            s.rotation.y = Math.PI / 2;
            govde.add(s);
        });
    });

    // Pruvada kostüme uygun isim levhası
    const pruvaIsmi = neonMu ? 'BOĞAZ NEON' : (kraliyetMi ? 'SALTANAT' : 'HAYDARPAŞA');
    const pruvaYaziRengi = neonMu ? '#67e8f9' : (kraliyetMi ? '#9e6b12' : '#f4efe2');
    const isimMal = new THREE.MeshBasicMaterial({ map: isimDokusu(pruvaIsmi, pruvaYaziRengi), transparent: true, depthWrite: false });
    [-1, 1].forEach(t => {
        const isim = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.68), isimMal);
        isim.position.set(t * (g.yariGenislik(-8.2) + 0.06), 1.5, -8.2);
        isim.rotation.y = t * (Math.PI / 2 + 0.17);
        govde.add(isim);
    });

    // Direk + bayrak (kıçta) ve pruva direği
    const direkGeo = new THREE.CylinderGeometry(0.05, 0.07, 4.2, 6);
    const kicDirek = new THREE.Mesh(direkGeo, metal);
    kicDirek.position.set(0, guverteY + 2.1, 10.6);
    govde.add(kicDirek);
    const bayrakGeo = new THREE.PlaneGeometry(1.8, 1.2, 12, 4);
    bayrakGeo.translate(0.9, 0, 0);
    const bayrak = new THREE.Mesh(bayrakGeo, new THREE.MeshStandardMaterial({ map: turkBayragiDokusu(), side: THREE.DoubleSide, roughness: 0.8 }));
    bayrak.position.set(0, guverteY + 3.6, 10.6);
    bayrak.rotation.y = Math.PI / 2;
    govde.add(bayrak);
    kok.userData.bayrak = bayrak;
    kok.userData.bayrakTaban = Float32Array.from(bayrakGeo.attributes.position.array);

    const pruvaDirek = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 3.4, 6), metal);
    pruvaDirek.position.set(0, guverteY + 7.0, -2.4);
    govde.add(pruvaDirek);

    // Seyir fenerleri: iskele kırmızı, sancak yeşil, direk beyaz/neon
    const fenerGeo = new THREE.SphereGeometry(0.16, 10, 8);
    const direkFenerRenk = neonMu ? hdrRenk(0x00f0ff, 8) : hdrRenk(0xfff4dd, 7);
    const fenerler = [
        { p: [-3.0, guverteY + 5.3, -2.4], r: hdrRenk(0xff2a1a, 6) },
        { p: [3.0, guverteY + 5.3, -2.4], r: hdrRenk(0x22ff66, 6) },
        { p: [0, guverteY + 8.75, -2.4], r: direkFenerRenk },
        { p: [0, guverteY + 4.3, 10.6], r: neonMu ? hdrRenk(0xd946ef, 6) : hdrRenk(0xfff4dd, 4) }
    ];
    fenerler.forEach(f => {
        const m = new THREE.Mesh(fenerGeo, new THREE.MeshBasicMaterial({ color: f.r }));
        m.position.set(...f.p);
        govde.add(m);
    });

    // Güverte ve su yansıma ışığı
    const guverteIsikRengi = neonMu ? 0x00e5ff : (kraliyetMi ? 0xffcf6e : 0xffb062);
    const guverteIsikSiddet = neonMu ? 10 : (kraliyetMi ? 8 : 6);
    const guverteIsik = new THREE.PointLight(guverteIsikRengi, guverteIsikSiddet, 22, 2);
    guverteIsik.position.set(0, guverteY + 2.0, 0);
    govde.add(guverteIsik);

    if (neonMu) {
        const kicNeonIsik = new THREE.PointLight(0xd946ef, 6.5, 18, 2);
        kicNeonIsik.position.set(0, guverteY + 1.2, 8.5);
        govde.add(kicNeonIsik);
    }

    golgeAc(govde);
    // Pencere / fener / neon şerit gibi ışık yayan parçalar gölge düşürmesin
    govde.traverse(o => { if (o.isMesh && o.material && o.material.isMeshBasicMaterial) { o.castShadow = false; o.receiveShadow = false; } });

    kok.userData.govde = govde;
    kok.userData.kostumId = kostumId;
    kok.userData.carpisma = { yariEn: EN / 2, yariBoy: BOY / 2 };
    return kok;
}

/** Bayrağın dalgalanması (vertex animasyonu). */
export function bayragiDalgalandir(vapur, zaman) {
    const b = vapur.userData.bayrak;
    if (!b) return;
    const taban = vapur.userData.bayrakTaban;
    const p = b.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
        const x = taban[i * 3];
        const y = taban[i * 3 + 1];
        p.setZ(i, Math.sin(x * 3.2 - zaman * 9.0 + y * 0.8) * 0.16 * (x / 1.8));
    }
    p.needsUpdate = true;
    b.geometry.computeVertexNormals();
}

// ---------------------------------------------------------------------------
// KONTEYNER GEMİSİ
// ---------------------------------------------------------------------------
const KONTEYNER_RENKLERI = [0xb5532c, 0x2f6f8f, 0x52713a, 0xb98c2e, 0x8c2a24, 0x3b4a66, 0xd8d2c4, 0x6b4a3a];

export function kargoGemisiOlustur() {
    const kok = new THREE.Group();
    const govde = new THREE.Group();
    kok.add(govde);
    const BOY = 64, EN = 11, YUK = 6.2, BATMA = 2.4;
    const g = govdeSekli(BOY, EN, { pruvaOrani: 0.22, kicYuvarlak: 0.06 });
    const govdeRengi = [0x2a3d55, 0x6f1d18, 0x1f3a2c][Math.floor(Math.random() * 3)];
    const gMesh = new THREE.Mesh(
        govdeGeometrisi(g.sekil, YUK, [
            { ust: 2.0, renk: 0x6c1712 },
            { ust: 2.35, renk: 0xe8e2d6 },
            { ust: 6.2, renk: govdeRengi }
        ], { tabanDaralma: 0.86 }),
        new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.2 })
    );
    gMesh.position.y = -BATMA;
    govde.add(gMesh);
    const guverteY = YUK - BATMA;
    const guverte = new THREE.Mesh(guverteGeo(g.sekil, 0.97), new THREE.MeshStandardMaterial({ color: 0x4a4a46, roughness: 0.9 }));
    guverte.position.y = guverteY + 0.02;
    govde.add(guverte);

    // Konteyner istifleri
    const kGeo = new THREE.BoxGeometry(2.3, 2.4, 5.6);
    const kMal = new THREE.MeshStandardMaterial({ map: konteynerDokusu(), roughness: 0.7, metalness: 0.25 });
    const sutun = 3, sira = 7;
    const adet = sutun * sira * 3;
    const konteyner = new THREE.InstancedMesh(kGeo, kMal, adet);
    const m = new THREE.Matrix4();
    const renk = new THREE.Color();
    let k = 0;
    for (let s = 0; s < sira; s++) {
        for (let c = 0; c < sutun; c++) {
            const kat = 1 + Math.floor(Math.random() * 3);
            for (let h = 0; h < kat; h++) {
                m.makeTranslation((c - 1) * 2.45, guverteY + 1.25 + h * 2.45, -20 + s * 5.9);
                konteyner.setMatrixAt(k, m);
                konteyner.setColorAt(k, renk.setHex(KONTEYNER_RENKLERI[(Math.random() * KONTEYNER_RENKLERI.length) | 0]));
                k++;
            }
        }
    }
    konteyner.count = k;
    govde.add(konteyner);

    // Kıç köprüüstü kulesi
    const kule = new THREE.Mesh(new THREE.BoxGeometry(9.5, 9, 6), new THREE.MeshStandardMaterial({ color: 0xece8de, roughness: 0.55 }));
    kule.position.set(0, guverteY + 4.5, 24);
    govde.add(kule);
    const kanat = new THREE.Mesh(new THREE.BoxGeometry(12, 0.4, 3), new THREE.MeshStandardMaterial({ color: 0xece8de, roughness: 0.55 }));
    kanat.position.set(0, guverteY + 8.6, 22.2);
    govde.add(kanat);
    const baca = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.4, 3), new THREE.MeshStandardMaterial({ color: 0x1d1d1d, roughness: 0.6 }));
    baca.position.set(0, guverteY + 10.5, 26);
    govde.add(baca);
    kok.userData.bacaUcu = new THREE.Vector3(0, guverteY + 12.4, 26);

    const pNokta = [], pYon = [];
    for (let kat = 0; kat < 3; kat++) {
        for (let x = -3.6; x <= 3.6; x += 1.2) {
            pNokta.push(new THREE.Vector3(x, guverteY + 2.2 + kat * 2.4, 20.98)); pYon.push(0);
        }
    }
    govde.add(pencereSirasi(pNokta, 0.75, 0.9, hdrRenk(0xffd59a, 2.0), pYon));

    const fenerGeo = new THREE.SphereGeometry(0.3, 8, 6);
    [[-6, guverteY + 8.9, 22.2, 0xff2a1a], [6, guverteY + 8.9, 22.2, 0x22ff66], [0, guverteY + 3, -30, 0xfff4dd], [0, guverteY + 13.2, 26, 0xfff4dd]].forEach(([x, y, z, r]) => {
        const f = new THREE.Mesh(fenerGeo, new THREE.MeshBasicMaterial({ color: hdrRenk(r, 7) }));
        f.position.set(x, y, z);
        govde.add(f);
    });

    golgeAc(govde);
    kok.userData.govde = govde;
    kok.userData.carpisma = { yariEn: EN / 2, yariBoy: BOY / 2 };
    kok.userData.tip = 'kargo';
    return kok;
}

// ---------------------------------------------------------------------------
// BOĞAZ YATI
// ---------------------------------------------------------------------------
export function yatOlustur() {
    const kok = new THREE.Group();
    const govde = new THREE.Group();
    kok.add(govde);
    const BOY = 17, EN = 4.6, YUK = 2.2, BATMA = 0.7;
    const g = govdeSekli(BOY, EN, { pruvaOrani: 0.42, kicYuvarlak: 0.05 });
    const gMesh = new THREE.Mesh(
        govdeGeometrisi(g.sekil, YUK, [
            { ust: 0.62, renk: 0x1b2f4a },
            { ust: 2.2, renk: 0xf8f6f0 }
        ], { tabanDaralma: 0.62 }),
        new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.18, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.08 })
    );
    gMesh.position.y = -BATMA;
    govde.add(gMesh);
    const guverteY = YUK - BATMA;
    const guverte = new THREE.Mesh(guverteGeo(g.sekil, 0.95), new THREE.MeshStandardMaterial({ map: tahtaDokusu(), roughness: 0.6 }));
    guverte.position.y = guverteY + 0.01;
    govde.add(guverte);

    const beyaz = new THREE.MeshPhysicalMaterial({ color: 0xf8f6f0, roughness: 0.25, clearcoat: 0.8 });
    const cam = new THREE.MeshStandardMaterial({ color: 0x0b1620, roughness: 0.05, metalness: 0.95 });
    const kabin = new THREE.Mesh(ustYapiGeo(1.75, 3.5, -2.2, 1.3, 0.12), beyaz);
    kabin.position.y = guverteY;
    govde.add(kabin);
    const camBand = new THREE.Mesh(ustYapiGeo(1.78, 3.2, -2.0, 0.55, 0.0), cam);
    camBand.position.y = guverteY + 0.55;
    govde.add(camBand);
    const ust = new THREE.Mesh(ustYapiGeo(1.3, 2.4, -0.6, 0.9, 0.1), beyaz);
    ust.position.y = guverteY + 1.42;
    govde.add(ust);
    const radar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.4, 6), new THREE.MeshStandardMaterial({ color: 0xdddddd, metalness: 0.7, roughness: 0.3 }));
    radar.position.set(0, guverteY + 2.95, 1.0);
    govde.add(radar);

    const pNokta = [], pYon = [];
    for (let z = 2.6; z >= -1.4; z -= 0.9) {
        [-1, 1].forEach(t => { pNokta.push(new THREE.Vector3(t * 1.8, guverteY + 0.82, z)); pYon.push(Math.PI / 2); });
    }
    govde.add(pencereSirasi(pNokta, 0.6, 0.3, hdrRenk(0xbfe3ff, 1.6), pYon));
    const fenerGeo = new THREE.SphereGeometry(0.12, 8, 6);
    [[-2.1, guverteY + 0.3, -3, 0xff2a1a], [2.1, guverteY + 0.3, -3, 0x22ff66], [0, guverteY + 3.7, 1.0, 0xfff4dd]].forEach(([x, y, z, r]) => {
        const f = new THREE.Mesh(fenerGeo, new THREE.MeshBasicMaterial({ color: hdrRenk(r, 6) }));
        f.position.set(x, y, z);
        govde.add(f);
    });

    golgeAc(govde);
    kok.userData.govde = govde;
    kok.userData.carpisma = { yariEn: EN / 2, yariBoy: BOY / 2 };
    kok.userData.tip = 'yat';
    return kok;
}

// ---------------------------------------------------------------------------
// FENERLİ BALIKÇI TAKASI
// ---------------------------------------------------------------------------
export function takaOlustur() {
    const kok = new THREE.Group();
    const govde = new THREE.Group();
    kok.add(govde);
    const BOY = 11, EN = 3.6, YUK = 1.9, BATMA = 0.75;
    const g = govdeSekli(BOY, EN, { pruvaOrani: 0.36, kicYuvarlak: 0.3 });
    const renkler = [0x2f6aa0, 0x2e7d5b, 0xb33a2c][Math.floor(Math.random() * 3)];
    const gMesh = new THREE.Mesh(
        govdeGeometrisi(g.sekil, YUK, [
            { ust: 0.7, renk: 0x5a1a12 },
            { ust: 1.55, renk: 0x8a5a33 },
            { ust: 1.9, renk: renkler }
        ], { tabanDaralma: 0.55 }),
        new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 })
    );
    gMesh.position.y = -BATMA;
    govde.add(gMesh);
    // Kıvrık baş bodoslaması (taka karakteristiği)
    const bodoslama = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.4, 0.9), new THREE.MeshStandardMaterial({ color: 0x6b4426, roughness: 0.8 }));
    bodoslama.position.set(0, YUK - BATMA + 0.25, -5.45);
    bodoslama.rotation.x = 0.4;
    govde.add(bodoslama);
    const guverteY = YUK - BATMA;
    const guverte = new THREE.Mesh(guverteGeo(g.sekil, 0.93), new THREE.MeshStandardMaterial({ map: tahtaDokusu(), roughness: 0.85 }));
    guverte.position.y = guverteY;
    govde.add(guverte);
    const kabin = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.5, 2.2), new THREE.MeshStandardMaterial({ color: 0xf2ead8, roughness: 0.7 }));
    kabin.position.set(0, guverteY + 0.75, 1.6);
    govde.add(kabin);
    const cati = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.12, 2.5), new THREE.MeshStandardMaterial({ color: renkler, roughness: 0.7 }));
    cati.position.set(0, guverteY + 1.56, 1.6);
    govde.add(cati);
    const direk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 4.2, 6), new THREE.MeshStandardMaterial({ color: 0x5b3a20 }));
    direk.position.set(0, guverteY + 2.1, -1.6);
    govde.add(direk);
    // Lüks lambası (gırgır feneri) — sıcak, titreyen parıltı
    const fener = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshBasicMaterial({ color: hdrRenk(0xffc35a, 9) }));
    fener.position.set(0, guverteY + 3.4, -1.6);
    govde.add(fener);
    const isik = new THREE.PointLight(0xffa548, 5, 14, 2);
    isik.position.copy(fener.position);
    govde.add(isik);
    kok.userData.fener = isik;

    const pNokta = [new THREE.Vector3(-1.01, guverteY + 0.95, 1.6), new THREE.Vector3(1.01, guverteY + 0.95, 1.6)];
    govde.add(pencereSirasi(pNokta, 0.8, 0.5, hdrRenk(0xffc46e, 2.2), [Math.PI / 2, Math.PI / 2]));

    golgeAc(govde);
    kok.userData.govde = govde;
    kok.userData.carpisma = { yariEn: EN / 2, yariBoy: BOY / 2 };
    kok.userData.tip = 'taka';
    return kok;
}

// ---------------------------------------------------------------------------
// ALTIN BOĞAZ JETONU
// ---------------------------------------------------------------------------
export function jetonOlustur(sahne = null) {
    let kaynak = sahne && sahne.userData._jetonKaynak;
    if (!kaynak) {
        const doku = jetonDokusu();
        kaynak = {
            geo: new THREE.CylinderGeometry(1.3, 1.3, 0.22, 36),
            yuz: new THREE.MeshStandardMaterial({
                map: doku, metalness: 0.9, roughness: 0.25,
                emissive: new THREE.Color(1.0, 0.7, 0.25), emissiveMap: doku, emissiveIntensity: 0.9
            }),
            kenar: new THREE.MeshStandardMaterial({
                color: 0xe0a63a, metalness: 1, roughness: 0.2,
                emissive: new THREE.Color(0.9, 0.55, 0.15), emissiveIntensity: 0.8
            })
        };
        if (sahne) sahne.userData._jetonKaynak = kaynak;
    }
    const kok = new THREE.Group();
    const para = new THREE.Mesh(kaynak.geo, [kaynak.kenar, kaynak.yuz, kaynak.yuz]);
    para.rotation.x = Math.PI / 2;
    para.castShadow = true;
    const donen = new THREE.Group();
    donen.add(para);
    kok.add(donen);
    kok.userData.donen = donen;
    return kok;
}

// ---------------------------------------------------------------------------
// MARTILAR
// ---------------------------------------------------------------------------
export function martiOlustur() {
    const kok = new THREE.Group();
    const mal = new THREE.MeshStandardMaterial({ color: 0xf2efe9, roughness: 0.8, side: THREE.DoubleSide });
    const ucMal = new THREE.MeshStandardMaterial({ color: 0x2a2a2e, roughness: 0.8, side: THREE.DoubleSide });
    const govde = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.7, 3, 6), mal);
    govde.rotation.x = Math.PI / 2;
    kok.add(govde);
    const kanatSekli = new THREE.Shape();
    kanatSekli.moveTo(0, 0.22); kanatSekli.lineTo(1.25, 0.05); kanatSekli.lineTo(1.5, -0.22); kanatSekli.lineTo(0, -0.2); kanatSekli.closePath();
    const kanatGeo = new THREE.ShapeGeometry(kanatSekli);
    kanatGeo.rotateX(-Math.PI / 2);
    const ucGeo = new THREE.PlaneGeometry(0.42, 0.3);
    ucGeo.rotateX(-Math.PI / 2);
    ucGeo.translate(1.45, 0, 0.12);
    const kanatlar = [-1, 1].map(t => {
        const pivot = new THREE.Group();
        const k = new THREE.Mesh(kanatGeo, mal);
        const u = new THREE.Mesh(ucGeo, ucMal);
        pivot.add(k, u);
        pivot.scale.x = t;
        kok.add(pivot);
        return pivot;
    });
    kok.userData.kanatlar = kanatlar;
    kok.scale.setScalar(1.1);
    return kok;
}
