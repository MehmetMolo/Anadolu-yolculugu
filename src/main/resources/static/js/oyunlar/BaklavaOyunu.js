/**
 * GAZIANTEP SINEMATIK MINI OYUNU: Bakir Tepside Baklava Sirri
 * - Tezgahin arkasinda canli tepki veren Baklavaci Mehmet Usta illüstrasyonu!
 * - Islemeli bakir sini, parlayan Iznik desenli malzeme kaseleri ve muzik notalari
 */
class BaklavaOyunu extends TemelMiniOyun {
    constructor(canvas, bittiCallback) {
        super(canvas, 'gaziantep', bittiCallback);
        this.arkaplan = this.arkaplanYukle('/img/oyun_gaziantep_bg.jpg');

        this.malzemeler = [
            { ad: 'İnce Yufka',    renk: '#F3E7CA', cerceve: '#287896', detay: '#DFC99B' },
            { ad: 'Boz Fıstık',    renk: '#5A8F3D', cerceve: '#9E2F28', detay: '#3E6B27' },
            { ad: 'Sade Tereyağı', renk: '#F2C14E', cerceve: '#B87A24', detay: '#FFE08A' },
            { ad: 'Ceviz İçi',     renk: '#9C6B43', cerceve: '#497236', detay: '#734B2B' },
            { ad: 'Sıcak Şerbet',  renk: '#D9822B', cerceve: '#C49533', detay: '#F7B267' }
        ];

        this.toplamTur = 5;
        this.mevcutTur = 1;
        this.dizi = [];
        this.oyuncuIndeks = 0;
        this.hataSayisi = 0;
        this.durum = 'hazirlik';
        this.aktifKase = -1;
        this.ustaDuygu = 'normal'; // 'normal' | 'mutlu' | 'uzgun'
        this.ustaMesaji = 'Hoş geldin çırak! Elimi dikkatle izle, aynı sırayla dizelim.';
        this.parcaciklar = [];

        this.kaseleriKonumlandir();
        this.kontrolleriBagla();
        setTimeout(() => this.yeniTurBaslat(), 800);
    }

    kaseleriKonumlandir() {
        const baslangicX = 200;
        const aralik = 220;
        this.kaseler = this.malzemeler.map((m, i) => ({
            ...m,
            indeks: i,
            x: baslangicX + i * aralik,
            y: 612,
            r: 68
        }));
    }

    kontrolleriBagla() {
        const tikla = (clientX, clientY) => {
            if (this.durum !== 'oyuncu' || !this.calisiyor) return;
            const rect = this.canvas.getBoundingClientRect();
            const x = ((clientX - rect.left) / rect.width) * this.genislik;
            const y = ((clientY - rect.top) / rect.height) * this.yukseklik;

            const secilen = this.kaseler.find(k => Math.hypot(x - k.x, y - k.y) <= k.r + 10);
            if (secilen) this.oyuncuSecimiIsle(secilen.indeks);
        };

        this.olayEkle(this.canvas, 'click', (e) => tikla(e.clientX, e.clientY));
        this.olayEkle(window, 'keydown', (e) => {
            const sayi = parseInt(e.key, 10);
            if (sayi >= 1 && sayi <= 5 && this.durum === 'oyuncu') {
                this.oyuncuSecimiIsle(sayi - 1);
            }
        });
    }

    ilerlemeMetni() {
        return `Baklava Katı: ${Math.min(this.mevcutTur, this.toplamTur)} / ${this.toplamTur}`;
    }

    yeniTurBaslat() {
        if (!this.calisiyor) return;
        this.durum = 'gosterim';
        this.ustaDuygu = 'normal';
        this.oyuncuIndeks = 0;
        const uzunluk = 2 + this.mevcutTur;
        this.dizi = Array.from({ length: uzunluk }, () => Math.floor(Math.random() * 5));
        this.ustaMesaji = `${this.mevcutTur}. Kat: Mehmet Usta ${uzunluk} malzemeyi sırayla gösteriyor...`;

        this.dizi.forEach((kaseNo, adim) => {
            setTimeout(() => {
                if (!this.calisiyor) return;
                this.kaseParlat(kaseNo);
            }, 640 * (adim + 1));
        });

        setTimeout(() => {
            if (!this.calisiyor) return;
            this.aktifKase = -1;
            this.durum = 'oyuncu';
            this.ustaMesaji = `Sıra sende çırak! Kâselere aynı sırayla tıkla (${uzunluk} adım)`;
        }, 640 * (uzunluk + 1) + 160);
    }

