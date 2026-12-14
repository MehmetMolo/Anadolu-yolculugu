/**
 * Anadolu Yolculugu — RDR2 Sinematik Oyun Motoru:
 * - 2.39:1 Siyah Sinema Bantlari (Letterbox) & Merkezlenmis Film Altyazisi
 * - Eskitme RDR2 Fasil (Chapter) Gecis Kartlari
 * - Ken Burns Yavas Kamera Suzulusu + Canli Toz Isigi Katmani
 * - Harita Kamera Yakinlasmasi + Birinci Sahis 1968 Tren Kompartimani
 */
const durum = {
    kullanici: null,
    sehirler: [],
    seciliSehir: null,
    aktifOyun: null,
    trenMotoru: null,
    diyalogAnimId: null,
    yaziciTimer: null,
    yaziciToken: 0,
    aktifAltyaziMetin: '',
    yaziciBitisFn: null,
    diyalogKuyrugu: [],
    diyalogIndeks: 0,
    diyalogSahneKodu: 'dede',
    diyalogSonEtiket: 'Devam Et',
    diyalogBitisFn: null,
    sinemaTipi: null, // 'diyalog' | 'tren' | null
    dedeGirisAktif: false,
    dedeAcilisAsamasi: 'kapali', // 'genis-giris' | 'diyalog' | 'gecis' | 'kapali'
    dedeTimerlar: [],
    dedeKesmeTimer: null,
    dedeAktifDugumId: null,
    dedeAktifSesAnahtari: null,
    dedeSecimBekliyor: false,
    dedeKonusuyor: false,
    yaziciKonusuyor: false,
    hedefFareX: 0,
    hedefFareY: 0,
    fareX: 0,
    fareY: 0,
    filmGrenHazir: false,
    kamera: {
        x: 0,
        y: 0,
        scale: 1.055,
        rot: -0.35,
        hedefX: 0,
        hedefY: 0,
        hedefScale: 1.055,
        hedefRot: -0.35,
        driftX: -1.6,
        driftY: -0.5,
        driftScale: 0.065,
        driftRot: 0.42,
        hiz: 2.2,
        aciBaslangicSn: 0
    }
};

const SEHIR_GRAVUR_IKONLARI = {
    istanbul: `<svg viewBox="0 0 36 36" width="30" height="30" fill="none" stroke="#E2BE74" stroke-width="1.8"><path d="M5 23 L31 23 L27 29 L9 29 Z" fill="rgba(226,190,116,0.18)"/><rect x="10" y="16" width="16" height="7"/><rect x="15" y="10" width="5" height="6"/><path d="M4 32 Q11 29 18 32 T32 32"/></svg>`,
    iznik: `<svg viewBox="0 0 36 36" width="30" height="30" fill="none" stroke="#E2BE74" stroke-width="1.8"><path d="M14 7 H22 L20 13 C25 16 26 23 22 28 H14 C10 23 11 16 16 13 Z" fill="rgba(226,190,116,0.20)"/><path d="M22 13 C27 13 28 19 23 22"/><path d="M18 16 C20 19 20 22 18 25 C16 22 16 19 18 16 Z" fill="#E2BE74"/><line x1="12" y1="30" x2="24" y2="30"/></svg>`,
    kapadokya: `<svg viewBox="0 0 36 36" width="30" height="30" fill="none" stroke="#E2BE74" stroke-width="1.8"><path d="M18 5 C10 5 7 12 11 21 L14 25 L22 25 L25 21 C29 12 26 5 18 5 Z" fill="rgba(226,190,116,0.18)"/><path d="M18 5 V25"/><rect x="14" y="27" width="8" height="5"/></svg>`,
    gaziantep: `<svg viewBox="0 0 36 36" width="30" height="30" fill="none" stroke="#E2BE74" stroke-width="1.8"><polygon points="18,6 30,18 18,30 6,18" fill="rgba(226,190,116,0.18)"/><polygon points="18,11 25,18 18,25 11,18"/><circle cx="18" cy="18" r="2" fill="#E2BE74"/></svg>`,
    erzurum: `<svg viewBox="0 0 36 36" width="30" height="30" fill="none" stroke="#E2BE74" stroke-width="1.8"><polygon points="5,26 15,9 25,26" fill="rgba(226,190,116,0.18)"/><polygon points="15,26 23,13 31,26" fill="rgba(226,190,116,0.14)"/><polyline points="11.5,15 15,17.5 18.5,15"/><line x1="8" y1="31" x2="28" y2="25"/><line x1="8" y1="25" x2="28" y2="31"/></svg>`,
    kilitli: `<svg viewBox="0 0 36 36" width="26" height="26" fill="none" stroke="#9E9484" stroke-width="2"><rect x="9" y="16" width="18" height="14" rx="2"/><path d="M13 16 V12 A5 5 0 0 1 23 12 V16"/></svg>`
};

// Yeni RDR2 Ceviz Masa Kabartma Haritasina Birebir Kalibre Edilmis Koordinatlar
const RDR_HARITA_KONUMLARI = {
    istanbul:  { x: 25.5, y: 27.2 },
    iznik:     { x: 32.5, y: 44.8 },
    kapadokya: { x: 49.5, y: 52.0 },
    gaziantep: { x: 58.5, y: 67.5 },
    erzurum:   { x: 74.8, y: 38.2 }
};

const SAHNE_TABLOLARI = {
    dede:      '/img/sahne_dede.jpg',
    istanbul:  '/img/sahne_istanbul.jpg',
    iznik:     '/img/sahne_iznik.jpg',
    kapadokya: '/img/sahne_kapadokya.jpg',
    gaziantep: '/img/sahne_gaziantep.jpg',
    erzurum:   '/img/sahne_erzurum.svg'
};

const FASIL_BILGILERI = {
    giris:     { ust: 'GİRİŞ · BAHAR 1968',   baslik: 'MİRAS SANDIĞI',        alt: 'Tavan Arası — Seyyah Kemal Dede' },
    istanbul:  { ust: 'FASIL I · 1968',        baslik: 'DERSAADET İSTANBUL',   alt: 'Haydarpaşa İskelesi — Kaptan Haydar Reis' },
    iznik:     { ust: 'FASIL II · 1968',       baslik: 'İZNİK ÇİNİ OCAKLARI',  alt: 'Taş Çini Atölyesi — Çini Ustası İsmail Efendi' },
    kapadokya: { ust: 'FASIL III · 1968',      baslik: 'GÖREME ŞAFAĞI',        alt: 'Kapadokya Vadisi — Pilot Nevzat Usta' },
    gaziantep: { ust: 'FASIL IV · 1968',       baslik: 'ELMACI PAZARI',        alt: 'Bakırcılar Çarşısı — Baklavacı Mehmet Usta' },
    erzurum:   { ust: 'FASIL V · 1968',        baslik: 'PALANDÖKEN ZİRVESİ',   alt: 'Ejder Pisti Dağ Evi — Kayak Ustası Dursun Dadaş' },
    final:     { ust: 'SON FASIL',             baslik: 'YOLCULUK TAMAMLANDI',  alt: 'Anadolu Seyahatnamesi Mühürlendi' }
};

const KONTROL_IPUCLARI = {
    istanbul:  'A / D veya ← / → (veya Fare) ile dümen kır · W / S ile hız ayarla · [SPACE] Vapur Düdüğü · Altın Boğaz jetonlarını topla',
    iznik:     'Sol tık basılı tutarak dönen kili altın kalıba oturt · [SPACE] Islak Sünger · Boyamada [1-2-3] ile renk seçip kuşağa basılı tut',
    kapadokya: '[SPACE] / W / ↑ veya Sol Tık basılı tutarak brülör aleviyle yüksel · A / D veya ← / → (veya Fare) ile rüzgârda yönlen · Altın şafak halkalarını topla',
    gaziantep: 'Mehmet Usta\'nın parlattığı kâseleri sırayla aklında tut, ardından fareyle (veya 1-5 tuşlarıyla) aynı sırayla tıkla',
    erzurum:   'A / D veya ← / → ile kayakçıyı yönlendir · Kırmızı ve Mavi slalom bayraklarının arasından geçerek komboyu katla · Sıcak Çay ve Salep ile 5 sn kalkan kazan'
};

const TREN_SOZLERI = {
    istanbul:  'Haydarpaşa Garı\'nın mermer merdivenlerinde, deniz kokusu tren dumanına karışırdı evladım...',
    iznik:     'Tren Sapanca\'yı geçip İznik Gölü\'ne kıvrıldığında, çini fırınlarının çam kokulu dumanı vagonumuza dolardı evladım...',
    kapadokya: 'Anadolu Ekspresi bozkırı yararak ilerlerken, şafak vakti Erciyes\'in silueti ufukta belirirdi evladım...',
    gaziantep: 'Toroslar\'ı aşıp Güneydoğu\'ya indiğimizde, rüzgâr bile kavrulmuş fıstık ve bakır kokardı evladım...',
    erzurum:   'Doğu Ekspresi Fırat Vadisi\'ni tırmanıp Erzurum Ovası\'na çıktığında, Palandöken\'in bembeyaz zirvesi bulutları delerdi evladım...'
};

document.addEventListener('DOMContentLoaded', baslat);

// Evrensel Klavye Kisayollari (F: Tam Ekran | Sinema Modunda SPACE / ENTER / R / ESC)
window.addEventListener('keydown', (e) => {
    const etiket = (e.target && e.target.tagName) || '';
    if (etiket === 'INPUT' || etiket === 'SELECT' || etiket === 'TEXTAREA') return;

    if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        tamEkranDegistir();
        return;
    }

    if (!document.body.classList.contains('sinema-modu')) return;
    if (durum.dedeGirisAktif && durum.dedeSecimBekliyor && durum.dedeAcilisAsamasi === 'diyalog') {
        if (e.key === '1' || e.code === 'Digit1' || e.code === 'Numpad1') {
            e.preventDefault();
            dedeSecenekSec(0, e);
            return;
        }
        if (e.key === '2' || e.code === 'Digit2' || e.code === 'Numpad2') {
            e.preventDefault();
            dedeSecenekSec(1, e);
            return;
        }
    }
    if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        sinemaIlerle();
    } else if (e.code === 'Escape') {
        e.preventDefault();
        sinemaAtla();
    } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        sinemaSesiTekrarDinle();
    }
});

document.addEventListener('fullscreenchange', tamEkranDugmeleriniGuncelle);
document.addEventListener('webkitfullscreenchange', tamEkranDugmeleriniGuncelle);

// Dede Sinematik Girisi Icin Fare Hareketine Duyarli 3D Derinlik (Mouse-Move Parallax)
window.addEventListener('mousemove', (e) => {
    if (!durum.dedeGirisAktif) return;
    const gx = Math.max(1, window.innerWidth);
    const gy = Math.max(1, window.innerHeight);
    durum.hedefFareX = Math.max(-1, Math.min(1, (e.clientX / gx - 0.5) * 2));
    durum.hedefFareY = Math.max(-1, Math.min(1, (e.clientY / gy - 0.5) * 2));
}, { passive: true });

async function baslat() {
    sesDugmesiGuncelle();
    tamEkranDugmeleriniGuncelle();
    geceModuUygula();
    durum.trenMotoru = new TrenYolculuguSahnesi(document.getElementById('trenCanvas'));

    Object.values(SAHNE_TABLOLARI).forEach(yol => { const i = new Image(); i.src = yol; });

    // Sadece oturum yokken index.html'e don (arayuz hatalarinda asla sonsuz donguye girme!)
    try {
        durum.kullanici = await api.get('/api/ben');
        durum.sehirler = await api.get('/api/sehirler');
    } catch (_) {
        window.location.href = '/index.html';
        return;
    }

    erzurumVerileriniBirlestir();
    if (window.magaza) window.magaza.senkronizeEt();
    sehirKoordinatlariniKalibreEt();
    ustCubuguGuncelle();
    haritayiCiz();

    const sinematikGoruldu = 'anadolu_sinematik_intro_v3_' + durum.kullanici.id;
    if (!durum.kullanici.acilisGoruldu || !localStorage.getItem(sinematikGoruldu)) {
        dedeAcilisSahnesiniOynat(false);
    } else {
        sahneGoster('sahneHarita');
    }
}

