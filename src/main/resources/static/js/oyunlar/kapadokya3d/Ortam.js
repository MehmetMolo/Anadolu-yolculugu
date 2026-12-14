/**
 * Kapadokya 3D — Sinematik Şafak Ortamı ve Partikül Efektleri
 * - RDR2 / GTA tarzı gün doğumu (Sunrise) fiziksel gökyüzü (sıcak turuncu-pembe ufuk, gül kurusu alacakaranlık)
 * - Gökyüzünden üretilen HDR çevre haritası (PBR yansımaları)
 * - Yumuşak gölgeli şafak güneşi, sıcak-gül dolgu ışığı ve soğuk leylak kenar ışığı
 * - FogExp2 atmosferik kanyon sisi + alçak vadi buğusu uyumu
 * - ACESFilmic ton eşleme + UnrealBloom + sinematik renk derecelendirme (turuncu-pembe şafak tonu), vinyet ve film greni
 */
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

export const KAPADOKYA_ORTAM_AYARLARI = {
    gunesYukselis: 3.6,     // derece — Erciyes ufkundan yeni doğan kızıl-turuncu şafak güneşi
    gunesAzimut: 156,       // sağ-ön ufukta doğan güneş
    pozlama: 0.52,
    sisYogunlugu: 0.00118,
    bloomGucu: 0.48,
    bloomYaricap: 0.62,
    bloomEsik: 0.88,
    gunesYogunlugu: 2.85,
    cevreYogunlugu: 0.62
};

export function hdrRenk(hex, carpan = 1) {
    return new THREE.Color(hex).multiplyScalar(carpan);
}

export const yumusakAdim = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
};

export function parlamaDokusu() {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const g = c.getContext('2d');
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,255,255,1)');
    r.addColorStop(0.28, 'rgba(255,255,255,0.58)');
    r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
}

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

