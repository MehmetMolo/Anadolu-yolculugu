/**
 * Anadolu Yolculugu — Sinematik Akustik Ses & Ambiyans Motoru (v3)
 * - Konser Salonu Yankisi (Convolution Reverb) + Akustik Ud/Gitar Teli Sentezi (Nihavend Film Muzigi)
 * - Bogaz Dalga Sesi, Kapadokya Vadi Ruzgari ve Balon Atesi, Tren Kompartiman Ugultusu
 * - Gercek Insan / Yapay Zeka MP3 Dublaj Destegi (/ses/dublaj/*.mp3) — Robotik tarayici sesi kaldirildi!
 */
class SesYoneticisi {
    constructor() {
        this.ctx = null;
        this.anaKazanc = null;
        this.reverbDugumu = null;
        this.gurultuTamponu = null;

        this.acik = localStorage.getItem('anadolu_ses') !== 'kapali';
        this.muzikCalisiyor = false;
        this.muzikZamanlayici = null;
        this.trenZamanlayici = null;
        this.ambiyansKaynak = null;
        this.ambiyansLfo = null;

        this.aktifDublajAudio = null;
        this.konusuyorMu = false;
        this.hariciMuzikAudio = null;
        this.hariciMuzikKontrolEdildi = false;
        this.akustikOlcu = 0;
    }

