/**
 * Kapadokya 3D — Sıcak Hava Balonları, Brülör Alevi, Altın Şafak Halkaları ve Güvercinler
 * - Oyuncu balonu: Kabartmalı dilimli (gore) kumaş kubbe, hasır örgü sepet, kum torbaları,
 *   çelik halatlar, Pilot Nevzat Usta & yolcu silüeti, dalgalanan Türk bayrağı,
 *   HDR parlayan brülör alevi + kubbe içi sıcak aydınlanma (subsurface glow) + dinamik PointLight
 * - Arka planda süzülen rengarenk Kapadokya sıcak hava balonları (ara sıra brülör yakarlar)
 * - Altın Şafak Halkaları (içinde dönen güneş madalyonuyla içinden/yakınından geçilerek toplanan puan halkaları)
 * - Rüzgâr akımı halkaları / şeritleri ve vadi güvercinleri
 */
import * as THREE from 'three';
import { hdrRenk } from './Ortam.js';

function tuval(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return [c, c.getContext('2d')];
}

function renkDokusu(canvas, tekrarX = 1, tekrarY = 1) {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    if (tekrarX !== 1 || tekrarY !== 1) {
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(tekrarX, tekrarY);
    }
    return t;
}

/** Hasır sepet örgü dokusu */
function hasirSepetDokusu() {
    const [c, g] = tuval(128, 128);
    g.fillStyle = '#8b5a2e';
    g.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 8) {
        for (let x = 0; x < 128; x += 16) {
            const kay = (y / 8) % 2 === 0 ? 0 : 8;
            const ton = 0.85 + ((x * 7 + y * 13) % 19) * 0.015;
            g.fillStyle = `rgb(${(152 * ton) | 0}, ${(98 * ton) | 0}, ${(50 * ton) | 0})`;
            g.fillRect((x + kay) % 128, y, 14, 6);
            g.fillStyle = 'rgba(42, 22, 8, 0.55)';
            g.fillRect((x + kay) % 128, y + 6, 14, 2);
        }
    }
    return renkDokusu(c, 2, 1.5);
}

/** Anadolu kilim motifli balon kubbe kumaş dokusu */
function balonKumasDokusu(palet) {
    const [c, g] = tuval(512, 256);
    const dilimSayisi = 16;
    const dilimW = 512 / dilimSayisi;

    for (let i = 0; i < dilimSayisi; i++) {
        g.fillStyle = palet.dilimler[i % palet.dilimler.length];
        g.fillRect(i * dilimW, 0, dilimW + 0.5, 256);
        // Dilim dikiş gölgesi
        g.fillStyle = 'rgba(20, 12, 10, 0.22)';
        g.fillRect(i * dilimW, 0, 2, 256);
        g.fillStyle = 'rgba(255, 246, 228, 0.16)';
        g.fillRect(i * dilimW + 2, 0, 1.5, 256);
    }

    // Yatay dekoratif Anadolu kuşağı (ekvator çevresi)
    g.fillStyle = palet.kusak;
    g.fillRect(0, 96, 512, 46);

    // Altın ince şeritler
    g.fillStyle = palet.altin || '#e9be62';
    g.fillRect(0, 92, 512, 4);
    g.fillRect(0, 142, 512, 4);

    // Kuşak üzerinde geleneksel Anadolu koçboynuzu / eşkenar dörtgen kilim motifleri
    for (let x = 16; x < 512; x += 32) {
        g.fillStyle = '#fff5dc';
        g.beginPath();
        g.moveTo(x, 105);
        g.lineTo(x + 10, 119);
        g.lineTo(x, 133);
        g.lineTo(x - 10, 119);
        g.closePath();
        g.fill();

        g.fillStyle = palet.icMotif || '#1b4f66';
        g.beginPath();
        g.moveTo(x, 111);
        g.lineTo(x + 5, 119);
        g.lineTo(x, 127);
        g.lineTo(x - 5, 119);
        g.closePath();
        g.fill();
    }

    // Etek ve tepe kuşağı
    g.fillStyle = palet.etek || '#7a221c';
    g.fillRect(0, 222, 512, 34);
    g.fillStyle = palet.altin || '#e9be62';
    g.fillRect(0, 219, 512, 3);

    return renkDokusu(c, 1, 1);
}