function sehirKoordinatlariniKalibreEt() {
    durum.sehirler = durum.sehirler.map(s => {
        const k = RDR_HARITA_KONUMLARI[s.kod];
        return k ? { ...s, haritaX: k.x, haritaY: k.y } : s;
    });
}

function erzurumDepoAnahtari() {
    const id = (durum.kullanici && durum.kullanici.id) ? durum.kullanici.id : 'misafir';
    return 'anadolu_erzurum_kayit_' + id;
}

function erzurumKayitGetir() {
    try {
        const ham = localStorage.getItem(erzurumDepoAnahtari());
        if (ham) return JSON.parse(ham);
    } catch (_) {}
    return {
        muhurlu: false,
        enIyiYildiz: 0,
        enYuksekPuan: 0,
        eklenenPara: 0,
        sonTarih: ''
    };
}

function erzurumKayitSakla(kayit) {
    try {
        localStorage.setItem(erzurumDepoAnahtari(), JSON.stringify(kayit));
    } catch (_) {}
}

function erzurumVerileriniBirlestir() {
    if (!durum.kullanici || !Array.isArray(durum.sehirler)) return;
    const sunucudaVar = durum.sehirler.some(s => (s.kod || '').toLowerCase() === 'erzurum' && !s._yerelErzurum);
    if (sunucudaVar) return;

    const kayit = erzurumKayitGetir();
    const mevcutIndeks = durum.sehirler.findIndex(s => s._yerelErzurum);

    if (!durum.kullanici._erzurumBirlestirildi) {
        const temelSehirSayisi = mevcutIndeks >= 0 ? durum.sehirler.length - 1 : durum.sehirler.length;
        durum.kullanici.para = (durum.kullanici.para || 0) + (kayit.eklenenPara || 0);
        durum.kullanici.toplamSehirSayisi = (durum.kullanici.toplamSehirSayisi || temelSehirSayisi) + 1;
        durum.kullanici.toplamYildiz = (durum.kullanici.toplamYildiz || 0) + (kayit.enIyiYildiz || 0);
        durum.kullanici.muhurSayisi = (durum.kullanici.muhurSayisi || 0) + (kayit.muhurlu ? 1 : 0);
        durum.kullanici._erzurumBirlestirildi = true;
    }

    const erzurumDuragi = {
        _yerelErzurum: true,
        kod: 'erzurum',
        ad: 'Erzurum',
        bolge: 'Doğu Anadolu',
        oyunAdi: 'Palandöken Slalom',
        haritaX: RDR_HARITA_KONUMLARI.erzurum.x,
        haritaY: RDR_HARITA_KONUMLARI.erzurum.y,
        yolUcreti: 0,
        kilitli: false,
        muhurlu: !!kayit.muhurlu,
        enIyiYildiz: kayit.enIyiYildiz || 0,
        enYuksekPuan: kayit.enYuksekPuan || 0,
        hatiraAdi: 'Oltu Taşı Tespih ve Kayak Rozeti',
        hatiraIkonu: 'kayak'
    };

    if (mevcutIndeks >= 0) {
        durum.sehirler[mevcutIndeks] = erzurumDuragi;
    } else {
        durum.sehirler.push(erzurumDuragi);
    }
}

function erzurumSonucHesaplaVeKaydet(sonucVerisi) {
    const kayit = erzurumKayitGetir();
    const puan = Math.max(0, Math.round(sonucVerisi.puan || 0));
    const basarili = !!sonucVerisi.basarili;

    let yildiz = 0;
    if (basarili) {
        if (puan >= 1100 || (puan >= 850 && (sonucVerisi.kalanCan || 0) >= 3)) {
            yildiz = 3;
        } else if (puan >= 500) {
            yildiz = 2;
        } else {
            yildiz = 1;
        }
    }

    const geceAktif = !!(
        sonucVerisi.geceModu ||
        sonucVerisi.altinCarpani === 2 ||
        geceModuAktifMi()
    );
    const altinCarpani = geceAktif ? 2 : 1;
    const hamToplananAltin = typeof sonucVerisi.hamToplananAltin === 'number'
        ? Math.max(0, sonucVerisi.hamToplananAltin)
        : (geceAktif
            ? Math.floor(Math.max(0, sonucVerisi.toplananAltin || 0) / 2)
            : Math.max(0, sonucVerisi.toplananAltin || 0));

    const memleket = ((durum.kullanici && durum.kullanici.memleket) || '').trim().toLocaleLowerCase('tr-TR');
    const temelMemleketBonusu = (basarili && memleket === 'erzurum') ? 20 : 0;
    const temelHarclik = basarili
        ? (25 + yildiz * 15 + Math.min(30, Math.floor(puan / 70)) + hamToplananAltin)
        : Math.min(12, Math.floor(puan / 120));
    const memleketBonusu = temelMemleketBonusu * altinCarpani;
    const kazanilanPara = (temelHarclik * altinCarpani) + memleketBonusu;

    const yeniMuhur = basarili && !kayit.muhurlu;
    if (basarili) {
        kayit.muhurlu = true;
        kayit.enIyiYildiz = Math.max(kayit.enIyiYildiz || 0, yildiz);
        kayit.sonTarih = new Date().toLocaleDateString('tr-TR');
    }
    kayit.enYuksekPuan = Math.max(kayit.enYuksekPuan || 0, puan);
    kayit.eklenenPara = (kayit.eklenenPara || 0) + kazanilanPara;
    erzurumKayitSakla(kayit);

    let ustaYorumu;
    if (!basarili) {
        ustaYorumu = geceAktif
            ? 'Palandöken\'in gece ayazı ve hızlı pisti çetin çıktı dadaş! Sıcak bir çay içip kafa lambanı yak, yıldızların altında yeniden süzülelim.'
            : 'Palandöken\'in dik yamacı bugün biraz çetin çıktı dadaş! Bir bardak sıcak çay içip soluklan, bayrakların arasından yeniden süzülelim.';
    } else if (yildiz === 3) {
        ustaYorumu = geceAktif
            ? 'Maşallah dadaş! Zifiri yıldızlı gecede Ejder Pisti\'ni kafa lambasıyla rüzgâr gibi yardın, çifte altın ödülünü sonuna kadar hak ettin!'
            : 'Maşallah dadaş! Rahmetli Kemal deden gibi Ejder Pisti\'ni rüzgâr olup yardın, tek bayrak kaçırmadan zirveden indin!';
    } else if (yildiz === 2) {
        ustaYorumu = 'Bileğine sağlık gezgin! Palandöken\'in karında güzel slalom yaptın, komboları biraz daha artırırsan üç yıldız senindir.';
    } else {
        ustaYorumu = 'Sağ salim bitiş çizgisine vardın evladım! Erzurum pasaport mührünü ve Oltu taşı yadigârını anasının ak sütü gibi hak ettin.';
    }

    const digerSehirlerMuhurlu = Array.isArray(durum.sehirler) &&
        durum.sehirler.filter(s => s.kod !== 'erzurum').every(s => s.muhurlu);

    return {
        basarili,
        yildiz,
        puan,
        kazanilanPara,
        memleketBonusu,
        geceModu: geceAktif,
        altinCarpani,
        yeniMuhur,
        hatiraAdi: 'Oltu Taşı Tespih ve Kayak Rozeti',
        ustaYorumu,
        yolculukTamamlandi: !!(kayit.muhurlu && digerSehirlerMuhurlu)
    };
}

function ustCubuguGuncelle() {
    const k = durum.kullanici;
    if (!k) return;
    document.getElementById('ustOyuncuAdi').textContent = k.kullaniciAdi;
    document.getElementById('ustOyuncuMemleket').textContent = `Memleket: ${k.memleket}`;
    document.getElementById('ustPara').textContent = window.magaza ? window.magaza.bakiyeGetir() : k.para;
    if (window.magaza) window.magaza.hudBakiyeGuncelle();
    document.getElementById('ustYildiz').textContent = `${k.toplamYildiz}/${k.toplamSehirSayisi * 3}`;
    document.getElementById('ustMuhur').textContent = `${k.muhurSayisi}/${k.toplamSehirSayisi}`;

    document.getElementById('adminBaglantisi').style.display = k.rol === 'ADMIN' ? 'inline-flex' : 'none';
    document.getElementById('finalHaritaDugmesi').style.display =
        (k.toplamSehirSayisi > 0 && k.muhurSayisi >= k.toplamSehirSayisi) ? 'inline-flex' : 'none';
}

/**
 * RDR2 Tarzi Fasil (Chapter) Gecis Karti Gosterimi
 */
function fasilGecisiYap(fasilAnahtari, hazirlikFn, sureMs = 2150) {
    const f = FASIL_BILGILERI[fasilAnahtari] || {
        ust: 'ANADOLU YOLCULUĞU · 1968',
        baslik: fasilAnahtari,
        alt: ''
    };
    const perde = document.getElementById('fasilPerdesi');
    document.getElementById('fasilUstEtiket').textContent = f.ust;

    // Harf acilma animasyonunu sifirla
    const baslikEl = document.getElementById('fasilAnaBaslik');
    baslikEl.style.animation = 'none';
    baslikEl.offsetHeight;
    baslikEl.style.animation = '';
    baslikEl.textContent = f.baslik;

    document.getElementById('fasilAltMekan').textContent = f.alt;
    perde.classList.add('aktif');
    document.body.classList.add('fasil-gecis-aktif');

    setTimeout(() => {
        if (hazirlikFn) hazirlikFn();
        setTimeout(() => {
            perde.classList.remove('aktif');
            document.body.classList.remove('fasil-gecis-aktif');
        }, Math.max(450, sureMs - 550));
    }, 550);
}

function kisaPerdeGecisi(hazirlikFn) {
    fasilGecisiYap({ ust: '', baslik: '', alt: '' }, hazirlikFn, 750);
}

function yaziciZamanlayiciTemizle() {
    durum.yaziciToken = (durum.yaziciToken || 0) + 1;
    if (durum.yaziciTimer !== null) {
        clearTimeout(durum.yaziciTimer);
        clearInterval(durum.yaziciTimer);
        durum.yaziciTimer = null;
    }
    durum.yaziciKonusuyor = false;
    const imlecEl = document.getElementById('rdrYaziciImlec');
    if (imlecEl) imlecEl.classList.remove('aktif');
}

function dedeKesmeTemizle() {
    if (durum.dedeKesmeTimer !== null) {
        clearTimeout(durum.dedeKesmeTimer);
        durum.dedeKesmeTimer = null;
    }
    const kesmeEl = document.getElementById('dedeKesmePerdesi');
    if (kesmeEl) kesmeEl.classList.remove('aktif');
}

function dedeTimerlariTemizle() {
    dedeKesmeTemizle();
    if (Array.isArray(durum.dedeTimerlar)) {
        durum.dedeTimerlar.forEach(t => clearTimeout(t));
        durum.dedeTimerlar = [];
    }
}

function dedeZamanla(fn, sureMs) {
    const id = setTimeout(fn, sureMs);
    durum.dedeTimerlar.push(id);
    return id;
}

function dedeSinematikKipiTemizle() {
    dedeTimerlariTemizle();
    yaziciZamanlayiciTemizle();
    durum.yaziciBitisFn = null;
    durum.dedeGirisAktif = false;
    durum.dedeAcilisAsamasi = 'kapali';
    durum.dedeAktifDugumId = null;
    durum.dedeAktifSesAnahtari = null;
    durum.dedeSecimBekliyor = false;
    durum.dedeKonusuyor = false;

    document.body.classList.remove('dede-giris-kipi');
    const diyalogEl = document.getElementById('sahneDiyalog');
    if (diyalogEl) diyalogEl.classList.remove('dede-sinematik-sahne');
    const baslikEl = document.getElementById('dedeFilmAcilisBaslik');
    if (baslikEl) baslikEl.classList.remove('goster');
    const rigEl = document.getElementById('dedeKameraRig');
    if (rigEl) rigEl.classList.remove('odak-pasaport', 'odak-final', 'odak-dalis');
    const yanitBtn = document.getElementById('dedeOyuncuYanitBtn');
    if (yanitBtn) yanitBtn.classList.remove('final-altin', 'gizli');
    const secenekGrup = document.getElementById('dedeSecenekGrubu');
    if (secenekGrup) secenekGrup.classList.remove('aktif', 'gorunur');
    const sesBtn = document.getElementById('rdrSesDinleBtn');
    if (sesBtn) sesBtn.style.display = '';
}

