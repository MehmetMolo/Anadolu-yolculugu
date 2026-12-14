/**
 * İstanbul 3D — Ortak Model ve Doku Yardımcıları
 * Tekne gövdesi (prosedürel tekne kesiti), üst yapı ekstrüzyonu ve canvas dokuları.
 * Tüm tekneler pruvası -Z yönüne bakacak, su hattı y=0 olacak şekilde üretilir.
 */
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

export const yumusakAdim = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
};

/** Linear uzayda HDR renk (Bloom için 1'in üzerinde değerler verilebilir). */
export function hdrRenk(hex, carpan = 1) {
    return new THREE.Color(hex).multiplyScalar(carpan);
}

/**
 * Üstten görünüşte tekne gövde kesiti.
 * Şekil koordinatı: x = sancak(+)/iskele(-), y = -dünyaZ (pruva +y).
 */
export function govdeSekli(boy, en, { pruvaOrani = 0.32, kicYuvarlak = 0.12 } = {}) {
    const L = boy / 2;
    const B = en / 2;
    const noktalar = [
        [0, -L],
        [B * 0.70, -L + boy * 0.006],
        [B * 0.94, -L + boy * kicYuvarlak * 0.55],
        [B, -L + boy * kicYuvarlak * 1.35],
        [B, L - boy * pruvaOrani],
        [B * 0.86, L - boy * pruvaOrani * 0.56],
        [B * 0.52, L - boy * pruvaOrani * 0.22],
        [0, L]
    ];

    const sekil = new THREE.Shape();
    sekil.moveTo(0, -L);
    sekil.splineThru(noktalar.slice(1).map(([x, y]) => new THREE.Vector2(x, y)));
    sekil.splineThru(noktalar.slice(0, -1).reverse().map(([x, y]) => new THREE.Vector2(-x, y)));

    // Verilen dünya Z'sindeki yarı genişlik (doğrusal yaklaşım)
    const yariGenislik = (z) => {
        const y = -z;
        if (y <= noktalar[0][1]) return 0;
        for (let i = 0; i < noktalar.length - 1; i++) {
            const [x0, y0] = noktalar[i];
            const [x1, y1] = noktalar[i + 1];
            if (y >= y0 && y <= y1) {
                const t = (y - y0) / Math.max(1e-6, y1 - y0);
                return x0 + (x1 - x0) * t;
            }
        }
        return 0;
    };

    return { sekil, yariGenislik, boy, en };
}

/**
 * Su hattı bantlı (karina kırmızısı / gövde / küpeşte) tekne gövdesi geometrisi.
 * bantlar: [{ ust: 0.5, renk: 0x8f1f19 }, ...] — y (taban=0) sınırına göre renk.
 */
export function govdeGeometrisi(sekil, yukseklik, bantlar, { tabanDaralma = 0.76, egriSegment = 12 } = {}) {
    let geo = new THREE.ExtrudeGeometry(sekil, {
        depth: yukseklik,
        bevelEnabled: false,
        steps: Math.max(6, Math.round(yukseklik / 0.12)),
        curveSegments: egriSegment
    });
    geo.rotateX(-Math.PI / 2);
    geo.deleteAttribute('uv');
    geo.deleteAttribute('normal');

    const konum = geo.attributes.position;
    const renkler = new Float32Array(konum.count * 3);
    const renk = new THREE.Color();
    const bantRenkleri = bantlar.map(b => ({ ust: b.ust, renk: new THREE.Color(b.renk) }));

    for (let i = 0; i < konum.count; i++) {
        const y = konum.getY(i);
        // Karinaya doğru daralan, baş ve kıçta hafif lanet (rake) veren gövde formu
        const t = yumusakAdim(0, yukseklik * 0.55, y);
        konum.setX(i, konum.getX(i) * (tabanDaralma + (1 - tabanDaralma) * t));
        konum.setZ(i, konum.getZ(i) * (0.93 + 0.07 * t));

        const bant = bantRenkleri.find(b => y <= b.ust + 1e-4) || bantRenkleri[bantRenkleri.length - 1];
        renk.copy(bant.renk);
        renkler[i * 3] = renk.r;
        renkler[i * 3 + 1] = renk.g;
        renkler[i * 3 + 2] = renk.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(renkler, 3));
    geo = mergeVertices(geo, 1e-4);
    geo.computeVertexNormals();
    return geo;
}