/** Kırmızı-Beyaz Ay Yıldız temalı özel balon kubbe kumaş dokusu */
function ayYildizBalonDokusu() {
    const [c, g] = tuval(1024, 512);
    const dilimSayisi = 16;
    const dilimW = 1024 / dilimSayisi;

    // Al kırmızı dilimler ve ince beyaz dikiş fitilleri
    for (let i = 0; i < dilimSayisi; i++) {
        g.fillStyle = i % 2 === 0 ? '#E30A17' : '#CC0915';
        g.fillRect(i * dilimW, 0, dilimW + 0.6, 512);
        g.fillStyle = 'rgba(255, 255, 255, 0.34)';
        g.fillRect(i * dilimW, 0, 2.5, 512);
        g.fillStyle = 'rgba(40, 4, 8, 0.22)';
        g.fillRect(i * dilimW + 2.5, 0, 2, 512);
    }

    // Üst kubbe ve alt etek sedef beyazı şeritleri
    g.fillStyle = '#FFFDF9';
    g.fillRect(0, 0, 1024, 58);
    g.fillRect(0, 434, 1024, 78);

    // Zarif altın sınır çizgileri
    g.fillStyle = '#F3C862';
    g.fillRect(0, 58, 1024, 6);
    g.fillRect(0, 428, 1024, 6);

    // Ekvator çevresine 4 yönden net görünen Ay-Yıldız arması (arka kamera ve yan açılar için)
    [128, 384, 640, 896].forEach(merkezX => {
        const merkezY = 232;
        const kizilTon = '#E30A17';
        // Yumuşak kırmızı zemin madalyonu (dikiş çizgilerini temizler, Ay-Yıldızı keskinleştirir)
        g.fillStyle = kizilTon;
        g.beginPath();
        g.arc(merkezX, merkezY, 86, 0, Math.PI * 2);
        g.fill();

        // Hilal (dış beyaz daire + iç kırmızı daire)
        g.fillStyle = '#FFFFFF';
        g.beginPath();
        g.arc(merkezX - 16, merkezY, 52, 0, Math.PI * 2);
        g.fill();

        g.fillStyle = kizilTon;
        g.beginPath();
        g.arc(merkezX - 3, merkezY, 41.5, 0, Math.PI * 2);
        g.fill();

        // Beş köşeli yıldız
        g.fillStyle = '#FFFFFF';
        g.beginPath();
        const yildizX = merkezX + 44;
        const yildizY = merkezY;
        for (let k = 0; k < 10; k++) {
            const r = k % 2 === 0 ? 25 : 9.8;
            const aci = -Math.PI / 2 - 0.31 + (k * Math.PI) / 5;
            const px = yildizX + Math.cos(aci) * r;
            const py = yildizY + Math.sin(aci) * r;
            if (k === 0) g.moveTo(px, py);
            else g.lineTo(px, py);
        }
        g.closePath();
        g.fill();
    });

    return renkDokusu(c, 1, 1);
}

