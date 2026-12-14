/**
 * İstanbul 3D — Sinematik Ortam
 * - Altın saat (Golden Hour) fiziksel gökyüzü (Sky / Preetham)
 * - Gökyüzünden üretilen HDR çevre haritası (PBR yansımaları) + su için gök küp haritası
 * - Güneş (yumuşak gölgeli), gök/zemin dolgu ve soğuk kenar ışığı
 * - FogExp2 atmosferik sis (rengi gökyüzünün ufkundan otomatik örneklenir)
 * - ACESFilmic ton eşleme + Bloom + sinematik renk derecelendirme/vinyet/film greni
 */
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { nesneyiSerbestBirak } from './ModelYardimcilari.js';

export const ORTAM_AYARLARI = {
    gunesYukselis: 4.2,     // derece — ufka yakın altın saat güneşi
    gunesAzimut: 150,       // +Z'den +X'e derece: vapurun sağ-önünde batan güneş
    pozlama: 0.5,
    sisYogunlugu: 0.00105,
    bloomGucu: 0.42,
    bloomYaricap: 0.55,
    bloomEsik: 0.95,
    gunesYogunlugu: 2.6,
    cevreYogunlugu: 0.55
};

const SinematikShader = {
    uniforms: {
        tDiffuse: { value: null },
        uZaman: { value: 0 },
        uHasar: { value: 0 },
        uPerde: { value: 1 },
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
        uniform vec2 uCozunurluk;
        varying vec2 vUv;

        void main() {
            vec2 m = vUv - 0.5;
            float r2 = dot(m, m);

            // Lens kenarlarında çok hafif kromatik sapma
            vec3 c;
            c.r = texture2D(tDiffuse, vUv + m * r2 * 0.012).r;
            c.g = texture2D(tDiffuse, vUv).g;
            c.b = texture2D(tDiffuse, vUv - m * r2 * 0.012).b;

            // Sinematik renk derecelendirme: gölgeler camgöbeği, parlaklar kehribar
            float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
            c = mix(c, c * vec3(0.90, 0.99, 1.07), (1.0 - lum) * 0.30);
            c = mix(c, c * vec3(1.06, 1.00, 0.90), smoothstep(0.35, 1.0, lum) * 0.35);
            c = mix(c, smoothstep(0.0, 1.0, c), 0.16);

            // Oval vinyet
            float vin = smoothstep(0.92, 0.28, length(m * vec2(1.0, 0.82)));
            c *= mix(0.58, 1.0, vin);

            // Çarpışma anında kırmızı kenar flaşı
            c = mix(c, vec3(0.62, 0.06, 0.04), uHasar * (1.0 - vin * 0.85) * 0.75);

            // Film greni
            float gren = fract(sin(dot(vUv * uCozunurluk + fract(uZaman) * 97.0, vec2(12.9898, 78.233))) * 43758.5453);
            c += (gren - 0.5) * 0.028;

            c = mix(c, vec3(0.0), uPerde);
            gl_FragColor = vec4(c, 1.0);
        }`
};

export class SinematikOrtam {
    constructor(kapsayici, ayarlar = ORTAM_AYARLARI) {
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
        tuval.className = 'v3d-tuval';
        Object.assign(tuval.style, {
            position: 'absolute', inset: '0', width: '100%', height: '100%', display: 'block', zIndex: '1'
        });
        kapsayici.appendChild(tuval);

        this.sahne = new THREE.Scene();
        this.kamera = new THREE.PerspectiveCamera(60, w / h, 0.5, 9000);

        // Partikül / ışık noktaları için piksel ölçeği (resize ve FOV ile güncellenir)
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
        this.gok.scale.setScalar(4000);
        this.gok.renderOrder = -10;
        this.gok.frustumCulled = false;
        this.gok.material.depthWrite = false;
        const u = this.gok.material.uniforms;
        u.turbidity.value = 7.0;
        u.rayleigh.value = 2.4;
        u.mieCoefficient.value = 0.0062;
        u.mieDirectionalG.value = 0.86;
        u.sunPosition.value.copy(this.gunesYonu);
        this.sahne.add(this.gok);

        // Yalnızca gökyüzünü içeren yardımcı sahne (küp harita + PMREM için)
        this.gokSahnesi = new THREE.Scene();
        const gokKopya = new Sky();
        gokKopya.scale.setScalar(4000);
        gokKopya.material = this.gok.material;
        this.gokSahnesi.add(gokKopya);

        // Su yansımaları için mipmap'li HDR gök küp haritası
        this.gokKupHedef = new THREE.WebGLCubeRenderTarget(256, {
            type: THREE.HalfFloatType,
            generateMipmaps: true,
            minFilter: THREE.LinearMipmapLinearFilter
        });
        const kupKamera = new THREE.CubeCamera(1, 10000, this.gokKupHedef);
        kupKamera.update(this.renderer, this.gokSahnesi);

        // PBR malzemeler için gökyüzü çevre ışığı
        const pmrem = new THREE.PMREMGenerator(this.renderer);
        this.cevreHedef = pmrem.fromScene(this.gokSahnesi, 0, 1, 10000);
        pmrem.dispose();
        this.sahne.environment = this.cevreHedef.texture;
        this.sahne.environmentIntensity = a.cevreYogunlugu;

        // Sis rengi: gökyüzünün ufuk çizgisinden ölçülür (sis ile gök kusursuz kaynaşır)
        this.ufukRengi = this.ufukRengiOrnekle();
        this.sahne.fog = new THREE.FogExp2(this.ufukRengi.clone(), a.sisYogunlugu);
    }

    ufukRengiOrnekle() {
        const yedek = new THREE.Color(1.15, 0.62, 0.36);
        let hedef = null;
        try {
            hedef = new THREE.WebGLRenderTarget(64, 32, { type: THREE.FloatType });
            const kam = new THREE.PerspectiveCamera(110, 2, 1, 10000);
            const g = this.gunesYonu;
            // Güneşin 60° yanına bak: ufuk tonunu güneş diskine boğulmadan yakala
            const aci = Math.atan2(g.x, g.z) + THREE.MathUtils.degToRad(60);
            kam.lookAt(Math.sin(aci), 0, Math.cos(aci));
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
        this.gunes = new THREE.DirectionalLight(new THREE.Color(1.0, 0.66, 0.40), a.gunesYogunlugu);
        this.gunes.castShadow = true;
        this.gunes.shadow.mapSize.set(2048, 2048);
        const sk = this.gunes.shadow.camera;
        sk.left = -44; sk.right = 44; sk.top = 44; sk.bottom = -44;
        sk.near = 1; sk.far = 460;
        this.gunes.shadow.bias = -0.0004;
        this.gunes.shadow.normalBias = 0.045;
        this.sahne.add(this.gunes, this.gunes.target);

        this.dolgu = new THREE.HemisphereLight(0xffd7b0, 0x1a3542, 0.32);
        this.sahne.add(this.dolgu);

        // Arkadan-soldan soğuk kenar ışığı: siluetleri gökten ayırır
        this.kenarIsigi = new THREE.DirectionalLight(0x86a6cc, 0.38);
        this.kenarYonu = new THREE.Vector3(-0.55, 0.45, 0.7).normalize();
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

        this.sinemaPass = new ShaderPass(SinematikShader);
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
        this.gunes.target.position.copy(merkez);
        this.gunes.position.copy(merkez).addScaledVector(this.gunesYonu, 220);
        this.kenarIsigi.target.position.copy(merkez);
        this.kenarIsigi.position.copy(merkez).addScaledVector(this.kenarYonu, 120);
        this.gok.position.copy(this.kamera.position);
    }

    set hasar(v) { this.sinemaPass.uniforms.uHasar.value = v; }
    set perde(v) { this.sinemaPass.uniforms.uPerde.value = v; }

    render(dt, zaman) {
        this.sinemaPass.uniforms.uZaman.value = zaman;
        this.composer.render(dt);
    }

    dispose() {
        try {
            nesneyiSerbestBirak(this.sahne);
            nesneyiSerbestBirak(this.gokSahnesi);
            this.gokKupHedef.dispose();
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
