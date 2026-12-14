/**
 * Erzurum (Palandöken) 3D — Sinematik Kış Ortamı, Dağ Sisi, Kar Yağışı ve Partikül Efektleri
 * - Berrak Anadolu kış güneşi (Sky fiziksel atmosfer + uzun mavi kar gölgeleri + sıcak güneş parıltısı)
 * - Gökyüzünden üretilen HDR çevre haritası (PBR gözlük, kayak, çay bardağı ve kalkan yansımaları)
 * - FogExp2 hafif dağ sisi + ACESFilmic ton eşleme + UnrealBloom + kış renk derecelendirme shader'ı
 * - Ekrana ve kameraya doğru 3 boyutlu hacimde yağan dinamik kar taneleri (KarYagisiSistemi)
 */
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

export const PALANDOKEN_ORTAM_AYARLARI = {
    geceModu: false,
    gunesYukselis: 15.5,    // derece — eğik kış güneşi: karda uzun mavi gölgeler ve kristal parıltı üretir
    gunesAzimut: 146,       // sağ-ön dağ sırtından vuran parlak kış güneşi
    pozlama: 0.50,
    sisYogunlugu: 0.00112,  // hafif Palandöken dağ sisi
    bloomGucu: 0.44,
    bloomYaricap: 0.58,
    bloomEsik: 0.88,
    gunesYogunlugu: 2.65,
    cevreYogunlugu: 0.64
};

