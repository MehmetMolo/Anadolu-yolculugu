/**
 * IZNIK SINEMATIK MINI OYUNU: Donen Carkta Cini Ustasi
 * - 3B silindirik isik-golge (Lathe Shading) ile gercek zamanli donen islak kil sekillendirme
 * - Kuvars astari, samur fircayla donen govde uzerine 3B perspektifli Lale / Karanfil / Rumi isleme
 * - Pirinc su tasinda islak deniz sungeri (Nem & Kıvam mekanigi) ve odun firini sir pariltisi
 */
class CiniOyunu extends TemelMiniOyun {
    constructor(canvas, bittiCallback) {
        super(canvas, 'iznik', bittiCallback);
        this.arkaplan = this.arkaplanYukle('/img/oyun_iznik_bg.jpg');

        this.dilimSayisi = 44;
        this.carkMerkezX = 640;
        this.carkTabanY = 576;
        this.carkAcisi = 0;

        // 3 Geleneksel Iznik Sir Alti Mineral Boyasi
        this.boyalar = [
            { kod: 'kobalt', ad: 'Kobalt Mavisi', tus: '1', anaRenk: '#1B4F9C', parlakRenk: '#3E7CE0', koyuRenk: '#0E2D5C', x: 948,  y: 598 },
            { kod: 'firuze', ad: 'İznik Firuzesi', tus: '2', anaRenk: '#14919B', parlakRenk: '#42C6CF', koyuRenk: '#0B555C', x: 1044, y: 598 },
            { kod: 'mercan', ad: 'Mercan Kırmızısı', tus: '3', anaRenk: '#C8372D', parlakRenk: '#F06459', koyuRenk: '#7A1C16', x: 1140, y: 598 }
        ];
        this.seciliBoyaIndeks = 0;

        // Pirinc Su Tasi ve Deniz Sungeri Konumu (Sol Tezgah)
        this.suTasi = { x: 228, y: 594, r: 58 };

        // 2 Asamali Ustalik Siparisi
        this.siparisler = [
            {
                baslik: '1. Eser: İznik Firuze Çukur Kâsesi',
                yukseklikPx: 236,
                profilFn: (t) => {
                    // t: 0 (taban) -> 1 (agiz)
                    if (t < 0.14) return 60 - Math.sin((t / 0.14) * Math.PI) * 9;
                    const u = (t - 0.14) / 0.86;
                    return 54 + Math.pow(Math.sin(u * Math.PI * 0.56), 0.78) * 92 + Math.pow(u, 3) * 8;
                },
                kusaklar: [
                    { tMerkez: 0.78, genislik: 0.15, renkKod: 'kobalt', motif: 'dalga', ad: 'Haliç Dalga Kuşağı' },
                    { tMerkez: 0.44, genislik: 0.20, renkKod: 'firuze', motif: 'karanfil', ad: 'Firuze Karanfil Kuşağı' }
                ]
            },
            {
                baslik: '2. Başyapıt: Mercan Kırmızısı Lalezar Vazo',
                yukseklikPx: 332,
                profilFn: (t) => {
                    // Klasik 16. yy Iznik S-formlu govde + bogumlu boyun + lale agiz
                    if (t < 0.10) return 64 - Math.sin((t / 0.10) * Math.PI) * 10;
                    if (t < 0.56) {
                        const u = (t - 0.10) / 0.46;
                        return 56 + Math.sin(u * Math.PI) * 82;
                    }
                    if (t < 0.80) {
                        const u = (t - 0.56) / 0.24;
                        return 56 - Math.sin(u * Math.PI) * 14;
                    }
                    const u = (t - 0.80) / 0.20;
                    return 54 + Math.pow(u, 1.35) * 32;
                },
                kusaklar: [
                    { tMerkez: 0.20, genislik: 0.12, renkKod: 'firuze', motif: 'yaprak', ad: 'Firuze Yaprak Kuşağı' },
                    { tMerkez: 0.42, genislik: 0.22, renkKod: 'mercan', motif: 'lale',   ad: 'Kabartma Mercan Lale' },
                    { tMerkez: 0.72, genislik: 0.13, renkKod: 'kobalt', motif: 'dalga',  ad: 'Saray Kobalt Kuşağı' }
                ]
            }
        ];

        this.siparisIndeks = 0;
        this.tamamlananEser = 0;
        this.hataSayisi = 0;

        // Kil Fizik Durumu
        this.yaricaplar = [];
        this.hedefYaricaplar = [];
        this.kusakDurumlari = [];
        this.asama = 'sekillendirme'; // 'sekillendirme' | 'astar' | 'boyama' | 'firinlama'
        this.astarIlerleme = 0;
        this.firinIlerleme = 0;
        this.kalipUyumu = 0;
        this.kalipTamamSayaci = 0;
        this.nem = 100;
        this.stres = 0;
        this.yanlisBoyaSayaci = 0;

        // Fare / Dokunma Durumu
        this.fareX = 640;
        this.fareY = 400;
        this.fareBasili = false;
        this.ustalikButonu = { x: 1045, y: 158, w: 196, h: 46, gorunur: false };

        // Atmosferik Parcaciklar (Odun Firini Kivilcimlari, Su & Kil Damlalari, Toz Isigi)
        this.parcaciklar = [];
        this.firinKorlari = Array.from({ length: 18 }, () => this.yeniFirinKoru());
        this.isikTozlari = Array.from({ length: 26 }, () => ({
            x: 420 + Math.random() * 520,
            y: 90 + Math.random() * 440,
            r: 1 + Math.random() * 2,
            faz: Math.random() * 6.28
        }));

        this.ustaMesaji = 'İsmail Efendi: "Fareye basılı tutarak dönen kili altın kalıp çizgisine göre şekillendir çırak!"';

        this.siparisHazirla(0);
        this.kontrolleriBagla();
    }

    yeniFirinKoru() {
        return {
            x: 78 + Math.random() * 92,
            y: 415 + Math.random() * 95,
            vx: 8 + Math.random() * 22,
            vy: -24 - Math.random() * 38,
            r: 1.3 + Math.random() * 2.4,
            omur: 0.4 + Math.random() * 0.6
        };
    }

    siparisHazirla(indeks) {
        this.siparisIndeks = indeks;
        const s = this.siparisler[indeks];
        this.asama = 'sekillendirme';
        this.astarIlerleme = 0;
        this.firinIlerleme = 0;
        this.kalipTamamSayaci = 0;
        this.nem = 100;
        this.stres = 0;
        this.yanlisBoyaSayaci = 0;

        this.hedefYaricaplar = [];
        this.yaricaplar = [];
        for (let i = 0; i < this.dilimSayisi; i++) {
            const t = i / (this.dilimSayisi - 1);
            this.hedefYaricaplar.push(s.profilFn(t));
            // Ham islak kil silindiri (hafif bombeli dogal topak)
            const hamR = 92 - t * 10 + Math.sin(t * Math.PI) * 6;
            this.yaricaplar.push(hamR);
        }

        this.kusakDurumlari = s.kusaklar.map(k => ({
            ...k,
            doluluk: 0,
            tamamlandi: false
        }));

        this.kalipUyumuHesapla();
        if (indeks === 0) {
            this.ustaMesaji = '1. Eser (Çukur Kâse): Fareyle basılı tutup kili altın kesikli kalıba oturt!';
        } else {
            this.ustaMesaji = '2. Başyapıt (Lalezar Vazo): Gövdeyi genişlet, boynu zarifçe daraltıp ağzı aç!';
        }
    }