/** Altın & Mor Sinematik İmparatorluk balon kubbe kumaş dokusu */
function altinMorBalonDokusu() {
    const [c, g] = tuval(1024, 512);
    const dilimSayisi = 16;
    const dilimW = 1024 / dilimSayisi;

    for (let i = 0; i < dilimSayisi; i++) {
        if (i % 2 === 0) {
            const morGrad = g.createLinearGradient(i * dilimW, 0, (i + 1) * dilimW, 0);
            morGrad.addColorStop(0, '#2B0B42');
            morGrad.addColorStop(0.5, '#581C87');
            morGrad.addColorStop(1, '#320E4E');
            g.fillStyle = morGrad;
        } else {
            const altinGrad = g.createLinearGradient(i * dilimW, 0, (i + 1) * dilimW, 0);
            altinGrad.addColorStop(0, '#B8831E');
            altinGrad.addColorStop(0.5, '#FEF08A');
            altinGrad.addColorStop(1, '#CA8A04');
            g.fillStyle = altinGrad;
        }
        g.fillRect(i * dilimW, 0, dilimW + 0.6, 512);
        g.fillStyle = 'rgba(255, 238, 168, 0.35)';
        g.fillRect(i * dilimW, 0, 2, 512);
    }

    // Ekvatorda kadife koyu mor & altın varak Selçuklu yıldız kuşağı
    g.fillStyle = '#1E0830';
    g.fillRect(0, 184, 1024, 96);
    g.fillStyle = '#FDE047';
    g.fillRect(0, 177, 1024, 7);
    g.fillRect(0, 280, 1024, 7);

    for (let x = 32; x < 1024; x += 64) {
        // 8 köşeli altın yıldız motifi
        g.save();
        g.translate(x, 232);
        g.fillStyle = '#FDE047';
        for (let r = 0; r < 2; r++) {
            g.save();
            g.rotate((r * Math.PI) / 4);
            g.fillRect(-16, -16, 32, 32);
            g.restore();
        }
        g.fillStyle = '#581C87';
        g.beginPath();
        g.arc(0, 0, 9, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#FEF9C3';
        g.beginPath();
        g.arc(0, 0, 4, 0, Math.PI * 2);
        g.fill();
        g.restore();
    }

    // Tepe ve etek altın bordürü
    g.fillStyle = '#240A38';
    g.fillRect(0, 444, 1024, 68);
    g.fillStyle = '#FACC15';
    g.fillRect(0, 438, 1024, 6);

    return renkDokusu(c, 1, 1);
}

/** Kubbe altından yukarı sönen iç alev aydınlanma (emissiveMap) dokusu */
function kubbeIcIsikDokusu() {
    const [c, g] = tuval(64, 256);
    // Three.js LatheGeometry'de UV.y 0 (alt boğaz) -> 1 (tepe) veya tersi profil sırasına göredir.
    // Profilimiz alttan (y=0) tepeye (y=13.5) tanımlandığı için v=0 alt ağız, v=1 kubbe tepesidir.
    const grad = g.createLinearGradient(0, 256, 0, 0); // canvas y=256 (v=0 alt boğaz) -> y=0 (v=1 tepe)
    grad.addColorStop(0.0, 'rgba(255, 220, 130, 1.0)');
    grad.addColorStop(0.28, 'rgba(255, 155, 65, 0.82)');
    grad.addColorStop(0.62, 'rgba(255, 110, 40, 0.35)');
    grad.addColorStop(1.0, 'rgba(180, 60, 20, 0.08)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 256);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
}

function turkBayragiDokusu() {
    const [c, g] = tuval(240, 160);
    g.fillStyle = '#E30A17';
    g.fillRect(0, 0, 240, 160);
    g.fillStyle = '#ffffff';
    g.beginPath(); g.arc(90, 80, 40, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#E30A17';
    g.beginPath(); g.arc(100, 80, 32, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath();
    for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? 20 : 8;
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const x = 142 + Math.cos(a) * r;
        const y = 80 + Math.sin(a) * r;
        if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.closePath();
    g.fill();
    return renkDokusu(c);
}

/**
 * Gerçekçi dilimli (gore) damla balon kubbe geometrisi.
 * Alt boğaz y = 0'da başlar, tepe y = 13.4'te biter; en geniş yarıçap ~5.25m.
 */
function balonKubbeGeometrisi(radyalDilim = 32, dikeyDilim = 26, kabariklik = 0.055) {
    const profil = [
        [1.35, 0.0],
        [1.75, 0.9],
        [2.55, 2.2],
        [3.65, 3.8],
        [4.62, 5.6],
        [5.18, 7.5],
        [5.28, 9.2],
        [4.85, 10.8],
        [3.85, 12.1],
        [2.30, 13.0],
        [0.85, 13.42],
        [0.0,  13.52]
    ].map(([r, y]) => new THREE.Vector2(r, y));

    const egri = new THREE.SplineCurve(profil);
    const noktalar = egri.getPoints(dikeyDilim);
    const geo = new THREE.LatheGeometry(noktalar, radyalDilim);

    // Her kumaş dilimine (16 dilim) hafif dışbükey şişkinlik vererek gerçek balon boğumlarını oluştur
    const pos = geo.attributes.position;
    const dilimAdet = 16;
    for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const z = pos.getZ(i);
        const r = Math.hypot(x, z);
        if (r > 0.25) {
            const aci = Math.atan2(z, x);
            const siskinlik = 1 + kabariklik * Math.abs(Math.sin(aci * (dilimAdet / 2)));
            pos.setX(i, x * siskinlik);
            pos.setZ(i, z * siskinlik);
        }
        // Hafif dikey yumuşatma
        pos.setY(i, y);
    }
    geo.computeVertexNormals();
    return geo;
}

const OYUNCU_PALETI = {
    dilimler: ['#1f6e8c', '#f6efe0', '#c83e31', '#f6efe0'],
    kusak: '#9e2a22',
    altin: '#ebc067',
    icMotif: '#195670',
    etek: '#184b61'
};

export const ARKAPLAN_BALON_PALETLERI = [
    { dilimler: ['#c93b2b', '#f7be52', '#e86a2c', '#fff2d6'], kusak: '#7d1e17', etek: '#7d1e17' },
    { dilimler: ['#257a8e', '#f5e9d0', '#38a3a5', '#e9c46a'], kusak: '#194d5c', etek: '#194d5c' },
    { dilimler: ['#8e3b63', '#f4a261', '#e76f51', '#faf0dc'], kusak: '#59203c', etek: '#59203c' },
    { dilimler: ['#d97724', '#fff1d0', '#b5382a', '#f2b84b'], kusak: '#6e231a', etek: '#6e231a' },
    { dilimler: ['#2b5876', '#4e4376', '#f2c166', '#faf0e4'], kusak: '#1f3b52', etek: '#1f3b52' },
    { dilimler: ['#2e7d5b', '#f4e8c1', '#e09f3e', '#fff7e6'], kusak: '#1d4f3a', etek: '#1d4f3a' }
];

// ---------------------------------------------------------------------------
// OYUNCU SICAK HAVA BALONU ("GÖREME 1968" + MAĞAZA KOSTÜM VARYASYONLARI)
// ('balon_klasik' | 'balon_ayyildiz' | 'balon_altin_mor')
// ---------------------------------------------------------------------------
export function oyuncuBalonuOlustur(kostumId = 'balon_klasik') {
    const kok = new THREE.Group();
    kok.name = 'oyuncuBalonu';

    const ayYildizMi = kostumId === 'balon_ayyildiz';
    const altinMorMu = kostumId === 'balon_altin_mor';

    // Salınım grubu (rüzgâr ve manevra eğimi bu grupta uygulanır; pivot kubbe ortasına yakındır)
    const govde = new THREE.Group();
    kok.add(govde);

    // Merkez referansı: y = 0 sepet tabanı değil, sepet ile kubbe arası denge noktası olsun:
    // Sepet tabanı y = -4.2, brülör y = -1.1, kubbe boğazı y = 0.0, kubbe tepesi y = +13.5
    const kubbeGeo = balonKubbeGeometrisi(36, 28, 0.055);
    const kumasDoku = ayYildizMi
        ? ayYildizBalonDokusu()
        : (altinMorMu ? altinMorBalonDokusu() : balonKumasDokusu(OYUNCU_PALETI));
    const icIsikDoku = kubbeIcIsikDokusu();

    const kubbeEmissiveRenk = altinMorMu
        ? new THREE.Color(1.0, 0.62, 0.22)
        : (ayYildizMi ? new THREE.Color(1.0, 0.42, 0.18) : new THREE.Color(1.0, 0.48, 0.14));

    const kubbeMal = new THREE.MeshStandardMaterial({
        map: kumasDoku,
        roughness: altinMorMu ? 0.38 : (ayYildizMi ? 0.54 : 0.62),
        metalness: altinMorMu ? 0.28 : (ayYildizMi ? 0.06 : 0.04),
        side: THREE.DoubleSide,
        emissive: kubbeEmissiveRenk,
        emissiveMap: icIsikDoku,
        emissiveIntensity: 0.22 // brülör yanınca 2.4'e çıkar!
    });
    const kubbe = new THREE.Mesh(kubbeGeo, kubbeMal);
    kubbe.castShadow = true;
    kubbe.receiveShadow = true;
    govde.add(kubbe);

    // Kubbe içi sıcak astar (alt açıdan kameraya bakan parlak iç yüzey)
    const icKubbeRenk = altinMorMu ? hdrRenk(0xffbe42, 0.55) : hdrRenk(0xff9438, 0.45);
    const icKubbeMal = new THREE.MeshBasicMaterial({
        color: icKubbeRenk,
        side: THREE.BackSide,
        transparent: true,
        opacity: 0.35
    });
    const icKubbe = new THREE.Mesh( balonKubbeGeometrisi(20, 14, 0.02), icKubbeMal );
    icKubbe.scale.setScalar(0.97);
    govde.add(icKubbe);

    // Alt boğaz çemberi (metal/deri etek halkası)
    const bogazHalkaRenk = altinMorMu ? 0xeab308 : (ayYildizMi ? 0xf5f0e6 : 0x3b2618);
    const bogazHalka = new THREE.Mesh(
        new THREE.TorusGeometry(1.36, 0.07, 8, 28),
        new THREE.MeshStandardMaterial({
            color: bogazHalkaRenk,
            roughness: altinMorMu ? 0.25 : 0.55,
            metalness: altinMorMu ? 0.85 : 0.4
        })
    );
    bogazHalka.rotation.x = Math.PI / 2;
    govde.add(bogazHalka);

    // Çelik taşıyıcı halatlar ve brülör çerçevesi
    const metalMal = altinMorMu
        ? new THREE.MeshStandardMaterial({ color: 0xf6d365, roughness: 0.22, metalness: 0.90 })
        : new THREE.MeshStandardMaterial({ color: 0xc8c0b0, roughness: 0.35, metalness: 0.78 });
    const pirincMal = new THREE.MeshStandardMaterial({
        color: altinMorMu ? 0xfde047 : 0xd9a441,
        roughness: 0.26,
        metalness: 0.88
    });
    const deriMal = altinMorMu
        ? new THREE.MeshStandardMaterial({ color: 0x3b1254, roughness: 0.65 })
        : (ayYildizMi
            ? new THREE.MeshStandardMaterial({ color: 0x7f1119, roughness: 0.68 })
            : new THREE.MeshStandardMaterial({ color: 0x4a2916, roughness: 0.75 }));

    const koseNoktalari = [
        [-0.82, -0.72], [0.82, -0.72], [0.82, 0.72], [-0.82, 0.72]
    ];
    koseNoktalari.forEach(([kx, kz]) => {
        // Sepetten brülör çerçevesine deri kaplı dikmeler
        const dikme = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 1.85, 6), deriMal);
        dikme.position.set(kx, -1.95, kz);
        govde.add(dikme);

        // Brülör çerçevesinden kubbe boğazına uzanan çelik halatlar
        const ustX = kx * 1.48;
        const ustZ = kz * 1.48;
        const bas = new THREE.Vector3(kx, -1.05, kz);
        const bit = new THREE.Vector3(ustX, 0.08, ustZ);
        const boy = bas.distanceTo(bit);
        const halat = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, boy, 5), metalMal);
        halat.position.copy(bas).add(bit).multiplyScalar(0.5);
        halat.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), bit.clone().sub(bas).normalize());
        govde.add(halat);
    });

    // İkili pirinç brülör (burner) kazanı
    const brulorGrup = new THREE.Group();
    brulorGrup.position.set(0, -1.05, 0);
    const cerceve = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.10, 1.52), metalMal);
    brulorGrup.add(cerceve);
    [-0.32, 0.32].forEach(bx => {
        const kazan = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.38, 14), pirincMal);
        kazan.position.set(bx, 0.22, 0);
        brulorGrup.add(kazan);
        const helezon = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.03, 6, 14), metalMal);
        helezon.rotation.x = Math.PI / 2;
        helezon.position.set(bx, 0.40, 0);
        brulorGrup.add(helezon);
    });
    govde.add(brulorGrup);

    // --- BRÜLÖR ALEVİ (Dış turuncu-altın koni + iç beyaz-mavi çekirdek + dinamik ışık)
    const alevGrup = new THREE.Group();
    alevGrup.position.set(0, -0.62, 0);

    const disAlevGeo = new THREE.ConeGeometry(0.62, 2.35, 16, 1, true);
    disAlevGeo.translate(0, 1.15, 0);
    const disAlevMal = new THREE.MeshBasicMaterial({
        color: hdrRenk(0xff7b1c, 4.5),
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false
    });
    const disAlev = new THREE.Mesh(disAlevGeo, disAlevMal);

    const icAlevGeo = new THREE.ConeGeometry(0.34, 1.55, 12);
    icAlevGeo.translate(0, 0.75, 0);
    const icAlevMal = new THREE.MeshBasicMaterial({
        color: hdrRenk(0xfff3b8, 7.0),
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });
    const icAlev = new THREE.Mesh(icAlevGeo, icAlevMal);

    // Pilot ateşi (sürekli hafif yanan küçük mavi-kehribar kıvılcım)
    const pilotAtes = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 8, 6),
        new THREE.MeshBasicMaterial({ color: hdrRenk(0xffae42, 3.2) })
    );
    pilotAtes.position.y = 0.08;

    alevGrup.add(disAlev, icAlev, pilotAtes);
    govde.add(alevGrup);

    // Brülör ışığı (alev basıldığında kubbe içini, sepeti ve yakın kayaları sıcak aydınlatır)
    const brulorIsik = new THREE.PointLight(0xff8c2a, 1.4, 34, 1.7);
    brulorIsik.position.set(0, 0.35, 0);
    govde.add(brulorIsik);

    // --- HASIR ÖRGÜ SEPET, DERİ KÜPEŞTE VE KUM TORBALARI
    const sepetGrup = new THREE.Group();
    sepetGrup.position.set(0, -3.45, 0);

    const sepetMal = altinMorMu
        ? new THREE.MeshStandardMaterial({ map: hasirSepetDokusu(), color: 0xf4cf76, roughness: 0.65, metalness: 0.18 })
        : (ayYildizMi
            ? new THREE.MeshStandardMaterial({ map: hasirSepetDokusu(), color: 0xe6c8b0, roughness: 0.82 })
            : new THREE.MeshStandardMaterial({ map: hasirSepetDokusu(), roughness: 0.85 }));
    const sepetGovde = new THREE.Mesh(new THREE.BoxGeometry(1.86, 1.32, 1.64), sepetMal);
    sepetGovde.position.y = 0;
    sepetGovde.castShadow = true;
    sepetGovde.receiveShadow = true;
    sepetGrup.add(sepetGovde);

    // Deri üst küpeşte yastığı
    const kupeste = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.18, 1.76), deriMal);
    kupeste.position.y = 0.68;
    sepetGrup.add(kupeste);

    // Alt ahşap kızaklar
    [-0.65, 0.65].forEach(kx => {
        const kizak = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 1.72), deriMal);
        kizak.position.set(kx, -0.70, 0);
        sepetGrup.add(kizak);
    });

    // Yanlarda asılı geleneksel kum torbaları
    const torbaMal = altinMorMu
        ? new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.4, metalness: 0.65 })
        : (ayYildizMi
            ? new THREE.MeshStandardMaterial({ color: 0xf8f5ee, roughness: 0.75 })
            : new THREE.MeshStandardMaterial({ color: 0xc29b68, roughness: 0.9 }));
    [
        [-1.02, 0.18, -0.45], [-1.02, 0.18, 0.45],
        [1.02, 0.18, -0.45],  [1.02, 0.18, 0.45]
    ].forEach(([tx, ty, tz]) => {
        const torba = new THREE.Mesh(new THREE.SphereGeometry(0.19, 8, 7), torbaMal);
        torba.scale.set(0.85, 1.28, 0.85);
        torba.position.set(tx, ty, tz);
        torba.castShadow = true;
        sepetGrup.add(torba);
    });

    // Sepet içindeki Pilot Nevzat Usta (kasketli) ve Genç Gezgin silüetleri
    const paltoMal = new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.8 });
    const gezginMal = new THREE.MeshStandardMaterial({ color: 0x7c2d23, roughness: 0.75 });
    const tenMal = new THREE.MeshStandardMaterial({ color: 0xdcb08a, roughness: 0.7 });

    // Pilot Nevzat Usta (solda)
    const pilotGovde = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.45, 4, 8), paltoMal);
    pilotGovde.position.set(-0.36, 0.65, -0.15);
    const pilotBas = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), tenMal);
    pilotBas.position.set(-0.36, 1.12, -0.15);
    const kasket = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.19, 0.10, 10), deriMal);
    kasket.position.set(-0.36, 1.24, -0.16);
    sepetGrup.add(pilotGovde, pilotBas, kasket);

    // Gezgin (sağda)
    const gezginGovde = new THREE.Mesh(new THREE.CapsuleGeometry(0.20, 0.42, 4, 8), gezginMal);
    gezginGovde.position.set(0.38, 0.62, 0.12);
    const gezginBas = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), tenMal);
    gezginBas.position.set(0.38, 1.06, 0.12);
    sepetGrup.add(gezginGovde, gezginBas);

    // Sepet arkasında dalgalanan Türk Bayrağı
    const bayrakDirek = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 1.5, 6), metalMal);
    bayrakDirek.position.set(0.88, 0.95, 0.76);
    bayrakDirek.rotation.x = 0.22;
    sepetGrup.add(bayrakDirek);

    const bayrakGeo = new THREE.PlaneGeometry(1.05, 0.70, 10, 4);
    bayrakGeo.translate(0.525, 0, 0);
    const bayrak = new THREE.Mesh(
        bayrakGeo,
        new THREE.MeshStandardMaterial({ map: turkBayragiDokusu(), side: THREE.DoubleSide, roughness: 0.78 })
    );
    bayrak.position.set(0.88, 1.42, 0.84);
    bayrak.rotation.y = -Math.PI / 2;
    sepetGrup.add(bayrak);

    govde.add(sepetGrup);

    kok.userData = {
        govde,
        kubbe,
        kubbeMal,
        icKubbeMal,
        disAlev,
        icAlev,
        disAlevMal,
        icAlevMal,
        brulorIsik,
        brulorDunya: new THREE.Vector3(0, -0.5, 0),
        bayrak,
        bayrakTaban: Float32Array.from(bayrakGeo.attributes.position.array),
        atesGucu: 0,
        // Çarpışma zarfı: sepet tabanı y=-4.2, kubbe en geniş y=+8.2 (r=5.2), tepe y=+13.5
        sepetAltY: -4.2,
        kubbeMerkezY: 7.8,
        kubbeYaricap: 5.1,
        kubbeUstY: 13.4
    };

    return kok;
}

