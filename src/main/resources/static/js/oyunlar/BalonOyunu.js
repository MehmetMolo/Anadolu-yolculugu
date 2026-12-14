/**
 * KAPADOKYA SINEMATIK MINI OYUNU: Gun Dogumunda Balon Suzulusu
 * - Ic kubbesi atesle aydinlanan 3 boyutlu dilimli sicak hava balonu
 * - Magara pencereli ve guvercinlikli detayli peri bacalari, ruzgar akimlari ve yildiz parcaciklari
 */
class BalonOyunu extends TemelMiniOyun {
    constructor(canvas, bittiCallback) {
        super(canvas, 'kapadokya', bittiCallback);
        this.arkaplan = this.arkaplanYukle('/img/oyun_kapadokya_bg.jpg');
        this.hedefSure = 40;

        this.balon = {
            x: 245,
            y: 310,
            vy: 0,
            atesYaniyor: false,
            korumaSuresi: 0
        };

        this.bacalar = [];
        this.kureler = [];
        this.kivilcimlar = [];
        this.uzakBalonlar = Array.from({ length: 5 }, (_, i) => ({
            x: 220 + i * 240,
            y: 120 + (i % 3) * 58,
            olcek: 0.28 + (i % 3) * 0.10,
            renk: i % 2 === 0 ? '#9E2F28' : '#287896'
        }));

        this.bacaSayaci = 0.85;
        this.kureSayaci = 1.1;
        this.kontrolleriBagla();
    }

    kontrolleriBagla() {
        const atesAc = (e) => {
            if (e && e.code === 'Space') e.preventDefault();
            if (!this.balon.atesYaniyor) ses.balonAtesi();
            this.balon.atesYaniyor = true;
        };
        const atesKapat = () => { this.balon.atesYaniyor = false; };

        this.olayEkle(window, 'keydown', (e) => {
            if (e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') atesAc(e);
        });
        this.olayEkle(window, 'keyup', (e) => {
            if (e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') atesKapat();
        });
        this.olayEkle(this.canvas, 'mousedown', atesAc);
        this.olayEkle(window, 'mouseup', atesKapat);
        this.olayEkle(this.canvas, 'touchstart', (e) => { e.preventDefault(); atesAc(); }, { passive: false });
        this.olayEkle(window, 'touchend', atesKapat);
    }

    ilerlemeMetni() {
        const yuzde = Math.min(100, Math.round((this.gecenSure / this.hedefSure) * 100));
        return `Göreme Vadisi %${yuzde}`;
    }

    guncelle(dt) {
        if (this.gecenSure >= this.hedefSure) {
            this.puan += this.can * 50;
            this.bitir(true);
            return;
        }

        const ivme = this.balon.atesYaniyor ? -490 : 350;
        this.balon.vy += ivme * dt;
        this.balon.vy = Math.max(-255, Math.min(265, this.balon.vy));
        this.balon.y += this.balon.vy * dt;

        if (this.balon.y < 82) { this.balon.y = 82; this.balon.vy = 0; }
        if (this.balon.y > this.yukseklik - 86) { this.balon.y = this.yukseklik - 86; this.balon.vy = -90; }

        if (this.balon.korumaSuresi > 0) this.balon.korumaSuresi -= dt;

        this.uzakBalonlar.forEach(ub => {
            ub.x -= 22 * ub.olcek * dt;
            if (ub.x < -60) ub.x = this.genislik + 60;
        });

        this.kivilcimlar.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.omur -= dt * 1.6; });
        this.kivilcimlar = this.kivilcimlar.filter(p => p.omur > 0);

        this.bacaSayaci -= dt;
        if (this.bacaSayaci <= 0) {
            const boy = 175 + Math.random() * 195;
            const ustten = Math.random() < 0.34;
            this.bacalar.push({
                x: this.genislik + 100,
                boy,
                gen: 82 + Math.random() * 28,
                ustten
            });
            this.bacaSayaci = Math.max(1.0, 1.60 - (this.gecenSure / this.hedefSure) * 0.45);
        }

        this.kureSayaci -= dt;
        if (this.kureSayaci <= 0) {
            this.kureler.push({
                x: this.genislik + 55,
                y: 120 + Math.random() * 380,
                faz: Math.random() * 6
            });
            this.kureSayaci = 1.45;
        }

        const akisHizi = 240 + (this.gecenSure / this.hedefSure) * 75;
        this.puan += dt * 10;

        for (let i = this.bacalar.length - 1; i >= 0; i--) {
            const b = this.bacalar[i];
            b.x -= akisHizi * dt;
            if (b.x < -140) { this.bacalar.splice(i, 1); continue; }

            if (this.balon.korumaSuresi <= 0 && Math.abs(b.x - this.balon.x) < (b.gen * 0.35 + 32)) {
                const carpti = b.ustten
                    ? (this.balon.y - 54 < b.boy * 0.62)
                    : (this.balon.y + 62 > this.yukseklik - b.boy);
                if (carpti) {
                    this.can--;
                    this.balon.korumaSuresi = 1.6;
                    this.sarsintiTetikle(11, 0.32);
                    this.ucanYaziEkle('KAYAYA SÜRTTÜ! -1 ♥', this.balon.x, this.balon.y - 60, '#FF948A');
                    ses.hasar();
                    if (this.can <= 0) { this.bitir(false); return; }
                }
            }
        }

        for (let i = this.kureler.length - 1; i >= 0; i--) {
            const k = this.kureler[i];
            k.x -= akisHizi * dt;
            k.faz += dt * 5;
            if (k.x < -45) { this.kureler.splice(i, 1); continue; }
            if (Math.hypot(k.x - this.balon.x, k.y - this.balon.y) < 56) {
                this.toplananAltin++;
                this.puan += 30;
                this.ucanYaziEkle('+30 Şafak Küresi ✦', k.x, k.y - 16, '#FFE699');
                for (let s = 0; s < 10; s++) {
                    this.kivilcimlar.push({
                        x: k.x, y: k.y,
                        vx: (Math.random() - 0.5) * 180,
                        vy: (Math.random() - 0.5) * 180,
                        omur: 1
                    });
                }
                ses.altin();
                this.kureler.splice(i, 1);
            }
        }
    }