function sahneGoster(sahneId) {
    if (durum.sonucDublajTimer) {
        clearTimeout(durum.sonucDublajTimer);
        durum.sonucDublajTimer = null;
    }
    if (sahneId !== 'sahneDiyalog' && durum.dedeGirisAktif) {
        dedeSinematikKipiTemizle();
    }
    if (durum.aktifOyun && sahneId !== 'sahneOyun') {
        durum.aktifOyun.durdur();
        durum.aktifOyun = null;
        ses.ortamSesiDurdur();
        ses.konusmayiDurdur();
    }
    if (durum.trenMotoru && sahneId !== 'sahneTren') {
        durum.trenMotoru.durdur();
        ses.konusmayiDurdur();
    }
    if (durum.diyalogAnimId && sahneId !== 'sahneDiyalog') {
        cancelAnimationFrame(durum.diyalogAnimId);
        durum.diyalogAnimId = null;
        ses.konusmayiDurdur();
    }

    // Sadece Ara Sahne (Diyalog) ve Tren Yolculugunda RDR2 Letterbox Sinema Modu acilir
    const sinemaMi = (sahneId === 'sahneDiyalog' || sahneId === 'sahneTren');
    document.body.classList.toggle('sinema-modu', sinemaMi);
    document.body.classList.toggle('oyun-modu', sahneId === 'sahneOyun');
    document.body.classList.toggle('harita-modu', sahneId === 'sahneHarita');
    if (sahneId === 'sahneHarita' || sahneId === 'sahnePasaport' || sahneId === 'sahneSiralama') {
        document.body.classList.remove('sefer-basliyor');
    }
    if (!sinemaMi) {
        yaziciZamanlayiciTemizle();
        durum.sinemaTipi = null;
    }

    if (sahneId === 'sahneHarita') {
        const dunya = document.getElementById('haritaKameraDunya');
        dunya.style.transform = 'scale(1)';
        dunya.style.filter = '';
        geceModuUygula();
    }

    document.querySelectorAll('.sahne').forEach(el => el.classList.remove('aktif'));
    const hedef = document.getElementById(sahneId);
    if (hedef) hedef.classList.add('aktif');
}

function haritayaDon() {
    ses.tiklama();
    ses.konusmayiDurdur();
    document.querySelectorAll('.sahne').forEach(el => el.classList.remove('aktif'));
    sahneGoster('sahneHarita');
}

// ============================================================
// RDR2 SINEMA ARA SAHNE VE SIFIR TİTREMELİ (TYPEWRITER) ALTYAZI MOTORU
// ============================================================
function altyaziParcalariniGetir() {
    const kapsayici = document.getElementById('rdrAltyaziMetin');
    if (!kapsayici) return null;

    let gorunenEl = document.getElementById('rdrAltyaziGorunen');
    let imlecEl = document.getElementById('rdrYaziciImlec');
    let gizliEl = document.getElementById('rdrAltyaziGizli');

    if (!gorunenEl || !gizliEl || !imlecEl) {
        kapsayici.textContent = '';
        gorunenEl = document.createElement('span');
        gorunenEl.id = 'rdrAltyaziGorunen';

        imlecEl = document.createElement('span');
        imlecEl.id = 'rdrYaziciImlec';
        imlecEl.className = 'rdr-yazici-imlec';
        imlecEl.setAttribute('aria-hidden', 'true');

        gizliEl = document.createElement('span');
        gizliEl.id = 'rdrAltyaziGizli';
        gizliEl.className = 'rdr-altyazi-gizli';
        gizliEl.setAttribute('aria-hidden', 'true');

        kapsayici.appendChild(gorunenEl);
        kapsayici.appendChild(imlecEl);
        kapsayici.appendChild(gizliEl);
    }
    return { gorunenEl, imlecEl, gizliEl };
}

function yaziciyiAnindaTamamla() {
    yaziciZamanlayiciTemizle();
    const parcalar = altyaziParcalariniGetir();
    if (parcalar) {
        parcalar.gorunenEl.textContent = durum.aktifAltyaziMetin || '';
        parcalar.gizliEl.textContent = '';
        parcalar.imlecEl.classList.remove('aktif');
    }
    if (typeof durum.yaziciBitisFn === 'function') {
        const bitis = durum.yaziciBitisFn;
        durum.yaziciBitisFn = null;
        bitis();
    }
}

function rdrAltyaziAyarla(konusanAd, metin, ileriEtiket = 'Devam Et', harfGecikmeMs = 22, bitisFn = null) {
    // Yeni cümleye geçerken eski zamanlayıcıyı mutlaka iptal et (sıfır çakışma / sıfır titreme)
    yaziciZamanlayiciTemizle();

    const adEl = document.getElementById('rdrKonusanAd');
    if (adEl) adEl.textContent = konusanAd ? `${konusanAd}:` : '';
    const etiketEl = document.getElementById('rdrIleriEtiket');
    if (etiketEl) etiketEl.textContent = ileriEtiket;

    const tamMetin = String(metin || '');
    durum.aktifAltyaziMetin = tamMetin;
    durum.yaziciBitisFn = typeof bitisFn === 'function' ? bitisFn : null;

    const parcalar = altyaziParcalariniGetir();
    if (!parcalar) return;

    const { gorunenEl, imlecEl, gizliEl } = parcalar;

    if (!tamMetin) {
        gorunenEl.textContent = '';
        gizliEl.textContent = '';
        imlecEl.classList.remove('aktif');
        if (durum.yaziciBitisFn) {
            const cb = durum.yaziciBitisFn;
            durum.yaziciBitisFn = null;
            cb();
        }
        return;
    }

    if (harfGecikmeMs <= 0) {
        gorunenEl.textContent = tamMetin;
        gizliEl.textContent = '';
        imlecEl.classList.remove('aktif');
        if (durum.yaziciBitisFn) {
            const cb = durum.yaziciBitisFn;
            durum.yaziciBitisFn = null;
            cb();
        }
        return;
    }

    // Ön-ölçümlü çift span: metnin son satır kırılımları ilk karede kilitlenir, kelimeler asla zıplamaz
    gorunenEl.textContent = '';
    gizliEl.textContent = tamMetin;
    imlecEl.classList.add('aktif');
    durum.yaziciKonusuyor = true;

    const aktifToken = durum.yaziciToken;
    const toplamUzunluk = tamMetin.length;
    const gecikme = Math.max(10, harfGecikmeMs);
    let harf = 0;

    const harfAdimi = () => {
        if (durum.yaziciToken !== aktifToken) return;
        harf += 1;
        gorunenEl.textContent = tamMetin.slice(0, harf);
        gizliEl.textContent = tamMetin.slice(harf);

        if (harf % 3 === 0) ses.konusmaTik();

        if (harf >= toplamUzunluk) {
            durum.yaziciTimer = null;
            durum.yaziciKonusuyor = false;
            imlecEl.classList.remove('aktif');
            if (durum.yaziciBitisFn) {
                const cb = durum.yaziciBitisFn;
                durum.yaziciBitisFn = null;
                cb();
            }
            return;
        }
        durum.yaziciTimer = setTimeout(harfAdimi, gecikme);
    };

    durum.yaziciTimer = setTimeout(harfAdimi, gecikme);
}

function diyalogBaslat(gorselAnahtari, konusanKisaAd, satirlar, sonDugmeMetni, bitisFn, sesOnEki) {
    dedeSinematikKipiTemizle();
    durum.sinemaTipi = 'diyalog';
    durum.diyalogKuyrugu = satirlar;
    durum.diyalogIndeks = 0;
    durum.diyalogKonusanAd = konusanKisaAd;
    durum.diyalogSahneKodu = sesOnEki || gorselAnahtari || 'dede';
    durum.diyalogSonEtiket = sonDugmeMetni || 'Devam Et';
    durum.diyalogBitisFn = bitisFn;

    const resimEl = document.getElementById('diyalogSahneResmi');
    const gorselYolu = SAHNE_TABLOLARI[gorselAnahtari] || SAHNE_TABLOLARI.dede;
    resimEl.style.backgroundImage = `url('${gorselYolu}')`;
    resimEl.style.animation = 'none';
    resimEl.offsetHeight;
    resimEl.style.animation = '';

    sahneGoster('sahneDiyalog');
    sinematikTozKatmaniBaslat();
    diyalogSatiriniOynat(0);
}

function diyalogSatiriniOynat(indeks) {
    ses.konusmayiDurdur();
    const metin = durum.diyalogKuyrugu[indeks] || '';
    const sonMu = indeks >= durum.diyalogKuyrugu.length - 1;
    rdrAltyaziAyarla(durum.diyalogKonusanAd, metin, sonMu ? durum.diyalogSonEtiket : 'Devam Et', 18);

    const dublajAnahtari = `${durum.diyalogSahneKodu}_${indeks + 1}`;
    ses.dublajOynat(dublajAnahtari);
}

// ============================================================
// DEDE GİRİŞ SAHNESİ (RDR2 / RESIDENT EVIL OYNAK KAMERA & ETKİLEŞİMLİ DİYALOG)
// ============================================================

/**
 * 1376x768 tavan arası sahnesine birebir kalibre edilmiş sinematik kamera açıları
 * (Sadece GPU translate3d + scale + rotate; kenar taşmasına karşı %100 güvenli sınırlar)
 */
const DEDE_KAMERA_ACILARI = {
    // 1) Açılış: Yavaşça yaklaşan atmosferik geniş plan
    'genis': {
        x: 0.0, y: 0.0, scale: 1.055, rot: -0.35,
        driftX: -1.6, driftY: -0.5, driftScale: 0.065, driftRot: 0.42,
        hiz: 2.1, odakSinifi: ''
    },
    // 2) Dede Yakın Plan: Hafif açılı samimi göz teması
    'yakin': {
        x: -24.4, y: 23.5, scale: 1.58, rot: -1.15,
        driftX: -1.0, driftY: 0.8, driftScale: 0.05, driftRot: 0.35,
        hiz: 2.45, odakSinifi: ''
    },
    // 2B) İlk cevaba Dede'nin samimi yakın tepki açısı
    'yakin-tepki': {
        x: -28.6, y: 28.4, scale: 1.66, rot: 0.85,
        driftX: -0.7, driftY: 0.5, driftScale: 0.038, driftRot: -0.25,
        hiz: 2.65, odakSinifi: ''
    },
    // 3) Omuz Üstü / Detay: 1968 Bordo Pasaport, ceviz sandık ve sıcak ışık odağı
    'omuz-pasaport': {
        x: 13.6, y: -26.5, scale: 1.82, rot: 1.55,
        driftX: 0.7, driftY: -0.9, driftScale: 0.055, driftRot: -0.35,
        hiz: 2.35, odakSinifi: 'odak-pasaport'
    },
    // 3B) İkinci cevaba Dede'nin cesaret veren ikili plan bakışı
    'orta-tepki': {
        x: -11.2, y: 8.2, scale: 1.42, rot: -0.75,
        driftX: -0.6, driftY: 0.4, driftScale: 0.04, driftRot: 0.25,
        hiz: 2.55, odakSinifi: ''
    },
    // 4A) Miras Teslimi: Pasaport sıcak ışıkta parlayarak oyuncuya uzatılır
    'final-hazirlik': {
        x: -5.6, y: -1.4, scale: 1.32, rot: -0.45,
        driftX: 0.8, driftY: -1.0, driftScale: 0.045, driftRot: 0.2,
        hiz: 2.35, odakSinifi: 'odak-final'
    },
    // 4B) Final: Kameranın bordo pasaporta doğru dalıp Anadolu haritasına sinematik geçişi
    'final-dalis': {
        x: 20.8, y: -40.5, scale: 3.32, rot: 0.0,
        driftX: 0.0, driftY: 0.0, driftScale: 0.22, driftRot: 0.0,
        hiz: 3.65, odakSinifi: 'odak-dalis'
    }
};

/**
 * Karşılıklı Etkileşimli Diyalog Akışı (2 Noktada 2 Farklı Oyuncu Seçeneği + Dede'nin Özel Tepkileri)
 */