/**
 * Oyuncu balonunun brülör alevi, iç kubbe parlaması ve bayrak dalgalanmasını günceller.
 */
export function oyuncuBalonuGuncelle(balon, dt, zaman, atesYaniyor, hizOrani = 1) {
    const u = balon.userData;
    const hedefGuc = atesYaniyor ? 1.0 : 0.0;
    u.atesGucu = THREE.MathUtils.lerp(u.atesGucu, hedefGuc, 1 - Math.exp(-dt * (atesYaniyor ? 16 : 7.5)));

    const titreme = 0.86 + Math.sin(zaman * 34) * 0.10 + Math.cos(zaman * 53) * 0.08;
    const g = u.atesGucu * titreme;

    // Alev konileri ölçek ve parlaklık
    u.disAlevMal.opacity = Math.min(0.95, g * 0.92);
    u.icAlevMal.opacity = Math.min(1.0, g * 1.05);
    u.disAlev.scale.set(0.75 + g * 0.45, 0.35 + g * 0.95, 0.75 + g * 0.45);
    u.icAlev.scale.set(0.70 + g * 0.40, 0.30 + g * 0.90, 0.70 + g * 0.40);

    // Kubbe kumaşının içten sıcak turuncu-altın aydınlanması
    u.kubbeMal.emissiveIntensity = 0.20 + g * 2.35;
    u.icKubbeMal.opacity = 0.28 + g * 0.62;

    // Dinamik brülör ışığı (PointLight)
    u.brulorIsik.intensity = 1.2 + g * 26.0;
    u.brulorIsik.distance = 26 + g * 24;

    // Alev basıldığında kubbenin çok hafif nefes alır gibi genleşmesi
    const nefes = 1 + u.atesGucu * 0.018;
    u.kubbe.scale.set(nefes, 1 + u.atesGucu * 0.01, nefes);

    // Bayrak dalgalanması
    if (u.bayrak) {
        const p = u.bayrak.geometry.attributes.position;
        const taban = u.bayrakTaban;
        for (let i = 0; i < p.count; i++) {
            const x = taban[i * 3];
            const y = taban[i * 3 + 1];
            p.setZ(i, Math.sin(x * 4.5 - zaman * (8.5 + hizOrani * 3) + y * 1.2) * 0.11 * (x / 1.05));
        }
        p.needsUpdate = true;
        u.bayrak.geometry.computeVertexNormals();
    }
}