/** Kıç tarafı düz, baş tarafı yarım daire üst yapı (salon / köşk) kesiti. */
export function ustYapiSekli(yariGen, kicZ, pruvaZ) {
    const s = new THREE.Shape();
    const yKic = -kicZ;
    const yPruva = -pruvaZ;
    s.moveTo(-yariGen, yKic);
    s.lineTo(yariGen, yKic);
    s.lineTo(yariGen, yPruva);
    s.absarc(0, yPruva, yariGen, 0, Math.PI, false);
    s.lineTo(-yariGen, yKic);
    return s;
}

export function ustYapiGeo(yariGen, kicZ, pruvaZ, yukseklik, pah = 0.04) {
    const geo = new THREE.ExtrudeGeometry(ustYapiSekli(yariGen, kicZ, pruvaZ), {
        depth: yukseklik,
        bevelEnabled: pah > 0,
        bevelThickness: pah,
        bevelSize: pah,
        bevelSegments: 2,
        curveSegments: 18
    });
    geo.rotateX(-Math.PI / 2);
    return geo;
}

/** Bir şekil çevresinde küpeşte (tırabzan) borusu + direkleri. */
export function kupesteOlustur(sekil, y, yukseklik, malzeme, { olcek = 1, direkAraligi = 2, noktaSayisi = 90, boruYaricap = 0.045 } = {}) {
    const grup = new THREE.Group();
    const noktalar = sekil.getSpacedPoints(noktaSayisi).slice(0, -1)
        .map(p => new THREE.Vector3(p.x * olcek, y + yukseklik, -p.y * olcek));
    const egri = new THREE.CatmullRomCurve3(noktalar, true);
    const boru = new THREE.Mesh(new THREE.TubeGeometry(egri, noktaSayisi * 2, boruYaricap, 5, true), malzeme);
    boru.castShadow = true;
    grup.add(boru);

    const direkGeo = new THREE.CylinderGeometry(0.03, 0.03, yukseklik, 5);
    const direkSayisi = Math.ceil(noktalar.length / direkAraligi);
    const direkler = new THREE.InstancedMesh(direkGeo, malzeme, direkSayisi);
    const m = new THREE.Matrix4();
    for (let i = 0, k = 0; i < noktalar.length; i += direkAraligi, k++) {
        m.makeTranslation(noktalar[i].x, y + yukseklik / 2, noktalar[i].z);
        direkler.setMatrixAt(k, m);
    }
    direkler.count = direkSayisi;
    grup.add(direkler);
    return grup;
}

// ---------------------------------------------------------------------------
// CANVAS DOKULARI
// ---------------------------------------------------------------------------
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

export function tahtaDokusu() {
    const [c, g] = tuval(256, 256);
    g.fillStyle = '#7a5a3c';
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 16; i++) {
        const ton = 0.82 + Math.random() * 0.3;
        g.fillStyle = `rgb(${(122 * ton) | 0},${(90 * ton) | 0},${(60 * ton) | 0})`;
        g.fillRect(i * 16, 0, 15, 256);
        g.fillStyle = 'rgba(30,18,10,0.55)';
        g.fillRect(i * 16 + 15, 0, 1, 256);
        // Tahta lifleri
        for (let k = 0; k < 6; k++) {
            g.fillStyle = `rgba(40,25,14,${0.08 + Math.random() * 0.1})`;
            g.fillRect(i * 16 + Math.random() * 15, 0, 1, 256);
        }
        g.fillStyle = 'rgba(25,15,8,0.45)';
        g.fillRect(i * 16, ((i * 97) % 256), 15, 1);
    }
    return renkDokusu(c, 0.5, 0.5);
}

export function simitDokusu() {
    const [c, g] = tuval(256, 32);
    for (let i = 0; i < 8; i++) {
        g.fillStyle = i % 2 === 0 ? '#c92a22' : '#f4f1ea';
        g.fillRect(i * 32, 0, 32, 32);
    }
    return renkDokusu(c);
}