const DEDE_DIYALOG_AGACI = {
    yakin_1: {
        kamera: 'yakin',
        gecis: 'kesme',
        etiket: 'YAKIN PLAN · SEYYAH KEMAL DEDE',
        sesAnahtari: 'dede_1',
        metin: `Hoş geldin evladım... Tavan arasındaki o eski ceviz sandığı açacağını biliyordum. Gel şöyle yanıma yaklaş.`,
        secenekler: [
            {
                metin: 'Merakıma yenildim dede, bu sandıkta ne saklıyorsun?',
                hedef: 'tepki_1a'
            },
            {
                metin: 'Sanki beni sen çağırdın dede, anlatacaklarını dinlemeye geldim.',
                hedef: 'tepki_1b'
            }
        ]
    },
    tepki_1a: {
        kamera: 'yakin-tepki',
        gecis: 'kayma',
        etiket: 'YAKIN PLAN · SEYYAH KEMAL DEDE',
        sesAnahtari: 'dede_tepki_1a',
        metin: `Ha ha, o gezgin merakı kanında var evladım! Gençliğimden beri gözüm gibi sakladığım en kıymetli emanetim işte tam karşında duruyor.`,
        devamMetni: 'Emanete doğru bak',
        hedef: 'pasaport_2'
    },
    tepki_1b: {
        kamera: 'yakin-tepki',
        gecis: 'kayma',
        etiket: 'YAKIN PLAN · SEYYAH KEMAL DEDE',
        sesAnahtari: 'dede_tepki_1b',
        metin: `Kalp kalbe karşıymış evladım... Yıllardır bu tavan arasında o sırrı sana emanet edeceğim günü bekliyordum.`,
        devamMetni: 'Sandığa doğru bak',
        hedef: 'pasaport_2'
    },
    pasaport_2: {
        kamera: 'omuz-pasaport',
        gecis: 'kayma',
        etiket: 'OMUZ ÜSTÜ DETAY · 1968 BORDO PASAPORT',
        sesAnahtari: 'dede_2',
        metin: `Elimdeki şu bordo pasaporta iyi bak. Gençliğimde Evliya Çelebi'ye özenip Anadolu Ekspresi'ne binmiş, bu güzelim toprakları karış karış dolaşmıştım.`,
        secenekler: [
            {
                metin: 'Yolculuk zorlu olacak mı dede? Tek başıma başarabilir miyim?',
                hedef: 'tepki_2a'
            },
            {
                metin: 'Hiç korkmuyorum dede, hemen bugün yola çıkalım!',
                hedef: 'tepki_2b'
            }
        ]
    },
    tepki_2a: {
        kamera: 'orta-tepki',
        gecis: 'kesme',
        etiket: 'İKİLİ PLAN · DEDE VE EMANETİ',
        sesAnahtari: 'dede_tepki_2a',
        metin: `Hiç endişe etme evladım; uğradığın her şehirde kadim bir usta dostum elinden tutacak. Sabrın ve temiz yüreğin her kapıyı açar.`,
        devamMetni: 'Yol haritasını dinle',
        hedef: 'final_3'
    },
    tepki_2b: {
        kamera: 'orta-tepki',
        gecis: 'kesme',
        etiket: 'İKİLİ PLAN · DEDE VE EMANETİ',
        sesAnahtari: 'dede_tepki_2b',
        metin: `İşte benim torunum! Gözlerindeki o kor cesaret tıpkı benim altmış sekiz baharındaki gençliğime benziyor.`,
        devamMetni: 'Yol haritasını dinle',
        hedef: 'final_3'
    },
    final_3: {
        kamera: 'final-hazirlik',
        gecis: 'kayma',
        etiket: 'SON PLAN · MİRAS TESLİMİ',
        sesAnahtari: 'dede_3',
        metin: `Şimdi sıra sende evladım! Haritada şehirden şehre trenle git; İstanbul'da Kaptan Haydar Reis'i, Kapadokya'da Pilot Nevzat'ı, Antep'te Baklavacı Mehmet Usta'yı bulup pasaportumu mühürle!`,
        devamMetni: 'Pasaportu al ve yola çık',
        finalMi: true
    }
};

function dedeFilmGreniHazirla() {
    if (durum.filmGrenHazir) return;
    const grenEl = document.getElementById('dedeFilmGreni');
    if (!grenEl) return;

    const boy = 128;
    const tuval = document.createElement('canvas');
    tuval.width = boy;
    tuval.height = boy;
    const gCtx = tuval.getContext('2d');
    if (!gCtx) return;

    const veri = gCtx.createImageData(boy, boy);
    const d = veri.data;
    for (let i = 0; i < d.length; i += 4) {
        const ton = (Math.random() * 255) | 0;
        d[i] = ton;
        d[i + 1] = Math.max(0, ton - 10);
        d[i + 2] = Math.max(0, ton - 24);
        d[i + 3] = 255;
    }
    gCtx.putImageData(veri, 0, 0);
    grenEl.style.backgroundImage = `url('${tuval.toDataURL('image/png')}')`;
    durum.filmGrenHazir = true;
}

function dedeKameraHedefiUygula(aci, anindaMi) {
    const k = durum.kamera;
    k.hedefX = aci.x;
    k.hedefY = aci.y;
    k.hedefScale = aci.scale;
    k.hedefRot = aci.rot;
    k.driftX = aci.driftX;
    k.driftY = aci.driftY;
    k.driftScale = aci.driftScale;
    k.driftRot = aci.driftRot;
    k.hiz = aci.hiz;
    k.aciBaslangicSn = performance.now() * 0.001;

    if (anindaMi) {
        k.x = aci.x;
        k.y = aci.y;
        k.scale = aci.scale;
        k.rot = aci.rot;
    }

    const rig = document.getElementById('dedeKameraRig');
    if (rig) {
        rig.classList.remove('odak-pasaport', 'odak-final', 'odak-dalis');
        if (aci.odakSinifi) rig.classList.add(aci.odakSinifi);
    }
}

function dedeKameraGecisiYap(aciKodu, ustEtiketMetni, gecisTipi = 'kayma') {
    const aci = DEDE_KAMERA_ACILARI[aciKodu] || DEDE_KAMERA_ACILARI['genis'];
    const etiketGuncelle = () => {
        const etiketEl = document.getElementById('dedeKameraEtiketRozet');
        if (etiketEl && ustEtiketMetni) etiketEl.textContent = ustEtiketMetni;
    };

    dedeKesmeTemizle();

    if (gecisTipi === 'aninda') {
        dedeKameraHedefiUygula(aci, true);
        etiketGuncelle();
        return;
    }

    if (gecisTipi === 'kesme') {
        const kesmeEl = document.getElementById('dedeKesmePerdesi');
        if (kesmeEl) {
            kesmeEl.classList.add('aktif');
            durum.dedeKesmeTimer = setTimeout(() => {
                durum.dedeKesmeTimer = null;
                if (!durum.dedeGirisAktif) {
                    kesmeEl.classList.remove('aktif');
                    return;
                }
                dedeKameraHedefiUygula(aci, true);
                etiketGuncelle();
                requestAnimationFrame(() => {
                    kesmeEl.classList.remove('aktif');
                });
            }, 185);
            return;
        }
    }

    dedeKameraHedefiUygula(aci, false);
    etiketGuncelle();
}

function dedeEtkilesimKontrolleriniAyarla(dugum) {
    const yanitBtn = document.getElementById('dedeOyuncuYanitBtn');
    const yanitMetin = document.getElementById('dedeOyuncuYanitMetin');
    const secenekGrup = document.getElementById('dedeSecenekGrubu');
    const secenekMetin0 = document.getElementById('dedeSecenekMetin0');
    const secenekMetin1 = document.getElementById('dedeSecenekMetin1');

    const ciftSecenekVar = Array.isArray(dugum.secenekler) && dugum.secenekler.length >= 2;
    durum.dedeSecimBekliyor = ciftSecenekVar;

    if (ciftSecenekVar) {
        if (yanitBtn) yanitBtn.classList.add('gizli');
        if (secenekMetin0) secenekMetin0.textContent = dugum.secenekler[0].metin;
        if (secenekMetin1) secenekMetin1.textContent = dugum.secenekler[1].metin;
        if (secenekGrup) {
            secenekGrup.classList.remove('gorunur');
            secenekGrup.classList.add('aktif');
            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    if (durum.dedeGirisAktif && durum.dedeSecimBekliyor) {
                        secenekGrup.classList.add('gorunur');
                    }
                });
            });
        }
    } else {
        if (secenekGrup) secenekGrup.classList.remove('aktif', 'gorunur');
        if (yanitBtn) {
            yanitBtn.classList.remove('gizli');
            yanitBtn.classList.toggle('final-altin', !!dugum.finalMi);
        }
        if (yanitMetin) yanitMetin.textContent = dugum.devamMetni || 'Devam Et';
    }

    const sesBtn = document.getElementById('rdrSesDinleBtn');
    if (sesBtn) {
        sesBtn.style.display = dugum.sesAnahtari ? '' : 'none';
    }
}

function dedeDugumuOynat(dugumId) {
    if (!durum.dedeGirisAktif) return;
    const dugum = DEDE_DIYALOG_AGACI[dugumId];
    if (!dugum) return;

    // Önceki cümleden kalan tüm ses ve yazı zamanlayıcılarını anında durdur
    ses.konusmayiDurdur();
    yaziciZamanlayiciTemizle();

    durum.dedeAcilisAsamasi = 'diyalog';
    durum.dedeAktifDugumId = dugumId;
    durum.dedeAktifSesAnahtari = dugum.sesAnahtari || null;

    dedeKameraGecisiYap(dugum.kamera, dugum.etiket, dugum.gecis || 'kayma');
    dedeEtkilesimKontrolleriniAyarla(dugum);
    rdrAltyaziAyarla('SEYYAH KEMAL DEDE', dugum.metin, dugum.devamMetni || 'Devam Et', 22);

    if (dugum.sesAnahtari) {
        ses.dublajOynat(dugum.sesAnahtari, (aktif) => {
            durum.dedeKonusuyor = !!aktif;
        });
    } else {
        durum.dedeKonusuyor = false;
    }
}

function dedeSecenekSec(secenekIndeks, e) {
    if (e && e.stopPropagation) e.stopPropagation();
    if (!durum.dedeGirisAktif || durum.dedeAcilisAsamasi !== 'diyalog') return;

    const dugum = DEDE_DIYALOG_AGACI[durum.dedeAktifDugumId];
    if (!dugum || !Array.isArray(dugum.secenekler)) return;
    const secilen = dugum.secenekler[secenekIndeks];
    if (!secilen || !secilen.hedef) return;

    ses.konusmayiDurdur();
    ses.tiklama();
    ses.muzikBaslat();
    yaziciZamanlayiciTemizle();

    dedeDugumuOynat(secilen.hedef);
}

function dedeYanitTiklandi(e) {
    if (e && e.stopPropagation) e.stopPropagation();
    if (!durum.dedeGirisAktif) {
        sinemaIlerle();
        return;
    }
    if (durum.dedeAcilisAsamasi === 'gecis') return;

    ses.tiklama();
    ses.muzikBaslat();

    if (durum.dedeAcilisAsamasi === 'genis-giris') {
        dedeTimerlariTemizle();
        dedeYakinPlanIlkCumleyeGec();
        return;
    }

    const dugum = DEDE_DIYALOG_AGACI[durum.dedeAktifDugumId];
    if (!dugum) return;

    // Seçenekli düğümdeyse yanlışlıkla tekli ilerleme tetiklenmez
    if (Array.isArray(dugum.secenekler) && dugum.secenekler.length >= 2) {
        if (durum.yaziciTimer !== null) yaziciyiAnindaTamamla();
        return;
    }

    // Tekli devam butonuna doğrudan basıldığında bekletmeden bir sonraki sahneye geç
    ses.konusmayiDurdur();
    yaziciZamanlayiciTemizle();

    if (dugum.hedef) {
        dedeDugumuOynat(dugum.hedef);
    } else {
        dedePasaportaDalipHaritayaGec();
    }
}

