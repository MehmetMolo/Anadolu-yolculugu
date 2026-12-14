/**
 * ISTANBUL SINEMATIK MINI OYUNU: Bogaz'da Vapur Seyri
 * - Sinematik gun batimi isik huzmeleri, Galata ve Tarihi Yarimada isikli yansimalari
 * - Baca dumani tuten, can simitli, su yansimali detayli Sehir Hatlari Vapuru
 * - Konteyner gemileri, Bogaz yatlari, fenerli balikci takalari, marti suruleri
 */
class VapurOyunu extends TemelMiniOyun {
    constructor(canvas, bittiCallback) {
        super(canvas, 'istanbul', bittiCallback);
        this.arkaplan = this.arkaplanYukle('/img/oyun_istanbul_bg.jpg');
        this.hedefSure = 42;
        this.suY = 330;

        this.vapur = {
            x: 195,
            y: 475,
            hedefY: 475,
            hizY: 320,
            korumaSuresi: 0,
            egim: 0
        };

        this.tuslar = { yukari: false, asagi: false };
        this.engeller = [];
        this.jetonlar = [];
        this.kopukler = [];
        this.dumanlar = [];
        this.martilar = Array.from({ length: 8 }, (_, i) => ({
            x: 140 + i * 165,
            y: 62 + (i % 4) * 34,
            hiz: 28 + (i % 3) * 14,
            kanat: i * 0.9
        }));

        this.engelSayaci = 0.7;
        this.jetonSayaci = 1.4;
        this.kontrolleriBagla();
        ses.vapurDudugu();
    }

