/**
 * Erzurum — 2D Palandöken Slalom Mini Oyunu (HTML5 Canvas)
 * - Kuş bakışı (top-down) beyaz kar pisti, hafif yağan kar parçacıkları ve çift kayak izi
 * - Sağ / Sol ok tuşları veya A / D ile yönlendirme, zamanla artan iniş hızı
 * - Kırmızı / Mavi slalom kapıları (puan + kombo çarpanı)
 * - Çam ağaçları ve kayalar (çarpınca can azalır, ekran sarsılır ve dokunulmazlık verir)
 * - Sıcak Çay & Salep güçlendiricileri (5 sn koruyucu kalkan ve ekstra puan bonusu)
 */
class SlalomOyunu extends TemelMiniOyun {
    constructor(canvas, bittiCallback) {
        super(canvas, 'erzurum', bittiCallback);

        this.hedefSure = 60;
        this.pistSol = 155;
        this.pistSag = 1125;

        this.baslangicHizi = 285;
        this.maksHiz = 465;
        this.hiz = this.baslangicHizi;
        this.gidilenMesafe = 0;

        this.kayakci = {
            x: this.genislik / 2,
            y: 195,
            vx: 0,
            maksVx: 430,
            r: 17,
            aci: 0,
            atkiFazi: 0
        };

        this.tuslar = { sol: false, sag: false };
        this.kombo = 0;
        this.enYuksekKombo = 0;
        this.gecilenKapi = 0;
        this.hataSayisi = 0;

        this.dokunulmazlikSuresi = 0;
        this.kalkanSuresi = 0;
        this.kalkanTipi = null;

        this.kayakIzleri = [];
        this.izZamanlayici = 0;

        this.kapilar = [];
        this.sonrakiKapiSuresi = 0.85;
        this.sonKapiX = this.genislik / 2;
        this.sonrakiKapiRenk = 'kirmizi';

        this.engeller = [];
        this.sonrakiEngelSuresi = 0.55;

        this.icecekler = [];
        this.sonrakiIcecekSuresi = 5.5;

        this.karSpreyi = [];
        this.bitisCizgisiY = null;

        // Zemin kar dokusu (pist uzerindeki hafif tumsek ve pariltilar)
        this.karDokulari = Array.from({ length: 46 }, () => ({
            x: 30 + Math.random() * (this.genislik - 60),
            y: Math.random() * this.yukseklik,
            gen: 22 + Math.random() * 54,
            kalinlik: 3 + Math.random() * 5,
            alfa: 0.14 + Math.random() * 0.22
        }));

        // Pist kenari sus camlari (pist disindaki orman siniri)
        this.kenarCamlari = [];
        for (let y = -60; y < this.yukseklik + 120; y += 68) {
            this.kenarCamlari.push({ x: 46 + (Math.abs(y) % 3) * 22, y, olcek: 0.88 + (Math.abs(y) % 4) * 0.08 });
            this.kenarCamlari.push({ x: this.genislik - 46 - (Math.abs(y + 30) % 3) * 22, y: y + 34, olcek: 0.88 + (Math.abs(y) % 4) * 0.08 });
        }

        // Hafif yagan kar taneleri
        this.karTaneleri = Array.from({ length: 95 }, () => ({
            x: Math.random() * this.genislik,
            y: Math.random() * this.yukseklik,
            r: 1.4 + Math.random() * 3.0,
            vy: 42 + Math.random() * 78,
            vx: -18 + Math.random() * 36,
            faz: Math.random() * Math.PI * 2,
            alfa: 0.38 + Math.random() * 0.52
        }));

        this.kontrolleriBagla();
    }