function sinemaIlerle() {
    if (durum.dedeGirisAktif) {
        if (durum.dedeAcilisAsamasi === 'gecis') return;
        ses.tiklama();
        ses.muzikBaslat();

        if (durum.dedeAcilisAsamasi === 'genis-giris') {
            dedeTimerlariTemizle();
            dedeYakinPlanIlkCumleyeGec();
            return;
        }

        // Daktilo hâlâ yazıyorsa önce mevcut cümleyi kesintisiz tamamla
        if (durum.yaziciTimer !== null) {
            yaziciyiAnindaTamamla();
            return;
        }

        const dugum = DEDE_DIYALOG_AGACI[durum.dedeAktifDugumId];
        if (!dugum) return;

        // Oyuncuya 2 seçenek sunulmuşsa boşluğa tıklamak seçimi atlamaz; oyuncu 1 veya 2'yi seçer
        if (Array.isArray(dugum.secenekler) && dugum.secenekler.length >= 2) {
            return;
        }

        ses.konusmayiDurdur();
        if (dugum.hedef) {
            dedeDugumuOynat(dugum.hedef);
        } else {
            dedePasaportaDalipHaritayaGec();
        }
        return;
    }

    ses.tiklama();
    ses.muzikBaslat();

    if (durum.sinemaTipi === 'tren') {
        if (durum.trenMotoru) durum.trenMotoru.bitir();
        return;
    }

    if (durum.sinemaTipi !== 'diyalog') return;

    if (durum.yaziciTimer !== null) {
        yaziciyiAnindaTamamla();
        return;
    }

    if (durum.diyalogIndeks < durum.diyalogKuyrugu.length - 1) {
        ses.konusmayiDurdur();
        durum.diyalogIndeks++;
        diyalogSatiriniOynat(durum.diyalogIndeks);
    } else {
        ses.konusmayiDurdur();
        if (durum.diyalogBitisFn) durum.diyalogBitisFn();
    }
}

function sinemaAtla() {
    // Atla (Skip) butonuna veya ESC tuşuna basıldığında çalan sesi ve daktiloyu anında durdur
    ses.konusmayiDurdur();
    yaziciZamanlayiciTemizle();
    ses.tiklama();
    ses.muzikBaslat();

    if (durum.dedeGirisAktif) {
        dedeAcilisiAtlaVeHaritayaGec();
        return;
    }

    if (durum.sinemaTipi === 'tren') {
        if (durum.trenMotoru) durum.trenMotoru.bitir();
    } else if (durum.sinemaTipi === 'diyalog' && durum.diyalogBitisFn) {
        durum.diyalogBitisFn();
    }
}

function sinemaSesiTekrarDinle() {
    if (durum.dedeGirisAktif) {
        if (durum.dedeAcilisAsamasi === 'diyalog' && durum.dedeAktifSesAnahtari) {
            ses.konusmayiDurdur();
            ses.dublajOynat(durum.dedeAktifSesAnahtari, (aktif) => {
                durum.dedeKonusuyor = !!aktif;
            });
        }
        return;
    }
    if (durum.sinemaTipi === 'tren' && durum.seciliSehir) {
        ses.konusmayiDurdur();
        ses.dublajOynat(`tren_${durum.seciliSehir.kod}`);
    } else if (durum.sinemaTipi === 'diyalog') {
        ses.konusmayiDurdur();
        ses.dublajOynat(`${durum.diyalogSahneKodu}_${durum.diyalogIndeks + 1}`);
    }
}

/**
 * 60 FPS GPU Oynak El Kamerası (Handheld Camera) + Sıcak Gaz Lambası Titremesi + Hafif Toz Zerreleri (Maks 22 Adet)
 */
function sinematikTozKatmaniBaslat() {
    if (durum.diyalogAnimId) {
        cancelAnimationFrame(durum.diyalogAnimId);
        durum.diyalogAnimId = null;
    }

    const sahneEl = document.getElementById('sahneDiyalog');
    const c = document.getElementById('diyalogArkaplanCanvas');
    if (!sahneEl || !c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    const rigEl = document.getElementById('dedeKameraRig');
    const sicakIsikEl = document.getElementById('dedeSicakIsikKatmani');

    // En fazla 25 sınırına uygun, 60 FPS ultra hafif 22 adet sıcak toz zerresi
    const TOZ_ADEDI = 22;
    const tozcuklar = Array.from({ length: TOZ_ADEDI }, () => ({
        nx: Math.random(),
        ny: Math.random(),
        r: 0.9 + Math.random() * 1.7,
        vx: 0.002 + Math.random() * 0.005,
        vy: -0.004 - Math.random() * 0.007,
        derinlik: 0.5 + Math.random() * 0.8,
        faz: Math.random() * Math.PI * 2
    }));

    let sonPencereW = 0;
    let sonPencereH = 0;
    let sonDpr = 0;
    let sonZaman = performance.now();

    const ciz = (simdi) => {
        if (!sahneEl.classList.contains('aktif')) {
            durum.diyalogAnimId = null;
            return;
        }

        const dt = Math.min(0.05, Math.max(0.004, (simdi - sonZaman) * 0.001));
        sonZaman = simdi;
        const t = simdi * 0.001;

        const w = Math.max(320, window.innerWidth);
        const h = Math.max(240, window.innerHeight);
        const dpr = Math.min(1.5, window.devicePixelRatio || 1);

        if (w !== sonPencereW || h !== sonPencereH || dpr !== sonDpr) {
            sonPencereW = w;
            sonPencereH = h;
            sonDpr = dpr;
            c.width = Math.round(w * dpr);
            c.height = Math.round(h * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }

        ctx.clearRect(0, 0, w, h);

        // Dede giriş sahnesinde oynak el kamerası (organik sinüs nefesi + gecikmeli fare lerp) ve sıcak lamba titremesi
        if (durum.dedeGirisAktif && rigEl) {
            const fareAlfa = 1 - Math.exp(-3.2 * dt);
            durum.fareX += (durum.hedefFareX - durum.fareX) * fareAlfa;
            durum.fareY += (durum.hedefFareY - durum.fareY) * fareAlfa;

            const kam = durum.kamera;
            const aciGecen = Math.max(0, t - kam.aciBaslangicSn);
            const driftOran = 1 - Math.exp(-0.22 * aciGecen);

            const anlikHedefX = kam.hedefX + kam.driftX * driftOran;
            const anlikHedefY = kam.hedefY + kam.driftY * driftOran;
            const anlikHedefScale = kam.hedefScale + kam.driftScale * driftOran;
            const anlikHedefRot = kam.hedefRot + kam.driftRot * driftOran;

            const kamAlfa = 1 - Math.exp(-kam.hiz * dt);
            kam.x += (anlikHedefX - kam.x) * kamAlfa;
            kam.y += (anlikHedefY - kam.y) * kamAlfa;
            kam.scale += (anlikHedefScale - kam.scale) * kamAlfa;
            kam.rot += (anlikHedefRot - kam.rot) * kamAlfa;

            // Asla sabit kalmayan organik el kamerası (handheld breathing) sinüs dalgaları
            const elX = Math.sin(t * 0.73) * 0.48 + Math.cos(t * 1.31) * 0.22 + Math.sin(t * 2.17) * 0.08;
            const elY = Math.cos(t * 0.61) * 0.42 + Math.sin(t * 1.19) * 0.19 + Math.cos(t * 1.93) * 0.07;
            const elRot = Math.sin(t * 0.53) * 0.32 + Math.cos(t * 1.07) * 0.15;
            const elScale = Math.sin(t * 0.47) * 0.0055;

            // Fare hareketine yumuşak gecikmeli tepki
            const fareKatkiX = -durum.fareX * 1.35;
            const fareKatkiY = -durum.fareY * 0.92;
            const fareKatkiRot = durum.fareX * 0.26;

            const topX = kam.x + elX + fareKatkiX;
            const topY = kam.y + elY + fareKatkiY;
            const topScale = kam.scale + elScale;
            const topRot = kam.rot + elRot + fareKatkiRot;

            rigEl.style.transform =
                `translate3d(${topX.toFixed(3)}%, ${topY.toFixed(3)}%, 0) scale(${topScale.toFixed(4)}) rotate(${topRot.toFixed(3)}deg)`;

            // Odada sıcak bir gaz lambası / şömine yanıyormuş gibi hafif titreşen sıcak ışık katmanı
            if (sicakIsikEl) {
                const titreme = 0.62
                    + Math.sin(t * 6.7) * 0.12
                    + Math.cos(t * 11.3) * 0.08
                    + Math.sin(t * 17.9) * 0.04
                    + Math.sin(t * 2.3) * 0.09;
                sicakIsikEl.style.opacity = Math.max(0.30, Math.min(0.94, titreme)).toFixed(3);
            }
        }

        // Ultra hafif 22 adet toz zerresi (createRadialGradient yok, tek fillStyle + globalAlpha)
        const pOffsetX = durum.dedeGirisAktif ? -durum.fareX * 14 : 0;
        const pOffsetY = durum.dedeGirisAktif ? -durum.fareY * 9 : 0;
        ctx.fillStyle = '#FFE4A3';

        for (let i = 0; i < TOZ_ADEDI; i++) {
            const p = tozcuklar[i];
            p.nx += (p.vx + Math.sin(t * 0.65 + p.faz) * 0.0025) * dt;
            p.ny += p.vy * dt;
            p.faz += 1.45 * dt;

            if (p.ny < -0.03) {
                p.ny = 1.03;
                p.nx = Math.random();
            }
            if (p.nx > 1.03) p.nx = -0.03;
            if (p.nx < -0.03) p.nx = 1.03;

            const px = p.nx * w + pOffsetX * p.derinlik;
            const py = p.ny * h + pOffsetY * p.derinlik;
            const alfa = 0.14 + Math.abs(Math.sin(p.faz)) * 0.34;

            ctx.globalAlpha = alfa;
            ctx.beginPath();
            ctx.arc(px, py, p.r, 0, 6.283185);
            ctx.fill();
        }
        ctx.globalAlpha = 1;

        durum.diyalogAnimId = requestAnimationFrame(ciz);
    };

    durum.diyalogAnimId = requestAnimationFrame(ciz);
}

async function dedeAcilisGorulduKaydet() {
    if (!durum.kullanici) return;
    try {
        localStorage.setItem('anadolu_sinematik_intro_v3_' + durum.kullanici.id, 'evet');
        localStorage.setItem('anadolu_sinematik_intro_v2_' + durum.kullanici.id, 'evet');
        localStorage.setItem('anadolu_rdr2_intro_' + durum.kullanici.id, 'evet');
    } catch (_) {}
    if (!durum.kullanici.acilisGoruldu) {
        durum.kullanici.acilisGoruldu = true;
        api.post('/api/ben/acilis-goruldu').catch(() => {});
    }
}

function dedeAcilisSahnesiniOynat(manuelMi) {
    if (manuelMi) {
        ses.tiklama();
        ses.muzikBaslat();
    }
    ses.konusmayiDurdur();
    dedeTimerlariTemizle();
    yaziciZamanlayiciTemizle();
    dedeFilmGreniHazirla();

    const fasilEl = document.getElementById('fasilPerdesi');
    if (fasilEl) fasilEl.classList.remove('aktif');

    durum.sinemaTipi = 'diyalog';
    durum.dedeGirisAktif = true;
    durum.dedeAcilisAsamasi = 'genis-giris';
    durum.dedeAktifDugumId = null;
    durum.dedeAktifSesAnahtari = null;
    durum.dedeSecimBekliyor = false;
    durum.dedeKonusuyor = false;
    durum.hedefFareX = 0;
    durum.hedefFareY = 0;
    durum.fareX = 0;
    durum.fareY = 0;

    document.body.classList.add('dede-giris-kipi');
    const diyalogSahne = document.getElementById('sahneDiyalog');
    if (diyalogSahne) diyalogSahne.classList.add('dede-sinematik-sahne');

    // 1. AÇI: Açılış (Yavaş yaklaşan atmosferik geniş plan)
    dedeKameraGecisiYap('genis', 'BAHAR 1968 · TAVAN ARASI — GENİŞ PLAN', 'aninda');

    const secenekGrup = document.getElementById('dedeSecenekGrubu');
    if (secenekGrup) secenekGrup.classList.remove('aktif', 'gorunur');

    const yanitBtn = document.getElementById('dedeOyuncuYanitBtn');
    const yanitMetin = document.getElementById('dedeOyuncuYanitMetin');
    if (yanitBtn) yanitBtn.classList.remove('final-altin', 'gizli');
    if (yanitMetin) yanitMetin.textContent = 'Yanına yaklaş';

    const sesBtn = document.getElementById('rdrSesDinleBtn');
    if (sesBtn) sesBtn.style.display = 'none';

    rdrAltyaziAyarla(
        '',
        'Tavan arasındaki eski ceviz sandıktan yükselen sıcak ışık odayı aydınlatır...',
        'Yanına yaklaş',
        0
    );

    // Siyah sinema perdesinden yumuşak açılış (fade-in)
    const perde = document.getElementById('dedeHaritaGecisPerdesi');
    if (perde) {
        perde.classList.add('karanlik-fade', 'aktif');
        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                perde.classList.remove('aktif');
            });
        });
    }

    sahneGoster('sahneDiyalog');
    sinematikTozKatmaniBaslat();

    const acilisBaslik = document.getElementById('dedeFilmAcilisBaslik');
    dedeZamanla(() => {
        if (acilisBaslik && durum.dedeGirisAktif && durum.dedeAcilisAsamasi === 'genis-giris') {
            acilisBaslik.classList.add('goster');
        }
    }, 120);

    // Geniş plan atmosferinin ardından 2. Açıya (Dede Yakın Plan — Göz Teması) film kesmesiyle geç
    dedeZamanla(() => {
        if (durum.dedeGirisAktif && durum.dedeAcilisAsamasi === 'genis-giris') {
            dedeYakinPlanIlkCumleyeGec();
        }
    }, 2400);
}