export function turkBayragiDokusu() {
    const [c, g] = tuval(300, 200);
    g.fillStyle = '#E30A17';
    g.fillRect(0, 0, 300, 200);
    g.fillStyle = '#ffffff';
    g.beginPath(); g.arc(112, 100, 50, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#E30A17';
    g.beginPath(); g.arc(125, 100, 40, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath();
    for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? 25 : 10;
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const x = 178 + Math.cos(a) * r;
        const y = 100 + Math.sin(a) * r;
        if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.closePath();
    g.fill();
    return renkDokusu(c);
}

export function isimDokusu(metin, renk = '#f4efe2') {
    const [c, g] = tuval(512, 96);
    g.clearRect(0, 0, 512, 96);
    g.fillStyle = renk;
    g.font = '700 64px "Cormorant Garamond", Georgia, serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(metin, 256, 52);
    const t = renkDokusu(c);
    return t;
}

/** Merkezi parlak, kenarlara sönen yumuşak ışık lekesi (sprite / yansıma). */
export function parlamaDokusu(uzunlamasina = false) {
    const [c, g] = tuval(128, uzunlamasina ? 512 : 128);
    if (uzunlamasina) {
        const yatay = g.createLinearGradient(0, 0, 128, 0);
        yatay.addColorStop(0, 'rgba(255,255,255,0)');
        yatay.addColorStop(0.5, 'rgba(255,255,255,1)');
        yatay.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = yatay;
        g.fillRect(0, 0, 128, 512);
        g.globalCompositeOperation = 'destination-in';
        const dikey = g.createLinearGradient(0, 0, 0, 512);
        dikey.addColorStop(0, 'rgba(255,255,255,0)');
        dikey.addColorStop(0.18, 'rgba(255,255,255,1)');
        dikey.addColorStop(0.65, 'rgba(255,255,255,0.55)');
        dikey.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = dikey;
        g.fillRect(0, 0, 128, 512);
        // Dalgalı kırık yansıma şeritleri
        g.globalCompositeOperation = 'destination-out';
        for (let y = 0; y < 512; y += 9 + Math.random() * 10) {
            g.fillStyle = `rgba(0,0,0,${0.35 + Math.random() * 0.5})`;
            g.fillRect(0, y, 128, 2 + Math.random() * 4);
        }
    } else {
        const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
        r.addColorStop(0, 'rgba(255,255,255,1)');
        r.addColorStop(0.25, 'rgba(255,255,255,0.55)');
        r.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = r;
        g.fillRect(0, 0, 128, 128);
    }
    return new THREE.CanvasTexture(c);
}

export function konteynerDokusu() {
    const [c, g] = tuval(128, 64);
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, 128, 64);
    for (let x = 0; x < 128; x += 4) {
        g.fillStyle = 'rgba(0,0,0,0.16)';
        g.fillRect(x, 0, 1.5, 64);
        g.fillStyle = 'rgba(255,255,255,0.25)';
        g.fillRect(x + 2, 0, 1, 64);
    }
    g.strokeStyle = 'rgba(0,0,0,0.45)';
    g.lineWidth = 3;
    g.strokeRect(1.5, 1.5, 125, 61);
    return renkDokusu(c);
}

export function jetonDokusu() {
    const [c, g] = tuval(256, 256);
    const r = g.createRadialGradient(100, 90, 10, 128, 128, 128);
    r.addColorStop(0, '#fff3c0');
    r.addColorStop(0.5, '#e7b23e');
    r.addColorStop(1, '#8a5a12');
    g.fillStyle = r;
    g.beginPath(); g.arc(128, 128, 126, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#7a4d0c';
    g.lineWidth = 8;
    g.beginPath(); g.arc(128, 128, 106, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#6b420a';
    g.font = '700 46px "Cormorant Garamond", Georgia, serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('1968', 128, 160);
    // Vapur silueti
    g.beginPath();
    g.moveTo(72, 108); g.lineTo(184, 108); g.lineTo(170, 126); g.lineTo(86, 126); g.closePath();
    g.fill();
    g.fillRect(98, 92, 60, 16);
    g.fillRect(122, 74, 12, 18);
    return renkDokusu(c);
}

/** Bir nesne ağacındaki tüm geometri, malzeme ve dokuları serbest bırakır. */
export function nesneyiSerbestBirak(kok) {
    const dokular = new Set();
    kok.traverse(o => {
        if (o.geometry) o.geometry.dispose();
        const malzemeler = Array.isArray(o.material) ? o.material : (o.material ? [o.material] : []);
        malzemeler.forEach(m => {
            Object.values(m).forEach(v => { if (v && v.isTexture) dokular.add(v); });
            if (m.uniforms) {
                Object.values(m.uniforms).forEach(u => { if (u && u.value && u.value.isTexture) dokular.add(u.value); });
            }
            m.dispose();
        });
    });
    dokular.forEach(t => t.dispose());
}