    kaseParlat(kaseNo) {
        this.aktifKase = kaseNo;
        ses.kaseNotasi(kaseNo);
        const k = this.kaseler[kaseNo];
        for (let i = 0; i < 10; i++) {
            this.parcaciklar.push({
                x: k.x + (Math.random() - 0.5) * 52,
                y: k.y - 24,
                vx: (Math.random() - 0.5) * 60,
                vy: -65 - Math.random() * 50,
                omur: 1,
                renk: k.renk
            });
        }
        setTimeout(() => {
            if (this.aktifKase === kaseNo) this.aktifKase = -1;
        }, 380);
    }

    oyuncuSecimiIsle(kaseNo) {
        this.kaseParlat(kaseNo);
        const beklenen = this.dizi[this.oyuncuIndeks];

        if (kaseNo === beklenen) {
            this.oyuncuIndeks++;
            this.puan += 35;
            this.toplananAltin++;
            const k = this.kaseler[kaseNo];
            this.ucanYaziEkle('+35 ✦', k.x, k.y - 55, '#FFE699');

            if (this.oyuncuIndeks >= this.dizi.length) {
                this.durum = 'bekleme';
                this.ustaDuygu = 'mutlu';
                this.puan += 60;
                if (this.mevcutTur >= this.toplamTur) {
                    this.ustaMesaji = 'Maşallah! Bakır sini altın gibi kızardı, tam Antep işi oldu!';
                    ses.zafer();
                    setTimeout(() => {
                        this.bitir(true, { dogruTur: this.toplamTur, hataSayisi: this.hataSayisi });
                    }, 800);
                } else {
                    this.ustaMesaji = 'Eline sağlık çırak! Şimdi bir üst yufka katına geçiyoruz...';
                    this.mevcutTur++;
                    setTimeout(() => this.yeniTurBaslat(), 1000);
                }
            }
        } else {
            this.hataSayisi++;
            this.can--;
            this.ustaDuygu = 'uzgun';
            this.sarsintiTetikle(9, 0.28);
            ses.hasar();
            this.durum = 'bekleme';

            if (this.can <= 0) {
                this.ustaMesaji = 'Eyvah, şerbet sırası karıştı! Üzülme, yeniden deneyelim.';
                setTimeout(() => {
                    this.bitir(this.mevcutTur >= 4, { dogruTur: this.mevcutTur - 1, hataSayisi: this.hataSayisi });
                }, 700);
            } else {
                this.ustaMesaji = 'Acele etme evladım, bu katın sırasını sana bir daha göstereyim...';
                setTimeout(() => this.mevcutDiziyiTekrarGoster(), 1000);
            }
        }
    }

    mevcutDiziyiTekrarGoster() {
        if (!this.calisiyor) return;
        this.durum = 'gosterim';
        this.ustaDuygu = 'normal';
        this.oyuncuIndeks = 0;
        this.dizi.forEach((kaseNo, adim) => {
            setTimeout(() => {
                if (!this.calisiyor) return;
                this.kaseParlat(kaseNo);
            }, 620 * (adim + 1));
        });
        setTimeout(() => {
            if (!this.calisiyor) return;
            this.durum = 'oyuncu';
            this.ustaMesaji = 'Şimdi doğru sırayla tekrar dene!';
        }, 620 * (this.dizi.length + 1) + 120);
    }

    guncelle(dt) {
        this.parcaciklar.forEach(p => {
            p.x += (p.vx || 0) * dt;
            p.y += p.vy * dt;
            p.omur -= dt * 1.4;
        });
        this.parcaciklar = this.parcaciklar.filter(p => p.omur > 0);
    }

