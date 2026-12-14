/**
 * Birinci Sahis Sinematik Tren Yolculugu Sahnesi (Anadolu Ekspresi Kompartiman Penceresi)
 * - Maun ahsap vagon cercevesi, sallanan pirinc aplik lamba
 * - Pencere kenarinda dumani tuten ince belli cay bardagi ve bordo pasaport
 * - Disarida 5 katmanli akan Anadolu daglari, nehirler, selviler ve hizla gecen telgraf direkleri
 */
class TrenYolculuguSahnesi {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.gen = 1280;
        this.yuk = 720;
        this.calisiyor = false;
        this.animId = null;
        this.sure = 0;
        this.toplamSure = 7.5;
        this.hedefSehir = null;
        this.bitisCallback = null;
    }

    cozunurlukAyarla() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        this.canvas.width = this.gen * dpr;
        this.canvas.height = this.yuk * dpr;
        this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    baslat(hedefSehir, bitisCallback) {
        this.cozunurlukAyarla();
        this.hedefSehir = hedefSehir;
        this.bitisCallback = bitisCallback;
        this.sure = 0;
        this.calisiyor = true;

        ses.trenDudugu();
        ses.trenSesiBaslat();

        let onceki = performance.now();
        const dongu = (zaman) => {
            if (!this.calisiyor) return;
            const dt = Math.min(0.05, (zaman - onceki) / 1000);
            onceki = zaman;
            this.sure += dt;
            this.ciz(this.ctx, this.sure);

            if (this.sure >= this.toplamSure && (!ses.konusuyorMu || this.sure >= 16)) {
                this.bitir();
                return;
            }
            this.animId = requestAnimationFrame(dongu);
        };
        this.animId = requestAnimationFrame(dongu);
    }

    durdur() {
        this.calisiyor = false;
        if (this.animId) cancelAnimationFrame(this.animId);
        ses.trenSesiDurdur();
        ses.konusmayiDurdur();
    }

    bitir() {
        if (!this.calisiyor) return;
        this.durdur();
        if (this.bitisCallback) this.bitisCallback();
    }

    ciz(ctx, t) {
        // Vagonun ritmik hafif sarsintisi
        const sarsX = Math.sin(t * 7.5) * 1.4;
        const sarsY = Math.abs(Math.sin(t * 13.5)) * 1.8;

        ctx.save();
        ctx.clearRect(0, 0, this.gen, this.yuk);

        // ============================================================
        // 1. PENCERE DISINDA AKAN ANADOLU MANZARASI (2.39:1 Sinema Cercevesi)
        // ============================================================
        const pX = 115, pY = 94, pW = 845, pH = 402;
        ctx.save();
        this.pencereMaskesi(ctx, pX, pY, pW, pH);
        ctx.clip();

        const kod = (this.hedefSehir && this.hedefSehir.kod) || 'istanbul';
        const gok = ctx.createLinearGradient(0, pY, 0, pY + pH);
        if (kod === 'istanbul') {
            gok.addColorStop(0, '#1D3E56');
            gok.addColorStop(0.52, '#C8854E');
            gok.addColorStop(1, '#E6A864');
        } else if (kod === 'iznik') {
            gok.addColorStop(0, '#1A3B4E');
            gok.addColorStop(0.50, '#4B7D86');
            gok.addColorStop(1, '#D89B5A');
        } else if (kod === 'kapadokya') {
            gok.addColorStop(0, '#2C3B54');
            gok.addColorStop(0.52, '#D99358');
            gok.addColorStop(1, '#BA6C42');
        } else {
            gok.addColorStop(0, '#2A424E');
            gok.addColorStop(0.52, '#D49854');
            gok.addColorStop(1, '#A86E3B');
        }
        ctx.fillStyle = gok;
        ctx.fillRect(pX, pY, pW, pH);

        // Gunes ve RDR2 altin isik huzmeleri
        const gunesX = pX + 610 - t * 16;
        const gunesY = pY + 135;
        const gunes = ctx.createRadialGradient(gunesX, gunesY, 8, gunesX, gunesY, 195);
        gunes.addColorStop(0, 'rgba(255, 248, 220, 0.96)');
        gunes.addColorStop(0.38, 'rgba(242, 184, 96, 0.52)');
        gunes.addColorStop(1, 'rgba(242, 184, 96, 0)');
        ctx.fillStyle = gunes;
        ctx.fillRect(pX, pY, pW, pH);

        // Katman 1: Uzak Daglar
        this.dagKatmaniCiz(ctx, pX, pY + 265, pW, pH, t * 52, 'rgba(34, 46, 62, 0.68)', 86);

        // Katman 2: Orta Anadolu Tepeleri
        this.dagKatmaniCiz(ctx, pX, pY + 318, pW, pH, t * 145,
            kod === 'gaziantep' ? '#4C5E32' : (kod === 'kapadokya' ? '#8C5438' : '#2D4F4A'), 52);

        // Katman 3: Bozkir Zemini ve Agaclar
        ctx.fillStyle = kod === 'kapadokya' ? '#6B3F28' : '#263B24';
        ctx.fillRect(pX, pY + 350, pW, 110);

        const agacKayma = (t * 340) % 150;
        for (let x = pX - 150; x < pX + pW + 150; x += 150) {
            const ax = x - agacKayma;
            ctx.fillStyle = '#142116';
            ctx.beginPath();
            ctx.moveTo(ax, pY + 368);
            ctx.quadraticCurveTo(ax - 14, pY + 322, ax, pY + 282);
            ctx.quadraticCurveTo(ax + 14, pY + 322, ax, pY + 368);
            ctx.fill();
        }

        // Katman 4: Hizla Gecen Telgraf Direkleri
        const direkAralik = 420;
        const direkKayma = (t * 760) % direkAralik;
        ctx.strokeStyle = 'rgba(18, 14, 10, 0.55)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(pX, pY + 185); ctx.lineTo(pX + pW, pY + 185);
        ctx.moveTo(pX, pY + 205); ctx.lineTo(pX + pW, pY + 205);
        ctx.stroke();

        for (let x = pX - direkAralik; x < pX + pW + direkAralik; x += direkAralik) {
            const dx = x - direkKayma;
            ctx.fillStyle = '#18110C';
            ctx.fillRect(dx - 5, pY + 155, 9, 310);
            ctx.fillRect(dx - 24, pY + 180, 48, 5);
            ctx.fillRect(dx - 20, pY + 200, 40, 5);
        }

        // Pencereden iceri suzulen RDR2 tozlu gunes huzmesi
        const camIsik = ctx.createLinearGradient(pX + 120, pY, pX + pW, pY + pH);
        camIsik.addColorStop(0, 'rgba(255, 224, 150, 0.22)');
        camIsik.addColorStop(0.5, 'rgba(255, 210, 130, 0.06)');
        camIsik.addColorStop(1, 'rgba(255, 210, 130, 0)');
        ctx.fillStyle = camIsik;
        ctx.fillRect(pX, pY, pW, pH);

        ctx.restore();

        // ============================================================
        // 2. KOMPARTIMAN IC MEKANI (2.39:1 Letterbox Arasina Tam Oturtulmus)
        // ============================================================
        ctx.save();
        ctx.translate(sarsX, sarsY);

        ctx.fillStyle = '#1A0F09';
        ctx.beginPath();
        ctx.rect(-10, -10, this.gen + 20, this.yuk + 20);
        this.pencereMaskesi(ctx, pX, pY, pW, pH);
        ctx.fill('evenodd');

        const ahsap = ctx.createLinearGradient(0, 0, 0, this.yuk);
        ahsap.addColorStop(0, '#2B180F');
        ahsap.addColorStop(0.65, '#1D100A');
        ahsap.addColorStop(1, '#100905');
        ctx.fillStyle = ahsap;
        ctx.fillRect(980, 0, 310, this.yuk);

        ctx.strokeStyle = '#4F2F1B';
        ctx.lineWidth = 15;
        this.pencereMaskesi(ctx, pX, pY, pW, pH);
        ctx.stroke();

        ctx.strokeStyle = '#C89B42';
        ctx.lineWidth = 2;
        this.pencereMaskesi(ctx, pX - 6, pY - 6, pW + 12, pH + 12);
        ctx.stroke();

        this.perdeCiz(ctx, pX - 16, pY, 88, pH + 10, true);
        this.perdeCiz(ctx, pX + pW - 72, pY, 88, pH + 10, false);

        this.lambaCiz(ctx, 1125, 225, Math.sin(t * 5.2) * 0.07);

        // Pencere onundeki cilali maun masa (Alt sinema barinin tam ustunde!)
        const masa = ctx.createLinearGradient(0, 492, 0, 625);
        masa.addColorStop(0, '#5A341E');
        masa.addColorStop(0.35, '#3D2212');
        masa.addColorStop(1, '#1A0E07');
        ctx.fillStyle = masa;
        ctx.fillRect(-10, 492, this.gen + 20, 145);
        ctx.fillStyle = '#C89B42';
        ctx.fillRect(-10, 492, this.gen + 20, 2.5);

        // Bordo Pasaport (Ay-Yildiz Amblemli)
        ctx.save();
        ctx.translate(305, 552);
        ctx.rotate(-0.11);
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.fillRect(-62, -32, 132, 76);
        ctx.fillStyle = '#6E1C17';
        ctx.strokeStyle = '#D8AE58';
        ctx.lineWidth = 1.8;
        ctx.fillRect(-66, -38, 132, 76);
        ctx.strokeRect(-59, -31, 118, 62);
        ctx.fillStyle = '#F6DFA4';
        ctx.font = '700 16px Georgia';
        ctx.textAlign = 'center';
        ctx.fillText('☪', 0, 6);
        ctx.restore();

        // Dumani tuten Ince Belli Turk Cayi
        this.inceBelliCayCiz(ctx, 760, 534, t);

        ctx.restore();
        ctx.restore();
    }

    pencereMaskesi(ctx, x, y, w, h) {
        const r = 38;
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, 14);
        ctx.arcTo(x, y + h, x, y, 14);
        ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();
    }

    dagKatmaniCiz(ctx, basX, tabanY, gen, pH, kayma, renk, yukseklik) {
        ctx.fillStyle = renk;
        ctx.beginPath();
        ctx.moveTo(basX, basX + pH + 120);
        for (let x = basX - 80; x <= basX + gen + 80; x += 32) {
            const dunyaX = x + kayma;
            const dy = Math.sin(dunyaX * 0.0045) * yukseklik * 0.6 + Math.cos(dunyaX * 0.011) * yukseklik * 0.4;
            ctx.lineTo(x, tabanY - Math.abs(dy));
        }
        ctx.lineTo(basX + gen + 80, basX + pH + 120);
        ctx.closePath();
        ctx.fill();
    }

    perdeCiz(ctx, x, y, w, h, solMu) {
        const g = ctx.createLinearGradient(x, y, x + w, y);
        g.addColorStop(0, '#5E1814');
        g.addColorStop(0.5, '#8F2923');
        g.addColorStop(1, '#4D120F');
        ctx.fillStyle = g;
        ctx.beginPath();
        if (solMu) {
            ctx.moveTo(x, y);
            ctx.lineTo(x + w, y);
            ctx.quadraticCurveTo(x + w * 0.42, y + h * 0.52, x + w * 0.68, y + h);
            ctx.lineTo(x, y + h);
        } else {
            ctx.moveTo(x, y);
            ctx.lineTo(x + w, y);
            ctx.lineTo(x + w, y + h);
            ctx.quadraticCurveTo(x + w * 0.58, y + h * 0.52, x + w * 0.32, y + h);
        }
        ctx.closePath();
        ctx.fill();
    }

    lambaCiz(ctx, x, y, aci) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(aci);

        // Sicak lamba isik halesi
        const isik = ctx.createRadialGradient(0, 26, 5, 0, 26, 130);
        isik.addColorStop(0, 'rgba(255, 228, 152, 0.65)');
        isik.addColorStop(1, 'rgba(255, 200, 100, 0)');
        ctx.fillStyle = isik;
        ctx.beginPath();
        ctx.arc(0, 26, 130, 0, Math.PI * 2);
        ctx.fill();

        // Pirinc aski ve cam fanus
        ctx.fillStyle = '#C49533';
        ctx.fillRect(-6, -22, 12, 26);
        ctx.fillStyle = '#FFF3C4';
        ctx.strokeStyle = '#B88628';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-22, 4);
        ctx.lineTo(22, 4);
        ctx.lineTo(30, 38);
        ctx.lineTo(-30, 38);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
    }

    inceBelliCayCiz(ctx, x, y, t) {
        ctx.save();
        ctx.translate(x, y);

        // Alt golge ve Kirmizi-Beyaz Porselen Cay Tabagi
        ctx.fillStyle = 'rgba(0,0,0,0.38)';
        ctx.beginPath();
        ctx.ellipse(0, 38, 52, 12, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FAF6EE';
        ctx.strokeStyle = '#9E2F28';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, 32, 46, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Ince belli bardak cam ve tavsan kani cay
        ctx.fillStyle = 'rgba(184, 38, 24, 0.88)';
        ctx.beginPath();
        ctx.moveTo(-18, -18);
        ctx.bezierCurveTo(-9, 2, -22, 18, -16, 30);
        ctx.lineTo(16, 30);
        ctx.bezierCurveTo(22, 18, 9, 2, 18, -18);
        ctx.closePath();
        ctx.fill();

        // Cam konturu
        ctx.strokeStyle = 'rgba(255, 250, 240, 0.82)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-20, -28);
        ctx.bezierCurveTo(-9, -2, -23, 18, -16, 30);
        ctx.lineTo(16, 30);
        ctx.bezierCurveTo(23, 18, 9, -2, 20, -28);
        ctx.closePath();
        ctx.stroke();

        // Yukselen sicak cay buhari
        ctx.strokeStyle = 'rgba(255, 252, 245, 0.42)';
        ctx.lineWidth = 2.2;
        for (let i = -1; i <= 1; i++) {
            const kay = Math.sin(t * 3.5 + i * 1.5) * 6;
            ctx.beginPath();
            ctx.moveTo(i * 9, -32);
            ctx.quadraticCurveTo(i * 9 + kay, -52, i * 9 - kay, -74);
            ctx.stroke();
        }

        ctx.restore();
    }
}

window.TrenYolculuguSahnesi = TrenYolculuguSahnesi;