function dedeYakinPlanIlkCumleyeGec() {
    if (!durum.dedeGirisAktif) return;
    const acilisBaslik = document.getElementById('dedeFilmAcilisBaslik');
    if (acilisBaslik) acilisBaslik.classList.remove('goster');
    dedeDugumuOynat('yakin_1');
}

function dedePasaportaDalipHaritayaGec() {
    if (!durum.dedeGirisAktif || durum.dedeAcilisAsamasi === 'gecis') return;
    durum.dedeAcilisAsamasi = 'gecis';
    durum.dedeSecimBekliyor = false;
    dedeTimerlariTemizle();
    yaziciyiAnindaTamamla();
    ses.konusmayiDurdur();
    ses.muhurSesi();
    ses.muzikBaslat();

    // 4. FİNAL AÇISI: Kamera bordo pasaporta doğru hızla dalar ve sıcak ışıkla haritaya geçer
    dedeKameraGecisiYap('final-dalis', 'YOLCULUK BAŞLIYOR · ANADOLU HARİTASI', 'kayma');

    const perde = document.getElementById('dedeHaritaGecisPerdesi');
    if (perde) {
        perde.classList.remove('karanlik-fade');
    }

    dedeZamanla(() => {
        if (perde) perde.classList.add('aktif');
    }, 460);

    dedeZamanla(() => {
        dedeAcilisGorulduKaydet();
        dedeSinematikKipiTemizle();
        sahneGoster('sahneHarita');
        if (perde) {
            requestAnimationFrame(() => {
                perde.classList.remove('aktif');
            });
        }
    }, 1280);
}

function dedeAcilisiAtlaVeHaritayaGec() {
    if (!durum.dedeGirisAktif) return;
    durum.dedeAcilisAsamasi = 'gecis';
    durum.dedeSecimBekliyor = false;
    dedeTimerlariTemizle();
    yaziciZamanlayiciTemizle();
    ses.konusmayiDurdur();

    const perde = document.getElementById('dedeHaritaGecisPerdesi');
    if (perde) {
        perde.classList.add('karanlik-fade', 'aktif');
    }

    dedeZamanla(() => {
        dedeAcilisGorulduKaydet();
        dedeSinematikKipiTemizle();
        sahneGoster('sahneHarita');
        if (perde) {
            requestAnimationFrame(() => {
                perde.classList.remove('aktif');
            });
        }
    }, 300);
}

function dedeFinalSahnesiniOynat() {
    ses.zafer();
    fasilGecisiYap('final', () => {
        diyalogBaslat(
            'dede',
            'SEYYAH KEMAL DEDE',
            [
                `Gözlerinden öperim evladım! Pasaportumun bütün sayfalarını alın terinle mühürlemiş, ceviz vitrini Anadolu'nun en güzel yadigârlarıyla doldurmuşsun.`,
                `İstanbul'un rüzgârını, Kapadokya'nın şafağını ve Gaziantep'in ustalığını artık sadece kitaplardan değil, bizzat yaşayarak biliyorsun.`,
                `Evliya Çelebi'nin dediği gibi; gezmek görmek, bilmek demektir. Yolun da bahtın da ömrün boyunca hep açık olsun!`
            ],
            'Mühürlü Pasaportu Aç',
            () => pasaportEkraniniAc(),
            'dede_final'
        );
    });
}

// ============================================================
// HARITA + SINEMATIK KAMERA YAKINLASMASI + RDR2 TREN YOLCULUGU
// ============================================================
function haritayiCiz() {
    const svg = document.getElementById('rotaSvg');
    const pinAlani = document.getElementById('sehirPinleri');
    svg.innerHTML = '';
    pinAlani.innerHTML = '';

    for (let i = 0; i < durum.sehirler.length - 1; i++) {
        const a = durum.sehirler[i];
        const b = durum.sehirler[i + 1];
        const x1 = a.haritaX * 10, y1 = a.haritaY * 5.625;
        const x2 = b.haritaX * 10, y2 = b.haritaY * 5.625;
        const cx = (x1 + x2) / 2, cy = Math.min(y1, y2) - 34;
        const d = `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`;

        const altRay = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        altRay.setAttribute('d', d);
        altRay.setAttribute('fill', 'none');
        altRay.setAttribute('stroke', 'rgba(8, 6, 4, 0.72)');
        altRay.setAttribute('stroke-width', '7');
        svg.appendChild(altRay);

        const ustRay = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        ustRay.setAttribute('d', d);
        ustRay.setAttribute('fill', 'none');
        ustRay.setAttribute('stroke', b.kilitli ? 'rgba(150,140,125,0.45)' : '#E2BE74');
        ustRay.setAttribute('stroke-width', '3');
        ustRay.setAttribute('stroke-dasharray', '9 7');
        svg.appendChild(ustRay);
    }

    durum.sehirler.forEach(sehir => {
        const btn = document.createElement('button');
        btn.className = `sehir-pin ${sehir.kilitli ? 'kilitli' : ''} ${sehir.muhurlu ? 'muhurlu' : ''}`;
        btn.style.left = `${sehir.haritaX}%`;
        btn.style.top = `${sehir.haritaY}%`;

        const ikonSvg = sehir.kilitli
            ? SEHIR_GRAVUR_IKONLARI.kilitli
            : (SEHIR_GRAVUR_IKONLARI[sehir.kod] || SEHIR_GRAVUR_IKONLARI.istanbul);
        const altMetin = sehir.muhurlu
            ? '★'.repeat(sehir.enIyiYildiz) + '☆'.repeat(3 - sehir.enIyiYildiz)
            : (sehir.kilitli ? 'Kilitli' : (sehir.yolUcreti > 0 ? `${sehir.yolUcreti} ₺ Bilet` : (sehir.kod === 'erzurum' ? 'Palandöken' : 'Başlangıç')));

        btn.innerHTML = `
            <div class="pin-madalyon">
                ${ikonSvg}
            </div>
            <span class="pin-etiket">${sehir.ad}</span>
            <span class="pin-yildizlar">${altMetin}</span>
        `;
        btn.onclick = () => sehirTiklandi(sehir);
        pinAlani.appendChild(btn);
    });

    const sonKonum = [...durum.sehirler].reverse().find(s => s.muhurlu) || durum.sehirler[0];
    if (sonKonum) {
        const tren = document.getElementById('haritaTrenIkon');
        tren.style.left = `${sonKonum.haritaX}%`;
        tren.style.top = `${sonKonum.haritaY}%`;
    }
}

async function sehirTiklandi(sehir) {
    if (document.body.classList.contains('sefer-basliyor')) return;
    ses.tiklama();
    ses.muzikBaslat();

    if (sehir.kilitli) {
        ses.hasar();
        alert('Bu durağa tren bileti alabilmek için önce bir önceki şehrin pasaport mührünü kazanmalısın!');
        return;
    }

    if (!sehir.muhurlu && sehir.yolUcreti > 0 && window.magaza && window.magaza.bakiyeGetir() < sehir.yolUcreti) {
        ses.hasar();
        alert('Yol parası yetmiyor! Önceki şehirlerde tekrar oynayarak harçlık kazanabilirsin.');
        return;
    }

    document.body.classList.add('sefer-basliyor');
    try {
        durum.seciliSehir = sehir;
        if (sehir.kod === 'erzurum') {
            try {
                durum.kullanici = await api.post(`/api/sehirler/${sehir.kod}/yolculuk`);
            } catch (_) {
                // Backend uzerinde Erzurum kaydi bulunmadiginda yerel rota akisiyla devam edilir
            }
        } else {
            durum.kullanici = await api.post(`/api/sehirler/${sehir.kod}/yolculuk`);
        }
        erzurumVerileriniBirlestir();
        ustCubuguGuncelle();

        // 1. Kamera hedef sehre dogru RDR2 tarzinda yavasca yakinlasir
        ses.trenDudugu();
        const tren = document.getElementById('haritaTrenIkon');
        tren.style.left = `${sehir.haritaX}%`;
        tren.style.top = `${sehir.haritaY}%`;

        const dunya = document.getElementById('haritaKameraDunya');
        dunya.style.transformOrigin = `${sehir.haritaX}% ${sehir.haritaY}%`;
        dunya.style.transform = 'scale(2.6)';
        dunya.style.filter = 'brightness(0.92) contrast(1.08)';

        // 2. Birinci Sahis 1968 Anadolu Ekspresi Tren Kompartimani + RDR2 Letterbox Altyazi + Dede Sesi
        setTimeout(() => {
            durum.sinemaTipi = 'tren';
            const dedeAni = TREN_SOZLERI[sehir.kod] || TREN_SOZLERI.istanbul;
            sahneGoster('sahneTren');
            rdrAltyaziAyarla('SEYYAH KEMAL DEDE (HATIRA)', dedeAni, 'İstasyona Var');

            durum.trenMotoru.baslat(sehir, () => sehirUstasiSahnesiniAc(sehir));
            setTimeout(() => {
                if (document.getElementById('sahneTren').classList.contains('aktif')) {
                    ses.dublajOynat(`tren_${sehir.kod}`);
                }
            }, 650);
        }, 1200);

    } catch (err) {
        document.body.classList.remove('sefer-basliyor');
        ses.hasar();
        alert(err.message);
    }
}

// 3. Trenden Inis -> RDR2 Fasil Basligi -> Gercek Yagliboya Sehir Ustasi Sahnesi!
function sehirUstasiSahnesiniAc(sehir) {
    const ustaBilgileri = {
        istanbul: {
            ad: 'KAPTAN HAYDAR REİS',
            satirlar: [
                `Sefalar getirdin genç gezgin! Rahmetli deden Kemal'le 1968 baharında az çay içmedik bu Haydarpaşa İskelesi'nde. Boğaz'ın rüzgârını herkesten iyi tanırdı.`,
                `Boğaz bugün epey hareketli; kargo gemilerine, yatlara ve balıkçı takalarına çarpmadan dümen kır, altın Boğaz jetonlarını toplayarak Üsküdar'a yanaşalım!`
            ],
            dugme: 'Dümene Geç'
        },
        iznik: {
            ad: 'ÇİNİ USTASI İSMAİL EFENDİ',
            satirlar: [
                `Hoş geldin evladım! Rahmetli Kemal deden bu taş atölyeye geldiğinde saatlerce çarkın başından ayrılmaz, 'Toprak insanın sabrını ölçer usta' derdi.`,
                `Gel bakalım çarkın başına! Önce ıslak kuvars hamurunu kalıba göre incelikle şekillendir, ardından dönerken kobalt mavisi ve mercan kırmızısıyla lale motiflerini işle!`
            ],
            dugme: 'Çarkın Başına Geç'
        },
        kapadokya: {
            ad: 'PİLOT NEVZAT USTA',
            satirlar: [
                `Hoş geldin gezgin! Anadolu Ekspresi tam şafak sökerken yetişti. Dedenin Göreme Vadisi'ne hayranlıkla baktığı o sabahı hâlâ dün gibi hatırlıyorum.`,
                `Ateşi harladığında balonumuz göğe yükselir, bıraktığında vadiye süzülür. Peribacalarına sürtmeden güneş kürelerini toplayalım!`
            ],
            dugme: 'Balonu Havalandır'
        },
        gaziantep: {
            ad: 'BAKLAVACI MEHMET USTA',
            satirlar: [
                `Başım gözüm üstüne geldin evladım! Dedenin kulakları çınlasın; Elmacı Pazarı'na her gelişinde sade yağın ve boz fıstığın kokusunu sokağın başından alırdı.`,
                `Bakır sininin karşısına geç bakalım! Hangi malzeme kâsesine dokunduğumu sırasıyla hafızanda tut, beş kat Antep baklavasını birlikte dizelim!`
            ],
            dugme: 'Tezgâha Geç'
        },
        erzurum: {
            ad: 'KAYAK USTASI DURSUN DADAŞ',
            satirlar: [
                `Sefalar getirdin dadaş! Rahmetli Kemal deden 68 kışında Palandöken'e çıktığında tipi dinlemez, tahta kayaklarla Ejder Pisti'nden rüzgâr gibi süzülürdü.`,
                `Kırmızı ve mavi slalom bayraklarının tam ortasından geçip kombonu katla; çamlara ve kayalara dikkat et, üşüdükçe sıcak Erzurum çayını ve salebi kap!`
            ],
            dugme: 'Piste Çık'
        }
    };

    const kod = (sehir.kod || '').trim().toLowerCase();
    const u = ustaBilgileri[kod] || ustaBilgileri.istanbul;
    fasilGecisiYap(kod, () => {
        diyalogBaslat(
            kod,
            u.ad,
            u.satirlar,
            u.dugme,
            () => miniOyunuBaslat(sehir),
            kod
        );
    }, 2400);
}