// ---------------------------------------------------------------------------
// ARKA PLANDA SÜZÜLEN RENGARENK KAPADOKYA BALONLARI
// ---------------------------------------------------------------------------
let _ortakUzakKubbeGeo = null;
let _ortakUzakIcIsik = null;

export function arkaplanBalonuOlustur(paletIndeks = 0) {
    if (!_ortakUzakKubbeGeo) _ortakUzakKubbeGeo = balonKubbeGeometrisi(20, 16, 0.045);
    if (!_ortakUzakIcIsik) _ortakUzakIcIsik = kubbeIcIsikDokusu();

    const palet = ARKAPLAN_BALON_PALETLERI[paletIndeks % ARKAPLAN_BALON_PALETLERI.length];
    const kok = new THREE.Group();

    const kubbeMal = new THREE.MeshStandardMaterial({
        map: balonKumasDokusu(palet),
        roughness: 0.68,
        metalness: 0.03,
        emissive: new THREE.Color(1.0, 0.50, 0.16),
        emissiveMap: _ortakUzakIcIsik,
        emissiveIntensity: 0.22
    });
    const kubbe = new THREE.Mesh(_ortakUzakKubbeGeo, kubbeMal);
    kok.add(kubbe);

    const sepet = new THREE.Mesh(
        new THREE.BoxGeometry(1.7, 1.25, 1.5),
        new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.9 })
    );
    sepet.position.y = -3.3;
    kok.add(sepet);

    // İnce halat silindiri
    const halat = new THREE.Mesh(
        new THREE.CylinderGeometry(1.1, 0.75, 2.7, 8, 1, true),
        new THREE.MeshBasicMaterial({ color: 0x3a281c, wireframe: true, transparent: true, opacity: 0.45 })
    );
    halat.position.y = -1.35;
    kok.add(halat);

    // Uzak balon brülör kıvılcım küresi (ara sıra parlar)
    const alev = new THREE.Mesh(
        new THREE.SphereGeometry(0.55, 8, 6),
        new THREE.MeshBasicMaterial({
            color: hdrRenk(0xffa43b, 5.5),
            transparent: true,
            opacity: 0.15,
            blending: THREE.AdditiveBlending
        })
    );
    alev.position.y = -0.35;
    kok.add(alev);

    kok.userData = { kubbeMal, alev };
    return kok;
}