    kontrolleriBagla() {
        const koordinatCevir = (clientX, clientY) => {
            const rect = this.canvas.getBoundingClientRect();
            this.fareX = ((clientX - rect.left) / rect.width) * this.genislik;
            this.fareY = ((clientY - rect.top) / rect.height) * this.yukseklik;
        };

        this.olayEkle(this.canvas, 'mousemove', (e) => {
            koordinatCevir(e.clientX, e.clientY);
        });

        this.olayEkle(this.canvas, 'mousedown', (e) => {
            if (e.button !== 0 || !this.calisiyor) return;
            koordinatCevir(e.clientX, e.clientY);
            if (this.arayuzTiklamaKontrol()) return;
            this.fareBasili = true;
        });

        this.olayEkle(window, 'mouseup', () => {
            this.fareBasili = false;
        });

        this.olayEkle(this.canvas, 'touchstart', (e) => {
            if (!e.touches[0] || !this.calisiyor) return;
            e.preventDefault();
            koordinatCevir(e.touches[0].clientX, e.touches[0].clientY);
            if (this.arayuzTiklamaKontrol()) return;
            this.fareBasili = true;
        }, { passive: false });

        this.olayEkle(this.canvas, 'touchmove', (e) => {
            if (!e.touches[0]) return;
            e.preventDefault();
            koordinatCevir(e.touches[0].clientX, e.touches[0].clientY);
        }, { passive: false });

        this.olayEkle(window, 'touchend', () => {
            this.fareBasili = false;
        });

        this.olayEkle(window, 'keydown', (e) => {
            if (!this.calisiyor) return;
            if (e.code === 'Space') {
                e.preventDefault();
                this.islakSungerUygula();
            } else if (e.key === '1' || e.key === '2' || e.key === '3') {
                const idx = parseInt(e.key, 10) - 1;
                this.boyaSec(idx);
            } else if (e.code === 'Enter' && this.ustalikButonu.gorunur && this.asama === 'sekillendirme') {
                this.astaraGec();
            }
        });
    }

    arayuzTiklamaKontrol() {
        // 1. Sol Tezgahtaki Pirinc Su Tasi & Sunger
        if (Math.hypot(this.fareX - this.suTasi.x, this.fareY - this.suTasi.y) <= this.suTasi.r + 14) {
            this.islakSungerUygula();
            return true;
        }

        // 2. Sag Tezgahtaki 3 Mineral Cini Boyasi Kasesi
        for (let i = 0; i < this.boyalar.length; i++) {
            const b = this.boyalar[i];
            if (Math.hypot(this.fareX - b.x, this.fareY - b.y) <= 42) {
                this.boyaSec(i);
                return true;
            }
        }

        // 3. "Sirlamaya Gec ->" Dugmesi (%84+ uyum saglandiginda)
        const btn = this.ustalikButonu;
        if (btn.gorunur && this.asama === 'sekillendirme'
            && this.fareX >= btn.x && this.fareX <= btn.x + btn.w
            && this.fareY >= btn.y && this.fareY <= btn.y + btn.h) {
            this.astaraGec();
            return true;
        }

        return false;
    }

    boyaSec(indeks) {
        if (indeks < 0 || indeks >= this.boyalar.length) return;
        this.seciliBoyaIndeks = indeks;
        ses.tiklama();
        const b = this.boyalar[indeks];
        if (this.asama === 'boyama') {
            this.ustaMesaji = `Samur fırçaya ${b.ad} alındı — eşleşen kuşağın üzerine basılı tut!`;
        }
    }

    islakSungerUygula() {
        if (this.asama !== 'sekillendirme') return;
        ses.sungerSesi();
        const eskiNem = this.nem;
        this.nem = 100;
        this.stres = Math.max(0, this.stres - 55);

        if (eskiNem < 85) {
            this.puan += 15;
            this.ucanYaziEkle('💧 Islak Sünger +15', this.carkMerkezX, 340, '#8CE8FF');
        } else {
            this.ucanYaziEkle('💧 Kil Nemlendi', this.carkMerkezX, 340, '#8CE8FF');
        }

        // Su damlaciklari firlat
        for (let i = 0; i < 18; i++) {
            this.parcaciklar.push({
                x: this.carkMerkezX + (Math.random() - 0.5) * 120,
                y: this.carkTabanY - 80 - Math.random() * 160,
                vx: (Math.random() - 0.5) * 160,
                vy: -60 - Math.random() * 90,
                r: 2.2 + Math.random() * 2.5,
                omur: 0.85,
                renk: 'rgba(155, 232, 255, 0.92)'
            });
        }
    }

    ilerlemeMetni() {
        const asamaAd = this.asama === 'sekillendirme'
            ? `Çark %${Math.round(this.kalipUyumu)}`
            : (this.asama === 'boyama' ? 'Sır Altı Boyama' : '900°C Fırın');
        return `Eser ${this.siparisIndeks + 1}/${this.siparisler.length} · ${asamaAd}`;
    }

    kalipUyumuHesapla() {
        let toplamHata = 0;
        for (let i = 0; i < this.dilimSayisi; i++) {
            toplamHata += Math.abs(this.yaricaplar[i] - this.hedefYaricaplar[i]);
        }
        const ortHata = toplamHata / this.dilimSayisi;
        // <= 5.8px sapmada %100 ustalik uyumu kabul edilir
        const normalize = Math.max(0, Math.min(100, ((42 - Math.max(0, ortHata - 5.8)) / 36.2) * 100));
        this.kalipUyumu = normalize;
        this.ustalikButonu.gorunur = (this.asama === 'sekillendirme' && this.kalipUyumu >= 84);
    }

    astaraGec() {
        if (this.asama !== 'sekillendirme') return;
        this.asama = 'astar';
        this.astarIlerleme = 0;
        this.fareBasili = false;
        this.ustalikButonu.gorunur = false;

        const simetriBonusu = Math.round(this.kalipUyumu * 1.1);
        this.puan += simetriBonusu;
        ses.altin();
        this.ucanYaziEkle(`✦ Kalıp Ustası +${simetriBonusu}`, this.carkMerkezX, 260, '#FFE699');
        this.ustaMesaji = 'Beyaz İznik kuvars astarı çekiliyor... Şimdi samur fırçayla desen vakti!';

        // Ilk boyanacak kusagin rengini otomatik sec ki akis puruzsuz olsun
        const ilkKusak = this.kusakDurumlari[0];
        if (ilkKusak) {
            const bIdx = this.boyalar.findIndex(b => b.kod === ilkKusak.renkKod);
            if (bIdx >= 0) this.seciliBoyaIndeks = bIdx;
        }
    }

