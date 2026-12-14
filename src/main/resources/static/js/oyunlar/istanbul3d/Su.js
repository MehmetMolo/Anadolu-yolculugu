/**
 * İstanbul 3D — Boğaz Suyu
 * - Yönlü sinüs dalga toplamı (GPU yer değiştirme + piksel başı analitik normal)
 * - Gün batımı gök küp haritasından Fresnel yansıması, güneş yakamozu ve parıltısı
 * - Dalga tepelerinde ışık geçirgenliği (subsurface), vapur pruva/kıç köpüğü
 * - CPU tarafında aynı dalga fonksiyonu: teknelerin yükselip yalpalaması için
 */
import * as THREE from 'three';
import { sisUniformlari } from './Efektler.js';

// [yönX, yönZ, dalga boyu, genlik, hız çarpanı]
const DALGALAR = [
    [0.92, -0.38, 46.0, 0.34, 1.00],
    [-0.55, -0.83, 27.0, 0.21, 1.08],
    [0.20, 0.98, 17.0, 0.12, 0.93],
    [-0.97, 0.24, 9.5, 0.06, 1.15]
];

const DALGA_GLSL = DALGALAR.map(([dx, dz, L, A, h]) => {
    const n = Math.hypot(dx, dz);
    const k = (2 * Math.PI) / L;
    const w = Math.sqrt(9.81 * k) * h;
    return `vec4(${(dx / n).toFixed(4)}, ${(dz / n).toFixed(4)}, ${k.toFixed(5)}, ${w.toFixed(5)}), ${A.toFixed(4)}`;
});

const CPU_DALGALAR = DALGALAR.map(([dx, dz, L, A, h]) => {
    const n = Math.hypot(dx, dz);
    const k = (2 * Math.PI) / L;
    return { dx: dx / n, dz: dz / n, k, w: Math.sqrt(9.81 * k) * h, A };
});

/** Dünya koordinatında dalga yüksekliği ve eğimi (dy/dx, dy/dz). */
export function dalgaOrnekle(x, z, t, cikti = { y: 0, ex: 0, ez: 0 }) {
    let y = 0, ex = 0, ez = 0;
    for (let i = 0; i < CPU_DALGALAR.length; i++) {
        const d = CPU_DALGALAR[i];
        const f = d.k * (d.dx * x + d.dz * z) - d.w * t;
        y += d.A * Math.sin(f);
        const c = d.A * d.k * Math.cos(f);
        ex += c * d.dx;
        ez += c * d.dz;
    }
    cikti.y = y; cikti.ex = ex; cikti.ez = ez;
    return cikti;
}

const DALGA_FONKSIYONU = /* glsl */`
    const int DALGA_SAYISI = ${DALGALAR.length};
    vec4 dalgaParam(int i, out float A) {
        ${DALGA_GLSL.map((s, i) => {
            const [v, a] = [s.slice(0, s.lastIndexOf(',')), s.slice(s.lastIndexOf(',') + 1)];
            return `if (i == ${i}) { A = ${a.trim()}; return ${v}; }`;
        }).join('\n        ')}
        A = 0.0; return vec4(0.0);
    }
    // xyz: yükseklik, dy/dx, dy/dz
    vec3 dalga(vec2 p, float t) {
        vec3 s = vec3(0.0);
        for (int i = 0; i < DALGA_SAYISI; i++) {
            float A;
            vec4 d = dalgaParam(i, A);
            float f = d.z * dot(d.xy, p) - d.w * t;
            s.x += A * sin(f);
            float c = A * d.z * cos(f);
            s.y += c * d.x;
            s.z += c * d.y;
        }
        return s;
    }
`;

/** Merkezi sık, kenarlara doğru seyrelen kare ızgara (kameraya yakın yüksek detay). */
function suIzgarasi(yariBoy, bolum, us) {
    const geo = new THREE.BufferGeometry();
    const n = bolum + 1;
    const konum = new Float32Array(n * n * 3);
    const esle = (u) => Math.sign(u) * Math.pow(Math.abs(u), us) * yariBoy;
    for (let j = 0; j < n; j++) {
        for (let i = 0; i < n; i++) {
            const k = (j * n + i) * 3;
            konum[k] = esle((i / bolum) * 2 - 1);
            konum[k + 1] = 0;
            konum[k + 2] = esle((j / bolum) * 2 - 1);
        }
    }
    const indeks = [];
    for (let j = 0; j < bolum; j++) {
        for (let i = 0; i < bolum; i++) {
            const a = j * n + i, b = a + 1, c = a + n, d = c + 1;
            indeks.push(a, c, b, b, c, d);
        }
    }
    geo.setAttribute('position', new THREE.BufferAttribute(konum, 3));
    geo.setIndex(indeks);
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), yariBoy * 1.5);
    return geo;
}