function miniOyunuBaslat(sehir) {
    if (durum.aktifOyun) {
        durum.aktifOyun.durdur();
        durum.aktifOyun = null;
    }
    const kod = (sehir.kod || '').trim().toLowerCase();
    const erzurumGeceMi = (kod === 'erzurum' && geceModuAktifMi());
    sahneGoster('sahneOyun');
    document.getElementById('oyunBaslikRozet').textContent = erzurumGeceMi
        ? `${sehir.ad} · ${sehir.oyunAdi} (🌙 Gece · 2x Altın)`
        : `${sehir.ad} · ${sehir.oyunAdi}`;
    document.getElementById('oyunKontrolIpucu').textContent = KONTROL_IPUCLARI[kod] || '';

    const canvas = document.getElementById('oyunCanvas');
    const bitti = async (sonucVerisi) => {
        try {
            let odul;
            if (kod === 'erzurum') {
                const geceAktif = !!(sonucVerisi.geceModu || sonucVerisi.altinCarpani === 2 || geceModuAktifMi());
                const apiSonucVerisi = {
                    basarili: !!sonucVerisi.basarili,
                    puan: Math.max(0, Math.round(sonucVerisi.puan || 0)),
                    sureSn: Math.max(1, Math.round(sonucVerisi.sureSn || 1)),
                    kalanCan: Math.max(0, sonucVerisi.kalanCan || 0),
                    toplananAltin: Math.max(0, Math.round(sonucVerisi.toplananAltin || 0)),
                    dogruTur: Math.max(0, sonucVerisi.dogruTur || 0),
                    hataSayisi: Math.max(0, sonucVerisi.hataSayisi || 0)
                };
                try {
                    odul = await api.post(`/api/oyun/${kod}/sonuc`, apiSonucVerisi);
                    if (geceAktif && odul) {
                        odul.geceModu = true;
                        odul.altinCarpani = 2;
                    }
                } catch (_) {
                    odul = erzurumSonucHesaplaVeKaydet(sonucVerisi);
                }
            } else {
                odul = await api.post(`/api/oyun/${kod}/sonuc`, sonucVerisi);
            }
            durum.kullanici = await api.get('/api/ben');
            durum.sehirler = await api.get('/api/sehirler');
            erzurumVerileriniBirlestir();
            if (window.magaza) window.magaza.senkronizeEt();
            sehirKoordinatlariniKalibreEt();
            ustCubuguGuncelle();
            haritayiCiz();
            sonucModalGoster(sehir, odul);
        } catch (err) {
            alert('Sonuç kaydedilirken hata oluştu: ' + err.message);
            haritayaDon();
        }
    };

    if (kod === 'istanbul') {
        ses.ortamSesiBaslat('deniz');
        const istanbul3DBaslat = (Sinif3D) => {
            try {
                return new Sinif3D(canvas, bitti);
            } catch (err) {
                console.warn('3D İstanbul başlatılamadı, 2D yedek moda geçiliyor:', err);
                const eskiTuval = canvas.parentElement && canvas.parentElement.querySelector('.v3d-tuval');
                if (eskiTuval) eskiTuval.remove();
                canvas.style.position = '';
                canvas.style.zIndex = '';
                canvas.style.background = '';
                return new VapurOyunu(canvas, bitti);
            }
        };

        if (window.VapurOyunu3D) {
            durum.aktifOyun = istanbul3DBaslat(window.VapurOyunu3D);
        } else {
            import('/js/oyunlar/istanbul3d/VapurOyunu3D.js?v=6.2')
                .then(m => {
                    if (document.getElementById('sahneOyun').classList.contains('aktif') && !durum.aktifOyun) {
                        durum.aktifOyun = istanbul3DBaslat(m.VapurOyunu3D);
                        durum.aktifOyun.baslat();
                    }
                })
                .catch(err => {
                    console.warn('3D İstanbul modülü yüklenemedi, 2D yedek moda geçiliyor:', err);
                    if (document.getElementById('sahneOyun').classList.contains('aktif') && !durum.aktifOyun) {
                        durum.aktifOyun = new VapurOyunu(canvas, bitti);
                        durum.aktifOyun.baslat();
                    }
                });
            return;
        }
    } else if (kod === 'iznik') {
        ses.ortamSesiBaslat('atolye');
        durum.aktifOyun = new CiniOyunu(canvas, bitti);
    } else if (kod === 'kapadokya') {
        ses.ortamSesiBaslat('ruzgar');
        const kapadokya3DBaslat = (Sinif3D) => {
            try {
                return new Sinif3D(canvas, bitti);
            } catch (err) {
                console.warn('3D Kapadokya başlatılamadı, 2D yedek moda geçiliyor:', err);
                const eskiTuval = canvas.parentElement && canvas.parentElement.querySelector('.k3d-tuval');
                if (eskiTuval) eskiTuval.remove();
                canvas.style.position = '';
                canvas.style.zIndex = '';
                canvas.style.background = '';
                return new BalonOyunu(canvas, bitti);
            }
        };

        if (window.BalonOyunu3D) {
            durum.aktifOyun = kapadokya3DBaslat(window.BalonOyunu3D);
        } else {
            import('/js/oyunlar/kapadokya3d/BalonOyunu3D.js?v=6.2')
                .then(m => {
                    if (document.getElementById('sahneOyun').classList.contains('aktif') && !durum.aktifOyun) {
                        durum.aktifOyun = kapadokya3DBaslat(m.BalonOyunu3D);
                        durum.aktifOyun.baslat();
                    }
                })
                .catch(err => {
                    console.warn('3D Kapadokya modülü yüklenemedi, 2D yedek moda geçiliyor:', err);
                    if (document.getElementById('sahneOyun').classList.contains('aktif') && !durum.aktifOyun) {
                        durum.aktifOyun = new BalonOyunu(canvas, bitti);
                        durum.aktifOyun.baslat();
                    }
                });
            return;
        }
    } else if (kod === 'erzurum') {
        ses.ortamSesiBaslat('ruzgar');
        const erzurum3DBaslat = (Sinif3D) => {
            try {
                return new Sinif3D(canvas, bitti);
            } catch (err) {
                console.warn('3D Erzurum başlatılamadı, 2D yedek moda geçiliyor:', err);
                const eskiTuval = canvas.parentElement && canvas.parentElement.querySelector('.e3d-tuval');
                if (eskiTuval) eskiTuval.remove();
                canvas.style.position = '';
                canvas.style.zIndex = '';
                canvas.style.background = '';
                return new SlalomOyunu(canvas, bitti);
            }
        };

        if (window.SlalomOyunu3D) {
            durum.aktifOyun = erzurum3DBaslat(window.SlalomOyunu3D);
        } else {
            import('/js/oyunlar/erzurum3d/SlalomOyunu3D.js?v=6.2')
                .then(m => {
                    if (document.getElementById('sahneOyun').classList.contains('aktif') && !durum.aktifOyun) {
                        durum.aktifOyun = erzurum3DBaslat(m.SlalomOyunu3D);
                        durum.aktifOyun.baslat();
                    }
                })
                .catch(err => {
                    console.warn('3D Erzurum modülü yüklenemedi, 2D yedek moda geçiliyor:', err);
                    if (document.getElementById('sahneOyun').classList.contains('aktif') && !durum.aktifOyun) {
                        durum.aktifOyun = new SlalomOyunu(canvas, bitti);
                        durum.aktifOyun.baslat();
                    }
                });
            return;
        }
    } else {
        ses.ortamSesiDurdur();
        durum.aktifOyun = new BaklavaOyunu(canvas, bitti);
    }
    durum.aktifOyun.baslat();
}

function sonucModalGoster(sehir, odul) {
    if (durum.sonucDublajTimer) {
        clearTimeout(durum.sonucDublajTimer);
        durum.sonucDublajTimer = null;
    }
    ses.konusmayiDurdur();

    document.getElementById('sonucYildizlar').textContent =
        '★'.repeat(odul.yildiz) + '☆'.repeat(3 - odul.yildiz);
    document.getElementById('sonucBaslik').textContent =
        odul.basarili ? `${sehir.ad} Görevi Tamamlandı!` : `${sehir.ad} Görevi Yarım Kaldı`;
    document.getElementById('sonucUstaYorumu').textContent = odul.ustaYorumu;

    const bonusMetni = odul.memleketBonusu > 0 ? ` (+${odul.memleketBonusu} ₺ Memleket Bonusu!)` : '';
    const geceMetni = odul.altinCarpani === 2 ? ' · 🌙 Gece Modu 2x Altın!' : '';
    document.getElementById('sonucParaBilgisi').textContent =
        `🪙 Kazanılan Harçlık: +${odul.kazanilanPara} ₺${bonusMetni}${geceMetni}`;

    const muhurAlani = document.getElementById('sonucMuhurAlani');
    if (odul.yeniMuhur) {
        muhurAlani.style.display = 'block';
        document.getElementById('sonucDamgaSehir').textContent = sehir.ad.toLocaleUpperCase('tr-TR');
        document.getElementById('sonucHatiraMetni').textContent =
            `🎁 Ceviz Vitrine Eklendi: ${odul.hatiraAdi}`;
        ses.muhurSesi();
        durum.sonucDublajTimer = setTimeout(() => {
            durum.sonucDublajTimer = null;
            if (document.getElementById('modalSonuc').classList.contains('acik')) {
                ses.dublajOynat(`${sehir.kod}_zafer`);
            }
        }, 450);
    } else {
        muhurAlani.style.display = 'none';
        if (odul.basarili) {
            ses.zafer();
            durum.sonucDublajTimer = setTimeout(() => {
                durum.sonucDublajTimer = null;
                if (document.getElementById('modalSonuc').classList.contains('acik')) {
                    ses.dublajOynat(`${sehir.kod}_zafer`);
                }
            }, 350);
        } else if ((sehir.kod || '').toLowerCase() === 'erzurum') {
            durum.sonucDublajTimer = setTimeout(() => {
                durum.sonucDublajTimer = null;
                if (document.getElementById('modalSonuc').classList.contains('acik')) {
                    ses.dublajOynat('erzurum_teselli');
                }
            }, 350);
        }
    }

    document.getElementById('sonucFinalDugmesi').style.display =
        odul.yolculukTamamlandi ? 'inline-flex' : 'none';

    document.getElementById('modalSonuc').classList.add('acik');
}

function sonucKapatTekrarOyna() {
    if (durum.sonucDublajTimer) {
        clearTimeout(durum.sonucDublajTimer);
        durum.sonucDublajTimer = null;
    }
    document.getElementById('modalSonuc').classList.remove('acik');
    ses.konusmayiDurdur();
    if (durum.seciliSehir) miniOyunuBaslat(durum.seciliSehir);
}

function sonucKapatHaritayaDon() {
    if (durum.sonucDublajTimer) {
        clearTimeout(durum.sonucDublajTimer);
        durum.sonucDublajTimer = null;
    }
    document.getElementById('modalSonuc').classList.remove('acik');
    ses.konusmayiDurdur();
    haritayaDon();
}