    guncelle(dt) {
        // Cark donus hizi (Boyamada motifleri rahat islemek icin biraz daha sakin doner)
        const donusHizi = this.asama === 'sekillendirme' ? 8.2 : (this.asama === 'firinlama' ? 5.0 : 4.4);
        this.carkAcisi += dt * donusHizi;

        // Odun firini kivilcimlari ve isik tozlari
        this.firinKorlari.forEach(k => {
            k.x += k.vx * dt;
            k.y += k.vy * dt;
            k.omur -= dt * 0.55;
            if (k.omur <= 0) Object.assign(k, this.yeniFirinKoru());
        });
        this.isikTozlari.forEach(p => { p.faz += dt * 2.1; p.y -= dt * 6; if (p.y < 85) p.y = 510; });

        this.parcaciklar.forEach(p => {
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy += 240 * dt;
            p.omur -= dt * 1.35;
        });
        this.parcaciklar = this.parcaciklar.filter(p => p.omur > 0);

        if (this.asama === 'sekillendirme') {
            this.sekillendirmeGuncelle(dt);
        } else if (this.asama === 'astar') {
            this.astarIlerleme += dt * 1.35;
            // Kil profilini hedef kaliba puruzsuzce cilala
            for (let i = 0; i < this.dilimSayisi; i++) {
                this.yaricaplar[i] += (this.hedefYaricaplar[i] - this.yaricaplar[i]) * Math.min(1, dt * 6);
            }
            if (this.astarIlerleme >= 1) {
                this.astarIlerleme = 1;
                this.asama = 'boyama';
                const ilkRenk = this.boyalar[this.seciliBoyaIndeks];
                this.ustaMesaji = `Sağdan boya seç (1-2-3) ve eşleşen kuşağa basılı tut! (Seçili: ${ilkRenk.ad})`;
            }
        } else if (this.asama === 'boyama') {
            this.boyamaGuncelle(dt);
        } else if (this.asama === 'firinlama') {
            this.firinIlerleme += dt * 0.68;
            if (this.firinIlerleme >= 1) {
                this.tamamlananEser++;
                if (this.siparisIndeks < this.siparisler.length - 1) {
                    this.siparisHazirla(this.siparisIndeks + 1);
                } else {
                    ses.zafer();
                    this.bitir(true, {
                        dogruTur: this.tamamlananEser,
                        hataSayisi: this.hataSayisi
                    });
                }
            }
        }
    }

    sekillendirmeGuncelle(dt) {
        const siparis = this.siparisler[this.siparisIndeks];
        const tepeY = this.carkTabanY - siparis.yukseklikPx;

        if (this.fareBasili) {
            const yOran = (this.carkTabanY - this.fareY) / siparis.yukseklikPx;
            const uzaklikX = Math.abs(this.fareX - this.carkMerkezX);

            if (yOran >= -0.08 && yOran <= 1.08 && uzaklikX <= 235) {
                // Aktif surtunme kili kurutur
                this.nem = Math.max(0, this.nem - dt * 5.2);
                if (this.nem < 22) {
                    this.ustaMesaji = 'Kil kuruyor çırak! Soldaki su tasına tıkla veya [SPACE] ile ıslak sünger sür!';
                }

                // Asiri ince bogma (<24px) veya asiri savurma (>172px) ya da kupkuru kil stresi artirir
                if (uzaklikX < 24 || uzaklikX > 172 || this.nem < 8) {
                    this.stres += dt * 78;
                } else {
                    this.stres = Math.max(0, this.stres - dt * 28);
                }

                // Stres %100 olursa comlek yalpalayip coker (-1 Can)
                if (this.stres >= 100) {
                    this.kilCokmesiIsle();
                    return;
                }

                const merkezDilim = Math.max(0, Math.min(this.dilimSayisi - 1, yOran * (this.dilimSayisi - 1)));
                const hedefBazR = this.hedefYaricaplar[Math.round(merkezDilim)];

                // Kalip cizgisine cok yakinsa hafif ustalik miknatisi uygula
                let istenenR = Math.max(26, Math.min(168, uzaklikX));
                if (Math.abs(istenenR - hedefBazR) < 9.5) {
                    istenenR = istenenR * 0.35 + hedefBazR * 0.65;
                }

                const kayganlik = 0.45 + (this.nem / 100) * 0.55;
                const etkiYaricapi = 5.2;

                for (let i = 0; i < this.dilimSayisi; i++) {
                    const mesafe = Math.abs(i - merkezDilim);
                    if (mesafe <= etkiYaricapi) {
                        const agirlik = Math.exp(-(mesafe * mesafe) / 7.5);
                        // Taban dilimini (i=0..1) carka sabit tut ki devrilmesin
                        const tabanKorumasi = i < 2 ? 0.35 : 1.0;
                        const yerelHedef = Math.abs(istenenR - hedefBazR) < 10
                            ? this.hedefYaricaplar[i]
                            : istenenR;
                        this.yaricaplar[i] += (yerelHedef - this.yaricaplar[i]) * agirlik * dt * 9.5 * kayganlik * tabanKorumasi;
                    }
                }

                // Dogal kil viskozitesi (komsu dilimler arasinda yumusak gecis)
                const kopya = [...this.yaricaplar];
                for (let i = 1; i < this.dilimSayisi - 1; i++) {
                    this.yaricaplar[i] = kopya[i] * 0.84 + (kopya[i - 1] + kopya[i + 1]) * 0.08;
                }

                ses.kilDokunusSesi(Math.max(0, Math.min(1, yOran)));

                // Sıçrayan islak kil tanecikleri
                if (Math.random() < 0.55) {
                    const isaret = this.fareX >= this.carkMerkezX ? 1 : -1;
                    this.parcaciklar.push({
                        x: this.carkMerkezX + isaret * this.yaricaplar[Math.round(merkezDilim)],
                        y: Math.max(tepeY, Math.min(this.carkTabanY, this.fareY)),
                        vx: isaret * (45 + Math.random() * 95),
                        vy: -25 - Math.random() * 60,
                        r: 1.8 + Math.random() * 2.2,
                        omur: 0.55,
                        renk: '#C98A63'
                    });
                }
            }
        } else {
            this.stres = Math.max(0, this.stres - dt * 42);
        }

        this.kalipUyumuHesapla();

        // %93+ kalip uyumuna ulasinca kisa bir zafer pariltisiyla otomatik astara gec!
        if (this.kalipUyumu >= 93) {
            this.kalipTamamSayaci += dt;
            if (this.kalipTamamSayaci >= 0.42) {
                this.astaraGec();
            }
        } else {
            this.kalipTamamSayaci = 0;
        }
    }