const SafakSinematikShader = {
    uniforms: {
        tDiffuse: { value: null },
        uZaman: { value: 0 },
        uHasar: { value: 0 },
        uPerde: { value: 1 },
        uBrulorSicaklik: { value: 0 },
        uCozunurluk: { value: new THREE.Vector2(1, 1) }
    },
    vertexShader: /* glsl */`
        varying vec2 vUv;
        void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
    fragmentShader: /* glsl */`
        uniform sampler2D tDiffuse;
        uniform float uZaman;
        uniform float uHasar;
        uniform float uPerde;
        uniform float uBrulorSicaklik;
        uniform vec2 uCozunurluk;
        varying vec2 vUv;

        void main() {
            vec2 m = vUv - 0.5;
            float r2 = dot(m, m);

            // Hafif sinematik lens sapması
            vec3 c;
            c.r = texture2D(tDiffuse, vUv + m * r2 * 0.011).r;
            c.g = texture2D(tDiffuse, vUv).g;
            c.b = texture2D(tDiffuse, vUv - m * r2 * 0.011).b;

            // RDR2 Şafak Renk Derecelendirmesi: gölgelerde gül-mor serinlik, orta/parlak tonlarda sıcak turuncu-pembe şafak
            float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
            c = mix(c, c * vec3(1.03, 0.92, 1.08), (1.0 - lum) * 0.34);
            c = mix(c, c * vec3(1.10, 0.98, 0.89), smoothstep(0.22, 0.95, lum) * 0.40);
            // Gökyüzü pembe-şeftali geçişi
            float ustGok = smoothstep(0.35, 0.95, vUv.y);
            c += vec3(0.032, 0.010, 0.022) * ustGok * (1.0 - lum * 0.5);

            // Brülör alevi yandığında hafif sıcak altın parıltı
            c += vec3(0.035, 0.016, 0.004) * uBrulorSicaklik * (1.0 - r2 * 1.4);

            c = mix(c, smoothstep(0.0, 1.0, c), 0.14);

            // Sinematik oval vinyet
            float vin = smoothstep(0.94, 0.28, length(m * vec2(1.0, 0.82)));
            c *= mix(0.58, 1.0, vin);

            // Kaya sürtmesi / çarpışma kırmızı kenar flaşı
            c = mix(c, vec3(0.66, 0.07, 0.04), uHasar * (1.0 - vin * 0.85) * 0.78);

            // İnce 35mm film greni
            float gren = fract(sin(dot(vUv * uCozunurluk + fract(uZaman) * 97.0, vec2(12.9898, 78.233))) * 43758.5453);
            c += (gren - 0.5) * 0.024;

            c = mix(c, vec3(0.0), uPerde);
            gl_FragColor = vec4(c, 1.0);
        }`
};

export class KapadokyaOrtam {
    constructor(kapsayici, ayarlar = KAPADOKYA_ORTAM_AYARLARI) {
        this.kapsayici = kapsayici;
        this.ayarlar = ayarlar;
        const { w, h } = this.boyutOku();

        this.pikselOrani = Math.min(window.devicePixelRatio || 1, 1.5);
        this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', stencil: false });
        this.renderer.setPixelRatio(this.pikselOrani);
        this.renderer.setSize(w, h, false);
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = ayarlar.pozlama;
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

        const tuval = this.renderer.domElement;
        tuval.className = 'k3d-tuval';
        Object.assign(tuval.style, {
            position: 'absolute', inset: '0', width: '100%', height: '100%', display: 'block', zIndex: '1'
        });
        kapsayici.appendChild(tuval);

        this.sahne = new THREE.Scene();
        this.kamera = new THREE.PerspectiveCamera(60, w / h, 0.5, 9000);

        this.noktaOlcegi = { value: 1 };

        this.gunesYonu = new THREE.Vector3().setFromSphericalCoords(
            1,
            THREE.MathUtils.degToRad(90 - ayarlar.gunesYukselis),
            THREE.MathUtils.degToRad(ayarlar.gunesAzimut)
        );

        this.gokyuzunuKur();
        this.isiklariKur();
        this.efektleriKur(w, h);
        this.noktaOlceginiGuncelle();
    }

    boyutOku() {
        return {
            w: Math.max(320, this.kapsayici.clientWidth || window.innerWidth),
            h: Math.max(240, this.kapsayici.clientHeight || window.innerHeight)
        };
    }

    gokyuzunuKur() {
        const a = this.ayarlar;
        this.gok = new Sky();
        this.gok.scale.setScalar(5000);
        this.gok.renderOrder = -10;
        this.gok.frustumCulled = false;
        this.gok.material.depthWrite = false;
        const u = this.gok.material.uniforms;
        // Sıcak turuncu-pembe şafak dağılımı (yüksek Rayleigh + yumuşak Mie halesi)
        u.turbidity.value = 8.4;
        u.rayleigh.value = 3.15;
        u.mieCoefficient.value = 0.0078;
        u.mieDirectionalG.value = 0.88;
        u.sunPosition.value.copy(this.gunesYonu);
        this.sahne.add(this.gok);

        this.gokSahnesi = new THREE.Scene();
        const gokKopya = new Sky();
        gokKopya.scale.setScalar(5000);
        gokKopya.material = this.gok.material;
        this.gokSahnesi.add(gokKopya);

        const pmrem = new THREE.PMREMGenerator(this.renderer);
        this.cevreHedef = pmrem.fromScene(this.gokSahnesi, 0, 1, 10000);
        pmrem.dispose();
        this.sahne.environment = this.cevreHedef.texture;
        this.sahne.environmentIntensity = a.cevreYogunlugu;

        // Ufuk rengiyle uyumlu sıcak pembe-şeftali vadi sisi
        const ornekUfuk = this.ufukRengiOrnekle();
        const pembeSafakTon = new THREE.Color(1.18, 0.64, 0.48);
        this.ufukRengi = ornekUfuk.lerp(pembeSafakTon, 0.38);
        this.sahne.fog = new THREE.FogExp2(this.ufukRengi.clone(), a.sisYogunlugu);
    }

    ufukRengiOrnekle() {
        const yedek = new THREE.Color(1.18, 0.64, 0.46);
        let hedef = null;
        try {
            hedef = new THREE.WebGLRenderTarget(64, 32, { type: THREE.FloatType });
            const kam = new THREE.PerspectiveCamera(110, 2, 1, 10000);
            const g = this.gunesYonu;
            const aci = Math.atan2(g.x, g.z) + THREE.MathUtils.degToRad(58);
            kam.lookAt(Math.sin(aci), 0.02, Math.cos(aci));
            this.renderer.setRenderTarget(hedef);
            this.renderer.render(this.gokSahnesi, kam);
            const tampon = new Float32Array(64 * 32 * 4);
            this.renderer.readRenderTargetPixels(hedef, 0, 0, 64, 32, tampon);
            this.renderer.setRenderTarget(null);

            let r = 0, gg = 0, b = 0, n = 0;
            for (let x = 0; x < 64; x++) {
                const i = (17 * 64 + x) * 4;
                const lum = 0.2126 * tampon[i] + 0.7152 * tampon[i + 1] + 0.0722 * tampon[i + 2];
                if (!isFinite(lum) || lum <= 0) continue;
                const k = lum > 4 ? 4 / lum : 1;
                r += tampon[i] * k; gg += tampon[i + 1] * k; b += tampon[i + 2] * k; n++;
            }
            hedef.dispose();
            if (n === 0) return yedek;
            return new THREE.Color(r / n, gg / n, b / n);
        } catch (_) {
            if (hedef) hedef.dispose();
            this.renderer.setRenderTarget(null);
            return yedek;
        }
    }

    isiklariKur() {
        const a = this.ayarlar;
        // Doğmakta olan sıcak turuncu-altın şafak güneşi
        this.gunes = new THREE.DirectionalLight(new THREE.Color(1.0, 0.63, 0.42), a.gunesYogunlugu);
        this.gunes.castShadow = true;
        this.gunes.shadow.mapSize.set(2048, 2048);
        const sk = this.gunes.shadow.camera;
        sk.left = -85; sk.right = 85; sk.top = 85; sk.bottom = -85;
        sk.near = 1; sk.far = 520;
        this.gunes.shadow.bias = -0.0005;
        this.gunes.shadow.normalBias = 0.05;
        this.sahne.add(this.gunes, this.gunes.target);

        // Pembe-şeftali gökyüzü / pişmiş tüf toprağı yarımküre dolgusu
        this.dolgu = new THREE.HemisphereLight(0xffcab8, 0x563638, 0.52);
        this.sahne.add(this.dolgu);

        // Sol-arkadan hafif gül-leylak kenar ışığı (peribacası ve balon silüetlerini ayırır)
        this.kenarIsigi = new THREE.DirectionalLight(0xc996b8, 0.46);
        this.kenarYonu = new THREE.Vector3(-0.62, 0.42, 0.66).normalize();
        this.sahne.add(this.kenarIsigi, this.kenarIsigi.target);
    }

    efektleriKur(w, h) {
        const a = this.ayarlar;
        const hedef = new THREE.WebGLRenderTarget(w * this.pikselOrani, h * this.pikselOrani, {
            type: THREE.HalfFloatType,
            samples: 4
        });
        this.composer = new EffectComposer(this.renderer, hedef);
        this.composer.setPixelRatio(this.pikselOrani);
        this.composer.setSize(w, h);
        this.composer.addPass(new RenderPass(this.sahne, this.kamera));

        this.bloom = new UnrealBloomPass(new THREE.Vector2(w, h), a.bloomGucu, a.bloomYaricap, a.bloomEsik);
        this.composer.addPass(this.bloom);
        this.composer.addPass(new OutputPass());

        this.sinemaPass = new ShaderPass(SafakSinematikShader);
        this.sinemaPass.uniforms.uCozunurluk.value.set(w, h);
        this.composer.addPass(this.sinemaPass);
    }

    noktaOlceginiGuncelle() {
        const { h } = this.boyutOku();
        const yariFov = THREE.MathUtils.degToRad(this.kamera.fov) / 2;
        this.noktaOlcegi.value = (h * this.pikselOrani) / (2 * Math.tan(yariFov));
    }

    boyutla() {
        const { w, h } = this.boyutOku();
        this.kamera.aspect = w / h;
        this.kamera.updateProjectionMatrix();
        this.renderer.setSize(w, h, false);
        this.composer.setSize(w, h);
        this.sinemaPass.uniforms.uCozunurluk.value.set(w, h);
        this.noktaOlceginiGuncelle();
    }

    fovAyarla(fov) {
        if (Math.abs(this.kamera.fov - fov) < 0.02) return;
        this.kamera.fov = fov;
        this.kamera.updateProjectionMatrix();
        this.noktaOlceginiGuncelle();
    }

    isiklariTakipEt(merkez) {
        this.gunes.target.position.set(merkez.x * 0.5, 16, merkez.z - 25);
        this.gunes.position.copy(this.gunes.target.position).addScaledVector(this.gunesYonu, 240);
        this.kenarIsigi.target.position.copy(merkez);
        this.kenarIsigi.position.copy(merkez).addScaledVector(this.kenarYonu, 140);
        this.gok.position.copy(this.kamera.position);
    }

    set hasar(v) { this.sinemaPass.uniforms.uHasar.value = v; }
    set perde(v) { this.sinemaPass.uniforms.uPerde.value = v; }
    set brulorSicaklik(v) { this.sinemaPass.uniforms.uBrulorSicaklik.value = v; }

    render(dt, zaman) {
        this.sinemaPass.uniforms.uZaman.value = zaman;
        this.composer.render(dt);
    }

    dispose() {
        try {
            if (this._noktaDokusu) {
                this._noktaDokusu.dispose();
                this._noktaDokusu = null;
            }
            nesneyiSerbestBirak(this.sahne);
            nesneyiSerbestBirak(this.gokSahnesi);
            this.cevreHedef.dispose();
            this.bloom.dispose();
            this.composer.dispose();
            this.renderer.dispose();
            this.renderer.forceContextLoss();
        } catch (_) { /* yoksay */ }
        const tuval = this.renderer.domElement;
        if (tuval && tuval.parentElement) tuval.parentElement.removeChild(tuval);
    }
}

// ---------------------------------------------------------------------------
// SİSLE UYUMLU DİNAMİK PARTİKÜL SİSTEMİ (Brülör kıvılcımı, rüzgâr tozu, halka pırıltısı)
// ---------------------------------------------------------------------------
export class ParcacikSistemi {
    constructor(ortam, { kapasite = 360, renk = 0xffffff, katki = false } = {}) {
        if (!ortam._noktaDokusu) ortam._noktaDokusu = parlamaDokusu();
        this.kapasite = kapasite;
        this.konum = new Float32Array(kapasite * 3);
        this.boyut = new Float32Array(kapasite);
        this.alfa = new Float32Array(kapasite);
        this.parcalar = [];

        const geo = new THREE.BufferGeometry();
        this.konumAttr = new THREE.BufferAttribute(this.konum, 3).setUsage(THREE.DynamicDrawUsage);
        this.boyutAttr = new THREE.BufferAttribute(this.boyut, 1).setUsage(THREE.DynamicDrawUsage);
        this.alfaAttr = new THREE.BufferAttribute(this.alfa, 1).setUsage(THREE.DynamicDrawUsage);
        geo.setAttribute('position', this.konumAttr);
        geo.setAttribute('aBoyut', this.boyutAttr);
        geo.setAttribute('aAlfa', this.alfaAttr);
        geo.setDrawRange(0, 0);

        const sis = ortam.sahne.fog;
        const renkObj = renk instanceof THREE.Color ? renk : new THREE.Color(renk);
        this.malzeme = new THREE.ShaderMaterial({
            uniforms: {
                uDoku: { value: ortam._noktaDokusu },
                uRenk: { value: renkObj },
                uNoktaOlcegi: ortam.noktaOlcegi,
                uSisRengi: { value: sis.color },
                uSisYogunlugu: { value: sis.density }
            },
            defines: katki ? { KATKI: 1 } : {},
            vertexShader: /* glsl */`
                attribute float aBoyut;
                attribute float aAlfa;
                uniform float uNoktaOlcegi;
                uniform float uSisYogunlugu;
                varying float vAlfa;
                varying float vSis;
                void main() {
                    vec4 mv = modelViewMatrix * vec4(position, 1.0);
                    gl_Position = projectionMatrix * mv;
                    gl_PointSize = aBoyut * uNoktaOlcegi / max(0.5, -mv.z);
                    float d = length(mv.xyz) * uSisYogunlugu;
                    vSis = 1.0 - exp(-d * d);
                    vAlfa = aAlfa;
                }`,
            fragmentShader: /* glsl */`
                uniform sampler2D uDoku;
                uniform vec3 uRenk;
                uniform vec3 uSisRengi;
                varying float vAlfa;
                varying float vSis;
                void main() {
                    float a = texture2D(uDoku, gl_PointCoord).a * vAlfa;
                    #ifdef KATKI
                        gl_FragColor = vec4(uRenk * (1.0 - vSis), a);
                    #else
                        gl_FragColor = vec4(mix(uRenk, uSisRengi, vSis), a);
                    #endif
                }`,
            transparent: true,
            depthWrite: false,
            blending: katki ? THREE.AdditiveBlending : THREE.NormalBlending
        });

        this.nesne = new THREE.Points(geo, this.malzeme);
        this.nesne.frustumCulled = false;
        this.nesne.renderOrder = 5;
    }

    yay(p) {
        if (this.parcalar.length >= this.kapasite) this.parcalar.shift();
        p.yas = 0;
        p.vx = p.vx || 0; p.vy = p.vy || 0; p.vz = p.vz || 0;
        p.omur = p.omur || 1;
        p.b0 = p.b0 ?? 1; p.b1 = p.b1 ?? p.b0;
        p.a0 = p.a0 ?? 1;
        p.surtunme = p.surtunme || 0;
        p.yercekimi = p.yercekimi || 0;
        this.parcalar.push(p);
    }

    guncelle(dt) {
        const dizi = this.parcalar;
        let n = 0;
        for (let i = 0; i < dizi.length; i++) {
            const p = dizi[i];
            p.yas += dt;
            if (p.yas >= p.omur) continue;
            const s = Math.max(0, 1 - p.surtunme * dt);
            p.vx *= s; p.vy = p.vy * s - p.yercekimi * dt; p.vz *= s;
            p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
            if (p.zeminY !== undefined && p.y < p.zeminY) { p.y = p.zeminY; p.vy = 0; }

            const t = p.yas / p.omur;
            this.konum[n * 3] = p.x;
            this.konum[n * 3 + 1] = p.y;
            this.konum[n * 3 + 2] = p.z;
            this.boyut[n] = p.b0 + (p.b1 - p.b0) * t;
            this.alfa[n] = p.a0 * Math.min(1, t * 8) * (1 - t) * (1 - t * 0.35);
            dizi[n] = p;
            n++;
        }
        dizi.length = n;
        this.nesne.geometry.setDrawRange(0, n);
        this.konumAttr.needsUpdate = true;
        this.boyutAttr.needsUpdate = true;
        this.alfaAttr.needsUpdate = true;
    }
}