// ---------------------------------------------------------------------------
// ALTIN ŞAFAK HALKALARI (Puan / Altın Halkası)
// ---------------------------------------------------------------------------
export function safakHalkasiOlustur(sahne = null, buyukBonus = false) {
    let kaynak = sahne && sahne.userData._halkaKaynak;
    if (!kaynak) {
        kaynak = {
            disHalkaGeo: new THREE.TorusGeometry(3.45, 0.24, 12, 36),
            icHalkaGeo: new THREE.TorusGeometry(2.75, 0.08, 8, 28),
            merkezGeo: new THREE.OctahedronGeometry(0.95, 0),
            boncukGeo: new THREE.SphereGeometry(0.22, 8, 6),
            altinMal: new THREE.MeshStandardMaterial({
                color: 0xf7c852,
                metalness: 0.92,
                roughness: 0.20,
                emissive: new THREE.Color(1.0, 0.62, 0.16),
                emissiveIntensity: 1.25
            }),
            parlakMal: new THREE.MeshBasicMaterial({
                color: hdrRenk(0xffe28a, 3.6)
            }),
            bonusMal: new THREE.MeshStandardMaterial({
                color: 0xff9a44,
                metalness: 0.9,
                roughness: 0.18,
                emissive: new THREE.Color(1.2, 0.42, 0.14),
                emissiveIntensity: 1.65
            })
        };
        if (sahne) sahne.userData._halkaKaynak = kaynak;
    }

    const kok = new THREE.Group();
    const halkaGrup = new THREE.Group();
    kok.add(halkaGrup);

    const anaMal = buyukBonus ? kaynak.bonusMal : kaynak.altinMal;
    const disHalka = new THREE.Mesh(kaynak.disHalkaGeo, anaMal);
    const icHalka = new THREE.Mesh(kaynak.icHalkaGeo, kaynak.parlakMal);
    halkaGrup.add(disHalka, icHalka);

    // Halka üzerinde 8 adet HDR parlayan güneş boncuğu (uzaktan net okunur)
    for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const b = new THREE.Mesh(kaynak.boncukGeo, kaynak.parlakMal);
        b.position.set(Math.cos(a) * 3.45, Math.sin(a) * 3.45, 0);
        halkaGrup.add(b);
    }

    // Merkezde dönen altın şafak kristali / güneş çekirdeği
    const merkez = new THREE.Mesh(kaynak.merkezGeo, kaynak.parlakMal);
    kok.add(merkez);

    if (buyukBonus) kok.scale.setScalar(1.16);

    kok.userData = { halkaGrup, merkez, buyukBonus };
    return kok;
}