    kilCokmesiIsle() {
        this.fareBasili = false;
        this.stres = 0;
        this.nem = 100;
        this.hataSayisi++;
        this.can--;
        this.sarsintiTetikle(11, 0.34);
        ses.hasar();
        this.ucanYaziEkle('Kil Çöktü! -1 ♥', this.carkMerkezX, 300, '#FF8078');

        if (this.can <= 0) {
            this.ustaMesaji = 'Çömlek çarkta dağıldı evladım... Bileğini yumuşatıp yeniden deneyelim!';
            setTimeout(() => {
                this.bitir(this.tamamlananEser >= 1, {
                    dogruTur: this.tamamlananEser,
                    hataSayisi: this.hataSayisi
                });
            }, 650);
            return;
        }

        // Kili yumusakca yari-toparlanmis hale getir ki oyuncu kaldigi yerden devam etsin
        for (let i = 0; i < this.dilimSayisi; i++) {
            this.yaricaplar[i] = this.yaricaplar[i] * 0.5 + 84 * 0.5;
        }
        this.ustaMesaji = 'Aman çırak, kili fazla zorladın! Islak süngerle toparladım, yumuşakça şekillendir.';
    }

    boyamaGuncelle(dt) {
        if (!this.fareBasili) {
            this.yanlisBoyaSayaci = Math.max(0, this.yanlisBoyaSayaci - dt * 2);
            return;
        }

        const siparis = this.siparisler[this.siparisIndeks];
        const yOran = (this.carkTabanY - this.fareY) / siparis.yukseklikPx;
        if (yOran < 0 || yOran > 1) return;

        const dilimIdx = Math.min(this.dilimSayisi - 1, Math.max(0, Math.round(yOran * (this.dilimSayisi - 1))));
        const govdeR = this.yaricaplar[dilimIdx];
        const uzaklikX = Math.abs(this.fareX - this.carkMerkezX);

        // Firca donen govdeye temas ediyor mu?
        if (uzaklikX > govdeR + 34) return;

        const aktifKusak = this.kusakDurumlari.find(k =>
            !k.tamamlandi && Math.abs(yOran - k.tMerkez) <= k.genislik * 0.78
        );
        if (!aktifKusak) return;

        const seciliBoya = this.boyalar[this.seciliBoyaIndeks];
        if (seciliBoya.kod === aktifKusak.renkKod) {
            this.yanlisBoyaSayaci = 0;
            aktifKusak.doluluk = Math.min(1, aktifKusak.doluluk + dt * 1.22);
            ses.ciniFircaSesi(this.seciliBoyaIndeks);

            if (Math.random() < 0.5) {
                this.parcaciklar.push({
                    x: this.fareX,
                    y: this.fareY,
                    vx: (Math.random() - 0.5) * 70,
                    vy: -30 - Math.random() * 50,
                    r: 2.2,
                    omur: 0.55,
                    renk: seciliBoya.parlakRenk
                });
            }

            if (aktifKusak.doluluk >= 1) {
                aktifKusak.tamamlandi = true;
                this.puan += 80;
                this.toplananAltin++;
                ses.altin();
                this.ucanYaziEkle(`✦ ${aktifKusak.ad} +80`, this.carkMerkezX, this.fareY - 24, '#FFE699');

                // Siradaki boyanmamis kusagin rengini ipucu olarak bildir
                const kalan = this.kusakDurumlari.find(k => !k.tamamlandi);
                if (kalan) {
                    const gerekenBoya = this.boyalar.find(b => b.kod === kalan.renkKod);
                    this.ustaMesaji = `Harika! Şimdi sağdan [${gerekenBoya.tus}] ${gerekenBoya.ad} seçip diğer kuşağı işle!`;
                } else {
                    // Tum kusaklar tamamlandi -> 900C Odun Firininda Sirlama!
                    this.asama = 'firinlama';
                    this.firinIlerleme = 0;
                    this.fareBasili = false;
                    this.puan += 110;
                    ses.firinSirlamaSesi();
                    this.ucanYaziEkle('🔥 900°C Odun Fırını Sırlaması +110', this.carkMerkezX, 240, '#FFD27D');
                    this.ustaMesaji = 'Maşallah çırak! Sır ateşle buluştu, mercan ve kobalt cam gibi parlıyor!';
                }
            }
        } else {
            this.yanlisBoyaSayaci += dt;
            if (this.yanlisBoyaSayaci >= 0.42) {
                this.yanlisBoyaSayaci = 0;
                this.fareBasili = false;
                this.hataSayisi++;
                this.can--;
                this.sarsintiTetikle(8, 0.25);
                ses.hasar();
                const dogruBoya = this.boyalar.find(b => b.kod === aktifKusak.renkKod);
                this.ucanYaziEkle(`Yanlış Boya! (${dogruBoya.ad} Gerekli) -1 ♥`, this.carkMerkezX, this.fareY - 20, '#FF857A');
                this.ustaMesaji = `O kuşak için sağdan [${dogruBoya.tus}] ${dogruBoya.ad} kâsesini seçmelisin çırak!`;

                if (this.can <= 0) {
                    setTimeout(() => {
                        this.bitir(this.tamamlananEser >= 1, {
                            dogruTur: this.tamamlananEser,
                            hataSayisi: this.hataSayisi
                        });
                    }, 650);
                }
            }
        }
    }

    // =========================================================================
    // GORSEL RENDER MOTORU (3B LATHE SHADING + PERSPEKTIF CINI MOTIFLERI)
    // =========================================================================
    ciz(ctx) {
        // 1. RDR2 Iznik Tas Atolyesi Yagliboya Arka Plani
        if (this.arkaplan.complete && this.arkaplan.naturalWidth > 0) {
            ctx.drawImage(this.arkaplan, 0, 0, this.genislik, this.yukseklik);
        } else {
            ctx.fillStyle = '#1D120B';
            ctx.fillRect(0, 0, this.genislik, this.yukseklik);
        }

        // 2. Sol Arka Plandaki Odun Firinindan Yukselen Canli Alev Nabzi ve Kivilcimlar
        this.firinIsigiCiz(ctx);

        // 3. Ust Kemerli Pencereden Suzulen Tozlu Gunes Isigi
        this.isikTozlari.forEach(p => {
            ctx.fillStyle = `rgba(255, 228, 162, ${0.12 + Math.abs(Math.sin(p.faz)) * 0.28})`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fill();
        });

        // 4. Ceviz Tezgah Uzerindeki Donen Cark Tablasi
        this.donenCarkTablasiCiz(ctx);

        // 5. 3B Golgeli Donen Kil / Kuvars Seramik Govdesi + Sir Alti Motifler
        this.seramikGovdeCiz(ctx);

        // 6. Sekillendirme Asamasinda Altin-Firuze Hedef Kalip Rehberi
        if (this.asama === 'sekillendirme') {
            this.hedefKalipCiz(ctx);
        }

        // 7. Sol Su Tasi & Sunger + Sag 3 Mineral Boya Kasesi
        this.suTasiCiz(ctx);
        this.boyaKaseleriCiz(ctx);

        // 8. Ust Bilgi Seridi, Uyum/Nem Cubuklari ve Sirlama Dugmesi
        this.atolyePanelleriCiz(ctx);

        // 9. Sıçrayan Kil / Su / Boya Parcaciklari
        this.parcaciklar.forEach(p => {
            ctx.save();
            ctx.globalAlpha = Math.max(0, Math.min(1, p.omur));
            ctx.fillStyle = p.renk;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        });

        // 10. Ozel Zanaatkar Imleci (Şimşir Sistire veya Samur Fırça)
        this.zanaatImleciCiz(ctx);
    }