    ciz(ctx) {
        if (this.arkaplan.complete && this.arkaplan.naturalWidth > 0) {
            ctx.drawImage(this.arkaplan, 0, 0, this.genislik, this.yukseklik);
        } else {
            this.sinematikKapadokyaManzarasiCiz(ctx);
        }

        // Uzaktaki minyatür balonlar
        this.uzakBalonlar.forEach(ub => {
            ctx.save();
            ctx.translate(ub.x, ub.y + Math.sin(this.gecenSure + ub.x) * 4);
            ctx.scale(ub.olcek, ub.olcek);
            ctx.globalAlpha = 0.65;
            ctx.fillStyle = ub.renk;
            ctx.beginPath();
            ctx.arc(0, 0, 36, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#5C3A21';
            ctx.fillRect(-8, 42, 16, 12);
            ctx.restore();
        });

        // Gunes kureleri
        this.kureler.forEach(k => {
            const y = k.y + Math.sin(k.faz) * 6;
            const parilti = ctx.createRadialGradient(k.x, y, 4, k.x, y, 28);
            parilti.addColorStop(0, '#FFFDF5');
            parilti.addColorStop(0.45, '#F5BD42');
            parilti.addColorStop(1, 'rgba(245, 189, 66, 0)');
            ctx.fillStyle = parilti;
            ctx.beginPath();
            ctx.arc(k.x, y, 28, 0, Math.PI * 2);
            ctx.fill();
        });

        // Kivilcimlar
        this.kivilcimlar.forEach(p => {
            ctx.fillStyle = `rgba(255, 232, 145, ${p.omur})`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
            ctx.fill();
        });

        // Peri bacalari ve ruzgar bulutlari
        this.bacalar.forEach(b => this.bacaCiz(ctx, b));

        // Oyuncu Balonu
        this.balonCiz(ctx);

        // Ust Ilerleme Cubugu
        const oran = Math.min(1, this.gecenSure / this.hedefSure);
        ctx.fillStyle = 'rgba(20, 28, 38, 0.48)';
        ctx.fillRect(this.genislik / 2 - 210, 20, 420, 12);
        ctx.fillStyle = '#E08B44';
        ctx.fillRect(this.genislik / 2 - 210, 20, 420 * oran, 12);
    }

    sinematikKapadokyaManzarasiCiz(ctx) {
        const gok = ctx.createLinearGradient(0, 0, 0, this.yukseklik);
        gok.addColorStop(0, '#5E7C9E');
        gok.addColorStop(0.42, '#F3CFA4');
        gok.addColorStop(0.80, '#E8A472');
        gok.addColorStop(1, '#B86E4B');
        ctx.fillStyle = gok;
        ctx.fillRect(0, 0, this.genislik, this.yukseklik);

        // Safak gunesi
        const gunes = ctx.createRadialGradient(920, 220, 16, 920, 220, 320);
        gunes.addColorStop(0, 'rgba(255, 252, 230, 0.96)');
        gunes.addColorStop(0.4, 'rgba(255, 208, 122, 0.42)');
        gunes.addColorStop(1, 'rgba(255, 208, 122, 0)');
        ctx.fillStyle = gunes;
        ctx.fillRect(0, 0, this.genislik, this.yukseklik);

        // Erciyes Dagi
        ctx.fillStyle = 'rgba(112, 118, 146, 0.42)';
        ctx.beginPath();
        ctx.moveTo(580, 560);
        ctx.lineTo(890, 250);
        ctx.lineTo(1210, 560);
        ctx.closePath();
        ctx.fill();

        // Katmanli vadi sirtlari
        ctx.fillStyle = 'rgba(168, 104, 72, 0.52)';
        ctx.beginPath();
        ctx.moveTo(0, 575);
        ctx.quadraticCurveTo(320, 475, 660, 560);
        ctx.quadraticCurveTo(980, 470, 1280, 545);
        ctx.lineTo(1280, this.yukseklik);
        ctx.lineTo(0, this.yukseklik);
        ctx.closePath();
        ctx.fill();
    }

    bacaCiz(ctx, b) {
        ctx.save();
        ctx.strokeStyle = '#382318';
        ctx.lineWidth = 2.2;

        if (b.ustten) {
            const yuk = b.boy * 0.62;
            const g = ctx.createLinearGradient(b.x, 0, b.x, yuk);
            g.addColorStop(0, 'rgba(98, 118, 144, 0.90)');
            g.addColorStop(1, 'rgba(226, 232, 240, 0.80)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(b.x, yuk - 28, b.gen * 0.56, 0, Math.PI * 2);
            ctx.arc(b.x - 28, yuk - 46, b.gen * 0.44, 0, Math.PI * 2);
            ctx.arc(b.x + 28, yuk - 46, b.gen * 0.44, 0, Math.PI * 2);
            ctx.fill();
        } else {
            const tabanY = this.yukseklik;
            const tepeY = this.yukseklik - b.boy;

            const govde = ctx.createLinearGradient(b.x - b.gen / 2, tepeY, b.x + b.gen / 2, tabanY);
            govde.addColorStop(0, '#ECC9A8');
            govde.addColorStop(0.55, '#CB966E');
            govde.addColorStop(1, '#87573A');
            ctx.fillStyle = govde;

            ctx.beginPath();
            ctx.moveTo(b.x - b.gen * 0.58, tabanY);
            ctx.quadraticCurveTo(b.x - b.gen * 0.34, tepeY + 68, b.x - b.gen * 0.19, tepeY + 24);
            ctx.lineTo(b.x + b.gen * 0.19, tepeY + 24);
            ctx.quadraticCurveTo(b.x + b.gen * 0.34, tepeY + 68, b.x + b.gen * 0.58, tabanY);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Oyma magara pencereleri (guvercinlikler)
            ctx.fillStyle = '#3B2316';
            ctx.beginPath();
            ctx.arc(b.x - 6, tepeY + 78, 5, Math.PI, 0);
            ctx.lineTo(b.x - 1, tepeY + 90);
            ctx.lineTo(b.x - 11, tepeY + 90);
            ctx.closePath();
            ctx.fill();

            ctx.fillRect(b.x + 6, tepeY + 112, 8, 12);

            // Bazalt kaya sapkasi
            ctx.fillStyle = '#7D482E';
            ctx.beginPath();
            ctx.ellipse(b.x, tepeY + 18, b.gen * 0.32, 16, -0.06, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
        }
        ctx.restore();
    }

    balonCiz(ctx) {
        if (this.balon.korumaSuresi > 0 && Math.floor(this.balon.korumaSuresi * 10) % 2 === 0) return;

        ctx.save();
        ctx.translate(this.balon.x, this.balon.y);
        ctx.rotate(this.balon.vy * 0.0005);

        // Ates alevi ve kubbe ic aydinlanmasi
        if (this.balon.atesYaniyor) {
            const alevIsik = ctx.createRadialGradient(0, 26, 4, 0, 0, 72);
            alevIsik.addColorStop(0, 'rgba(255, 232, 130, 0.92)');
            alevIsik.addColorStop(1, 'rgba(255, 140, 40, 0)');
            ctx.fillStyle = alevIsik;
            ctx.beginPath();
            ctx.arc(0, 8, 72, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#FFD54F';
            ctx.beginPath();
            ctx.ellipse(0, 36, 8, 15 + Math.random() * 5, 0, 0, Math.PI * 2);
            ctx.fill();
        }

        // Halatlar ve orgu sepet + icindeki yolcu silueti
        ctx.strokeStyle = '#382316';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-12, 30); ctx.lineTo(-10, 52);
        ctx.moveTo(12, 30);  ctx.lineTo(10, 52);
        ctx.stroke();

        ctx.fillStyle = '#2B1D16';
        ctx.beginPath();
        ctx.arc(0, 46, 5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#9C6638';
        ctx.fillRect(-14, 52, 28, 19);
        ctx.strokeRect(-14, 52, 28, 19);

        // 3D Dilimli Kubbe
        const kubbe = ctx.createRadialGradient(-16, -24, 10, 0, -10, 62);
        kubbe.addColorStop(0, this.balon.atesYaniyor ? '#FFF4C8' : '#FAF6EE');
        kubbe.addColorStop(0.48, '#287896');
        kubbe.addColorStop(1, '#153F54');
        ctx.fillStyle = kubbe;
        ctx.beginPath();
        ctx.moveTo(-16, 32);
        ctx.bezierCurveTo(-58, 6, -54, -62, 0, -64);
        ctx.bezierCurveTo(54, -62, 58, 6, 16, 32);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Dilim dikis cizgileri
        ctx.strokeStyle = 'rgba(255, 248, 232, 0.38)';
        [-22, 0, 22].forEach(dx => {
            ctx.beginPath();
            ctx.moveTo(dx * 0.35, 31);
            ctx.quadraticCurveTo(dx * 1.5, -18, 0, -64);
            ctx.stroke();
        });

        // Mercan-Altin dekoratif kusak
        ctx.fillStyle = '#B83B30';
        ctx.beginPath();
        ctx.ellipse(0, -16, 47, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.restore();
    }
}

window.BalonOyunu = BalonOyunu;