// ---------------------------------------------------------------------------
// RÜZGÂR AKIMI TÜNELİ / TERMAL HALKASI (Görsel Rüzgâr Kuşağı)
// ---------------------------------------------------------------------------
export function ruzgarAkimiOlustur(yonX = 1, yonY = 0.5) {
    const kok = new THREE.Group();
    const renk = yonY > 0.15 ? hdrRenk(0xffb86b, 2.2) : hdrRenk(0x8be8ff, 2.1);

    // İnce yarı saydam rüzgâr şeritleri
    const seritMal = new THREE.MeshBasicMaterial({
        color: renk,
        transparent: true,
        opacity: 0.34,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false
    });

    const seritler = [];
    for (let i = 0; i < 3; i++) {
        const halka = new THREE.Mesh(
            new THREE.TorusGeometry(5.6 - i * 0.9, 0.09, 6, 28, Math.PI * 1.35),
            seritMal
        );
        halka.position.z = -i * 6.5;
        halka.rotation.z = i * 1.4;
        kok.add(halka);
        seritler.push(halka);
    }

    // Akım yönünü gösteren parlak ok / kanatçık
    const okGeo = new THREE.ConeGeometry(0.75, 2.1, 6);
    const ok = new THREE.Mesh(okGeo, seritMal);
    ok.rotation.z = Math.atan2(-yonX, yonY);
    kok.add(ok);

    kok.userData = { seritler, ok, yonX, yonY };
    return kok;
}