    firinIsigiCiz(ctx) {
        const nabiz = 0.78 + Math.sin(this.gecenSure * 5.4) * 0.14 + (this.asama === 'firinlama' ? 0.45 : 0);
        const kor = ctx.createRadialGradient(118, 455, 12, 118, 455, this.asama === 'firinlama' ? 560 : 290);
        kor.addColorStop(0, `rgba(255, 148, 54, ${0.34 * nabiz})`);
        kor.addColorStop(0.5, `rgba(214, 78, 24, ${0.14 * nabiz})`);
        kor.addColorStop(1, 'rgba(214, 78, 24, 0)');
        ctx.fillStyle = kor;
        ctx.fillRect(0, 0, this.genislik, this.yukseklik);

        this.firinKorlari.forEach(k => {
            ctx.fillStyle = `rgba(255, 196, 98, ${Math.max(0, k.omur)})`;
            ctx.beginPath();
            ctx.arc(k.x, k.y, k.r, 0, Math.PI * 2);
            ctx.fill();
        });
    }

    donenCarkTablasiCiz(ctx) {
        const cx = this.carkMerkezX;
        const cy = this.carkTabanY + 8;

        ctx.save();
        // Tezgah uzerindeki yumusak temas golgesi
        ctx.fillStyle = 'rgba(8, 4, 2, 0.62)';
        ctx.beginPath();
        ctx.ellipse(cx, cy + 20, 192, 42, 0, 0, Math.PI * 2);
        ctx.fill();

        // Demir mil ve alt kasnak
        ctx.fillStyle = '#241914';
        ctx.fillRect(cx - 28, cy + 4, 56, 26);

        // Carkin kalin ceviz/dokum yan etegi
        const etekGrad = ctx.createLinearGradient(cx - 172, cy, cx + 172, cy);
        etekGrad.addColorStop(0, '#2B1B12');
        etekGrad.addColorStop(0.35, '#6B4831');
        etekGrad.addColorStop(0.7, '#3D2619');
        etekGrad.addColorStop(1, '#1E120B');
        ctx.fillStyle = etekGrad;
        ctx.beginPath();
        ctx.ellipse(cx, cy + 11, 172, 37, 0, 0, Math.PI * 2);
        ctx.fill();

        // Cark ust yuzeyi
        const tablaGrad = ctx.createRadialGradient(cx - 25, cy - 6, 10, cx, cy, 172);
        tablaGrad.addColorStop(0, '#8E684C');
        tablaGrad.addColorStop(0.58, '#5C3E2A');
        tablaGrad.addColorStop(0.92, '#3B2518');
        tablaGrad.addColorStop(1, '#C89B42');
        ctx.fillStyle = tablaGrad;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 172, 36, 0, 0, Math.PI * 2);
        ctx.fill();

        // Donus hissini veren esmer kil halkalari ve 8 pirinc percin
        ctx.strokeStyle = 'rgba(235, 204, 162, 0.22)';
        ctx.lineWidth = 1.6;
        [68, 112, 148].forEach(r => {
            ctx.beginPath();
            ctx.ellipse(cx, cy, r, r * 0.21, 0, 0, Math.PI * 2);
            ctx.stroke();
        });