    hazirla() {
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return;
            this.ctx = new AudioCtx();

            this.anaKazanc = this.ctx.createGain();
            this.anaKazanc.gain.value = 0.9;
            this.anaKazanc.connect(this.ctx.destination);

            this.reverbDugumu = this.konserReverbOlustur(2.4, 2.2);
            const reverbFiltre = this.ctx.createBiquadFilter();
            reverbFiltre.type = 'lowpass';
            reverbFiltre.frequency.value = 2100;
            const reverbKazanc = this.ctx.createGain();
            reverbKazanc.gain.value = 0.38;

            this.reverbDugumu.connect(reverbFiltre);
            reverbFiltre.connect(reverbKazanc);
            reverbKazanc.connect(this.anaKazanc);

            this.gurultuTamponu = this.pembeGurultuOlustur(3.0);
        }
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }

    konserReverbOlustur(sureSn, azalma) {
        const oran = this.ctx.sampleRate;
        const uzunluk = Math.floor(oran * sureSn);
        const tampon = this.ctx.createBuffer(2, uzunluk, oran);
        for (let kanal = 0; kanal < 2; kanal++) {
            const veri = tampon.getChannelData(kanal);
            for (let i = 0; i < uzunluk; i++) {
                veri[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / uzunluk, azalma);
            }
        }
        const convolver = this.ctx.createConvolver();
        convolver.buffer = tampon;
        return convolver;
    }

    pembeGurultuOlustur(sureSn) {
        const oran = this.ctx.sampleRate;
        const uzunluk = Math.floor(oran * sureSn);
        const tampon = this.ctx.createBuffer(1, uzunluk, oran);
        const cikti = tampon.getChannelData(0);
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        for (let i = 0; i < uzunluk; i++) {
            const beyaz = Math.random() * 2 - 1;
            b0 = 0.99886 * b0 + beyaz * 0.0555179;
            b1 = 0.99332 * b1 + beyaz * 0.0750759;
            b2 = 0.96900 * b2 + beyaz * 0.1538520;
            b3 = 0.86650 * b3 + beyaz * 0.3104856;
            b4 = 0.55000 * b4 + beyaz * 0.5329522;
            b5 = -0.7616 * b5 - beyaz * 0.0168980;
            cikti[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + beyaz * 0.5362) * 0.04;
            b6 = beyaz * 0.115926;
        }
        return tampon;
    }

    durumDegistir() {
        this.acik = !this.acik;
        localStorage.setItem('anadolu_ses', this.acik ? 'acik' : 'kapali');
        if (!this.acik) {
            this.muzikDurdur();
            this.ortamSesiDurdur();
            this.trenSesiDurdur();
            this.konusmayiDurdur();
        } else {
            this.hazirla();
            this.muzikBaslat();
        }
        return this.acik;
    }

    /**
     * Akustik Ud / Klasik Gitar Teli Sentezi (Sicak filtre zarfi + konser yankisi)
     */
    akustikTelCal(frekans, sure = 1.8, seviye = 0.08, gecikme = 0) {
        if (!this.acik) return;
        this.hazirla();
        if (!this.ctx) return;

        const t0 = this.ctx.currentTime + gecikme;
        const oscAna = this.ctx.createOscillator();
        const oscUst = this.ctx.createOscillator();
        const filtre = this.ctx.createBiquadFilter();
        const kazanc = this.ctx.createGain();

        oscAna.type = 'triangle';
        oscAna.frequency.setValueAtTime(frekans, t0);

        oscUst.type = 'sine';
        oscUst.frequency.setValueAtTime(frekans * 2, t0);
        const ustKazanc = this.ctx.createGain();
        ustKazanc.gain.value = 0.22;

        // Tel cekildiginde parlak baslayip ahsap govdede yumusayan filtre
        filtre.type = 'lowpass';
        filtre.frequency.setValueAtTime(2200, t0);
        filtre.frequency.exponentialRampToValueAtTime(420, t0 + sure * 0.85);

        kazanc.gain.setValueAtTime(0.0001, t0);
        kazanc.gain.linearRampToValueAtTime(seviye, t0 + 0.014);
        kazanc.gain.exponentialRampToValueAtTime(0.0001, t0 + sure);

        oscAna.connect(filtre);
        oscUst.connect(ustKazanc);
        ustKazanc.connect(filtre);
        filtre.connect(kazanc);

        kazanc.connect(this.anaKazanc);
        if (this.reverbDugumu) kazanc.connect(this.reverbDugumu);

        oscAna.start(t0);
        oscUst.start(t0);
        oscAna.stop(t0 + sure + 0.05);
        oscUst.stop(t0 + sure + 0.05);
    }

    /**
     * Yumusak Yayli / Ney Atmosfer Pedi (Arka planda derinlik verir)
     */
    atmosferPediCal(frekans, sure = 3.4, seviye = 0.032, gecikme = 0) {
        if (!this.acik) return;
        this.hazirla();
        if (!this.ctx) return;

        const t0 = this.ctx.currentTime + gecikme;
        const osc = this.ctx.createOscillator();
        const filtre = this.ctx.createBiquadFilter();
        const kazanc = this.ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(frekans, t0);

        filtre.type = 'lowpass';
        filtre.frequency.setValueAtTime(340, t0);

        kazanc.gain.setValueAtTime(0.0001, t0);
        kazanc.gain.linearRampToValueAtTime(seviye, t0 + 0.9);
        kazanc.gain.exponentialRampToValueAtTime(0.0001, t0 + sure);

        osc.connect(filtre);
        filtre.connect(kazanc);
        if (this.reverbDugumu) kazanc.connect(this.reverbDugumu);
        kazanc.connect(this.anaKazanc);

        osc.start(t0);
        osc.stop(t0 + sure + 0.1);
    }

    /**
     * Sinematik Arka Plan Fon Muzigi:
     * Eger /ses/arka_fon.mp3 varsa onu calar; yoksa konser yankili akustik Ud/Gitar Nihavend eseri calar.
     */
    muzikBaslat() {
        if (!this.acik || this.muzikCalisiyor) return;
        this.hazirla();
        this.muzikCalisiyor = true;

        // Oncelikle Lyria 3.5 ile uretilmis gercek studyo arka fon muzigini (/ses/arka_fon.mp3) dene!
        if (!this.hariciMuzikKontrolEdildi) {
            this.hariciMuzikKontrolEdildi = true;
            const mp3 = new Audio('/ses/arka_fon.mp3');
            mp3.loop = true;
            mp3.volume = this.konusuyorMu ? 0.12 : 0.36;
            mp3.addEventListener('canplaythrough', () => {
                this.hariciMuzikAudio = mp3;
                if (this.muzikZamanlayici) {
                    clearInterval(this.muzikZamanlayici);
                    this.muzikZamanlayici = null;
                }
                if (this.acik) mp3.play().catch(() => {});
            }, { once: true });
            mp3.load();
        } else if (this.hariciMuzikAudio) {
            this.hariciMuzikAudio.volume = this.konusuyorMu ? 0.12 : 0.36;
            this.hariciMuzikAudio.play().catch(() => {});
            return;
        }

        if (!this.ctx) return;

        // Yedek: Konser yankili akustik Ud/Gitar Nihavend eseri
        const olculer = [
            { bas: 146.83, arpej: [220.00, 293.66, 349.23, 440.00, 329.63] },
            { bas: 98.00,  arpej: [196.00, 293.66, 349.23, 440.00, 392.00] },
            { bas: 116.54, arpej: [233.08, 293.66, 349.23, 440.00, 523.25] },
            { bas: 110.00, arpej: [220.00, 277.18, 329.63, 440.00, 349.23] }
        ];

        const olcuCal = () => {
            if (!this.acik || !this.muzikCalisiyor) return;
            const kisikCarpan = this.konusuyorMu ? 0.32 : 1.0;
            const m = olculer[this.akustikOlcu % olculer.length];

            // Derin yayli ped ve bas tel
            this.atmosferPediCal(m.bas, 3.6, 0.026 * kisikCarpan, 0);
            this.akustikTelCal(m.bas, 2.8, 0.065 * kisikCarpan, 0.02);

            // Insani ritimle dokunan akustik arpej notalari
            m.arpej.forEach((nota, i) => {
                const insanSapmasi = (Math.random() - 0.5) * 0.025;
                this.akustikTelCal(nota, 2.1, 0.048 * kisikCarpan, 0.48 * (i + 1) + insanSapmasi);
            });

            this.akustikOlcu++;
        };

        olcuCal();
        this.muzikZamanlayici = setInterval(olcuCal, 3600);
    }

    muzikDurdur() {
        this.muzikCalisiyor = false;
        if (this.muzikZamanlayici) {
            clearInterval(this.muzikZamanlayici);
            this.muzikZamanlayici = null;
        }
        if (this.hariciMuzikAudio) {
            this.hariciMuzikAudio.pause();
        }
    }

    /**
     * Sahneye Ozel Dogal Ortam Ambiyansi:
     * 'deniz' (Bogaz dalgalari) | 'ruzgar' (Kapadokya vadisi) | 'kapat'
     */
    ortamSesiBaslat(tip) {
        this.ortamSesiDurdur();
        if (!this.acik || !tip || tip === 'kapat') return;
        this.hazirla();
        if (!this.ctx || !this.gurultuTamponu) return;

        const kaynak = this.ctx.createBufferSource();
        kaynak.buffer = this.gurultuTamponu;
        kaynak.loop = true;

        const filtre = this.ctx.createBiquadFilter();
        const kazanc = this.ctx.createGain();

        if (tip === 'deniz') {
            // Bogaz kiyisina vuran sakin dalga hışırtisi
            filtre.type = 'lowpass';
            filtre.frequency.value = 380;
            kazanc.gain.value = 0.14;

            const lfo = this.ctx.createOscillator();
            const lfoDerinlik = this.ctx.createGain();
            lfo.frequency.value = 0.16; // 6 saniyede bir kiyiya vuran dalga
            lfoDerinlik.gain.value = 220;
            lfo.connect(lfoDerinlik);
            lfoDerinlik.connect(filtre.frequency);
            lfo.start();
            this.ambiyansLfo = lfo;
        } else if (tip === 'ruzgar') {
            // Kapadokya yuksek irtifa sabah esintisi
            filtre.type = 'bandpass';
            filtre.frequency.value = 520;
            filtre.Q.value = 2.5;
            kazanc.gain.value = 0.08;
        } else if (tip === 'atolye') {
            // Iznik tas atolyesi: Donen ahsap cark ugultusu ve firin kor sicakligi
            filtre.type = 'lowpass';
            filtre.frequency.value = 250;
            kazanc.gain.value = 0.13;

            const lfo = this.ctx.createOscillator();
            const lfoDerinlik = this.ctx.createGain();
            lfo.frequency.value = 1.65; // Ayakla cevrilen ahsap carkin ritmik nabzi
            lfoDerinlik.gain.value = 75;
            lfo.connect(lfoDerinlik);
            lfoDerinlik.connect(filtre.frequency);
            lfo.start();
            this.ambiyansLfo = lfo;
        }

        kaynak.connect(filtre);
        filtre.connect(kazanc);
        kazanc.connect(this.anaKazanc);
        kaynak.start();
        this.ambiyansKaynak = kaynak;
    }

    ortamSesiDurdur() {
        if (this.ambiyansKaynak) {
            try { this.ambiyansKaynak.stop(); } catch (_) {}
            this.ambiyansKaynak = null;
        }
        if (this.ambiyansLfo) {
            try { this.ambiyansLfo.stop(); } catch (_) {}
            this.ambiyansLfo = null;
        }
    }

    /**
     * Gercek Insan / Stüdyo MP3 Dublaj Oynatici (/ses/dublaj/<anahtar>.mp3)
     * Robotik tarayici TTS tamamen kaldirildi; sadece gercek MP3 varsa oynatir!
     */
    dublajOynat(dosyaAnahtari, durumDegistiFn = null) {
        this.konusmayiDurdur();
        if (!this.acik || !dosyaAnahtari) {
            if (durumDegistiFn) durumDegistiFn(false);
            return;
        }

        const istekNo = (this._dublajIstekNo || 0) + 1;
        this._dublajIstekNo = istekNo;
        this._aktifDurumDegistiFn = durumDegistiFn;

        const baslat = (uzanti) => {
            if (this._dublajIstekNo !== istekNo || !this.acik) return;

            const sesDosyasi = new Audio(`/ses/dublaj/${dosyaAnahtari}.${uzanti}`);
            sesDosyasi.volume = 1.0;
            this.aktifDublajAudio = sesDosyasi;

            sesDosyasi.addEventListener('playing', () => {
                if (this._dublajIstekNo !== istekNo) {
                    sesDosyasi.pause();
                    return;
                }
                this.konusuyorMu = true;
                this.aktifDublajAudio = sesDosyasi;
                if (this.hariciMuzikAudio) this.hariciMuzikAudio.volume = 0.11;
                if (durumDegistiFn) durumDegistiFn(true);
            });

            const bitir = () => {
                if (this._dublajIstekNo !== istekNo) return;
                this.konusuyorMu = false;
                if (this.hariciMuzikAudio) this.hariciMuzikAudio.volume = 0.36;
                if (this.aktifDublajAudio === sesDosyasi) this.aktifDublajAudio = null;
                if (this._aktifDurumDegistiFn === durumDegistiFn) this._aktifDurumDegistiFn = null;
                if (durumDegistiFn) durumDegistiFn(false);
            };

            sesDosyasi.addEventListener('ended', bitir);
            sesDosyasi.addEventListener('error', () => {
                if (this._dublajIstekNo !== istekNo) return;
                if (uzanti === 'wav') {
                    baslat('mp3');
                } else {
                    bitir();
                }
            });
            sesDosyasi.play().catch((err) => {
                if (this._dublajIstekNo !== istekNo) return;
                if (err && err.name === 'NotAllowedError') {
                    if (durumDegistiFn) durumDegistiFn(false);
                    const kilitAc = () => {
                        this._kilitDinleyiciTemizle();
                        if (this._dublajIstekNo !== istekNo || !this.acik) return;
                        this.hazirla();
                        sesDosyasi.play().catch(() => bitir());
                    };
                    this._kilitAcFn = kilitAc;
                    window.addEventListener('click', kilitAc, false);
                    return;
                }
                if (uzanti === 'wav') baslat('mp3');
                else bitir();
            });
        };

        // Gemini 3.8 TTS 24kHz WAV urettigi icin once .wav, yoksa .mp3 dene
        baslat('wav');
    }

    _kilitDinleyiciTemizle() {
        if (this._kilitAcFn) {
            window.removeEventListener('click', this._kilitAcFn, false);
            this._kilitAcFn = null;
        }
    }

    konusmayiDurdur() {
        this._dublajIstekNo = (this._dublajIstekNo || 0) + 1;
        this._kilitDinleyiciTemizle();
        const eskiDurumFn = this._aktifDurumDegistiFn;
        this._aktifDurumDegistiFn = null;
        this.konusuyorMu = false;
        if (this.hariciMuzikAudio && this.muzikCalisiyor) {
            this.hariciMuzikAudio.volume = 0.36;
        }
        if (this.aktifDublajAudio) {
            try {
                this.aktifDublajAudio.pause();
                this.aktifDublajAudio.currentTime = 0;
                this.aktifDublajAudio.removeAttribute('src');
                this.aktifDublajAudio.load();
            } catch (_) {}
            this.aktifDublajAudio = null;
        }
        if (eskiDurumFn) {
            try { eskiDurumFn(false); } catch (_) {}
        }
    }

    // Sik ve Yumusak Oyun Ses Efektleri
    tiklama() {
        this.akustikTelCal(587.33, 0.25, 0.055, 0);
    }

    konusmaTik() {
        if (this.konusuyorMu || !this.acik) return;
        this.hazirla();
        if (!this.ctx) return;
        // Cok hafif, sicak dolmakalem / kagit dokunusu
        const t0 = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(310 + Math.random() * 45, t0);
        g.gain.setValueAtTime(0.018, t0);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.035);
        osc.connect(g);
        g.connect(this.anaKazanc);
        osc.start(t0);
        osc.stop(t0 + 0.04);
    }

    altin() {
        this.akustikTelCal(587.33, 0.65, 0.09, 0);
        this.akustikTelCal(880.00, 0.95, 0.10, 0.07);
    }

    hasar() {
        this.akustikTelCal(146.83, 0.55, 0.12, 0);
        this.akustikTelCal(138.59, 0.65, 0.11, 0.08);
    }

    balonAtesi() {
        if (!this.acik) return;
        this.hazirla();
        if (!this.ctx || !this.gurultuTamponu) return;
        const t0 = this.ctx.currentTime;
        const k = this.ctx.createBufferSource();
        k.buffer = this.gurultuTamponu;
        const f = this.ctx.createBiquadFilter();
        f.type = 'lowpass';
        f.frequency.setValueAtTime(480, t0);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.001, t0);
        g.gain.linearRampToValueAtTime(0.16, t0 + 0.08);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.42);
        k.connect(f); f.connect(g); g.connect(this.anaKazanc);
        k.start(t0); k.stop(t0 + 0.45);
    }

    vapurDudugu() {
        if (!this.acik) return;
        this.hazirla();
        if (!this.ctx) return;
        // Bogazda yankilanan derin sehir hatlari vapur dudugu
        this.atmosferPediCal(130.81, 1.1, 0.09, 0);
        this.atmosferPediCal(164.81, 1.1, 0.07, 0);
        this.atmosferPediCal(130.81, 0.9, 0.07, 0.95);
        this.atmosferPediCal(164.81, 0.9, 0.05, 0.95);
    }

    trenDudugu() {
        if (!this.acik) return;
        this.hazirla();
        if (!this.ctx) return;
        this.atmosferPediCal(293.66, 0.95, 0.065, 0);
        this.atmosferPediCal(369.99, 0.95, 0.055, 0);
        this.atmosferPediCal(440.00, 0.95, 0.050, 0);
    }

    trenSesiBaslat() {
        this.trenSesiDurdur();
        if (!this.acik) return;
        this.hazirla();
        if (!this.ctx || !this.gurultuTamponu) return;

        // Yumusak kompartiman ic ugultusu + gercekci boguk ray gecis sesi
        const kaynak = this.ctx.createBufferSource();
        kaynak.buffer = this.gurultuTamponu;
        kaynak.loop = true;
        const filtre = this.ctx.createBiquadFilter();
        filtre.type = 'lowpass';
        filtre.frequency.value = 165;
        const kazanc = this.ctx.createGain();
        kazanc.gain.value = 0.18;
        kaynak.connect(filtre);
        filtre.connect(kazanc);
        kazanc.connect(this.anaKazanc);
        kaynak.start();
        this.ambiyansKaynak = kaynak;

        const rayVurus = () => {
            if (!this.acik || !this.ctx) return;
            const c = this.konusuyorMu ? 0.45 : 1.0;
            this.akustikTelCal(73.42, 0.14, 0.065 * c, 0);
            this.akustikTelCal(65.41, 0.14, 0.055 * c, 0.15);
            this.akustikTelCal(73.42, 0.14, 0.050 * c, 0.52);
            this.akustikTelCal(65.41, 0.14, 0.045 * c, 0.67);
        };
        rayVurus();
        this.trenZamanlayici = setInterval(rayVurus, 1250);
    }

    trenSesiDurdur() {
        if (this.trenZamanlayici) {
            clearInterval(this.trenZamanlayici);
            this.trenZamanlayici = null;
        }
        this.ortamSesiDurdur();
    }

    muhurSesi() {
        this.akustikTelCal(98.00, 0.35, 0.16, 0);
        this.akustikTelCal(587.33, 1.2, 0.09, 0.16);
        this.akustikTelCal(880.00, 1.4, 0.08, 0.26);
    }

    kaseNotasi(indeks) {
        // Kanun / Santur makamsal notalari
        const notalar = [293.66, 329.63, 349.23, 440.00, 523.25];
        const f = notalar[indeks % notalar.length];
        this.akustikTelCal(f, 1.4, 0.11, 0);
        this.akustikTelCal(f * 2, 0.9, 0.045, 0.03);
    }

    sungerSesi() {
        if (!this.acik) return;
        this.hazirla();
        if (!this.ctx || !this.gurultuTamponu) return;
        const t0 = this.ctx.currentTime;
        const k = this.ctx.createBufferSource();
        k.buffer = this.gurultuTamponu;
        const f = this.ctx.createBiquadFilter();
        f.type = 'bandpass';
        f.frequency.setValueAtTime(980, t0);
        f.frequency.exponentialRampToValueAtTime(360, t0 + 0.28);
        f.Q.value = 2.0;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.001, t0);
        g.gain.linearRampToValueAtTime(0.14, t0 + 0.04);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.30);
        k.connect(f); f.connect(g); g.connect(this.anaKazanc);
        k.start(t0); k.stop(t0 + 0.32);
        this.akustikTelCal(659.25, 0.55, 0.05, 0.04);
    }

    kilDokunusSesi(yukseklikOrani = 0.5) {
        if (!this.acik) return;
        const simdi = performance.now();
        if (this._sonKilSes && simdi - this._sonKilSes < 125) return;
        this._sonKilSes = simdi;
        this.hazirla();
        if (!this.ctx) return;
        const t0 = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(165 + yukseklikOrani * 140, t0);
        g.gain.setValueAtTime(0.022, t0);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.09);
        osc.connect(g);
        g.connect(this.anaKazanc);
        osc.start(t0);
        osc.stop(t0 + 0.1);
    }

    ciniFircaSesi(renkIndeks = 0) {
        if (!this.acik) return;
        const simdi = performance.now();
        if (this._sonFircaSes && simdi - this._sonFircaSes < 160) return;
        this._sonFircaSes = simdi;
        const hicaz = [293.66, 369.99, 440.00, 587.33];
        const baz = hicaz[renkIndeks % hicaz.length];
        this.akustikTelCal(baz, 0.75, 0.045, 0);
    }

    firinSirlamaSesi() {
        this.balonAtesi();
        this.akustikTelCal(440.00, 1.5, 0.08, 0.18);
        this.akustikTelCal(587.33, 1.7, 0.09, 0.28);
        this.akustikTelCal(880.00, 2.0, 0.10, 0.38);
    }

    zafer() {
        const akor = [293.66, 349.23, 440.00, 587.33, 880.00];
        akor.forEach((f, i) => this.akustikTelCal(f, 1.9, 0.09, i * 0.09));
    }
}

window.ses = new SesYoneticisi();
