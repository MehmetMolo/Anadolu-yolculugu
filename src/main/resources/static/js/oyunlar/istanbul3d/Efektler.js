/**
 * İstanbul 3D — Partikül ve Işık Efektleri
 * - ParcacikSistemi: baca dumanı, dümen köpüğü, sıçrama ve jeton kıvılcımları (CPU güncellemeli Points)
 * - IsikNoktalari: kıyı lambaları, köprü ışıkları, pencere pırıltıları (sabit, bloom'lu noktalar)
 * - parlamaMalzemesi: su üstü ışık yansıma şeritleri (instancing destekli, sisle sönen)
 * Tüm malzemeler sahnenin FogExp2 sisine uyumludur.
 */
import * as THREE from 'three';
import { parlamaDokusu } from './ModelYardimcilari.js';

function noktaDokusu(ortam) {
    if (!ortam._noktaDokusu) ortam._noktaDokusu = parlamaDokusu(false);
    return ortam._noktaDokusu;
}

export function sisUniformlari(ortam) {
    const sis = ortam.sahne.fog;
    return {
        uSisRengi: { value: sis.color },
        uSisYogunlugu: { value: sis.density }
    };
}

// ---------------------------------------------------------------------------
// DİNAMİK PARTİKÜL SİSTEMİ
// ---------------------------------------------------------------------------
export class ParcacikSistemi {
    /**
     * @param {SinematikOrtam} ortam
     * @param {{kapasite?:number, renk?:number|THREE.Color, katki?:boolean, doku?:THREE.Texture}} secenek
     */
    constructor(ortam, { kapasite = 400, renk = 0xffffff, katki = false, doku = null } = {}) {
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

        const renkObj = renk instanceof THREE.Color ? renk : new THREE.Color(renk);
        this.malzeme = new THREE.ShaderMaterial({
            uniforms: {
                uDoku: { value: doku || noktaDokusu(ortam) },
                uRenk: { value: renkObj },
                uNoktaOlcegi: ortam.noktaOlcegi,
                ...sisUniformlari(ortam)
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

    /** p: { x,y,z, vx,vy,vz, omur, b0, b1, a0, surtunme, yercekimi } */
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
            // Hızlı belirme, yumuşak sönme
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

// ---------------------------------------------------------------------------
// SABİT IŞIK NOKTALARI (bloom ile parlayan şehir ışıkları)
// ---------------------------------------------------------------------------
/** noktalar: [{ x, y, z, boyut, renk: THREE.Color (HDR) }] */
export function isikNoktalariOlustur(ortam, noktalar, { titresim = 0.0 } = {}) {
    const n = noktalar.length;
    const konum = new Float32Array(n * 3);
    const renk = new Float32Array(n * 3);
    const boyut = new Float32Array(n);
    const faz = new Float32Array(n);
    noktalar.forEach((p, i) => {
        konum[i * 3] = p.x; konum[i * 3 + 1] = p.y; konum[i * 3 + 2] = p.z;
        renk[i * 3] = p.renk.r; renk[i * 3 + 1] = p.renk.g; renk[i * 3 + 2] = p.renk.b;
        boyut[i] = p.boyut;
        faz[i] = Math.random() * 6.283;
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(konum, 3));
    geo.setAttribute('aRenk', new THREE.BufferAttribute(renk, 3));
    geo.setAttribute('aBoyut', new THREE.BufferAttribute(boyut, 1));
    geo.setAttribute('aFaz', new THREE.BufferAttribute(faz, 1));

    const malzeme = new THREE.ShaderMaterial({
        uniforms: {
            uDoku: { value: noktaDokusu(ortam) },
            uNoktaOlcegi: ortam.noktaOlcegi,
            uZaman: { value: 0 },
            uTitresim: { value: titresim },
            ...sisUniformlari(ortam)
        },
        vertexShader: /* glsl */`
            attribute vec3 aRenk;
            attribute float aBoyut;
            attribute float aFaz;
            uniform float uNoktaOlcegi;
            uniform float uSisYogunlugu;
            uniform float uZaman;
            uniform float uTitresim;
            varying vec3 vRenk;
            void main() {
                vec4 mv = modelViewMatrix * vec4(position, 1.0);
                gl_Position = projectionMatrix * mv;
                float dist = length(mv.xyz);
                // Uzakta en az ~1.6 piksel kalsın: şehir ışıkları ufukta da pırıldasın
                gl_PointSize = max(1.6, aBoyut * uNoktaOlcegi / max(1.0, -mv.z));
                float d = dist * uSisYogunlugu * 0.8;
                float sis = exp(-d * d);
                float tit = 1.0 - uTitresim * (0.5 + 0.5 * sin(uZaman * 3.0 + aFaz * 7.0));
                vRenk = aRenk * sis * tit;
            }`,
        fragmentShader: /* glsl */`
            uniform sampler2D uDoku;
            varying vec3 vRenk;
            void main() {
                float a = texture2D(uDoku, gl_PointCoord).a;
                gl_FragColor = vec4(vRenk * a, a);
            }`,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending
    });
    const nesne = new THREE.Points(geo, malzeme);
    nesne.renderOrder = 4;
    return nesne;
}

// ---------------------------------------------------------------------------
// SU ÜSTÜ IŞIK YANSIMA ŞERİDİ MALZEMESİ
// ---------------------------------------------------------------------------
export function parlamaMalzemesi(ortam, renk, { doku = null, opaklik = 1 } = {}) {
    return new THREE.ShaderMaterial({
        uniforms: {
            uDoku: { value: doku || parlamaDokusu(true) },
            uRenk: { value: renk instanceof THREE.Color ? renk : new THREE.Color(renk) },
            uOpaklik: { value: opaklik },
            uZaman: { value: 0 },
            ...sisUniformlari(ortam)
        },
        vertexShader: /* glsl */`
            uniform float uSisYogunlugu;
            varying vec2 vUv;
            varying float vSis;
            varying vec3 vInstRenk;
            void main() {
                vUv = uv;
                vec4 p = vec4(position, 1.0);
                vInstRenk = vec3(1.0);
                #ifdef USE_INSTANCING
                    p = instanceMatrix * p;
                #endif
                #ifdef USE_INSTANCING_COLOR
                    vInstRenk = instanceColor;
                #endif
                vec4 mv = modelViewMatrix * p;
                gl_Position = projectionMatrix * mv;
                float d = length(mv.xyz) * uSisYogunlugu;
                vSis = exp(-d * d);
            }`,
        fragmentShader: /* glsl */`
            uniform sampler2D uDoku;
            uniform vec3 uRenk;
            uniform float uOpaklik;
            uniform float uZaman;
            varying vec2 vUv;
            varying float vSis;
            varying vec3 vInstRenk;
            void main() {
                // Dalgalarla kırılan yansıma: v ekseninde kayan doku
                vec2 uv = vec2(vUv.x + sin(vUv.y * 40.0 + uZaman * 2.2) * 0.04, vUv.y);
                float a = texture2D(uDoku, uv).a * uOpaklik * vSis;
                gl_FragColor = vec4(uRenk * vInstRenk * a, a);
            }`,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide
    });
}