function sonucKapatFinaleGit() {
    if (durum.sonucDublajTimer) {
        clearTimeout(durum.sonucDublajTimer);
        durum.sonucDublajTimer = null;
    }
    document.getElementById('modalSonuc').classList.remove('acik');
    ses.konusmayiDurdur();
    dedeFinalSahnesiniOynat();
}

async function pasaportEkraniniAc() {
    ses.tiklama();
    const veri = await api.get('/api/pasaport');
    if (veri && Array.isArray(veri.yapraklar)) {
        const erzurumVar = veri.yapraklar.some(y => (y.sehirAdi || '').toLocaleLowerCase('tr-TR') === 'erzurum');
        if (!erzurumVar) {
            const kayit = erzurumKayitGetir();
            veri.toplamSehirSayisi = (veri.toplamSehirSayisi || veri.yapraklar.length) + 1;
            veri.muhurSayisi = (veri.muhurSayisi || 0) + (kayit.muhurlu ? 1 : 0);
            veri.toplamYildiz = (veri.toplamYildiz || 0) + (kayit.enIyiYildiz || 0);
            veri.yapraklar.push({
                sehirAdi: 'Erzurum',
                bolge: 'Doğu Anadolu',
                vurguRengi: '#1D64B8',
                muhurlu: !!kayit.muhurlu,
                sonTarih: kayit.sonTarih || '',
                enIyiYildiz: kayit.enIyiYildiz || 0,
                enYuksekPuan: kayit.enYuksekPuan || 0,
                hatiraIkonu: 'kayak',
                hatiraAdi: 'Oltu Taşı Tespih ve Kayak Rozeti',
                hatiraAciklamasi: 'Kayak Ustası Dursun Dadaş\'ın Palandöken Ejder Pisti hatırası olarak armağan ettiği Oltu taşı ve gümüş kayak rozeti.'
            });
        }
    }
    document.getElementById('pasaportGezginAdi').textContent =
        `${veri.oyuncuAdi} · Memleket: ${veri.memleket}`;
    document.getElementById('pasaportOzetRozet').textContent =
        `${veri.muhurSayisi} / ${veri.toplamSehirSayisi} Mühür · ${veri.toplamYildiz} ★`;

    const muhurIzgara = document.getElementById('pasaportMuhurIzgara');
    const hatiraRaflari = document.getElementById('hatiraRaflari');
    muhurIzgara.innerHTML = '';
    hatiraRaflari.innerHTML = '';

    veri.yapraklar.forEach(y => {
        const kart = document.createElement('div');
        kart.className = 'muhur-sayfasi';
        if (y.muhurlu) {
            kart.innerHTML = `
                <div class="damga-rozet" style="color:${y.vurguRengi};">
                    <span style="font-size:0.65rem; font-weight:700; letter-spacing:0.08em;">${y.bolge.toLocaleUpperCase('tr-TR')}</span>
                    <strong style="font-family:'Cormorant Garamond',serif; font-size:1.3rem;">${y.sehirAdi.toLocaleUpperCase('tr-TR')}</strong>
                    <span style="font-size:0.74rem;">${y.sonTarih}</span>
                </div>
                <div style="color:var(--altin); font-size:1.08rem;">${'★'.repeat(y.enIyiYildiz)}${'☆'.repeat(3 - y.enIyiYildiz)}</div>
                <div style="font-size:0.82rem; color:var(--murekkep-ikincil); margin-top:4px;">Rekor: ${y.enYuksekPuan} puan</div>
            `;
        } else {
            kart.innerHTML = `
                <div class="damga-rozet" style="color:rgba(90,80,70,0.38); border-style:dashed;">
                    <span style="font-size:1.5rem;">❔</span>
                    <strong style="font-family:'Cormorant Garamond',serif; font-size:1.15rem;">${y.sehirAdi}</strong>
                    <span style="font-size:0.72rem;">Mühür Bekleniyor</span>
                </div>
                <div style="font-size:0.82rem; color:var(--murekkep-ikincil);">Şehir görevini tamamla</div>
            `;
        }
        muhurIzgara.appendChild(kart);

        const raf = document.createElement('div');
        raf.className = 'hatira-raf';
        raf.style.opacity = y.muhurlu ? '1' : '0.42';
        raf.innerHTML = `
            <div style="width:54px; height:54px; border-radius:12px; background:rgba(255,255,255,0.10); display:grid; place-items:center; font-size:1.9rem; flex-shrink:0;">
                ${hatiraIkonuGetir(y.hatiraIkonu, y.muhurlu)}
            </div>
            <div>
                <div style="font-weight:700; font-size:0.96rem; color:#FBE7BE;">
                    ${y.muhurlu ? y.hatiraAdi : '??? (' + y.sehirAdi + ' Yadigârı)'}
                </div>
                <div style="font-size:0.8rem; color:rgba(251,244,230,0.75); margin-top:3px;">
                    ${y.muhurlu ? y.hatiraAciklamasi : 'Bu şehrin görevini tamamladığında rafa eklenir.'}
                </div>
            </div>
        `;
        hatiraRaflari.appendChild(raf);
    });

    sahneGoster('sahnePasaport');
}

function hatiraIkonuGetir(kod, acik) {
    if (!acik) return '🔒';
    if (kod === 'vapur') return '🥯';
    if (kod === 'ibrik') {
        return `<svg viewBox="0 0 42 42" width="36" height="36"><path d="M16 8 H25 L23 15 C29 18 30 27 25 34 H16 C11 27 12 18 18 15 Z" fill="#F5EFE2" stroke="#1B4F9C" stroke-width="2"/><path d="M25 14 C32 14 33 23 26 26" fill="none" stroke="#1B4F9C" stroke-width="2.2"/><path d="M20.5 18 C23.5 22 23.5 27 20.5 31 C17.5 27 17.5 22 20.5 18 Z" fill="#C8372D"/></svg>`;
    }
    if (kod === 'testi') return '🏺';
    if (kod === 'cezve') return '☕';
    if (kod === 'kayak') return '🎿';
    return '🎁';
}

async function siralamaEkraniniAc() {
    ses.tiklama();
    const liste = await api.get('/api/siralama');
    const govde = document.getElementById('siralamaGovde');
    govde.innerHTML = '';
    const toplamSehir = (durum.sehirler && durum.sehirler.length) || 5;

    const yerelErzurumAktif = Array.isArray(durum.sehirler) && durum.sehirler.some(s => s._yerelErzurum);
    if (yerelErzurumAktif && durum.kullanici && Array.isArray(liste)) {
        const kayit = erzurumKayitGetir();
        if (kayit.muhurlu || kayit.enIyiYildiz > 0 || kayit.enYuksekPuan > 0) {
            liste.forEach(s => {
                if (s.kullaniciAdi === durum.kullanici.kullaniciAdi) {
                    s.muhurSayisi = (s.muhurSayisi || 0) + (kayit.muhurlu ? 1 : 0);
                    s.toplamYildiz = (s.toplamYildiz || 0) + (kayit.enIyiYildiz || 0);
                    s.toplamPuan = (s.toplamPuan || 0) + (kayit.enYuksekPuan || 0);
                }
            });
            liste.sort((a, b) => (b.toplamYildiz - a.toplamYildiz) || (b.toplamPuan - a.toplamPuan));
            liste.forEach((s, idx) => { s.siraNo = idx + 1; });
        }
    }

    liste.forEach(s => {
        const madalya = s.siraNo === 1 ? '🥇' : s.siraNo === 2 ? '🥈' : s.siraNo === 3 ? '🥉' : `${s.siraNo}.`;
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td style="font-weight:700;">${madalya}</td>
            <td style="font-weight:600; color:var(--murekkep);">${s.kullaniciAdi}</td>
            <td>${s.memleket || '-'}</td>
            <td>${s.muhurSayisi} / ${toplamSehir}</td>
            <td style="color:var(--altin); font-weight:700;">★ ${s.toplamYildiz}</td>
            <td style="font-weight:600;">${s.toplamPuan}</td>
        `;
        govde.appendChild(tr);
    });
    sahneGoster('sahneSiralama');
}

var GECE_MODU_ANAHTARI = 'anadolu_gece_modu';
var GUNES_IKON_SVG = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4.5"></circle><line x1="12" y1="2" x2="12" y2="4.5"></line><line x1="12" y1="19.5" x2="12" y2="22"></line><line x1="4.93" y1="4.93" x2="6.7" y2="6.7"></line><line x1="17.3" y1="17.3" x2="19.07" y2="19.07"></line><line x1="2" y1="12" x2="4.5" y2="12"></line><line x1="19.5" y1="12" x2="22" y2="12"></line><line x1="4.93" y1="19.07" x2="6.7" y2="17.3"></line><line x1="17.3" y1="6.7" x2="19.07" y2="4.93"></line></svg>`;
var AY_IKON_SVG = `<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>`;

function geceModuAktifMi() {
    try {
        return localStorage.getItem(GECE_MODU_ANAHTARI) === 'true';
    } catch (_) {
        return false;
    }
}

function geceModuUygula() {
    const aktif = geceModuAktifMi();
    const haritaEl = document.getElementById('sahneHarita');
    if (haritaEl) {
        haritaEl.classList.toggle('gece-modu', aktif);
    }

    const btn = document.getElementById('geceModuDugmesi');
    const ikon = document.getElementById('geceModuIkon');
    if (btn) {
        btn.classList.toggle('aktif', aktif);
        btn.setAttribute('aria-pressed', aktif ? 'true' : 'false');
    }
    if (ikon) {
        ikon.innerHTML = aktif ? AY_IKON_SVG : GUNES_IKON_SVG;
    }
}

function geceModuDegistir() {
    ses.tiklama();
    const yeniDurum = !geceModuAktifMi();
    try {
        localStorage.setItem(GECE_MODU_ANAHTARI, yeniDurum ? 'true' : 'false');
    } catch (_) {}
    geceModuUygula();
}

var TAM_EKRAN_AC_SVG = `<path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>`;
var TAM_EKRAN_KAPAT_SVG = `<path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"/>`;

function tamEkranAcikMi() {
    return !!(document.fullscreenElement || document.webkitFullscreenElement);
}

function tamEkranDegistir() {
    ses.tiklama();
    if (!tamEkranAcikMi()) {
        const kok = document.documentElement;
        const p = kok.requestFullscreen ? kok.requestFullscreen() : (kok.webkitRequestFullscreen && kok.webkitRequestFullscreen());
        if (p && p.catch) p.catch(() => {});
    } else {
        const p = document.exitFullscreen ? document.exitFullscreen() : (document.webkitExitFullscreen && document.webkitExitFullscreen());
        if (p && p.catch) p.catch(() => {});
    }
}

function tamEkranDugmeleriniGuncelle() {
    const acik = tamEkranAcikMi();
    [
        { btnId: 'tamEkranDugmesi', metinId: 'tamEkranEtiket' },
        { btnId: 'oyunIciTamEkranBtn', metinId: 'oyunIciTamEkranEtiket' }
    ].forEach(({ btnId, metinId }) => {
        const btn = document.getElementById(btnId);
        const metin = document.getElementById(metinId);
        if (btn) {
            btn.classList.toggle('aktif-tam-ekran', acik);
            const svg = btn.querySelector('svg');
            if (svg) svg.innerHTML = acik ? TAM_EKRAN_KAPAT_SVG : TAM_EKRAN_AC_SVG;
        }
        if (metin) metin.textContent = acik ? 'Küçült' : 'Tam Ekran';
    });

    if (durum.aktifOyun && durum.aktifOyun.cozunurlukAyarla) {
        durum.aktifOyun.cozunurlukAyarla();
    }
    if (durum.trenMotoru && durum.trenMotoru.cozunurlukAyarla) {
        durum.trenMotoru.cozunurlukAyarla();
    }
}

function sesDegistir() {
    ses.durumDegistir();
    sesDugmesiGuncelle();
}

function sesDugmesiGuncelle() {
    const ikon = ses.acik ? '🔊' : '🔇';
    const btn = document.getElementById('sesDugmesi');
    if (btn) btn.textContent = ikon;
    const oyunIciBtn = document.getElementById('oyunIciSesBtn');
    if (oyunIciBtn) oyunIciBtn.textContent = ikon;
}

async function cikisYap() {
    await api.post('/api/auth/cikis').catch(() => {});
    window.location.href = '/index.html?v=5.2';
}
