/**
 * Tum sehir mini oyunlari icin Sinematik Tam Ekran Retina Temel Sinifi:
 * - Kamera sarsintisi (Screen Shake)
 * - Kirmizi hasar vinyet flasi
 * - Ucusan puan / basari yazilari (Floating Combat/Score Text)
 */
class TemelMiniOyun {
    constructor(canvas, sehirKodu, bittiCallback) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.sehirKodu = sehirKodu;
        this.bittiCallback = bittiCallback;

        this.genislik = 1280;
        this.yukseklik = 720;
        this.cozunurlukAyarla();

        this.calisiyor = false;
        this.can = 3;
        this.puan = 0;
        this.toplananAltin = 0;
        this.gecenSure = 0;
        this.oncekiZaman = 0;
        this.animId = null;
        this.temizlikFonksiyonlari = [];

        // Sinematik Efektler
        this.sarsintiSuresi = 0;
        this.sarsintiSiddeti = 0;
        this.hasarFlasi = 0;
        this.ucanYazilar = [];
    }

    cozunurlukAyarla() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        this.canvas.width = this.genislik * dpr;
        this.canvas.height = this.yukseklik * dpr;
        this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    arkaplanYukle(yol) {
        const img = new Image();
        img.src = yol;
        return img;
    }

    sarsintiTetikle(siddet = 9, sure = 0.28) {
        this.sarsintiSiddeti = siddet;
        this.sarsintiSuresi = sure;
        this.hasarFlasi = 0.45;
    }

    ucanYaziEkle(metin, x, y, renk = '#FFE699') {
        this.ucanYazilar.push({ metin, x, y, renk, omur: 1.0 });
    }

    olayEkle(hedef, tip, fn, secenek) {
        hedef.addEventListener(tip, fn, secenek);
        this.temizlikFonksiyonlari.push(() => hedef.removeEventListener(tip, fn, secenek));
    }

    baslat() {
        this.calisiyor = true;
        this.oncekiZaman = performance.now();
        const dongu = (zaman) => {
            if (!this.calisiyor) return;
            const dt = Math.min(0.05, (zaman - this.oncekiZaman) / 1000);
            this.oncekiZaman = zaman;
            this.gecenSure += dt;

            if (this.sarsintiSuresi > 0) this.sarsintiSuresi -= dt;
            if (this.hasarFlasi > 0) this.hasarFlasi = Math.max(0, this.hasarFlasi - dt * 1.4);
            this.ucanYazilar.forEach(u => { u.y -= 48 * dt; u.omur -= dt * 1.15; });
            this.ucanYazilar = this.ucanYazilar.filter(u => u.omur > 0);

            this.guncelle(dt);

            this.ctx.save();
            if (this.sarsintiSuresi > 0) {
                const dx = (Math.random() - 0.5) * this.sarsintiSiddeti * 2;
                const dy = (Math.random() - 0.5) * this.sarsintiSiddeti * 2;
                this.ctx.translate(dx, dy);
            }
            this.ciz(this.ctx);
            this.sinematikEfektleriCiz(this.ctx);
            this.ctx.restore();

            this.hudGuncelle();
            this.animId = requestAnimationFrame(dongu);
        };
        this.animId = requestAnimationFrame(dongu);
    }

    sinematikEfektleriCiz(ctx) {
        // Ucusan puan / kombo yazilari
        this.ucanYazilar.forEach(u => {
            ctx.save();
            ctx.globalAlpha = Math.max(0, u.omur);
            ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
            ctx.textAlign = 'center';
            ctx.strokeStyle = 'rgba(15, 25, 35, 0.78)';
            ctx.lineWidth = 4;
            ctx.strokeText(u.metin, u.x, u.y);
            ctx.fillStyle = u.renk;
            ctx.fillText(u.metin, u.x, u.y);
            ctx.restore();
        });

        // Sinematik koseli vinyet cerceve
        const vinyet = ctx.createRadialGradient(
            this.genislik / 2, this.yukseklik / 2, this.yukseklik * 0.48,
            this.genislik / 2, this.yukseklik / 2, this.genislik * 0.65
        );
        vinyet.addColorStop(0, 'rgba(0,0,0,0)');
        vinyet.addColorStop(1, 'rgba(8, 16, 24, 0.34)');
        ctx.fillStyle = vinyet;
        ctx.fillRect(0, 0, this.genislik, this.yukseklik);

        // Hasar kirmizi flas
        if (this.hasarFlasi > 0) {
            ctx.fillStyle = `rgba(175, 35, 28, ${this.hasarFlasi * 0.38})`;
            ctx.fillRect(0, 0, this.genislik, this.yukseklik);
        }
    }

    durdur() {
        this.calisiyor = false;
        if (this.animId) cancelAnimationFrame(this.animId);
        this.temizlikFonksiyonlari.forEach(fn => fn());
        this.temizlikFonksiyonlari = [];
    }

    hudGuncelle() {
        const canEl = document.getElementById('oyunHudCan');
        const puanEl = document.getElementById('oyunHudPuan');
        const ilerlemeEl = document.getElementById('oyunHudIlerleme');
        if (canEl) canEl.textContent = '♥'.repeat(Math.max(0, this.can)) + '♡'.repeat(Math.max(0, 3 - this.can));
        if (puanEl) puanEl.textContent = Math.round(this.puan);
        if (ilerlemeEl) ilerlemeEl.textContent = this.ilerlemeMetni();
    }

    ilerlemeMetni() {
        return `${Math.floor(this.gecenSure)} sn`;
    }

    guncelle(dt) {}
    ciz(ctx) {}

    bitir(basarili, ekstra = {}) {
        if (!this.calisiyor) return;
        this.durdur();
        const veri = {
            basarili,
            puan: Math.max(0, Math.round(this.puan)),
            sureSn: Math.max(1, Math.round(this.gecenSure)),
            kalanCan: Math.max(0, this.can),
            toplananAltin: this.toplananAltin,
            dogruTur: 0,
            hataSayisi: 0,
            ...ekstra
        };
        if (this.bittiCallback) this.bittiCallback(veri);
    }
}

window.TemelMiniOyun = TemelMiniOyun;