    kontrolleriBagla() {
        this.olayEkle(window, 'keydown', (e) => {
            if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
                this.tuslar.sol = true;
                if (e.code === 'ArrowLeft') e.preventDefault();
            } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
                this.tuslar.sag = true;
                if (e.code === 'ArrowRight') e.preventDefault();
            }
        });

        this.olayEkle(window, 'keyup', (e) => {
            if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
                this.tuslar.sol = false;
            } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
                this.tuslar.sag = false;
            }
        });

        this.olayEkle(window, 'blur', () => {
            this.tuslar.sol = false;
            this.tuslar.sag = false;
        });
    }

    komboCarpaniGetir() {
        if (this.kombo <= 1) return 1;
        return Math.min(5, this.kombo);
    }

    ilerlemeMetni() {
        const kalan = Math.max(0, Math.ceil(this.hedefSure - this.gecenSure));
        const carpan = this.komboCarpaniGetir();
        const kalkanMetni = this.kalkanSuresi > 0 ? ` · 🛡️ ${this.kalkanSuresi.toFixed(1)}sn` : '';
        return `${kalan} sn · Kombo x${carpan}${kalkanMetni}`;
    }

    guncelle(dt) {
        const ilerlemeOrani = Math.min(1, this.gecenSure / this.hedefSure);
        this.hiz = this.baslangicHizi + ilerlemeOrani * (this.maksHiz - this.baslangicHizi);
        this.gidilenMesafe += (this.hiz * dt) * 0.11;

        if (this.dokunulmazlikSuresi > 0) {
            this.dokunulmazlikSuresi = Math.max(0, this.dokunulmazlikSuresi - dt);
        }
        if (this.kalkanSuresi > 0) {
            this.kalkanSuresi = Math.max(0, this.kalkanSuresi - dt);
            if (this.kalkanSuresi <= 0) this.kalkanTipi = null;
        }

        // Kayakci yatay hareket ve yumusak slalom ivmesi
        const yon = (this.tuslar.sag ? 1 : 0) - (this.tuslar.sol ? 1 : 0);
        const ivme = 1850;
        if (yon !== 0) {
            this.kayakci.vx += yon * ivme * dt;
        } else {
            this.kayakci.vx *= Math.pow(0.0018, dt);
            if (Math.abs(this.kayakci.vx) < 4) this.kayakci.vx = 0;
        }
        this.kayakci.vx = Math.max(-this.kayakci.maksVx, Math.min(this.kayakci.maksVx, this.kayakci.vx));
        this.kayakci.x += this.kayakci.vx * dt;

        // Pist sinirlari icinde tut
        const minX = this.pistSol + 26;
        const maksX = this.pistSag - 26;
        if (this.kayakci.x < minX) {
            this.kayakci.x = minX;
            this.kayakci.vx = Math.max(0, this.kayakci.vx * -0.25);
        } else if (this.kayakci.x > maksX) {
            this.kayakci.x = maksX;
            this.kayakci.vx = Math.min(0, this.kayakci.vx * -0.25);
        }

        const hedefAci = -(this.kayakci.vx / this.kayakci.maksVx) * 0.52;
        this.kayakci.aci += (hedefAci - this.kayakci.aci) * Math.min(1, dt * 12);
        this.kayakci.atkiFazi += dt * (8 + (this.hiz - this.baslangicHizi) * 0.03);

        // Keskin donuslerde kar spreyi
        if (Math.abs(this.kayakci.vx) > 155 && Math.random() < dt * 28) {
            const spreyYon = this.kayakci.vx > 0 ? -1 : 1;
            this.karSpreyi.push({
                x: this.kayakci.x + spreyYon * 10 + (Math.random() - 0.5) * 6,
                y: this.kayakci.y + 10 + Math.random() * 8,
                vx: spreyYon * (35 + Math.random() * 65),
                vy: -this.hiz * 0.45 - Math.random() * 35,
                r: 2 + Math.random() * 3.2,
                omur: 0.45 + Math.random() * 0.25,
                maksOmur: 0.7,
                renk: '#FFFFFF'
            });
        }

        // Kayakcinin arkasinda kalan cift kayak izi
        this.izZamanlayici -= dt;
        if (this.izZamanlayici <= 0) {
            this.izZamanlayici = 0.022;
            const kayakAralik = 7.5;
            const cosA = Math.cos(this.kayakci.aci);
            const sinA = Math.sin(this.kayakci.aci);
            this.kayakIzleri.push({
                solX: this.kayakci.x - cosA * kayakAralik - sinA * 10,
                solY: this.kayakci.y - cosA * 10 + sinA * kayakAralik,
                sagX: this.kayakci.x + cosA * kayakAralik - sinA * 10,
                sagY: this.kayakci.y - cosA * 10 - sinA * kayakAralik,
                alfa: 0.68
            });
        }

        for (let i = 0; i < this.kayakIzleri.length; i++) {
            const iz = this.kayakIzleri[i];
            iz.solY -= this.hiz * dt;
            iz.sagY -= this.hiz * dt;
            iz.alfa -= dt * 0.42;
        }
        this.kayakIzleri = this.kayakIzleri.filter(iz => iz.alfa > 0.02 && iz.solY > -40);

        // Zemin kar dokusu ve pist kenari agaclari akisi
        this.karDokulari.forEach(d => {
            d.y -= this.hiz * dt;
            if (d.y < -30) {
                d.y = this.yukseklik + 25;
                d.x = 30 + Math.random() * (this.genislik - 60);
            }
        });

        this.kenarCamlari.forEach(c => {
            c.y -= this.hiz * dt;
            if (c.y < -70) {
                c.y += this.yukseklik + 190;
            }
        });

        // Bitis cizgisi son saniyelerde gorunur, son anda yeni engel uretilmez
        const kalanSure = this.hedefSure - this.gecenSure;
        if (kalanSure <= (this.yukseklik - this.kayakci.y) / this.hiz && this.bitisCizgisiY === null) {
            this.bitisCizgisiY = this.yukseklik + 10;
        }
        if (this.bitisCizgisiY !== null) {
            this.bitisCizgisiY -= this.hiz * dt;
        }

        // Yeni Slalom Bayrak Kapilari Uretimi
        if (kalanSure > 2.2) {
            this.sonrakiKapiSuresi -= dt;
            if (this.sonrakiKapiSuresi <= 0) {
                this.slalomKapisiUret();
                this.sonrakiKapiSuresi = Math.max(1.05, 1.55 - ilerlemeOrani * 0.38);
            }

            // Yeni Cam Agaci ve Kaya Engelleri Uretimi
            this.sonrakiEngelSuresi -= dt;
            if (this.sonrakiEngelSuresi <= 0) {
                this.engelUret();
                this.sonrakiEngelSuresi = Math.max(0.36, 0.66 - ilerlemeOrani * 0.24);
            }

            // Sicak Cay / Salep Guclendiricisi Uretimi
            this.sonrakiIcecekSuresi -= dt;
            if (this.sonrakiIcecekSuresi <= 0) {
                this.sicakIcecekUret();
                this.sonrakiIcecekSuresi = 7.2 + Math.random() * 3.2;
            }
        }

        // Slalom Kapilarini Guncelle ve Gecis Kontrolu Yap
        this.kapilar.forEach(kapi => {
            kapi.y -= this.hiz * dt;
            kapi.dalga += dt * 7;

            if (!kapi.kontrolEdildi && kapi.y <= this.kayakci.y) {
                kapi.kontrolEdildi = true;
                const yariAralik = kapi.genislik / 2 + 8;
                if (Math.abs(this.kayakci.x - kapi.x) <= yariAralik) {
                    this.kombo++;
                    this.enYuksekKombo = Math.max(this.enYuksekKombo, this.kombo);
                    this.gecilenKapi++;
                    const carpan = this.komboCarpaniGetir();
                    const kazanilanPuan = 50 * carpan;
                    this.puan += kazanilanPuan;
                    kapi.durum = 'basarili';

                    if (window.ses) ses.kaseNotasi(Math.min(4, carpan - 1));
                    const etiket = carpan > 1
                        ? `+${kazanilanPuan} · x${carpan} KOMBO!`
                        : `+${kazanilanPuan} Slalom!`;
                    this.ucanYaziEkle(
                        etiket,
                        this.kayakci.x,
                        this.kayakci.y - 26,
                        carpan >= 3 ? '#FFE066' : '#8CE99A'
                    );
                } else {
                    kapi.durum = 'kacti';
                    if (this.kombo > 1) {
                        this.ucanYaziEkle('Kapı Kaçtı · Kombo Sıfırlandı', this.kayakci.x, this.kayakci.y - 24, '#FFC078');
                    }
                    this.kombo = 0;
                }
            }
        });
        this.kapilar = this.kapilar.filter(k => k.y > -80);

        // Engelleri (Cam Agaci & Kaya) Guncelle ve Carpisma Kontrolu
        for (let i = 0; i < this.engeller.length; i++) {
            const e = this.engeller[i];
            e.y -= this.hiz * dt;
            if (e.carpildi) continue;

            const dx = this.kayakci.x - e.x;
            const dy = this.kayakci.y - e.y;
            const toplamR = this.kayakci.r + e.r;
            if (dx * dx + dy * dy <= toplamR * toplamR) {
                if (this.kalkanSuresi > 0) {
                    e.carpildi = true;
                    this.puan += 30;
                    this.karPatlamasiEkle(e.x, e.y, '#FFE082', 14);
                    if (window.ses) ses.tiklama();
                    this.ucanYaziEkle('🛡️ Kalkan Korudu! +30', this.kayakci.x, this.kayakci.y - 30, '#FFE082');
                } else if (this.dokunulmazlikSuresi <= 0) {
                    e.carpildi = true;
                    this.can--;
                    this.hataSayisi++;
                    this.kombo = 0;
                    this.dokunulmazlikSuresi = 1.85;
                    this.sarsintiTetikle(12, 0.36);
                    this.karPatlamasiEkle(this.kayakci.x, this.kayakci.y, '#FFFFFF', 20);
                    if (window.ses) ses.hasar();
                    this.ucanYaziEkle('Çarpışma! -1 ♥', this.kayakci.x, this.kayakci.y - 30, '#FF8787');

                    if (this.can <= 0) {
                        this.bitir(false, {
                            dogruTur: this.gecilenKapi,
                            hataSayisi: this.hataSayisi
                        });
                        return;
                    }
                }
            }
        }
        this.engeller = this.engeller.filter(e => !e.carpildi && e.y > -90);

        // Sicak Cay ve Salep Guclendiricileri Guncelle
        this.icecekler.forEach(ic => {
            ic.y -= this.hiz * dt;
            ic.faz += dt * 4.5;
            if (ic.alindi) return;

            const dx = this.kayakci.x - ic.x;
            const dy = this.kayakci.y - ic.y;
            if (dx * dx + dy * dy <= Math.pow(this.kayakci.r + ic.r + 6, 2)) {
                ic.alindi = true;
                this.kalkanSuresi = 5.0;
                this.kalkanTipi = ic.tip;
                this.karPatlamasiEkle(ic.x, ic.y, '#FFD97D', 16);
                if (window.ses) ses.altin();

                if (ic.tip === 'cay') {
                    const bonus = 80 * this.komboCarpaniGetir();
                    this.puan += bonus;
                    this.toplananAltin += 3;
                    this.ucanYaziEkle(`☕ Erzurum Çayı! 5sn Kalkan +${bonus}`, this.kayakci.x, this.kayakci.y - 32, '#FFD97D');
                } else {
                    const bonus = 150 * this.komboCarpaniGetir();
                    this.puan += bonus;
                    this.toplananAltin += 5;
                    this.ucanYaziEkle(`🥛 Sıcak Salep! +${bonus} Bonus & Kalkan`, this.kayakci.x, this.kayakci.y - 32, '#FFF3BF');
                }
            }
        });
        this.icecekler = this.icecekler.filter(ic => !ic.alindi && ic.y > -70);

        // Kar spreyi ve patlama parcaciklari
        this.karSpreyi.forEach(p => {
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.omur -= dt;
        });
        this.karSpreyi = this.karSpreyi.filter(p => p.omur > 0);

        // Yagan kar parcaciklari (kus bakisi atmosfer)
        this.karTaneleri.forEach(k => {
            k.faz += dt * 1.8;
            k.x += (k.vx + Math.sin(k.faz) * 16) * dt;
            k.y += k.vy * dt;
            if (k.y > this.yukseklik + 10) {
                k.y = -10;
                k.x = Math.random() * this.genislik;
            }
            if (k.x < -10) k.x = this.genislik + 10;
            if (k.x > this.genislik + 10) k.x = -10;
        });

        // Kayma mesafesi puani (hayatta kaldikca kucuk surekli akis puani)
        this.puan += dt * 6 * this.komboCarpaniGetir();

        // 60 Saniye Hedef Sure Tamamlandiginda Basariyla Bitir
        if (this.gecenSure >= this.hedefSure) {
            const canBonusu = this.can * 75;
            this.puan += canBonusu;
            if (window.ses) ses.zafer();
            this.bitir(true, {
                dogruTur: this.gecilenKapi,
                hataSayisi: this.hataSayisi
            });
        }
    }

    slalomKapisiUret() {
        const genislik = 164;
        const kenarPayi = 135;
        const minMerkez = this.pistSol + kenarPayi;
        const maksMerkez = this.pistSag - kenarPayi;

        // Bir onceki kapidan ulasilabilir yatay mesafede ama slalom kivrimi yaptiracak sekilde sec
        const yon = this.sonKapiX > this.genislik / 2 ? -1 : 1;
        const sapma = (95 + Math.random() * 195) * (Math.random() < 0.78 ? yon : -yon);
        const hamX = this.sonKapiX + sapma;
        const merkezX = Math.max(minMerkez, Math.min(maksMerkez, hamX));

        this.sonKapiX = merkezX;
        const renk = this.sonrakiKapiRenk;
        this.sonrakiKapiRenk = renk === 'kirmizi' ? 'mavi' : 'kirmizi';

        this.kapilar.push({
            x: merkezX,
            y: this.yukseklik + 55,
            genislik,
            renk,
            dalga: Math.random() * Math.PI * 2,
            kontrolEdildi: false,
            durum: 'bekliyor'
        });
    }

    engelUret() {
        const y = this.yukseklik + 65;
        let adayX = null;

        for (let deneme = 0; deneme < 8; deneme++) {
            const x = this.pistSol + 42 + Math.random() * (this.pistSag - this.pistSol - 84);
            // Slalom kapisinin tam gecis koridorunu kapatmasini onle
            const kapiCakismasi = this.kapilar.some(k =>
                Math.abs(k.y - y) < 125 && Math.abs(k.x - x) < k.genislik * 0.68
            );
            const engelCakismasi = this.engeller.some(e =>
                Math.hypot(e.x - x, e.y - y) < 88
            );
            if (!kapiCakismasi && !engelCakismasi) {
                adayX = x;
                break;
            }
        }
        if (adayX === null) return;

        const camMi = Math.random() < 0.62;
        this.engeller.push({
            x: adayX,
            y,
            tip: camMi ? 'cam' : 'kaya',
            r: camMi ? 22 : 20,
            olcek: 0.9 + Math.random() * 0.26,
            varyant: Math.floor(Math.random() * 3),
            carpildi: false
        });
    }

    sicakIcecekUret() {
        const y = this.yukseklik + 55;
        let adayX = this.genislik / 2;

        for (let deneme = 0; deneme < 8; deneme++) {
            const x = this.pistSol + 85 + Math.random() * (this.pistSag - this.pistSol - 170);
            const engelYakin = this.engeller.some(e => Math.hypot(e.x - x, e.y - y) < 76);
            if (!engelYakin) {
                adayX = x;
                break;
            }
        }

        this.icecekler.push({
            x: adayX,
            y,
            r: 20,
            tip: Math.random() < 0.52 ? 'cay' : 'salep',
            faz: Math.random() * Math.PI * 2,
            alindi: false
        });
    }

    karPatlamasiEkle(x, y, renk, adet = 14) {
        for (let i = 0; i < adet; i++) {
            const aci = (Math.PI * 2 * i) / adet + Math.random() * 0.3;
            const hiz = 65 + Math.random() * 145;
            this.karSpreyi.push({
                x,
                y,
                vx: Math.cos(aci) * hiz,
                vy: Math.sin(aci) * hiz - 40,
                r: 2.4 + Math.random() * 3.6,
                omur: 0.45 + Math.random() * 0.3,
                maksOmur: 0.75,
                renk
            });
        }
    }

    ciz(ctx) {
        // 1. Kus bakisi Palandoken kar pisti zemini
        const zeminGrad = ctx.createLinearGradient(0, 0, this.genislik, this.yukseklik);
        zeminGrad.addColorStop(0, '#EBF3FA');
        zeminGrad.addColorStop(0.5, '#F8FBFE');
        zeminGrad.addColorStop(1, '#DCEAF6');
        ctx.fillStyle = zeminGrad;
        ctx.fillRect(0, 0, this.genislik, this.yukseklik);

        // Pist disi derin toz kar kenarlari
        ctx.fillStyle = '#D0E1F0';
        ctx.fillRect(0, 0, this.pistSol, this.yukseklik);
        ctx.fillRect(this.pistSag, 0, this.genislik - this.pistSag, this.yukseklik);

        // Pist kenari yumusak golge gecisi ve kirmizi/mavi pist sinir seridi
        const solGolge = ctx.createLinearGradient(this.pistSol - 16, 0, this.pistSol + 26, 0);
        solGolge.addColorStop(0, 'rgba(122, 154, 184, 0.38)');
        solGolge.addColorStop(1, 'rgba(122, 154, 184, 0)');
        ctx.fillStyle = solGolge;
        ctx.fillRect(this.pistSol - 16, 0, 42, this.yukseklik);

        const sagGolge = ctx.createLinearGradient(this.pistSag - 26, 0, this.pistSag + 16, 0);
        sagGolge.addColorStop(0, 'rgba(122, 154, 184, 0)');
        sagGolge.addColorStop(1, 'rgba(122, 154, 184, 0.38)');
        ctx.fillStyle = sagGolge;
        ctx.fillRect(this.pistSag - 26, 0, 42, this.yukseklik);

        // Akip giden kar yuzeyi dokulari
        this.karDokulari.forEach(d => {
            ctx.fillStyle = `rgba(165, 194, 220, ${d.alfa})`;
            ctx.beginPath();
            ctx.ellipse(d.x, d.y, d.gen * 0.5, d.kalinlik, -0.08, 0, Math.PI * 2);
            ctx.fill();
        });

        // Pist sinir cizgileri
        ctx.save();
        ctx.strokeStyle = 'rgba(205, 68, 62, 0.42)';
        ctx.lineWidth = 3;
        ctx.setLineDash([18, 16]);
        ctx.lineDashOffset = (this.gecenSure * this.hiz) % 34;
        ctx.beginPath();
        ctx.moveTo(this.pistSol, 0);
        ctx.lineTo(this.pistSol, this.yukseklik);
        ctx.moveTo(this.pistSag, 0);
        ctx.lineTo(this.pistSag, this.yukseklik);
        ctx.stroke();
        ctx.restore();

        // 2. Bitis cizgisi (60. saniyeye yaklasirken)
        if (this.bitisCizgisiY !== null) {
            this.bitisCizgisiCiz(ctx, this.bitisCizgisiY);
        }

        // 3. Kayakcinin arkasinda biraktigi cift kayak izi
        this.ciftKayakIziCiz(ctx);

        // 4. Slalom bayrak kapilari
        this.kapilar.forEach(kapi => this.slalomKapisiCiz(ctx, kapi));

        // 5. Sicak Cay / Salep guclendiricileri
        this.icecekler.forEach(ic => this.sicakIcecekCiz(ctx, ic));

        // 6. Kayakci ve Engelleri Y eksenine gore sirali ciz (derinlik hissi)
        const cizimListesi = [
            ...this.engeller.map(e => ({ y: e.y, tip: 'engel', veri: e })),
            { y: this.kayakci.y, tip: 'kayakci', veri: this.kayakci }
        ].sort((a, b) => a.y - b.y);

        cizimListesi.forEach(oge => {
            if (oge.tip === 'kayakci') {
                this.kayakciCiz(ctx);
            } else if (oge.veri.tip === 'cam') {
                this.camAgaciCiz(ctx, oge.veri.x, oge.veri.y, oge.veri.olcek);
            } else {
                this.kayaCiz(ctx, oge.veri.x, oge.veri.y, oge.veri.olcek, oge.veri.varyant);
            }
        });

        // Pist disi kenar cam ormani
        this.kenarCamlari.forEach(c => this.camAgaciCiz(ctx, c.x, c.y, c.olcek));

        // 7. Kar spreyi parcaciklari
        this.karSpreyi.forEach(p => {
            ctx.save();
            ctx.globalAlpha = Math.max(0, p.omur / p.maksOmur);
            ctx.fillStyle = p.renk;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        });

        // 8. Hafif yagan kar taneleri ve soguk kis atmosferi isigi
        this.karTaneleri.forEach(k => {
            ctx.fillStyle = `rgba(255, 255, 255, ${k.alfa})`;
            ctx.beginPath();
            ctx.arc(k.x, k.y, k.r, 0, Math.PI * 2);
            ctx.fill();
        });

        // Soguk mavi buz vinyeti (kalkan varken altin sicaklik tonu eklenir)
        if (this.kalkanSuresi > 0) {
            const sicakKenar = ctx.createRadialGradient(
                this.genislik / 2, this.yukseklik / 2, this.yukseklik * 0.36,
                this.genislik / 2, this.yukseklik / 2, this.genislik * 0.62
            );
            sicakKenar.addColorStop(0, 'rgba(255, 215, 110, 0)');
            sicakKenar.addColorStop(1, 'rgba(255, 196, 78, 0.16)');
            ctx.fillStyle = sicakKenar;
            ctx.fillRect(0, 0, this.genislik, this.yukseklik);
        }

        // 9. Oyun ici sag ust Slalom Bilgi Paneli (Mesafe / Sure / Kombo / Kalkan)
        this.slalomPaneliCiz(ctx);
    }

    ciftKayakIziCiz(ctx) {
        if (this.kayakIzleri.length < 2) return;
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        for (let i = 1; i < this.kayakIzleri.length; i++) {
            const a = this.kayakIzleri[i - 1];
            const b = this.kayakIzleri[i];
            if (Math.hypot(b.solX - a.solX, b.solY - a.solY) > 65) continue;

            ctx.strokeStyle = `rgba(146, 177, 206, ${Math.max(0, b.alfa * 0.72)})`;
            ctx.lineWidth = 3.2;

            ctx.beginPath();
            ctx.moveTo(a.solX, a.solY);
            ctx.lineTo(b.solX, b.solY);
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(a.sagX, a.sagY);
            ctx.lineTo(b.sagX, b.sagY);
            ctx.stroke();
        }
        ctx.restore();
    }

    kayakciCiz(ctx) {
        // Dokunulmazlik suresinde yumusak yanip sonme
        if (this.dokunulmazlikSuresi > 0 && Math.floor(this.dokunulmazlikSuresi * 11) % 2 === 0) {
            ctx.save();
            ctx.globalAlpha = 0.42;
            this.kayakciGovdeCiz(ctx);
            ctx.restore();
            return;
        }
        this.kayakciGovdeCiz(ctx);
    }

    kayakciGovdeCiz(ctx) {
        const k = this.kayakci;
        ctx.save();
        ctx.translate(k.x, k.y);

        // Sicak Cay / Salep aktifse koruyucu altin kalkan halesi
        if (this.kalkanSuresi > 0) {
            const nabiz = 1 + Math.sin(this.gecenSure * 8) * 0.06;
            const kalkanGrad = ctx.createRadialGradient(0, 0, 12, 0, 0, 38 * nabiz);
            kalkanGrad.addColorStop(0, 'rgba(255, 232, 148, 0.08)');
            kalkanGrad.addColorStop(0.7, 'rgba(255, 200, 82, 0.34)');
            kalkanGrad.addColorStop(1, 'rgba(255, 180, 45, 0)');
            ctx.fillStyle = kalkanGrad;
            ctx.beginPath();
            ctx.arc(0, 0, 38 * nabiz, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = this.kalkanSuresi < 1.2 && Math.floor(this.kalkanSuresi * 8) % 2 === 0
                ? 'rgba(255, 224, 130, 0.38)'
                : 'rgba(245, 182, 56, 0.88)';
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.arc(0, 0, 30 * nabiz, 0, Math.PI * 2);
            ctx.stroke();
        }

        ctx.rotate(k.aci);

        // Kar uzerindeki yumusak golge
        ctx.fillStyle = 'rgba(72, 102, 132, 0.24)';
        ctx.beginPath();
        ctx.ellipse(4, 6, 17, 24, 0, 0, Math.PI * 2);
        ctx.fill();

        // Cift ahsap/yaris kayagi (asagi yone dogru uzanan iki paralel kayak)
        [-7.5, 7.5].forEach(kx => {
            ctx.fillStyle = '#8B231C';
            ctx.strokeStyle = '#E6C27A';
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.moveTo(kx - 2.6, -21);
            ctx.lineTo(kx + 2.6, -21);
            ctx.lineTo(kx + 2.8, 17);
            ctx.quadraticCurveTo(kx, 26, kx - 2.8, 17);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
        });

        // Kayak batonlari (geriye dogru uzanan)
        ctx.strokeStyle = '#2C3A47';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-13, 1);
        ctx.lineTo(-19, -22);
        ctx.moveTo(13, 1);
        ctx.lineTo(19, -22);
        ctx.stroke();

        ctx.strokeStyle = '#526577';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(-18.2, -19, 3.2, 0, Math.PI * 2);
        ctx.arc(18.2, -19, 3.2, 0, Math.PI * 2);
        ctx.stroke();

        // Ruzgarda dalgalanan yün atki (arkaya/yukariya dogru ucusur)
        const dalga1 = Math.sin(k.atkiFazi) * 5;
        const dalga2 = Math.cos(k.atkiFazi * 1.2) * 7;
        ctx.strokeStyle = '#D94336';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(2, -6);
        ctx.quadraticCurveTo(6 + dalga1, -18, 3 + dalga2, -29);
        ctx.stroke();

        // Kayakci govdesi (1968 Anadolu kis montu — lacivert & bordo omuzlu)
        ctx.fillStyle = '#1D3E68';
        ctx.beginPath();
        ctx.ellipse(0, 0, 13, 10, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#F3ECE0';
        ctx.fillRect(-11, -3, 22, 4);

        // Kollar / Eldivenler
        ctx.fillStyle = '#8F271E';
        ctx.beginPath();
        ctx.arc(-13, 1, 3.8, 0, Math.PI * 2);
        ctx.arc(13, 1, 3.8, 0, Math.PI * 2);
        ctx.fill();

        // Kask / Bere ve kayak gozlugu (asagiya bakan on kisim)
        ctx.fillStyle = '#A62B22';
        ctx.beginPath();
        ctx.arc(0, 2, 8.2, 0, Math.PI * 2);
        ctx.fill();

        // Bere ponponu
        ctx.fillStyle = '#FAF5EB';
        ctx.beginPath();
        ctx.arc(0, -4.5, 3.1, 0, Math.PI * 2);
        ctx.fill();

        // Kayak gozlugu (alt taraf / ileri bakan yuz)
        ctx.fillStyle = '#F5B041';
        ctx.strokeStyle = '#1E272E';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(-6.2, 5.2, 12.4, 4.4, 2);
        ctx.fill();
        ctx.stroke();

        ctx.restore();
    }

    slalomKapisiCiz(ctx, kapi) {
        const solX = kapi.x - kapi.genislik / 2;
        const sagX = kapi.x + kapi.genislik / 2;
        const y = kapi.y;

        const anaRenk = kapi.renk === 'kirmizi' ? '#D63230' : '#1D64B8';
        const acikRenk = kapi.renk === 'kirmizi' ? '#FF6B6B' : '#54A0FF';

        ctx.save();

        // Iki bayrak arasindaki gecis hatti rehber cizgisi
        if (kapi.durum === 'basarili') {
            ctx.strokeStyle = 'rgba(64, 192, 87, 0.65)';
        } else if (kapi.durum === 'kacti') {
            ctx.strokeStyle = 'rgba(224, 102, 102, 0.35)';
        } else {
            ctx.strokeStyle = kapi.renk === 'kirmizi'
                ? 'rgba(214, 50, 48, 0.28)'
                : 'rgba(29, 100, 184, 0.28)';
        }
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 8]);
        ctx.beginPath();
        ctx.moveTo(solX + 6, y);
        ctx.lineTo(sagX - 6, y);
        ctx.stroke();
        ctx.setLineDash([]);

        // Sol ve Sag slalom bayrak direkleri
        [
            { x: solX, icYon: 1 },
            { x: sagX, icYon: -1 }
        ].forEach(direk => {
            // Kar taban halkasi ve golge
            ctx.fillStyle = 'rgba(80, 108, 136, 0.28)';
            ctx.beginPath();
            ctx.ellipse(direk.x + 5, y + 3, 9, 4, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = anaRenk;
            ctx.beginPath();
            ctx.ellipse(direk.x, y, 5.5, 3.2, 0, 0, Math.PI * 2);
            ctx.fill();

            // Esnek slalom diregi
            ctx.strokeStyle = anaRenk;
            ctx.lineWidth = 3.6;
            ctx.beginPath();
            ctx.moveTo(direk.x, y);
            ctx.lineTo(direk.x, y - 36);
            ctx.stroke();

            // Ruzgarda dalgalanan slalom bayragi
            const dalgaY = Math.sin(kapi.dalga + direk.icYon) * 2.6;
            ctx.fillStyle = anaRenk;
            ctx.beginPath();
            ctx.moveTo(direk.x, y - 35);
            ctx.quadraticCurveTo(
                direk.x + direk.icYon * 13,
                y - 31 + dalgaY,
                direk.x + direk.icYon * 25,
                y - 26 + dalgaY
            );
            ctx.lineTo(direk.x + direk.icYon * 23, y - 16 + dalgaY);
            ctx.quadraticCurveTo(
                direk.x + direk.icYon * 11,
                y - 19 + dalgaY,
                direk.x,
                y - 19
            );
            ctx.closePath();
            ctx.fill();

            // Bayrak uzeri beyaz serit
            ctx.strokeStyle = acikRenk;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(direk.x + direk.icYon * 3, y - 27);
            ctx.lineTo(direk.x + direk.icYon * 20, y - 23 + dalgaY);
            ctx.stroke();
        });

        ctx.restore();
    }

    camAgaciCiz(ctx, x, y, olcek = 1) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(olcek, olcek);

        // Kar uzerindeki agac golgesi
        ctx.fillStyle = 'rgba(65, 95, 125, 0.25)';
        ctx.beginPath();
        ctx.ellipse(6, 8, 24, 11, 0, 0, Math.PI * 2);
        ctx.fill();

        // Govde
        ctx.fillStyle = '#4B2E1E';
        ctx.fillRect(-4.5, 0, 9, 11);

        // 3 katmanli karli cam dallari (kus bakisi perspektif)
        const katmanlar = [
            { yUst: -18, gen: 26, yAlt: 6, koyu: '#17382E', kar: '#EEF6FC' },
            { yUst: -31, gen: 21, yAlt: -6, koyu: '#1E463A', kar: '#F5FAFE' },
            { yUst: -43, gen: 14, yAlt: -19, koyu: '#245445', kar: '#FFFFFF' }
        ];

        katmanlar.forEach(k => {
            ctx.fillStyle = k.koyu;
            ctx.beginPath();
            ctx.moveTo(0, k.yUst);
            ctx.lineTo(-k.gen, k.yAlt);
            ctx.quadraticCurveTo(0, k.yAlt + 6, k.gen, k.yAlt);
            ctx.closePath();
            ctx.fill();

            // Dal ustu biriken beyaz kar ortusu
            ctx.fillStyle = k.kar;
            ctx.beginPath();
            ctx.moveTo(0, k.yUst);
            ctx.lineTo(-k.gen * 0.62, k.yUst + (k.yAlt - k.yUst) * 0.56);
            ctx.quadraticCurveTo(-k.gen * 0.15, k.yUst + (k.yAlt - k.yUst) * 0.42, 0, k.yUst + (k.yAlt - k.yUst) * 0.58);
            ctx.quadraticCurveTo(k.gen * 0.25, k.yUst + (k.yAlt - k.yUst) * 0.40, k.gen * 0.58, k.yUst + (k.yAlt - k.yUst) * 0.52);
            ctx.closePath();
            ctx.fill();
        });

        ctx.restore();
    }

    kayaCiz(ctx, x, y, olcek = 1, varyant = 0) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(olcek, olcek);

        // Golge
        ctx.fillStyle = 'rgba(65, 95, 125, 0.26)';
        ctx.beginPath();
        ctx.ellipse(5, 7, 23, 12, 0, 0, Math.PI * 2);
        ctx.fill();

        // Kaya govdesi (Palandoken bazalt/granit kayasi)
        ctx.fillStyle = varyant === 1 ? '#596775' : '#4E5B68';
        ctx.beginPath();
        ctx.moveTo(-21, 5);
        ctx.lineTo(-16, -12);
        ctx.lineTo(-3, -19);
        ctx.lineTo(14, -14);
        ctx.lineTo(22, 3);
        ctx.lineTo(12, 11);
        ctx.lineTo(-13, 11);
        ctx.closePath();
        ctx.fill();

        // Kaya golgeli sag yuzey
        ctx.fillStyle = '#3B4652';
        ctx.beginPath();
        ctx.moveTo(2, -17);
        ctx.lineTo(14, -14);
        ctx.lineTo(22, 3);
        ctx.lineTo(12, 11);
        ctx.lineTo(0, 5);
        ctx.closePath();
        ctx.fill();

        // Kaya ustundeki kar sapkasi
        ctx.fillStyle = '#F4F9FD';
        ctx.beginPath();
        ctx.moveTo(-15, -11);
        ctx.lineTo(-3, -19);
        ctx.lineTo(12, -14);
        ctx.quadraticCurveTo(3, -7, -5, -8);
        ctx.quadraticCurveTo(-11, -6, -15, -11);
        ctx.closePath();
        ctx.fill();

        ctx.restore();
    }

    sicakIcecekCiz(ctx, ic) {
        ctx.save();
        ctx.translate(ic.x, ic.y + Math.sin(ic.faz) * 3);

        // Parlayan sicak altin halka
        const isik = ctx.createRadialGradient(0, 0, 4, 0, 0, 28);
        isik.addColorStop(0, 'rgba(255, 224, 130, 0.72)');
        isik.addColorStop(1, 'rgba(255, 190, 64, 0)');
        ctx.fillStyle = isik;
        ctx.beginPath();
        ctx.arc(0, 0, 28, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(230, 162, 45, 0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 19, 0, Math.PI * 2);
        ctx.stroke();

        if (ic.tip === 'cay') {
            // Porselen cay tabagi
            ctx.fillStyle = '#FFFDF9';
            ctx.strokeStyle = '#C0392B';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.ellipse(0, 10, 13, 4.5, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Ince belli tavsan kani Erzurum cayi
            ctx.fillStyle = '#B8291E';
            ctx.strokeStyle = '#FFF8EE';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(-7, -9);
            ctx.bezierCurveTo(-3.5, -1, -8.5, 5, -6, 10);
            ctx.lineTo(6, 10);
            ctx.bezierCurveTo(8.5, 5, 3.5, -1, 7, -9);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
        } else {
            // Tarcinli Sicak Salep fincani
            ctx.strokeStyle = '#D8AE58';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(9, 1, 5, -Math.PI * 0.5, Math.PI * 0.5);
            ctx.stroke();

            ctx.fillStyle = '#FFF8EA';
            ctx.strokeStyle = '#8D6E63';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.roundRect(-9, -8, 18, 18, 4);
            ctx.fill();
            ctx.stroke();

            // Ustundeki tarcin serpistirmesi
            ctx.fillStyle = '#A0522D';
            ctx.beginPath();
            ctx.ellipse(0, -5.5, 6.5, 2.2, 0, 0, Math.PI * 2);
            ctx.fill();
        }

        // Yukselen sicak buhar cizgileri
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.lineWidth = 1.8;
        for (let b = -1; b <= 1; b += 2) {
            const kay = Math.sin(ic.faz * 1.4 + b) * 2.5;
            ctx.beginPath();
            ctx.moveTo(b * 3.5, -12);
            ctx.quadraticCurveTo(b * 3.5 + kay, -18, b * 3.5 - kay, -24);
            ctx.stroke();
        }

        ctx.restore();
    }

    bitisCizgisiCiz(ctx, y) {
        ctx.save();
        const gen = this.pistSag - this.pistSol;
        const kareBoy = 20;
        const sutunSayisi = Math.floor(gen / kareBoy);

        for (let r = 0; r < 2; r++) {
            for (let c = 0; c < sutunSayisi; c++) {
                ctx.fillStyle = (r + c) % 2 === 0 ? 'rgba(20, 32, 46, 0.82)' : 'rgba(255, 255, 255, 0.9)';
                ctx.fillRect(this.pistSol + c * kareBoy, y + r * 12, kareBoy, 12);
            }
        }

        // Bitis tak direkleri ve pankarti
        ctx.fillStyle = '#8B231C';
        ctx.fillRect(this.pistSol - 8, y - 46, 10, 56);
        ctx.fillRect(this.pistSag - 2, y - 46, 10, 56);

        ctx.fillStyle = 'rgba(16, 28, 44, 0.9)';
        ctx.strokeStyle = '#E2BE74';
        ctx.lineWidth = 2;
        ctx.fillRect(this.genislik / 2 - 155, y - 44, 310, 28);
        ctx.strokeRect(this.genislik / 2 - 155, y - 44, 310, 28);

        ctx.fillStyle = '#FAF5EB';
        ctx.font = '700 14px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('✦ PALANDÖKEN BİTİŞ HATTINA VARIŞ ✦', this.genislik / 2, y - 25);
        ctx.restore();
    }

    slalomPaneliCiz(ctx) {
        const ilerleme = Math.min(1, this.gecenSure / this.hedefSure);
        const kalanMetre = Math.max(0, Math.round((1 - ilerleme) * 2400));
        const carpan = this.komboCarpaniGetir();

        ctx.save();
        const px = this.genislik - 256;
        const py = 74;
        const pw = 234;
        const ph = this.kalkanSuresi > 0 ? 108 : 82;

        ctx.fillStyle = 'rgba(10, 16, 24, 0.78)';
        ctx.strokeStyle = 'rgba(226, 190, 116, 0.48)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(px, py, pw, ph, 10);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FAF5EB';
        ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`Ejder Pisti · ${kalanMetre} m`, px + 14, py + 23);

        ctx.fillStyle = carpan > 1 ? '#FFE066' : '#A5D8FF';
        ctx.textAlign = 'right';
        ctx.fillText(`x${carpan} Kombo`, px + pw - 14, py + 23);

        // Pist ilerleme cubugu
        ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
        ctx.beginPath();
        ctx.roundRect(px + 14, py + 34, pw - 28, 9, 5);
        ctx.fill();

        const barGrad = ctx.createLinearGradient(px + 14, 0, px + pw - 14, 0);
        barGrad.addColorStop(0, '#4DABF7');
        barGrad.addColorStop(1, '#FFD43B');
        ctx.fillStyle = barGrad;
        ctx.beginPath();
        ctx.roundRect(px + 14, py + 34, Math.max(8, (pw - 28) * ilerleme), 9, 5);
        ctx.fill();

        ctx.fillStyle = 'rgba(245, 241, 232, 0.8)';
        ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`Geçilen Kapı: ${this.gecilenKapi}`, px + 14, py + 64);

        ctx.textAlign = 'right';
        ctx.fillText(`Hız: ${Math.round(this.hiz * 0.16)} km/s`, px + pw - 14, py + 64);

        if (this.kalkanSuresi > 0) {
            const etiket = this.kalkanTipi === 'salep' ? '🥛 Salep Kalkanı' : '☕ Sıcak Çay Kalkanı';
            ctx.fillStyle = '#FFD97D';
            ctx.textAlign = 'left';
            ctx.fillText(`${etiket}: ${this.kalkanSuresi.toFixed(1)} sn`, px + 14, py + 90);
        }

        ctx.restore();
    }
}

window.SlalomOyunu = SlalomOyunu;