export class BogazSuyu {
    constructor(ortam) {
        this.ortam = ortam;
        const gunesRengi = ortam.gunes.color.clone().multiplyScalar(ortam.ayarlar.gunesYogunlugu);

        this.malzeme = new THREE.ShaderMaterial({
            uniforms: {
                uZaman: { value: 0 },
                uGokKup: { value: ortam.gokKupHedef.texture },
                uGunesYonu: { value: ortam.gunesYonu.clone() },
                uGunesRengi: { value: gunesRengi },
                uDerinRenk: { value: new THREE.Color(0.006, 0.032, 0.048) },
                uSigRenk: { value: new THREE.Color(0.03, 0.17, 0.17) },
                uVapurKonum: { value: new THREE.Vector3() },
                uVapurYon: { value: new THREE.Vector2(0, -1) },
                uVapurHiz: { value: 0 },
                ...sisUniformlari(ortam)
            },
            vertexShader: /* glsl */`
                uniform float uZaman;
                varying vec3 vDunya;
                ${DALGA_FONKSIYONU}
                void main() {
                    vec4 w = modelMatrix * vec4(position, 1.0);
                    vec3 d = dalga(w.xz, uZaman);
                    w.y += d.x;
                    vDunya = w.xyz;
                    gl_Position = projectionMatrix * viewMatrix * w;
                }`,
            fragmentShader: /* glsl */`
                uniform float uZaman;
                uniform samplerCube uGokKup;
                uniform vec3 uGunesYonu;
                uniform vec3 uGunesRengi;
                uniform vec3 uDerinRenk;
                uniform vec3 uSigRenk;
                uniform vec3 uVapurKonum;
                uniform vec2 uVapurYon;
                uniform float uVapurHiz;
                uniform vec3 uSisRengi;
                uniform float uSisYogunlugu;
                varying vec3 vDunya;
                ${DALGA_FONKSIYONU}

                float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
                float gurultu(vec2 p) {
                    vec2 i = floor(p), f = fract(p);
                    vec2 u = f * f * (3.0 - 2.0 * f);
                    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x),
                               mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
                }
                // Küçük ölçekli kırışıklıklar (ripple) için eğim
                vec2 kirisiklik(vec2 p, float t) {
                    vec2 e = vec2(0.0);
                    e += vec2(cos(p.x * 1.31 + t * 1.9 + sin(p.y * 0.71)), cos(p.y * 1.17 - t * 1.6 + sin(p.x * 0.53))) * 0.040;
                    e += vec2(cos(p.x * 2.73 - p.y * 1.21 + t * 2.7), cos(p.y * 2.41 + p.x * 0.93 - t * 2.3)) * 0.026;
                    e += vec2(cos(p.x * 5.9 + p.y * 3.1 - t * 3.9), cos(p.y * 6.3 - p.x * 2.7 + t * 3.4)) * 0.014;
                    float g = gurultu(p * 0.35 + t * 0.15) - 0.5;
                    return e * (0.8 + g);
                }

                void main() {
                    vec3 kam = cameraPosition;
                    vec3 V = normalize(kam - vDunya);
                    float uzaklik = length(kam - vDunya);

                    vec3 d = dalga(vDunya.xz, uZaman);
                    float detay = exp(-uzaklik * 0.0045);
                    vec2 r = kirisiklik(vDunya.xz, uZaman) * detay;
                    vec3 N = normalize(vec3(-(d.y + r.x), 1.0, -(d.z + r.y)));
                    // Uzakta normali düzleştir: ufukta titreşim (aliasing) olmasın
                    N = normalize(mix(vec3(0.0, 1.0, 0.0), N, 0.35 + 0.65 * detay));

                    vec3 R = reflect(-V, N);
                    R.y = abs(R.y);
                    vec3 gok = textureCube(uGokKup, R).rgb;

                    float cosT = max(dot(N, V), 0.0);
                    float fresnel = 0.02 + 0.98 * pow(1.0 - cosT, 5.0);

                    // Gövde rengi: derin lacivert-camgöbeği; güneşe bakan dalga tepelerinde ışık geçirgenliği
                    float tepe = clamp(d.x * 1.6 + 0.35, 0.0, 1.0);
                    vec3 L = normalize(uGunesYonu);
                    float sss = pow(max(dot(V, -L + N * 0.6), 0.0), 3.0) * tepe;
                    vec3 govde = uDerinRenk + uSigRenk * (0.25 + 0.75 * sss) * 0.6;
                    govde += uGunesRengi * 0.015 * max(dot(N, L), 0.0);

                    vec3 renk = mix(govde, gok, fresnel);

                    // Güneş yakamozu: keskin disk + geniş altın parıltı yolu
                    float rl = max(dot(R, L), 0.0);
                    renk += uGunesRengi * (pow(rl, 900.0) * 9.0 + pow(rl, 90.0) * 0.55 + pow(rl, 12.0) * 0.035);
                    // Işıltı (glitter): ince kırışıklıklarda rastgele sönüp yanan noktalar
                    float pir = step(0.985, gurultu(vDunya.xz * 2.4 + uZaman * 0.8)) * pow(rl, 30.0) * detay;
                    renk += uGunesRengi * pir * 2.5;

                    // Vapur köpüğü: pruva bıyığı + kıçta açılan dümen suyu
                    vec2 rel = vDunya.xz - uVapurKonum.xz;
                    vec2 ileri = normalize(uVapurYon);
                    vec2 sag = vec2(-ileri.y, ileri.x);
                    float boyuna = dot(rel, ileri);
                    float enine = dot(rel, sag);
                    float arka = -boyuna - 9.0;
                    float kopuk = 0.0;
                    if (arka > -2.0 && arka < 120.0) {
                        float gen = 2.2 + arka * 0.09;
                        float merkez = exp(-pow(enine / gen, 2.0)) * exp(-max(arka, 0.0) / 55.0);
                        float kol = abs(abs(enine) - (3.0 + max(arka, 0.0) * 0.34));
                        float kelvin = exp(-kol * kol / (0.6 + arka * 0.05)) * exp(-max(arka, 0.0) / 38.0) * 0.7;
                        float n = gurultu(vec2(enine * 0.9, arka * 0.6 - uZaman * 1.5)) * 0.7 + gurultu(rel * 2.1) * 0.5;
                        kopuk = clamp((merkez * 1.25 + kelvin) * (0.45 + n), 0.0, 1.0);
                    }
                    float pruva = boyuna - 8.0;
                    if (pruva > -10.0 && pruva < 3.0) {
                        float kol = abs(abs(enine) - (3.1 + (-pruva) * 0.08));
                        kopuk += exp(-kol * kol * 1.4) * smoothstep(-10.0, 0.0, pruva) * (0.5 + gurultu(rel * 3.0 + uZaman));
                    }
                    kopuk *= clamp(uVapurHiz / 22.0, 0.0, 1.0);
                    renk = mix(renk, vec3(0.82, 0.78, 0.72) * (0.55 + 0.45 * max(dot(N, L), 0.0)) + gok * 0.12, clamp(kopuk, 0.0, 0.85));

                    // Atmosferik sis (FogExp2 ile birebir)
                    float sd = uzaklik * uSisYogunlugu;
                    float sis = 1.0 - exp(-sd * sd);
                    renk = mix(renk, uSisRengi, sis);
                    gl_FragColor = vec4(renk, 1.0);
                }`
        });

        this.mesh = new THREE.Mesh(suIzgarasi(3600, 240, 2.4), this.malzeme);
        this.mesh.frustumCulled = false;
        this.mesh.receiveShadow = false;
        this.mesh.renderOrder = -1;
        ortam.sahne.add(this.mesh);
    }

    guncelle(zaman, merkez, vapur) {
        const u = this.malzeme.uniforms;
        u.uZaman.value = zaman;
        // Izgara kameraya yakın noktayı takip eder (dalgalar dünya koordinatında sabit kalır)
        this.mesh.position.set(Math.round(merkez.x / 4) * 4, 0, Math.round(merkez.z / 4) * 4);
        if (vapur) {
            u.uVapurKonum.value.copy(vapur.konum);
            u.uVapurYon.value.set(-Math.sin(vapur.yon), -Math.cos(vapur.yon));
            u.uVapurHiz.value = vapur.hiz;
        }
    }
}