// ---------------------------------------------------------------------------
// VADİ GÜVERCİNLERİ (Göreme Güvercinliklerinden Havalanan Sürü)
// ---------------------------------------------------------------------------
export function guvercinOlustur() {
    const kok = new THREE.Group();
    const mal = new THREE.MeshStandardMaterial({ color: 0xd8d4dc, roughness: 0.75, side: THREE.DoubleSide });
    const ucMal = new THREE.MeshStandardMaterial({ color: 0x4a4656, roughness: 0.8, side: THREE.DoubleSide });

    const govde = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.52, 3, 6), mal);
    govde.rotation.x = Math.PI / 2;
    kok.add(govde);

    const kanatSekli = new THREE.Shape();
    kanatSekli.moveTo(0, 0.18);
    kanatSekli.lineTo(0.95, 0.04);
    kanatSekli.lineTo(1.15, -0.18);
    kanatSekli.lineTo(0, -0.16);
    kanatSekli.closePath();
    const kanatGeo = new THREE.ShapeGeometry(kanatSekli);
    kanatGeo.rotateX(-Math.PI / 2);

    const ucGeo = new THREE.PlaneGeometry(0.32, 0.22);
    ucGeo.rotateX(-Math.PI / 2);
    ucGeo.translate(1.08, 0, 0.08);

    const kanatlar = [-1, 1].map(t => {
        const pivot = new THREE.Group();
        pivot.add(new THREE.Mesh(kanatGeo, mal), new THREE.Mesh(ucGeo, ucMal));
        pivot.scale.x = t;
        kok.add(pivot);
        return pivot;
    });

    kok.userData.kanatlar = kanatlar;
    return kok;
}