    kontrolleriBagla() {
        this.olayEkle(window, 'keydown', (e) => {
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
                e.preventDefault();
                this.tuslar.yukari = true;
                this.vapur.hedefY = null;
            }
            if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
                e.preventDefault();
                this.tuslar.asagi = true;
                this.vapur.hedefY = null;
            }
        });

        this.olayEkle(window, 'keyup', (e) => {
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') this.tuslar.yukari = false;
            if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') this.tuslar.asagi = false;
        });

        const fareTakip = (clientY) => {
            const rect = this.canvas.getBoundingClientRect();
            const oranY = (clientY - rect.top) / rect.height;
            this.vapur.hedefY = Math.max(this.suY + 52, Math.min(this.yukseklik - 52, oranY * this.yukseklik));
        };

        this.olayEkle(this.canvas, 'mousemove', (e) => fareTakip(e.clientY));
        this.olayEkle(this.canvas, 'touchmove', (e) => {
            if (e.touches[0]) { e.preventDefault(); fareTakip(e.touches[0].clientY); }
        }, { passive: false });
    }

    ilerlemeMetni() {
        const yuzde = Math.min(100, Math.round((this.gecenSure / this.hedefSure) * 100));
        return `Üsküdar İskelesi %${yuzde}`;
    }

    guncelle(dt) {
        if (this.gecenSure >= this.hedefSure) {
            this.puan += this.can * 60;
            this.bitir(true);
            return;
        }

        const oncekiY = this.vapur.y;
        if (this.tuslar.yukari) this.vapur.y -= this.vapur.hizY * dt;
        if (this.tuslar.asagi) this.vapur.y += this.vapur.hizY * dt;
        if (this.vapur.hedefY !== null && !this.tuslar.yukari && !this.tuslar.asagi) {
            this.vapur.y += (this.vapur.hedefY - this.vapur.y) * Math.min(1, dt * 7.5);
        }
        this.vapur.y = Math.max(this.suY + 52, Math.min(this.yukseklik - 52, this.vapur.y));
        this.vapur.egim = Math.max(-0.11, Math.min(0.11, (this.vapur.y - oncekiY) * 0.025));

        if (this.vapur.korumaSuresi > 0) this.vapur.korumaSuresi -= dt;

        // Vapur dumen izi ve baca dumani
        if (Math.random() < 0.8) {
            this.kopukler.push({
                x: this.vapur.x - 74,
                y: this.vapur.y + 18 + (Math.random() - 0.5) * 14,
                r: 4 + Math.random() * 6,
                omur: 1
            });
        }
        if (Math.random() < 0.42) {
            this.dumanlar.push({
                x: this.vapur.x + 2,
                y: this.vapur.y - 52,
                r: 6 + Math.random() * 5,
                vx: -65 - Math.random() * 25,
                vy: -24 - Math.random() * 16,
                omur: 1
            });
        }

        this.kopukler.forEach(k => { k.x -= 155 * dt; k.r += 4 * dt; k.omur -= dt * 1.25; });
        this.kopukler = this.kopukler.filter(k => k.omur > 0);

        this.dumanlar.forEach(d => { d.x += d.vx * dt; d.y += d.vy * dt; d.r += 12 * dt; d.omur -= dt * 0.85; });
        this.dumanlar = this.dumanlar.filter(d => d.omur > 0);

        this.martilar.forEach(m => {
            m.x -= m.hiz * dt;
            m.kanat += dt * 6;
            if (m.x < -50) m.x = this.genislik + 50;
        });

        // Gemi uretimi
        this.engelSayaci -= dt;
        if (this.engelSayaci <= 0) {
            const zorluk = 1 + (this.gecenSure / this.hedefSure) * 0.45;
            const zar = Math.random();
            const tip = zar < 0.38 ? 'kargo' : (zar < 0.70 ? 'yat' : 'taka');
            this.engeller.push({
                x: this.genislik + 130,
                y: this.suY + 58 + Math.random() * (this.yukseklik - this.suY - 112),
                hiz: (tip === 'kargo' ? 205 : tip === 'yat' ? 280 : 235) * zorluk,
                tip,
                gen: tip === 'kargo' ? 156 : tip === 'yat' ? 110 : 94,
                yuk: tip === 'kargo' ? 48 : 34,
                sallanma: Math.random() * 6
            });
            this.engelSayaci = Math.max(0.82, 1.50 - (this.gecenSure / this.hedefSure) * 0.50);
        }

        // Altin Bogaz jetonu
        this.jetonSayaci -= dt;
        if (this.jetonSayaci <= 0) {
            this.jetonlar.push({
                x: this.genislik + 45,
                y: this.suY + 60 + Math.random() * (this.yukseklik - this.suY - 115),
                aci: 0
            });
            this.jetonSayaci = 2.1;
        }

        this.puan += dt * 10;

        for (let i = this.engeller.length - 1; i >= 0; i--) {
            const g = this.engeller[i];
            g.x -= g.hiz * dt;
            g.sallanma += dt * 3;
            if (g.x < -190) { this.engeller.splice(i, 1); continue; }

            if (this.vapur.korumaSuresi <= 0 &&
                Math.abs(g.x - this.vapur.x) < (g.gen * 0.37 + 48) &&
                Math.abs(g.y - this.vapur.y) < (g.yuk * 0.37 + 20)) {
                this.can--;
                this.vapur.korumaSuresi = 1.6;
                this.sarsintiTetikle(11, 0.32);
                this.ucanYaziEkle('DALGA ÇARPMASI! -1 ♥', this.vapur.x, this.vapur.y - 55, '#FF948A');
                ses.hasar();
                if (this.can <= 0) { this.bitir(false); return; }
            }
        }

        for (let i = this.jetonlar.length - 1; i >= 0; i--) {
            const j = this.jetonlar[i];
            j.x -= 215 * dt;
            j.aci += dt * 4.5;
            if (j.x < -45) { this.jetonlar.splice(i, 1); continue; }
            if (Math.hypot(j.x - this.vapur.x, j.y - this.vapur.y) < 52) {
                this.toplananAltin++;
                this.puan += 35;
                this.ucanYaziEkle('+35 Boğaz Jetonu ✦', j.x, j.y - 18, '#FFE699');
                ses.altin();
                this.jetonlar.splice(i, 1);
            }
        }
    }

    ciz(ctx) {
        if (this.arkaplan.complete && this.arkaplan.naturalWidth > 0) {
            ctx.drawImage(this.arkaplan, 0, 0, this.genislik, this.yukseklik);
        } else {
            this.sinematikBogazManzarasiCiz(ctx);
        }

        // Gunes yakamoz seritleri ve dalgalar
        ctx.save();
        for (let sira = 0; sira < 9; sira++) {
            const y = this.suY + 22 + sira * 48;
            ctx.strokeStyle = sira % 2 === 0 ? 'rgba(255, 232, 178, 0.24)' : 'rgba(130, 214, 238, 0.16)';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            for (let x = 0; x <= this.genislik; x += 26) {
                const dy = Math.sin((x * 0.018) + this.gecenSure * 2.8 + sira) * 4.5;
                if (x === 0) ctx.moveTo(x, y + dy);
                else ctx.lineTo(x, y + dy);
            }
            ctx.stroke();
        }
        ctx.restore();

        // Martilar
        ctx.strokeStyle = '#1E2A36';
        ctx.lineWidth = 2.4;
        this.martilar.forEach(m => {
            const kanatY = Math.sin(m.kanat) * 7;
            ctx.beginPath();
            ctx.moveTo(m.x - 13, m.y + kanatY);
            ctx.quadraticCurveTo(m.x - 5, m.y - 7, m.x, m.y);
            ctx.quadraticCurveTo(m.x + 5, m.y - 7, m.x + 13, m.y + kanatY);
            ctx.stroke();
        });

        // Dumen kopukleri
        this.kopukler.forEach(k => {
            ctx.fillStyle = `rgba(255, 253, 246, ${k.omur * 0.58})`;
            ctx.beginPath();
            ctx.arc(k.x, k.y, k.r, 0, Math.PI * 2);
            ctx.fill();
        });

        // Altin Jetonlar
        this.jetonlar.forEach(j => {
            const jy = j.y + Math.sin(j.aci) * 5;
            const parilti = ctx.createRadialGradient(j.x, jy, 4, j.x, jy, 26);
            parilti.addColorStop(0, '#FFFDF0');
            parilti.addColorStop(0.5, '#E6B23C');
            parilti.addColorStop(1, 'rgba(230, 178, 60, 0)');
            ctx.fillStyle = parilti;
            ctx.beginPath();
            ctx.arc(j.x, jy, 26, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#E5B23A';
            ctx.strokeStyle = '#734D0E';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.arc(j.x, jy, 15, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
        });

        // Derinlik siralamasi (Y eksenine gore arkadakiler once cizilir!)
        const tumTekneler = [
            ...this.engeller.map(g => ({ y: g.y, cizFn: () => this.gemiCiz(ctx, g) })),
            { y: this.vapur.y, cizFn: () => this.vapurCiz(ctx) }
        ].sort((a, b) => a.y - b.y);
        tumTekneler.forEach(t => t.cizFn());

        // Baca dumanlari
        this.dumanlar.forEach(d => {
            ctx.fillStyle = `rgba(242, 240, 235, ${d.omur * 0.42})`;
            ctx.beginPath();
            ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
            ctx.fill();
        });

        // Sinematik Altin Ilerleme Cubugu
        const oran = Math.min(1, this.gecenSure / this.hedefSure);
        ctx.fillStyle = 'rgba(15, 30, 44, 0.55)';
        ctx.fillRect(this.genislik / 2 - 210, 20, 420, 12);
        const barGrad = ctx.createLinearGradient(this.genislik / 2 - 210, 0, this.genislik / 2 + 210, 0);
        barGrad.addColorStop(0, '#C49533');
        barGrad.addColorStop(1, '#FCE394');
        ctx.fillStyle = barGrad;
        ctx.fillRect(this.genislik / 2 - 210, 20, 420 * oran, 12);
    }

    sinematikBogazManzarasiCiz(ctx) {
        const gok = ctx.createLinearGradient(0, 0, 0, this.suY);
        gok.addColorStop(0, '#2E5C7A');
        gok.addColorStop(0.42, '#C9846B');
        gok.addColorStop(0.82, '#F4BE7C');
        gok.addColorStop(1, '#FCE2AE');
        ctx.fillStyle = gok;
        ctx.fillRect(0, 0, this.genislik, this.suY);

        // Batan gunes ve isik huzmeleri
        const gx = 690, gy = this.suY - 32;
        const gunes = ctx.createRadialGradient(gx, gy, 14, gx, gy, 240);
        gunes.addColorStop(0, 'rgba(255, 252, 232, 0.98)');
        gunes.addColorStop(0.35, 'rgba(255, 198, 108, 0.52)');
        gunes.addColorStop(1, 'rgba(255, 198, 108, 0)');
        ctx.fillStyle = gunes;
        ctx.fillRect(0, 0, this.genislik, this.suY);

        // Tarihi Istanbul Silueti (Galata + Ayasofya + Sultanahmet)
        ctx.fillStyle = '#2B3A4D';
        ctx.beginPath();
        ctx.moveTo(0, this.suY);
        ctx.lineTo(0, 212); ctx.lineTo(180, 204);
        // Galata Kulesi
        ctx.lineTo(276, 196); ctx.lineTo(280, 125); ctx.lineTo(295, 84); ctx.lineTo(310, 125); ctx.lineTo(314, 196);
        ctx.lineTo(520, 218); ctx.lineTo(740, 222);
        // Minareler ve Kubbeler
        ctx.lineTo(845, 206); ctx.lineTo(849, 126); ctx.lineTo(854, 206);
        ctx.quadraticCurveTo(915, 140, 976, 206);
        ctx.lineTo(982, 122); ctx.lineTo(987, 206);
        ctx.quadraticCurveTo(1045, 162, 1098, 208);
        ctx.lineTo(1280, 204); ctx.lineTo(1280, this.suY);
        ctx.closePath();
        ctx.fill();

        // Derin Bogaz Suyu
        const deniz = ctx.createLinearGradient(0, this.suY, 0, this.yukseklik);
        deniz.addColorStop(0, '#287896');
        deniz.addColorStop(0.45, '#17506B');
        deniz.addColorStop(1, '#0D2E40');
        ctx.fillStyle = deniz;
        ctx.fillRect(0, this.suY, this.genislik, this.yukseklik - this.suY);

        // Kiyi isiklari ve suya dusen altin yakamozlar
        for (let x = 80; x < 1220; x += 65) {
            if (x > 540 && x < 740) continue;
            ctx.fillStyle = 'rgba(255, 214, 122, 0.82)';
            ctx.fillRect(x, this.suY - 7, 3, 4);
            ctx.fillStyle = 'rgba(255, 206, 112, 0.16)';
            ctx.fillRect(x - 1, this.suY + 2, 5, 34);
        }
    }

    vapurCiz(ctx) {
        if (this.vapur.korumaSuresi > 0 && Math.floor(this.vapur.korumaSuresi * 10) % 2 === 0) return;

        ctx.save();
        ctx.translate(this.vapur.x, this.vapur.y);
        ctx.rotate(this.vapur.egim);

        // Suya dusen sicak pencere yansimasi
        ctx.fillStyle = 'rgba(245, 198, 92, 0.18)';
        ctx.beginPath();
        ctx.ellipse(0, 28, 66, 12, 0, 0, Math.PI * 2);
        ctx.fill();

        // Alt govde ve kirmizi su kesimi cizgisi
        ctx.fillStyle = '#182B28';
        ctx.strokeStyle = '#101B22';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-72, 4);
        ctx.lineTo(80, 0);
        ctx.quadraticCurveTo(68, 21, 58, 22);
        ctx.lineTo(-60, 22);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#9E2F28';
        ctx.fillRect(-58, 17, 118, 4);

        // 1. Kat Beyaz Salon + Ahsap Kupeşte
        ctx.fillStyle = '#FCF9F2';
        ctx.fillRect(-58, -14, 116, 18);
        ctx.strokeRect(-58, -14, 116, 18);
        ctx.fillStyle = '#8C5832';
        ctx.fillRect(-60, -16, 120, 3);

        // 2. Kat Kaptan Kosku ve Acik Guverte
        ctx.fillStyle = '#F7F2E6';
        ctx.fillRect(-34, -29, 72, 13);
        ctx.strokeRect(-34, -29, 72, 13);

        // Klasik Sehir Hatlari Sari-Siyah Baca
        ctx.fillStyle = '#DDA028';
        ctx.fillRect(-6, -50, 16, 21);
        ctx.fillStyle = '#182026';
        ctx.fillRect(-6, -50, 16, 6);
        ctx.strokeRect(-6, -50, 16, 21);

        // Sicak Isikli Salon Pencereleri
        ctx.fillStyle = '#F6C85F';
        for (let px = -48; px <= 44; px += 13) {
            ctx.fillRect(px, -10, 8, 8);
        }

        // Yanlarda Kirmizi-Beyaz Can Simitleri
        [-32, 0, 32].forEach(cx => {
            ctx.strokeStyle = '#B8322B';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(cx, 5, 4.2, 0, Math.PI * 2);
            ctx.stroke();
        });

        // Kic tarafinda dalgalanan Ay-Yildiz Bayrak
        ctx.fillStyle = '#B82924';
        ctx.fillRect(-76, -18, 16, 10);
        ctx.fillStyle = '#FFF';
        ctx.beginPath();
        ctx.arc(-69, -13, 2.5, 0, Math.PI * 2);
        ctx.fill();

        // Burun kopugu
        ctx.strokeStyle = 'rgba(255,255,255,0.78)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(78, 16);
        ctx.quadraticCurveTo(66, 24, 48, 24);
        ctx.stroke();

        ctx.restore();
    }

    gemiCiz(ctx, g) {
        ctx.save();
        ctx.translate(g.x, g.y + Math.sin(g.sallanma) * 2);
        ctx.strokeStyle = '#162029';
        ctx.lineWidth = 2;

        if (g.tip === 'kargo') {
            ctx.fillStyle = 'rgba(8,24,36,0.34)';
            ctx.beginPath();
            ctx.ellipse(0, 18, 76, 9, 0, 0, Math.PI * 2);
            ctx.fill();

            // Renkli konteyner istifleri
            const renkler = ['#C86D3B', '#287896', '#497236', '#B8892D'];
            for (let i = 0; i < 3; i++) {
                ctx.fillStyle = renkler[i];
                ctx.fillRect(-52 + i * 26, -24, 24, 15);
                ctx.strokeRect(-52 + i * 26, -24, 24, 15);
            }
            ctx.fillStyle = '#FAF6EE';
            ctx.fillRect(30, -32, 24, 23);
            ctx.strokeRect(30, -32, 24, 23);

            ctx.fillStyle = '#7D2824';
            ctx.beginPath();
            ctx.moveTo(-74, -9);
            ctx.lineTo(68, -9);
            ctx.lineTo(56, 16);
            ctx.lineTo(-62, 16);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
        } else if (g.tip === 'yat') {
            ctx.fillStyle = '#FCF9F2';
            ctx.beginPath();
            ctx.moveTo(-52, 2);
            ctx.lineTo(48, 4);
            ctx.lineTo(36, 15);
            ctx.lineTo(-42, 15);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#287896';
            ctx.beginPath();
            ctx.moveTo(-26, 2);
            ctx.lineTo(-8, -11);
            ctx.lineTo(26, -11);
            ctx.lineTo(34, 2);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
        } else {
            // Fenerli Ahsap Karadeniz/Bogaz Takasi
            ctx.fillStyle = '#7D4C29';
            ctx.beginPath();
            ctx.moveTo(-46, -4);
            ctx.quadraticCurveTo(0, 4, 44, -6);
            ctx.lineTo(32, 14);
            ctx.lineTo(-34, 14);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#F6EFE2';
            ctx.fillRect(-10, -18, 22, 14);
            ctx.strokeRect(-10, -18, 22, 14);

            // Pruva feneri pariltisi
            ctx.fillStyle = '#FFE082';
            ctx.beginPath();
            ctx.arc(-42, -7, 4, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }
}

window.VapurOyunu = VapurOyunu;