export const PALANDOKEN_GECE_ORTAM_AYARLARI = {
    geceModu: true,
    gunesYukselis: 28.0,    // yüksek kış ayı açısı
    gunesAzimut: 152,
    pozlama: 0.62,
    sisYogunlugu: 0.00148,  // sinematik gece mavisi dağ sisi
    bloomGucu: 0.54,
    bloomYaricap: 0.62,
    bloomEsik: 0.82,
    gunesYogunlugu: 0.28,   // düşürülmüş soğuk ay ışığı
    cevreYogunlugu: 0.14    // düşürülmüş gece ortam/çevre yansıması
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
    r.addColorStop(0.30, 'rgba(245,250,255,0.64)');
    r.addColorStop(1, 'rgba(235,246,255,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
}

export function nesneyiSerbestBirak(kok) {
    if (!kok) return;
    const dokular = new Set();
    kok.traverse(o => {
        if (o.geometry) o.geometry.dispose();
        const malzemeler = Array.isArray(o.material) ? o.material : (o.material ? [o.material] : []);
        malzemeler.forEach(m => {
            Object.values(m).forEach(v => { if (v && v.isTexture) dokular.add(v); });
            if (m.uniforms) {
                Object.values(m.uniforms).forEach(u => {
                    if (u && u.value && u.value.isTexture) dokular.add(u.value);
                });
            }
            m.dispose();
        });
    });
    dokular.forEach(t => t.dispose());
}

const KisSinematikShader = {
    uniforms: {
        tDiffuse: { value: null },
        uZaman: { value: 0 },
        uHasar: { value: 0 },
        uPerde: { value: 1 },
        uKalkan: { value: 0 },
        uGece: { value: 0 },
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
        uniform float uKalkan;
        uniform float uGece;
        uniform vec2 uCozunurluk;
        varying vec2 vUv;

        void main() {
            vec2 m = vUv - 0.5;
            float r2 = dot(m, m);

            // Hafif sinematik lens kromatik sapması
            vec3 c;
            c.r = texture2D(tDiffuse, vUv + m * r2 * 0.010).r;
            c.g = texture2D(tDiffuse, vUv).g;
            c.b = texture2D(tDiffuse, vUv - m * r2 * 0.010).b;

            // Palandöken Kış Renk Derecelendirmesi:
            // Gündüz: Gölgelerde berrak buzul mavisi, güneş alan kar sırtlarında temiz fildişi-altın kış güneşi
            // Gece: Koyu gece mavisi gölgeler ve sıcak kafa lambası kontrastı
            float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
            if (uGece > 0.5) {
                c = mix(c, c * vec3(0.78, 0.90, 1.18), (1.0 - lum) * 0.42);
                c = mix(c, c * vec3(1.05, 1.02, 0.95), smoothstep(0.28, 0.95, lum) * 0.24);
                float geceVin = smoothstep(0.96, 0.24, length(m * vec2(1.0, 0.82)));
                c *= mix(0.50, 1.0, geceVin);
            } else {
                c = mix(c, c * vec3(0.90, 0.98, 1.12), (1.0 - lum) * 0.34);
                c = mix(c, c * vec3(1.04, 1.02, 0.97), smoothstep(0.32, 0.98, lum) * 0.28);
                c = mix(c, smoothstep(0.0, 1.0, c), 0.10);
                float vin = smoothstep(0.95, 0.28, length(m * vec2(1.0, 0.82)));
                c *= mix(0.62, 1.0, vin);
            }

            float vinKenar = smoothstep(0.95, 0.28, length(m * vec2(1.0, 0.82)));

            // Kalkan (Sıcak Çay / Salep) aktifken kenarlarda zarif mavi-altın koruyucu aura ışıması
            if (uKalkan > 0.001) {
                float kenar = (1.0 - vinKenar) * uKalkan;
                vec3 maviAltin = mix(vec3(0.22, 0.62, 1.0), vec3(1.0, 0.80, 0.30), 0.5 + 0.5 * sin(uZaman * 5.0));
                c += maviAltin * kenar * 0.26;
            }

            // Çarpışma anında kırmızı kenar flaşı
            c = mix(c, vec3(0.66, 0.07, 0.05), uHasar * (1.0 - vinKenar * 0.84) * 0.78);

            // İnce 35mm film greni
            float gren = fract(sin(dot(vUv * uCozunurluk + fract(uZaman) * 97.0, vec2(12.9898, 78.233))) * 43758.5453);
            c += (gren - 0.5) * 0.020;

            c = mix(c, vec3(0.0), uPerde);
            gl_FragColor = vec4(c, 1.0);
        }`
};

export class PalandokenOrtam {
    constructor(kapsayici, ayarlar = PALANDOKEN_ORTAM_AYARLARI) {
        this.kapsayici = kapsayici;
        this.ayarlar = ayarlar;
        this.geceModu = !!ayarlar.geceModu;
        const { w, h } = this.boyutOku();

        this.pikselOrani = Math.min(window.devicePixelRatio || 1, 1.5);
        this.renderer = new THREE.WebGLRenderer({
            antialias: false,
            powerPreference: 'high-performance',
            stencil: false
        });
        this.renderer.setPixelRatio(this.pikselOrani);
        this.renderer.setSize(w, h, false);
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = ayarlar.pozlama;
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

        const tuval = this.renderer.domElement;
        tuval.className = 'e3d-tuval';
        Object.assign(tuval.style, {
            position: 'absolute',
            inset: '0',
            width: '100%',
            height: '100%',
            display: 'block',
            zIndex: '1'
        });
        kapsayici.appendChild(tuval);

        this.sahne = new THREE.Scene();
        this.kamera = new THREE.PerspectiveCamera(60, w / h, 0.4, 7500);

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

        if (this.geceModu) {
            this.sahne.background = new THREE.Color(0x030816);
            this.gok = new THREE.Group();
            this.gok.frustumCulled = false;

            // 1) Koyu Gece Mavisi Gökkubbe (Zenith #020510 -> Ufuk #0a1a38)
            const kubbeMal = new THREE.ShaderMaterial({
                side: THREE.BackSide,
                depthWrite: false,
                vertexShader: /* glsl */`
                    varying vec3 vYon;
                    void main() {
                        vYon = normalize(position);
                        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                    }`,
                fragmentShader: /* glsl */`
                    varying vec3 vYon;
                    void main() {
                        float h = clamp(vYon.y, -0.15, 1.0);
                        vec3 ufuk = vec3(0.039, 0.102, 0.220);
                        vec3 orta = vec3(0.020, 0.052, 0.132);
                        vec3 tepe = vec3(0.008, 0.018, 0.052);
                        vec3 renk = mix(ufuk, orta, smoothstep(-0.04, 0.28, h));
                        renk = mix(renk, tepe, smoothstep(0.24, 0.88, h));
                        gl_FragColor = vec4(renk, 1.0);
                    }`
            });
            const kubbeMesh = new THREE.Mesh(new THREE.SphereGeometry(5400, 32, 20), kubbeMal);
            kubbeMesh.renderOrder = -10;
            kubbeMesh.frustumCulled = false;
            this.gok.add(kubbeMesh);

            // 2) Yıldızlı Koyu Gece Gökyüzü (1450 adet titreşen 3D yıldız)
            if (!this._noktaDokusu) this._noktaDokusu = parlamaDokusu();
            const yildizSayisi = 1450;
            const yKonum = new Float32Array(yildizSayisi * 3);
            const yRenk = new Float32Array(yildizSayisi * 3);
            const yBoyut = new Float32Array(yildizSayisi);
            const yFaz = new Float32Array(yildizSayisi);

            for (let i = 0; i < yildizSayisi; i++) {
                const u = Math.random();
                const v = Math.random();
                const teta = u * Math.PI * 2;
                // Ufuk çizgisinin üstündeki yarımküreye yoğunlaştır
                const yukseklik = Math.pow(v, 0.72) * 0.94 + 0.03;
                const yatayR = Math.sqrt(Math.max(0.001, 1 - yukseklik * yukseklik));
                const r = 5050;

                yKonum[i * 3] = Math.cos(teta) * yatayR * r;
                yKonum[i * 3 + 1] = yukseklik * r;
                yKonum[i * 3 + 2] = Math.sin(teta) * yatayR * r;

                const parlakYildiz = Math.random() < 0.14;
                yBoyut[i] = parlakYildiz ? (2.6 + Math.random() * 2.4) : (1.1 + Math.random() * 1.5);
                yFaz[i] = Math.random() * Math.PI * 2;

                // Doğal yıldız renk tonları (buz mavisi-beyaz, saf beyaz, sıcak altın yıldız)
                const renkSecim = Math.random();
                if (renkSecim < 0.55) {
                    yRenk[i * 3] = 0.86; yRenk[i * 3 + 1] = 0.93; yRenk[i * 3 + 2] = 1.0;
                } else if (renkSecim < 0.85) {
                    yRenk[i * 3] = 1.0; yRenk[i * 3 + 1] = 0.99; yRenk[i * 3 + 2] = 0.96;
                } else {
                    yRenk[i * 3] = 1.0; yRenk[i * 3 + 1] = 0.90; yRenk[i * 3 + 2] = 0.72;
                }
            }

            const yGeo = new THREE.BufferGeometry();
            yGeo.setAttribute('position', new THREE.BufferAttribute(yKonum, 3));
            yGeo.setAttribute('aRenk', new THREE.BufferAttribute(yRenk, 3));
            yGeo.setAttribute('aBoyut', new THREE.BufferAttribute(yBoyut, 1));
            yGeo.setAttribute('aFaz', new THREE.BufferAttribute(yFaz, 1));

            this.yildizMalzeme = new THREE.ShaderMaterial({
                uniforms: {
                    uDoku: { value: this._noktaDokusu },
                    uZaman: { value: 0 },
                    uPikselOrani: { value: this.pikselOrani }
                },
                vertexShader: /* glsl */`
                    attribute vec3 aRenk;
                    attribute float aBoyut;
                    attribute float aFaz;
                    uniform float uZaman;
                    uniform float uPikselOrani;
                    varying vec3 vRenk;
                    varying float vParlaklik;
                    void main() {
                        vRenk = aRenk;
                        float titreme = 0.72 + 0.28 * sin(uZaman * 2.6 + aFaz);
                        vParlaklik = titreme;
                        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                        gl_PointSize = aBoyut * uPikselOrani * (0.88 + 0.16 * titreme);
                    }`,
                fragmentShader: /* glsl */`
                    uniform sampler2D uDoku;
                    varying vec3 vRenk;
                    varying float vParlaklik;
                    void main() {
                        float a = texture2D(uDoku, gl_PointCoord).a;
                        if (a < 0.02) discard;
                        gl_FragColor = vec4(vRenk * (1.45 * vParlaklik), a * vParlaklik);
                    }`,
                transparent: true,
                depthWrite: false,
                blending: THREE.AdditiveBlending
            });

            const yildizNoktalari = new THREE.Points(yGeo, this.yildizMalzeme);
            yildizNoktalari.renderOrder = -9;
            yildizNoktalari.frustumCulled = false;
            this.gok.add(yildizNoktalari);

            // 3) Palandöken Kış Ayı ve Yumuşak Gece Halesi
            const ayKonum = this.gunesYonu.clone().multiplyScalar(4850);
            const ayDisk = new THREE.Mesh(
                new THREE.CircleGeometry(105, 28),
                new THREE.MeshBasicMaterial({
                    color: hdrRenk(0xe8f2ff, 2.4),
                    depthWrite: false
                })
            );
            ayDisk.position.copy(ayKonum);
            ayDisk.lookAt(0, 0, 0);
            ayDisk.renderOrder = -8;

            const ayHale = new THREE.Mesh(
                new THREE.PlaneGeometry(620, 620),
                new THREE.MeshBasicMaterial({
                    map: this._noktaDokusu,
                    color: hdrRenk(0x6ea8eb, 0.85),
                    transparent: true,
                    opacity: 0.42,
                    blending: THREE.AdditiveBlending,
                    depthWrite: false
                })
            );
            ayHale.position.copy(ayKonum);
            ayHale.lookAt(0, 0, 0);
            ayHale.renderOrder = -8;
            this.gok.add(ayHale, ayDisk);

            this.sahne.add(this.gok);

            // Gece PBR yansıma ortam haritası (düşük yoğunluklu koyu gece mavisi kubbe)
            this.gokSahnesi = new THREE.Scene();
            const gokKopya = new THREE.Mesh(new THREE.SphereGeometry(5000, 16, 12), kubbeMal.clone());
            this.gokSahnesi.add(gokKopya);

            const pmrem = new THREE.PMREMGenerator(this.renderer);
            this.cevreHedef = pmrem.fromScene(this.gokSahnesi, 0, 1, 10000);
            pmrem.dispose();
            this.sahne.environment = this.cevreHedef.texture;
            this.sahne.environmentIntensity = a.cevreYogunlugu;

            // Gece mavisi dağ sisi
            this.ufukRengi = new THREE.Color(0x0a1a38);
            this.sahne.fog = new THREE.FogExp2(this.ufukRengi.clone(), a.sisYogunlugu);
            return;
        }

        this.gok = new Sky();
        this.gok.scale.setScalar(5500);
        this.gok.renderOrder = -10;
        this.gok.frustumCulled = false;
        this.gok.material.depthWrite = false;

        const u = this.gok.material.uniforms;
        // Berrak yüksek irtifa Erzurum kış gökyüzü ve ufukta yumuşak güneş halesi
        u.turbidity.value = 3.6;
        u.rayleigh.value = 1.45;
        u.mieCoefficient.value = 0.0048;
        u.mieDirectionalG.value = 0.84;
        u.sunPosition.value.copy(this.gunesYonu);
        this.sahne.add(this.gok);

        this.gokSahnesi = new THREE.Scene();
        const gokKopya = new Sky();
        gokKopya.scale.setScalar(5500);
        gokKopya.material = this.gok.material;
        this.gokSahnesi.add(gokKopya);

        const pmrem = new THREE.PMREMGenerator(this.renderer);
        this.cevreHedef = pmrem.fromScene(this.gokSahnesi, 0, 1, 10000);
        pmrem.dispose();
        this.sahne.environment = this.cevreHedef.texture;
        this.sahne.environmentIntensity = a.cevreYogunlugu;

        // Hafif kış dağ sisi (ufuktaki karlı zirvelerle kusursuz kaynaşan buz-beyazı/açık gök mavisi)
        this.ufukRengi = new THREE.Color(0xdbe9f6);
        this.sahne.fog = new THREE.FogExp2(this.ufukRengi.clone(), a.sisYogunlugu);
    }

    isiklariKur() {
        const a = this.ayarlar;

        if (this.geceModu) {
            // 1) Düşürülmüş gece ortam & ay ışığı
            this.gunes = new THREE.DirectionalLight(new THREE.Color(0x6c96cc), a.gunesYogunlugu);
            this.gunes.castShadow = false;
            this.sahne.add(this.gunes, this.gunes.target);

            this.dolgu = new THREE.HemisphereLight(0x162e58, 0x081122, 0.17);
            this.sahne.add(this.dolgu);

            this.kenarIsigi = new THREE.DirectionalLight(0x3b6fa8, 0.16);
            this.kenarYonu = new THREE.Vector3(-0.60, 0.44, 0.67).normalize();
            this.sahne.add(this.kenarIsigi, this.kenarIsigi.target);

            // 2) Kayakçının önünü aydınlatan güçlü Kafa Lambası / Projektör Işığı (SpotLight)
            this.kafaLambasi = new THREE.SpotLight(0xfff5dc, 84, 110, 0.56, 0.56, 1.05);
            this.kafaLambasi.castShadow = true;
            this.kafaLambasi.shadow.mapSize.set(1024, 1024);
            this.kafaLambasi.shadow.camera.near = 0.8;
            this.kafaLambasi.shadow.camera.far = 110;
            this.kafaLambasi.shadow.bias = -0.0005;
            this.kafaLambasi.shadow.normalBias = 0.035;
            this.sahne.add(this.kafaLambasi, this.kafaLambasi.target);

            // 3. şahıs kameradan kayakçı siluetinin net seçilmesi için çok hafif yakın karakter dolgusu
            this.kayakciGeceDolgu = new THREE.PointLight(0xb8d8ff, 2.6, 8.0, 1.6);
            this.sahne.add(this.kayakciGeceDolgu);
            return;
        }

        // Parlak kış güneşi (sıcak fildişi güneş ışığı, karda yumuşak gölgeler)
        this.gunes = new THREE.DirectionalLight(new THREE.Color(1.0, 0.93, 0.82), a.gunesYogunlugu);
        this.gunes.castShadow = true;
        this.gunes.shadow.mapSize.set(2048, 2048);
        const sk = this.gunes.shadow.camera;
        sk.left = -56;
        sk.right = 56;
        sk.top = 58;
        sk.bottom = -58;
        sk.near = 1;
        sk.far = 420;
        this.gunes.shadow.bias = -0.00045;
        this.gunes.shadow.normalBias = 0.045;
        this.sahne.add(this.gunes, this.gunes.target);

        // Gökyüzü buz mavisi & kar yansıması yarımküre dolgusu (gölgelerin koyu gri değil canlı dağ mavisi olmasını sağlar)
        this.dolgu = new THREE.HemisphereLight(0xd9ecff, 0x7d9ab8, 0.78);
        this.sahne.add(this.dolgu);

        // Sol-arkadan soğuk buzul kenar ışığı (kayakçı ve çam siluetlerini öne çıkarır)
        this.kenarIsigi = new THREE.DirectionalLight(0x9bd0ff, 0.52);
        this.kenarYonu = new THREE.Vector3(-0.60, 0.44, 0.67).normalize();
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

        this.sinemaPass = new ShaderPass(KisSinematikShader);
        this.sinemaPass.uniforms.uCozunurluk.value.set(w, h);
        this.sinemaPass.uniforms.uGece.value = this.geceModu ? 1.0 : 0.0;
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

    isiklariTakipEt(merkez, egimOfsetY = -5) {
        this.gunes.target.position.set(merkez.x * 0.5, merkez.y + egimOfsetY, merkez.z - 22);
        this.gunes.position.copy(this.gunes.target.position).addScaledVector(this.gunesYonu, 210);
        this.kenarIsigi.target.position.copy(merkez);
        this.kenarIsigi.position.copy(merkez).addScaledVector(this.kenarYonu, 130);
        this.gok.position.copy(this.kamera.position);
        if (this.kayakciGeceDolgu) {
            this.kayakciGeceDolgu.position.set(merkez.x, merkez.y + 2.6, merkez.z + 1.8);
        }
    }

    kafaLambasiTakipEt(kaynakX, kaynakY, kaynakZ, hedefX, hedefY, hedefZ) {
        if (!this.kafaLambasi) return;
        this.kafaLambasi.position.set(kaynakX, kaynakY, kaynakZ);
        this.kafaLambasi.target.position.set(hedefX, hedefY, hedefZ);
        this.kafaLambasi.target.updateMatrixWorld();
    }

    set hasar(v) { this.sinemaPass.uniforms.uHasar.value = v; }
    set perde(v) { this.sinemaPass.uniforms.uPerde.value = v; }
    set kalkan(v) { this.sinemaPass.uniforms.uKalkan.value = v; }

    render(dt, zaman) {
        this.sinemaPass.uniforms.uZaman.value = zaman;
        if (this.yildizMalzeme) {
            this.yildizMalzeme.uniforms.uZaman.value = zaman;
        }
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
            if (this.cevreHedef) this.cevreHedef.dispose();
            if (this.bloom) this.bloom.dispose();
            if (this.composer) this.composer.dispose();
            this.renderer.dispose();
            this.renderer.forceContextLoss();
        } catch (_) { /* yoksay */ }
        const tuval = this.renderer.domElement;
        if (tuval && tuval.parentElement) tuval.parentElement.removeChild(tuval);
    }
}

// ---------------------------------------------------------------------------
// EKRANA DOĞRU YAĞAN 3 BOYUTLU KAR PARÇACIKLARI SİSTEMİ
// ---------------------------------------------------------------------------
export class KarYagisiSistemi {
    constructor(ortam, adet = 950) {
        if (!ortam._noktaDokusu) ortam._noktaDokusu = parlamaDokusu();
        this.adet = adet;
        this.kutuX = 64;
        this.kutuY = 34;
        this.kutuZ = 78;

        this.konum = new Float32Array(adet * 3);
        this.boyut = new Float32Array(adet);
        this.alfa = new Float32Array(adet);
        this.hizlar = new Float32Array(adet * 3);
        this.fazlar = new Float32Array(adet);

        for (let i = 0; i < adet; i++) {
            this.konum[i * 3] = (Math.random() - 0.5) * this.kutuX;
            this.konum[i * 3 + 1] = (Math.random() - 0.5) * this.kutuY;
            this.konum[i * 3 + 2] = (Math.random() - 0.5) * this.kutuZ;

            this.hizlar[i * 3] = (Math.random() - 0.5) * 2.6;     // yatay esinti
            this.hizlar[i * 3 + 1] = -(3.2 + Math.random() * 4.8); // aşağı süzülüş
            this.hizlar[i * 3 + 2] = 6.5 + Math.random() * 8.5;   // kameraya/ekrana doğru rüzgâr akışı

            this.boyut[i] = 0.16 + Math.random() * 0.28;
            this.alfa[i] = 0.45 + Math.random() * 0.50;
            this.fazlar[i] = Math.random() * Math.PI * 2;
        }

        const geo = new THREE.BufferGeometry();
        this.konumAttr = new THREE.BufferAttribute(this.konum, 3).setUsage(THREE.DynamicDrawUsage);
        geo.setAttribute('position', this.konumAttr);
        geo.setAttribute('aBoyut', new THREE.BufferAttribute(this.boyut, 1));
        geo.setAttribute('aAlfa', new THREE.BufferAttribute(this.alfa, 1));

        this.malzeme = new THREE.ShaderMaterial({
            uniforms: {
                uDoku: { value: ortam._noktaDokusu },
                uNoktaOlcegi: ortam.noktaOlcegi,
                uKarRenk: {
                    value: ortam.geceModu
                        ? new THREE.Color(0.72, 0.82, 0.96)
                        : new THREE.Color(0.97, 0.99, 1.0)
                },
                uAlfaCarpan: { value: ortam.geceModu ? 0.76 : 1.0 }
            },
            vertexShader: /* glsl */`
                attribute float aBoyut;
                attribute float aAlfa;
                uniform float uNoktaOlcegi;
                uniform float uAlfaCarpan;
                varying float vAlfa;
                void main() {
                    vec4 mv = modelViewMatrix * vec4(position, 1.0);
                    gl_Position = projectionMatrix * mv;
                    float mesafe = max(0.8, -mv.z);
                    gl_PointSize = clamp(aBoyut * uNoktaOlcegi / mesafe, 1.5, 22.0);
                    // Kameraya çok yaklaşan veya uzaklaşan taneleri yumuşakça sönümle
                    float yakinSonum = smoothstep(0.8, 3.2, mesafe);
                    float uzakSonum = 1.0 - smoothstep(48.0, 74.0, mesafe);
                    vAlfa = aAlfa * yakinSonum * uzakSonum * uAlfaCarpan;
                }`,
            fragmentShader: /* glsl */`
                uniform sampler2D uDoku;
                uniform vec3 uKarRenk;
                varying float vAlfa;
                void main() {
                    float a = texture2D(uDoku, gl_PointCoord).a * vAlfa;
                    if (a < 0.01) discard;
                    gl_FragColor = vec4(uKarRenk, a);
                }`,
            transparent: true,
            depthWrite: false
        });

        this.nesne = new THREE.Points(geo, this.malzeme);
        this.nesne.frustumCulled = false;
        this.nesne.renderOrder = 8;
    }

    guncelle(dt, zaman, kameraKonum) {
        const yariX = this.kutuX * 0.5;
        const yariY = this.kutuY * 0.5;
        const yariZ = this.kutuZ * 0.5;

        // Kar hacminin merkezini kameranın hemen önüne yerleştir
        const merkezX = kameraKonum.x;
        const merkezY = kameraKonum.y + 2.0;
        const merkezZ = kameraKonum.z - 22.0;

        for (let i = 0; i < this.adet; i++) {
            const ix = i * 3;
            const salinim = Math.sin(zaman * 2.1 + this.fazlar[i]) * 1.8;

            let x = this.konum[ix] + (this.hizlar[ix] + salinim) * dt;
            let y = this.konum[ix + 1] + this.hizlar[ix + 1] * dt;
            let z = this.konum[ix + 2] + this.hizlar[ix + 2] * dt;

            // Kamera hacmi dışına çıkan kar tanelerini kesintisiz karşı tarafa sar
            if (x < merkezX - yariX) x += this.kutuX;
            else if (x > merkezX + yariX) x -= this.kutuX;

            if (y < merkezY - yariY) y += this.kutuY;
            else if (y > merkezY + yariY) y -= this.kutuY;

            if (z > kameraKonum.z + 4.0) z -= this.kutuZ;
            else if (z < merkezZ - yariZ) z += this.kutuZ;

            this.konum[ix] = x;
            this.konum[ix + 1] = y;
            this.konum[ix + 2] = z;
        }
        this.konumAttr.needsUpdate = true;
    }
}

// ---------------------------------------------------------------------------
// SİSLE UYUMLU DİNAMİK PARTİKÜL SİSTEMİ (Kar Tozu Spreyi, Kapı Parlaması, Kalkan Kıvılcımı)
// ---------------------------------------------------------------------------
export class ParcacikSistemi {
    constructor(ortam, { kapasite = 380, renk = 0xffffff, katki = false } = {}) {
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
        this.nesne.renderOrder = 6;
    }

    yay(p) {
        if (this.parcalar.length >= this.kapasite) this.parcalar.shift();
        p.yas = 0;
        p.vx = p.vx || 0;
        p.vy = p.vy || 0;
        p.vz = p.vz || 0;
        p.omur = p.omur || 1;
        p.b0 = p.b0 ?? 1;
        p.b1 = p.b1 ?? p.b0;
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
            p.vx *= s;
            p.vy = p.vy * s - p.yercekimi * dt;
            p.vz *= s;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.z += p.vz * dt;
            if (p.zeminY !== undefined && p.y < p.zeminY) {
                p.y = p.zeminY;
                p.vy = 0;
            }

            const t = p.yas / p.omur;
            this.konum[n * 3] = p.x;
            this.konum[n * 3 + 1] = p.y;
            this.konum[n * 3 + 2] = p.z;
            this.boyut[n] = p.b0 + (p.b1 - p.b0) * t;
            this.alfa[n] = p.a0 * Math.min(1, t * 7) * (1 - t) * (1 - t * 0.3);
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