    ciz(ctx) {
        if (this.arkaplan && this.arkaplan.complete && this.arkaplan.naturalWidth > 0) {
            // RDR2 Yagliboya Tas Kemerli Antep Baklava Atolyesi ve Mehmet Usta Tablosu!
            ctx.drawImage(this.arkaplan, 0, 0, this.genislik, this.yukseklik);

            // Ortadaki Bakir Baklava Sinisi (Ceviz tezgahin tam ortasinda)
            this.bakirTepsiCiz(ctx, this.genislik / 2, 512);
        } else {
            const duvar = ctx.createLinearGradient(0, 0, 0, 470);
            duvar.addColorStop(0, '#3D291A');
            duvar.addColorStop(0.35, '#7A5638');
            duvar.addColorStop(1, '#C49E72');
            ctx.fillStyle = duvar;
            ctx.fillRect(0, 0, this.genislik, 470);

            this.mehmetUstaCiz(ctx, this.genislik / 2, 235);

            const tezgah = ctx.createLinearGradient(0, 445, 0, this.yukseklik);
            tezgah.addColorStop(0, '#6E4226');
            tezgah.addColorStop(1, '#2B170C');
            ctx.fillStyle = tezgah;
            ctx.fillRect(0, 455, this.genislik, this.yukseklik - 455);

            this.bakirTepsiCiz(ctx, this.genislik / 2, 395);
        }

        // Ust RDR2 Koyu Sinema Konusma Seridi (Oyun ici ust HUD cubugunun hemen altinda, ustanin yuzunu kapatmaz)
        ctx.fillStyle = 'rgba(10, 8, 6, 0.84)';
        ctx.strokeStyle = 'rgba(200, 155, 66, 0.65)';
        ctx.lineWidth = 1.8;
        this.yuvarlakKutu(ctx, this.genislik / 2 - 410, 68, 820, 48, 10);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FAF5EB';
        ctx.font = '600 18px "Cormorant Garamond", Georgia, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.ustaMesaji, this.genislik / 2, 92);

        // 6. 5 Seramik Malzeme Kasesi
        this.kaseler.forEach((k, idx) => this.kaseCiz(ctx, k, idx === this.aktifKase));

        // 7. Parcaciklar
        this.parcaciklar.forEach(p => {
            ctx.fillStyle = p.renk;
            ctx.globalAlpha = Math.max(0, p.omur);
            ctx.beginPath();
            ctx.arc(p.x, p.y, 6.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
        });
    }

    mehmetUstaCiz(ctx, x, y) {
        const nefes = Math.sin(this.gecenSure * 2.5) * 3;
        ctx.save();
        ctx.translate(x, y + nefes);

        // Govde ve Beyaz Usta Onlugu
        ctx.fillStyle = '#FCF9F2';
        ctx.strokeStyle = '#4A3828';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-95, 195);
        ctx.quadraticCurveTo(-88, 65, 0, 62);
        ctx.quadraticCurveTo(88, 65, 95, 195);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Yesil onluk askisi
        ctx.strokeStyle = '#497236';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(-38, 74); ctx.lineTo(-38, 190);
        ctx.moveTo(38, 74);  ctx.lineTo(38, 190);
        ctx.stroke();

        // Yuz ve Kep
        ctx.fillStyle = '#ECC09B';
        ctx.strokeStyle = '#5A3D28';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(0, 12, 46, 52, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Usta Kepi
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.moveTo(-46, -14);
        ctx.quadraticCurveTo(-42, -56, 0, -56);
        ctx.quadraticCurveTo(42, -56, 46, -14);
        ctx.quadraticCurveTo(0, -24, -46, -14);
        ctx.fill();
        ctx.stroke();

        // Gozler ve Babacan Biyik
        ctx.fillStyle = '#2A1D15';
        ctx.beginPath();
        ctx.arc(-17, 8, 4.5, 0, Math.PI * 2);
        ctx.arc(17, 8, 4.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#DEDAD2';
        ctx.beginPath();
        ctx.moveTo(-32, 30);
        ctx.quadraticCurveTo(-14, 18, 0, 26);
        ctx.quadraticCurveTo(14, 18, 32, 30);
        ctx.quadraticCurveTo(16, 40, 0, 34);
        ctx.quadraticCurveTo(-16, 40, -32, 30);
        ctx.fill();
        ctx.stroke();

        // Duyguya gore tebessum
        ctx.strokeStyle = '#6E3826';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        if (this.ustaDuygu === 'uzgun') {
            ctx.moveTo(-12, 44);
            ctx.quadraticCurveTo(0, 38, 12, 44);
        } else {
            ctx.moveTo(-15, 40);
            ctx.quadraticCurveTo(0, this.ustaDuygu === 'mutlu' ? 54 : 48, 15, 40);
        }
        ctx.stroke();

        ctx.restore();
    }

    bakirTepsiCiz(ctx, cx, cy) {
        ctx.save();
        ctx.fillStyle = 'rgba(0,0,0,0.34)';
        ctx.beginPath();
        ctx.ellipse(cx, cy + 12, 235, 68, 0, 0, Math.PI * 2);
        ctx.fill();

        const bakir = ctx.createLinearGradient(cx - 230, cy - 65, cx + 230, cy + 65);
        bakir.addColorStop(0, '#DA8B55');
        bakir.addColorStop(0.5, '#F4BE8A');
        bakir.addColorStop(1, '#964E22');
        ctx.fillStyle = bakir;
        ctx.strokeStyle = '#4A2610';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 228, 64, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        const doluluk = (this.mevcutTur - 1 + (this.dizi.length ? this.oyuncuIndeks / this.dizi.length : 0)) / this.toplamTur;
        ctx.fillStyle = doluluk > 0.05 ? '#E3A83B' : '#784222';
        ctx.beginPath();
        ctx.ellipse(cx, cy + 2, 200, 50, 0, 0, Math.PI * 2);
        ctx.fill();

        if (doluluk > 0.05) {
            ctx.strokeStyle = 'rgba(116, 62, 14, 0.55)';
            ctx.lineWidth = 1.6;
            for (let x = -160; x <= 160; x += 40) {
                ctx.beginPath();
                ctx.moveTo(cx + x - 26, cy - 38);
                ctx.lineTo(cx + x + 26, cy + 40);
                ctx.moveTo(cx + x + 26, cy - 38);
                ctx.lineTo(cx + x - 26, cy + 40);
                ctx.stroke();
            }
            ctx.fillStyle = '#4E8234';
            const dilimSayisi = Math.round(doluluk * 9);
            for (let i = -4; i < -4 + dilimSayisi; i++) {
                ctx.beginPath();
                ctx.arc(cx + i * 38, cy + 2, 6.5, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        ctx.restore();
    }

    kaseCiz(ctx, k, parlak) {
        ctx.save();
        ctx.translate(k.x, k.y);
        if (parlak) {
            ctx.scale(1.12, 1.12);
            const hale = ctx.createRadialGradient(0, -10, 12, 0, -10, 108);
            hale.addColorStop(0, 'rgba(255, 238, 168, 0.96)');
            hale.addColorStop(1, 'rgba(255, 238, 168, 0)');
            ctx.fillStyle = hale;
            ctx.beginPath();
            ctx.arc(0, -10, 108, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.fillStyle = 'rgba(0,0,0,0.32)';
        ctx.beginPath();
        ctx.ellipse(0, 26, k.r * 0.9, 18, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FAF6EE';
        ctx.strokeStyle = k.cerceve;
        ctx.lineWidth = parlak ? 5 : 3.2;
        ctx.beginPath();
        ctx.ellipse(0, 8, k.r, 46, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = k.renk;
        ctx.beginPath();
        ctx.ellipse(0, 1, k.r - 11, 33, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = k.detay;
        ctx.beginPath();
        ctx.ellipse(-12, -4, 24, 11, -0.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FFFDF9';
        ctx.font = '600 15px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`[${k.indeks + 1}] ${k.ad}`, 0, 76);

        ctx.restore();
    }

    yuvarlakKutu(ctx, x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r);
        ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();
    }
}

window.BaklavaOyunu = BaklavaOyunu;