        for (let k = 0; k < 8; k++) {
            const aci = this.carkAcisi + (k * Math.PI) / 4;
            const px = cx + Math.cos(aci) * 154;
            const py = cy + Math.sin(aci) * 31;
            ctx.fillStyle = '#E2BE74';
            ctx.beginPath();
            ctx.arc(px, py, 3.2, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    seramikGovdeCiz(ctx) {
        const siparis = this.siparisler[this.siparisIndeks];
        const yukseklik = siparis.yukseklikPx;
        const dilimBoy = yukseklik / (this.dilimSayisi - 1);

        // Stres yalpalamasi (fazla bastirinca donen comlek titrer!)
        const yalpalama = this.stres > 8
            ? Math.sin(this.gecenSure * 38) * (this.stres / 100) * 9
            : 0;
        const cx = this.carkMerkezX + yalpalama;

        // Kuvars astar orani (0 = islak kizil-boz kil, 1 = fildisi beyaz Iznik kuvarsi)
        const beyazlik = this.asama === 'sekillendirme'
            ? 0
            : (this.asama === 'astar' ? Math.min(1, this.astarIlerleme) : 1);

        ctx.save();

        // Govde dis yolunu olustur (클리핑 ve silindirik katmanlar icin)
        const govdeYolu = new Path2D();
        const tabanR = this.yaricaplar[0];
        govdeYolu.moveTo(cx - tabanR, this.carkTabanY);
        for (let i = 1; i < this.dilimSayisi; i++) {
            const y = this.carkTabanY - i * dilimBoy;
            govdeYolu.lineTo(cx - this.yaricaplar[i], y);
        }
        const tepeY = this.carkTabanY - yukseklik;
        const tepeR = this.yaricaplar[this.dilimSayisi - 1];
        govdeYolu.ellipse(cx, tepeY, tepeR, tepeR * 0.22, 0, Math.PI, 0, true);
        for (let i = this.dilimSayisi - 1; i >= 0; i--) {
            const y = this.carkTabanY - i * dilimBoy;
            govdeYolu.lineTo(cx + this.yaricaplar[i], y);
        }
        govdeYolu.ellipse(cx, this.carkTabanY, tabanR, tabanR * 0.21, 0, 0, Math.PI, false);
        govdeYolu.closePath();

        // Taban kavisi dahil tum siluetin alt temel dolgusu (cark uzerine 3B kavisli oturmasi icin)
        const tabanTemelGrad = ctx.createLinearGradient(cx - tabanR, this.carkTabanY, cx + tabanR, this.carkTabanY);
        if (beyazlik < 0.85) {
            tabanTemelGrad.addColorStop(0, '#472417');
            tabanTemelGrad.addColorStop(0.55, '#9E5F42');
            tabanTemelGrad.addColorStop(1, '#361B11');
        } else {
            tabanTemelGrad.addColorStop(0, '#B8AA96');
            tabanTemelGrad.addColorStop(0.6, '#F2ECE0');
            tabanTemelGrad.addColorStop(1, '#827766');
        }
        ctx.fillStyle = tabanTemelGrad;
        ctx.fill(govdeYolu);

        // Dilim dilim 3B Silindirik Isiklandirma (Soldan Firin Atesi + Sag Ustten Pencere Gunesi)
        for (let i = 0; i < this.dilimSayisi - 1; i++) {
            const y0 = this.carkTabanY - i * dilimBoy;
            const y1 = this.carkTabanY - (i + 1) * dilimBoy;
            const r0 = this.yaricaplar[i];
            const r1 = this.yaricaplar[i + 1];
            const rMax = Math.max(r0, r1, 10);

            const tYukseklik = i / (this.dilimSayisi - 1);
            // Astar yukaridan asagiya dogru suzulur
            const dilimBeyaz = beyazlik >= (1 - tYukseklik) ? 1 : (beyazlik > 0 ? Math.max(0, 1 - ((1 - tYukseklik) - beyazlik) * 5) : 0);

            const grad = ctx.createLinearGradient(cx - rMax, y0, cx + rMax, y0);
            if (dilimBeyaz < 0.5) {
                // Islak Terakota / Kuvars Camuru (Nem azaldikca matlasir)
                const islakParilti = 0.25 + (this.nem / 100) * 0.55;
                grad.addColorStop(0.00, '#5E2B18'); // Sol kenarda firin kor yansimasi
                grad.addColorStop(0.14, '#472417');
                grad.addColorStop(0.42, '#9E5F42');
                grad.addColorStop(0.66, `rgba(244, 206, 178, ${0.55 + islakParilti * 0.4})`);
                grad.addColorStop(0.84, '#7D4730');
                grad.addColorStop(1.00, '#361B11');
            } else {
                // Fildisi Iznik Kuvars Astari & Cam Sir
                grad.addColorStop(0.00, '#C99B78'); // Sol firin sicak yansimasi
                grad.addColorStop(0.16, '#CDBFA8');
                grad.addColorStop(0.48, '#F5EFE2');
                grad.addColorStop(0.70, '#FFFFFF');
                grad.addColorStop(0.88, '#D6CCB8');
                grad.addColorStop(1.00, '#8C8170');
            }

            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.moveTo(cx - r0 - 0.5, y0 + 0.6);
            ctx.lineTo(cx - r1 - 0.5, y1 - 0.6);
            ctx.lineTo(cx + r1 + 0.5, y1 - 0.6);
            ctx.lineTo(cx + r0 + 0.5, y0 + 0.6);
            ctx.closePath();
            ctx.fill();
        }

        // Govde icine maskelenmis cark izleri, boya kusaklari ve 3B donen motifler
        ctx.save();
        ctx.clip(govdeYolu);

        // Donen parmak / cark yivleri
        ctx.strokeStyle = beyazlik > 0.5 ? 'rgba(120, 105, 85, 0.10)' : 'rgba(255, 228, 200, 0.12)';
        ctx.lineWidth = 1.2;
        for (let i = 3; i < this.dilimSayisi - 2; i += 3) {
            const y = this.carkTabanY - i * dilimBoy;
            const r = this.yaricaplar[i];
            const titreme = Math.sin(this.carkAcisi * 2 + i) * 1.2;
            ctx.beginPath();
            ctx.ellipse(cx, y + titreme * 0.3, r, r * 0.16, 0, 0, Math.PI);
            ctx.stroke();
        }

        // Sir Alti Cini Kusaklari ve 3B Donen Lale / Karanfil / Dalga Motifleri
        if (this.asama === 'boyama' || this.asama === 'firinlama') {
            this.ciniKusaklariniCiz(ctx, cx, yukseklik, dilimBoy);
        }

        // Sag ustten vuran islak/cam sir spekuler isik seridi (3B derinligi katlar!)
        const pariltiHizi = Math.sin(this.carkAcisi * 2) * 3;
        ctx.strokeStyle = this.asama === 'firinlama'
            ? 'rgba(255, 255, 255, 0.72)'
            : (beyazlik > 0.5 ? 'rgba(255, 255, 255, 0.45)' : `rgba(255, 236, 214, ${0.14 + (this.nem / 100) * 0.28})`);
        ctx.lineWidth = this.asama === 'firinlama' ? 11 : 8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let i = 2; i < this.dilimSayisi - 2; i++) {
            const y = this.carkTabanY - i * dilimBoy;
            const x = cx + this.yaricaplar[i] * 0.44 + pariltiHizi * 0.3;
            if (i === 2) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.stroke();

        ctx.restore(); // clip sonu

        // 3B Ust Agiz Boslugu (Vazonun / Kasenin Karanlik Ic Derinligi ve Et Kalinligi!)
        const icGrad = ctx.createLinearGradient(cx - tepeR, tepeY, cx + tepeR, tepeY);
        if (beyazlik < 0.5) {
            icGrad.addColorStop(0, '#2B150D');
            icGrad.addColorStop(0.6, '#593120');
            icGrad.addColorStop(1, '#824B34');
        } else {
            icGrad.addColorStop(0, '#595145');
            icGrad.addColorStop(0.55, '#BDB29E');
            icGrad.addColorStop(1, '#EDE5D5');
        }
        ctx.fillStyle = icGrad;
        ctx.beginPath();
        ctx.ellipse(cx, tepeY, Math.max(8, tepeR - 5), Math.max(3, (tepeR - 5) * 0.22), 0, 0, Math.PI * 2);
        ctx.fill();

        // Agiz Dudagi Parlak Cemberi
        ctx.strokeStyle = beyazlik < 0.5 ? '#CFA082' : '#FFFDF9';
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.ellipse(cx, tepeY, Math.max(8, tepeR - 2), Math.max(3, (tepeR - 2) * 0.22), 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.restore();
    }

    ciniKusaklariniCiz(ctx, cx, yukseklik, dilimBoy) {
        this.kusakDurumlari.forEach(k => {
            const boya = this.boyalar.find(b => b.kod === k.renkKod);
            const merkezY = this.carkTabanY - k.tMerkez * yukseklik;
            const kusakBoy = k.genislik * yukseklik;
            const dIdx = Math.min(this.dilimSayisi - 1, Math.max(0, Math.round(k.tMerkez * (this.dilimSayisi - 1))));
            const R = this.yaricaplar[dIdx];

            // Henuz boyanmamissa soluk kursun kalem / komur tahrir rehberi goster
            if (!k.tamamlandi) {
                ctx.save();
                ctx.setLineDash([6, 6]);
                ctx.strokeStyle = boya.anaRenk;
                ctx.globalAlpha = 0.58;
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(cx - R - 10, merkezY - kusakBoy * 0.42);
                ctx.lineTo(cx + R + 10, merkezY - kusakBoy * 0.42);
                ctx.moveTo(cx - R - 10, merkezY + kusakBoy * 0.42);
                ctx.lineTo(cx + R + 10, merkezY + kusakBoy * 0.42);
                ctx.stroke();
                ctx.restore();
            }

            if (k.doluluk <= 0.01) return;

            ctx.save();
            ctx.globalAlpha = Math.min(1, 0.25 + k.doluluk * 0.75);

            // Alt ve ust ince kobalt/mercan cetvel cizgileri
            ctx.strokeStyle = boya.koyuRenk;
            ctx.lineWidth = 2.6;
            const genisletme = R * k.doluluk;
            ctx.beginPath();
            ctx.moveTo(cx - genisletme, merkezY - kusakBoy * 0.38);
            ctx.lineTo(cx + genisletme, merkezY - kusakBoy * 0.38);
            ctx.moveTo(cx - genisletme, merkezY + kusakBoy * 0.38);
            ctx.lineTo(cx + genisletme, merkezY + kusakBoy * 0.38);
            ctx.stroke();

            // Govde etrafinda 3B silindirik perspektifle donen 8 geleneksel Iznik motifi!
            const motifAdet = 8;
            const cizilecekAdet = Math.ceil(motifAdet * k.doluluk);
            for (let m = 0; m < cizilecekAdet; m++) {
                const phi = this.carkAcisi + (m * Math.PI * 2) / motifAdet;
                const onYuz = Math.cos(phi);
                if (onYuz <= -0.05) continue; // Arka yuzde kalanlar gorunmez!

                const mx = cx + Math.sin(phi) * (R * 0.88);
                const perspektifDaralma = Math.max(0.18, onYuz);
                const olcekY = Math.min(1.15, kusakBoy / 56);

                ctx.save();
                ctx.translate(mx, merkezY);
                ctx.scale(perspektifDaralma * olcekY, olcekY);
                this.iznikMotifiCiz(ctx, k.motif, boya);
                ctx.restore();
            }

            ctx.restore();
        });

        // Boyanmamis kusaklarin sol kenarina hangi renk gerektigini gosteren zarif rozet (kesilmemesi icin disarida)
    }

    iznikMotifiCiz(ctx, tip, boya) {
        if (tip === 'lale') {
            // Geleneksel Sivri Uclu Iznik Mercan Lalesi + Firuze Yapraklar
            ctx.strokeStyle = '#147A7E';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(0, 18); ctx.quadraticCurveTo(-12, 6, -9, -12);
            ctx.moveTo(0, 18); ctx.quadraticCurveTo(12, 6, 9, -12);
            ctx.stroke();

            ctx.fillStyle = boya.anaRenk;
            ctx.strokeStyle = '#102542';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(0, -21);
            ctx.bezierCurveTo(10, -8, 9, 8, 0, 14);
            ctx.bezierCurveTo(-9, 8, -10, -8, 0, -21);
            ctx.fill();
            ctx.stroke();

            // Ic beyaz tahrir damlasi
            ctx.fillStyle = '#FAF3E3';
            ctx.beginPath();
            ctx.ellipse(0, 1, 2.6, 6, 0, 0, Math.PI * 2);
            ctx.fill();
        } else if (tip === 'karanfil') {
            // Iznik Yelpaze Karanfili
            ctx.fillStyle = boya.anaRenk;
            ctx.strokeStyle = boya.koyuRenk;
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.moveTo(0, 14);
            ctx.lineTo(-12, -4);
            ctx.arc(-6, -8, 6, Math.PI, 0);
            ctx.arc(0, -10, 6, Math.PI, 0);
            ctx.arc(6, -8, 6, Math.PI, 0);
            ctx.lineTo(12, -4);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
        } else {
            // Halic Isi Rumi Dalga & Penc Motifi
            ctx.strokeStyle = boya.anaRenk;
            ctx.lineWidth = 2.8;
            ctx.beginPath();
            ctx.arc(0, 0, 9, 0, Math.PI * 1.65);
            ctx.stroke();
            ctx.fillStyle = '#C8372D';
            ctx.beginPath();
            ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    hedefKalipCiz(ctx) {
        const siparis = this.siparisler[this.siparisIndeks];
        const dilimBoy = siparis.yukseklikPx / (this.dilimSayisi - 1);
        const cx = this.carkMerkezX;

        ctx.save();
        // Kalip dis isik halesi
        [-1, 1].forEach(yon => {
            ctx.beginPath();
            for (let i = 0; i < this.dilimSayisi; i++) {
                const x = cx + yon * this.hedefYaricaplar[i];
                const y = this.carkTabanY - i * dilimBoy;
                if (i === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.strokeStyle = this.kalipUyumu >= 85
                ? 'rgba(130, 240, 170, 0.92)'
                : 'rgba(255, 224, 138, 0.88)';
            ctx.lineWidth = 3.2;
            ctx.setLineDash([9, 6]);
            ctx.lineDashOffset = -this.gecenSure * 18;
            ctx.stroke();
        });
        ctx.setLineDash([]);

        // Farkin buyuk oldugu bolgelerde oyuncuya sezgisel itme/cekme ok ipuclari goster
        [10, 22, 34].forEach(idx => {
            if (idx >= this.dilimSayisi) return;
            const fark = this.yaricaplar[idx] - this.hedefYaricaplar[idx];
            if (Math.abs(fark) < 12) return;
            const y = this.carkTabanY - idx * dilimBoy;
            const sagX = cx + Math.max(this.yaricaplar[idx], this.hedefYaricaplar[idx]) + 24;
            ctx.fillStyle = 'rgba(255, 232, 166, 0.86)';
            ctx.font = '700 15px "Plus Jakarta Sans", sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText(fark > 0 ? '◀ İçe Bastır' : '▶ Dışa Çek', sagX, y + 5);
        });

        ctx.restore();
    }

    suTasiCiz(ctx) {
        const { x, y, r } = this.suTasi;
        ctx.save();

        // Tezgah golgesi
        ctx.fillStyle = 'rgba(0,0,0,0.48)';
        ctx.beginPath();
        ctx.ellipse(x, y + 18, r + 8, 22, 0, 0, Math.PI * 2);
        ctx.fill();

        // Dövme Bakır / Pirinç Su Tası Gövdesi
        const bakir = ctx.createLinearGradient(x - r, y, x + r, y);
        bakir.addColorStop(0, '#5E3219');
        bakir.addColorStop(0.38, '#C87D44');
        bakir.addColorStop(0.68, '#F2B872');
        bakir.addColorStop(1, '#4A2511');
        ctx.fillStyle = bakir;
        ctx.beginPath();
        ctx.ellipse(x, y + 8, r, 24, 0, 0, Math.PI * 2);
        ctx.fill();

        // Berrak Su Yuzeyi
        ctx.fillStyle = '#2B7B8C';
        ctx.strokeStyle = '#E2BE74';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(x, y - 2, r - 6, 19, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Dogal Deniz Sungeri
        ctx.fillStyle = '#D9A44E';
        ctx.beginPath();
        ctx.ellipse(x + 8, y - 5, 22, 13, -0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#A67428';
        [[-5, -6], [6, -9], [15, -3], [2, -1]].forEach(([dx, dy]) => {
            ctx.beginPath(); ctx.arc(x + 8 + dx, y + dy, 2.2, 0, Math.PI * 2); ctx.fill();
        });

        // Etiket
        ctx.fillStyle = this.nem < 30 ? '#8CE8FF' : '#F4EFE4';
        ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Islak Sünger [SPACE]', x, y + 44);
        ctx.restore();
    }

    boyaKaseleriCiz(ctx) {
        this.boyalar.forEach((b, i) => {
            const secili = (i === this.seciliBoyaIndeks);
            ctx.save();

            // Golge
            ctx.fillStyle = 'rgba(0,0,0,0.46)';
            ctx.beginPath();
            ctx.ellipse(b.x, b.y + 14, 38, 15, 0, 0, Math.PI * 2);
            ctx.fill();

            // Secili altin halka
            if (secili) {
                ctx.strokeStyle = '#FFE494';
                ctx.lineWidth = 3.2;
                ctx.beginPath();
                ctx.ellipse(b.x, b.y + 4, 43, 21, 0, 0, Math.PI * 2);
                ctx.stroke();
            }

            // Seramik Kase Disi
            ctx.fillStyle = '#EDE4D3';
            ctx.strokeStyle = '#8F7E68';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.ellipse(b.x, b.y + 4, 35, 16, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Parlak Mineral Pigment
            const pig = ctx.createRadialGradient(b.x - 8, b.y - 4, 3, b.x, b.y, 28);
            pig.addColorStop(0, b.parlakRenk);
            pig.addColorStop(1, b.anaRenk);
            ctx.fillStyle = pig;
            ctx.beginPath();
            ctx.ellipse(b.x, b.y, 28, 11.5, 0, 0, Math.PI * 2);
            ctx.fill();

            // Tus ve Isim Etiketi
            ctx.fillStyle = secili ? '#FFE494' : 'rgba(244, 239, 228, 0.82)';
            ctx.font = secili ? '700 12.5px "Plus Jakarta Sans", sans-serif' : '600 12px "Plus Jakarta Sans", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(`[${b.tus}] ${b.ad.split(' ')[0]}`, b.x, b.y + 38);
            ctx.restore();
        });

        // Boyama asamasinda her kusagin yaninda hangi boya gerektigini gosteren zarif isaretci
        if (this.asama === 'boyama') {
            const siparis = this.siparisler[this.siparisIndeks];
            this.kusakDurumlari.forEach(k => {
                if (k.tamamlandi) return;
                const b = this.boyalar.find(x => x.kod === k.renkKod);
                const y = this.carkTabanY - k.tMerkez * siparis.yukseklikPx;
                const dIdx = Math.min(this.dilimSayisi - 1, Math.round(k.tMerkez * (this.dilimSayisi - 1)));
                const etiketX = this.carkMerkezX - this.yaricaplar[dIdx] - 128;

                ctx.save();
                ctx.fillStyle = 'rgba(18, 12, 8, 0.84)';
                ctx.strokeStyle = b.parlakRenk;
                ctx.lineWidth = 1.8;
                ctx.beginPath();
                ctx.roundRect(etiketX - 58, y - 15, 116, 30, 15);
                ctx.fill();
                ctx.stroke();

                ctx.fillStyle = b.parlakRenk;
                ctx.beginPath();
                ctx.arc(etiketX - 40, y, 7, 0, Math.PI * 2);
                ctx.fill();

                ctx.fillStyle = '#FAF5EB';
                ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
                ctx.textAlign = 'left';
                ctx.fillText(`[${b.tus}] %${Math.round(k.doluluk * 100)}`, etiketX - 26, y + 4);
                ctx.restore();
            });
        }
    }

    atolyePanelleriCiz(ctx) {
        const siparis = this.siparisler[this.siparisIndeks];

        // 1. Ust Usta Konusma ve Siparis Bandi
        ctx.save();
        ctx.fillStyle = 'rgba(16, 10, 7, 0.82)';
        ctx.strokeStyle = 'rgba(226, 190, 116, 0.42)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(250, 78, 780, 56, 14);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#E2BE74';
        ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(siparis.baslik.toLocaleUpperCase('tr-TR'), 640, 98);

        ctx.fillStyle = '#FAF5EB';
        ctx.font = '500 14.5px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(this.ustaMesaji, 640, 121);

        // 2. Sol Ust Gosterge Karti (Kalip Uyumu + Kil Nemi + Stres)
        if (this.asama === 'sekillendirme') {
            ctx.fillStyle = 'rgba(16, 10, 7, 0.80)';
            ctx.strokeStyle = 'rgba(226, 190, 116, 0.35)';
            ctx.beginPath();
            ctx.roundRect(42, 148, 224, 128, 14);
            ctx.fill();
            ctx.stroke();

            this.cubukCiz(ctx, 58, 174, 192, 'Kalıp Uyumu', this.kalipUyumu,
                this.kalipUyumu >= 85 ? '#6BE39B' : '#E2BE74');
            this.cubukCiz(ctx, 58, 214, 192, 'Kil Nemi', this.nem,
                this.nem < 28 ? '#FF8B7A' : '#58C4E6');
            this.cubukCiz(ctx, 58, 254, 192, 'Çark Dengesi', Math.max(0, 100 - this.stres),
                this.stres > 60 ? '#FF6B5E' : '#C89B42');
        }

        // 3. Sag Ust "Sirlamaya Gec ->" Altin Dugmesi (%84+ uyumda acilir)
        const btn = this.ustalikButonu;
        if (btn.gorunur && this.asama === 'sekillendirme') {
            const grad = ctx.createLinearGradient(btn.x, btn.y, btn.x, btn.y + btn.h);
            grad.addColorStop(0, '#E2BE74');
            grad.addColorStop(1, '#A87928');
            ctx.fillStyle = grad;
            ctx.strokeStyle = '#FFF3CE';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.roundRect(btn.x, btn.y, btn.w, btn.h, 12);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#1C1108';
            ctx.font = '800 14.5px "Plus Jakarta Sans", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('Sırlamaya Geç →', btn.x + btn.w / 2, btn.y + 28);
        }

        ctx.restore();
    }

    cubukCiz(ctx, x, y, w, etiket, deger, renk) {
        ctx.fillStyle = '#EAE0CE';
        ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(etiket, x, y - 6);
        ctx.textAlign = 'right';
        ctx.fillStyle = renk;
        ctx.fillText(`%${Math.round(deger)}`, x + w, y - 6);

        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.beginPath();
        ctx.roundRect(x, y, w, 9, 5);
        ctx.fill();

        ctx.fillStyle = renk;
        ctx.beginPath();
        ctx.roundRect(x, y, Math.max(4, (w * Math.min(100, Math.max(0, deger))) / 100), 9, 5);
        ctx.fill();
    }

    zanaatImleciCiz(ctx) {
        if (this.fareY < 75 || this.fareY > 665) return;
        ctx.save();
        ctx.translate(this.fareX, this.fareY);

        if (this.asama === 'sekillendirme') {
            // Ahsap Simsir Sistire (Usta SekillendirmeBicagi)
            const solMu = this.fareX < this.carkMerkezX;
            ctx.scale(solMu ? 1 : -1, 1);
            ctx.rotate(this.fareBasili ? 0.18 : 0.05);
            ctx.fillStyle = '#C48A47';
            ctx.strokeStyle = '#3D2210';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.quadraticCurveTo(-24, -14, -36, 4);
            ctx.quadraticCurveTo(-24, 18, 0, 10);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
        } else if (this.asama === 'boyama') {
            // Samur Cini Fircasi (Ucu Secili Mineral Boyali!)
            const boya = this.boyalar[this.seciliBoyaIndeks];
            ctx.rotate(-0.55);
            // Ahsap sap
            ctx.fillStyle = '#6E4124';
            ctx.fillRect(10, -3.5, 48, 7);
            // Pirinc bilezik
            ctx.fillStyle = '#E2BE74';
            ctx.fillRect(4, -4, 7, 8);
            // Boyali samur ucu
            ctx.fillStyle = boya.parlakRenk;
            ctx.beginPath();
            ctx.moveTo(-10, 0);
            ctx.quadraticCurveTo(-1, -6, 5, -4);
            ctx.lineTo(5, 4);
            ctx.quadraticCurveTo(-1, 6, -10, 0);
            ctx.fill();
        }

        ctx.restore();
    }
}

window.CiniOyunu = CiniOyunu;
