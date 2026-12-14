/**
 * Anadolu Yolculuğu — Seyyah Kostüm Mağazası (localStorage tabanlı)
 * - Java backend ve MySQL şemasına dokunmadan oyuncu bakiyesiyle entegre çalışır.
 * - Satın alınan kostümleri, harcanan bakiyeyi ve kuşanılan (equipped) görünümleri
 *   localStorage üzerinde saklar; 3D İstanbul ve 3D Kapadokya oyunlarıyla senkronize eder.
 */
(function () {
    const ANAHTAR_SECILI_VAPUR = 'anadolu_secili_vapur_kostum';
    const ANAHTAR_SECILI_BALON = 'anadolu_secili_balon_kostum';
    const ANAHTAR_ALINANLAR = 'anadolu_alinan_kostumler';
    const KULLANICI_DEPO_ONEK = 'anadolu_magaza_v1_';

    const MAGAZA_URUNLERI = [
        // ====================================================================
        // İSTANBUL (VAPUR) KOSTÜMLERİ
        // ====================================================================
        {
            id: 'vapur_klasik',
            kategori: 'vapur',
            sehirEtiketi: 'İSTANBUL · VAPUR',
            nadirlik: 'Klasik',
            nadirlikSinif: 'klasik',
            ad: 'Klasik Şehir Hatları',
            aciklama: '1968 Haydarpaşa–Üsküdar hattının beyaz salonlu, sarı-siyah bacalı nostaljik Boğaz vapuru.',
            fiyat: 0,
            renkPaleti: ['#15181D', '#F6F2E8', '#D99A22', '#7D1A14'],
            onizlemeSvg: `<svg viewBox="0 0 220 120" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
                <defs>
                    <linearGradient id="bgV1" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stop-color="#1E3B52"/>
                        <stop offset="65%" stop-color="#3E6B89"/>
                        <stop offset="100%" stop-color="#102536"/>
                    </linearGradient>
                </defs>
                <rect width="220" height="120" rx="10" fill="url(#bgV1)"/>
                <circle cx="176" cy="28" r="15" fill="#FFD584" opacity="0.85"/>
                <path d="M0 92 Q55 86 110 92 T220 92 L220 120 L0 120 Z" fill="#0E2A3D"/>
                <!-- Vapur Gövde -->
                <polygon points="34,82 186,82 172,95 46,95" fill="#15181D" stroke="#F3EFE6" stroke-width="1.5"/>
                <polygon points="44,91 175,91 172,95 46,95" fill="#7D1A14"/>
                <!-- Alt ve Üst Salonlar -->
                <rect x="52" y="66" width="112" height="16" rx="3" fill="#F6F2E8" stroke="#D8CEBC" stroke-width="1"/>
                <rect x="68" y="52" width="76" height="14" rx="2.5" fill="#F6F2E8" stroke="#D8CEBC" stroke-width="1"/>
                <!-- Kaptan Köşkü -->
                <rect x="116" y="42" width="24" height="10" rx="2" fill="#F6F2E8"/>
                <rect x="120" y="44" width="18" height="4" fill="#1B3A4B"/>
                <!-- Sarı-Siyah Şehir Hatları Bacası -->
                <g transform="translate(96, 30) rotate(-6)">
                    <rect x="0" y="6" width="14" height="18" rx="2" fill="#D99A22"/>
                    <rect x="0" y="0" width="14" height="6" rx="1.5" fill="#1B1F24"/>
                </g>
                <!-- Işıklı Pencereler -->
                <g fill="#FFC46E">
                    <rect x="60" y="70" width="8" height="7" rx="1"/><rect x="74" y="70" width="8" height="7" rx="1"/>
                    <rect x="88" y="70" width="8" height="7" rx="1"/><rect x="102" y="70" width="8" height="7" rx="1"/>
                    <rect x="116" y="70" width="8" height="7" rx="1"/><rect x="130" y="70" width="8" height="7" rx="1"/>
                    <rect x="144" y="70" width="8" height="7" rx="1"/>
                    <rect x="76" y="56" width="8" height="6" rx="1"/><rect x="92" y="56" width="8" height="6" rx="1"/>
                    <rect x="108" y="56" width="8" height="6" rx="1"/><rect x="124" y="56" width="8" height="6" rx="1"/>
                </g>
                <path d="M18 98 Q65 93 112 98 T204 98" fill="none" stroke="#8BD3F7" stroke-width="1.5" opacity="0.55"/>
            </svg>`
        },
        {
            id: 'vapur_kraliyet',
            kategori: 'vapur',
            sehirEtiketi: 'İSTANBUL · VAPUR',
            nadirlik: 'Destansı',
            nadirlikSinif: 'destansi',
            ad: 'Kraliyet Altın Vapuru',
            aciklama: 'Sedef fildişi bordası, 24 ayar altın varak güverte saçakları ve saltanat armalı altın bacasıyla saray vapuru.',
            fiyat: 90,
            renkPaleti: ['#FBF5E6', '#E5B546', '#6E1419', '#FFF1B8'],
            onizlemeSvg: `<svg viewBox="0 0 220 120" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
                <defs>
                    <linearGradient id="bgV2" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stop-color="#2D1B10"/>
                        <stop offset="55%" stop-color="#5C3A1B"/>
                        <stop offset="100%" stop-color="#1A2C3B"/>
                    </linearGradient>
                    <linearGradient id="altinGrad" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stop-color="#B8831E"/>
                        <stop offset="50%" stop-color="#FFE48F"/>
                        <stop offset="100%" stop-color="#C89328"/>
                    </linearGradient>
                </defs>
                <rect width="220" height="120" rx="10" fill="url(#bgV2)"/>
                <circle cx="174" cy="26" r="17" fill="#FFE89C" opacity="0.9"/>
                <path d="M0 92 Q55 86 110 92 T220 92 L220 120 L0 120 Z" fill="#132533"/>
                <!-- Kraliyet Sedef & Altın Gövde -->
                <polygon points="34,82 186,82 172,95 46,95" fill="#FBF5E6" stroke="url(#altinGrad)" stroke-width="2"/>
                <polygon points="44,90 175,90 172,95 46,95" fill="#6E1419"/>
                <line x1="37" y1="85" x2="183" y2="85" stroke="url(#altinGrad)" stroke-width="2.5"/>
                <!-- Salonlar & Altın Varak Çatılar -->
                <rect x="52" y="66" width="112" height="16" rx="3" fill="#FFFDF7" stroke="#D9A438" stroke-width="1.2"/>
                <rect x="49" y="64" width="118" height="3.5" rx="1.5" fill="url(#altinGrad)"/>
                <rect x="68" y="51" width="76" height="13.5" rx="2.5" fill="#FFFDF7" stroke="#D9A438" stroke-width="1.2"/>
                <rect x="65" y="49" width="82" height="3" rx="1.5" fill="url(#altinGrad)"/>
                <!-- Köşk -->
                <rect x="116" y="40" width="24" height="9" rx="2" fill="#FFFDF7" stroke="#D9A438" stroke-width="1"/>
                <rect x="114" y="38.5" width="28" height="2.5" rx="1" fill="url(#altinGrad)"/>
                <!-- Altın & Bordo Saltanat Bacası -->
                <g transform="translate(95, 27) rotate(-6)">
                    <rect x="0" y="6" width="15" height="18" rx="2" fill="url(#altinGrad)"/>
                    <rect x="0" y="0" width="15" height="6" rx="1.5" fill="#6E1419"/>
                    <rect x="-1" y="5.5" width="17" height="2" fill="#FFF2BA"/>
                </g>
                <!-- Kristal Avize Pencereleri -->
                <g fill="#FFD86B">
                    <rect x="60" y="70" width="8" height="7" rx="1.5"/><rect x="76" y="70" width="8" height="7" rx="1.5"/>
                    <rect x="92" y="70" width="8" height="7" rx="1.5"/><rect x="108" y="70" width="8" height="7" rx="1.5"/>
                    <rect x="124" y="70" width="8" height="7" rx="1.5"/><rect x="140" y="70" width="8" height="7" rx="1.5"/>
                    <rect x="78" y="55" width="9" height="6" rx="1.5"/><rect x="96" y="55" width="9" height="6" rx="1.5"/>
                    <rect x="114" y="55" width="9" height="6" rx="1.5"/>
                </g>
                <path d="M18 98 Q65 93 112 98 T204 98" fill="none" stroke="#FFE28A" stroke-width="1.6" opacity="0.65"/>
            </svg>`
        },
        {
            id: 'vapur_neon',
            kategori: 'vapur',
            sehirEtiketi: 'İSTANBUL · VAPUR',
            nadirlik: 'Efsanevi',
            nadirlikSinif: 'efsanevi',
            ad: 'Gece Neon / Modern Yat',
            aciklama: 'Obsidyen karbon gövdesi, elektrik camgöbeği ve macenta HDR neon şeritleriyle fütüristik Boğaz süper yatı.',
            fiyat: 140,
            renkPaleti: ['#0B101B', '#00F0FF', '#D946EF', '#1E293B'],
            onizlemeSvg: `<svg viewBox="0 0 220 120" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
                <defs>
                    <linearGradient id="bgV3" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stop-color="#070B19"/>
                        <stop offset="55%" stop-color="#161436"/>
                        <stop offset="100%" stop-color="#092032"/>
                    </linearGradient>
                </defs>
                <rect width="220" height="120" rx="10" fill="url(#bgV3)"/>
                <circle cx="176" cy="26" r="13" fill="#D946EF" opacity="0.35"/>
                <circle cx="176" cy="26" r="8" fill="#00F0FF" opacity="0.75"/>
                <path d="M0 92 Q55 87 110 92 T220 92 L220 120 L0 120 Z" fill="#061320"/>
                <!-- Modern Karbon Yat Gövdesi -->
                <polygon points="28,81 192,81 174,95 44,95" fill="#0B111E" stroke="#00F0FF" stroke-width="1.8"/>
                <line x1="38" y1="88" x2="180" y2="88" stroke="#D946EF" stroke-width="2"/>
                <!-- Aerodinamik Füme Üst Katlar -->
                <polygon points="48,81 58,66 164,66 174,81" fill="#131C2E" stroke="#00F0FF" stroke-width="1.2"/>
                <polygon points="68,66 78,53 144,53 152,66" fill="#182338" stroke="#D946EF" stroke-width="1.2"/>
                <!-- Modern Radar / Egzoz Kulesi -->
                <polygon points="94,53 102,34 114,34 110,53" fill="#0F172A" stroke="#00F0FF" stroke-width="1.3"/>
                <!-- Neon Cam Bandı -->
                <polygon points="62,70 158,70 163,76 57,76" fill="#00F0FF" opacity="0.82"/>
                <polygon points="80,57 140,57 144,62 76,62" fill="#E879F9" opacity="0.85"/>
                <!-- Suya Yansıyan Neon Parıltı -->
                <path d="M22 99 Q70 94 118 99 T202 99" fill="none" stroke="#00F0FF" stroke-width="2" opacity="0.8"/>
                <path d="M40 105 Q95 101 150 105 T195 105" fill="none" stroke="#D946EF" stroke-width="1.5" opacity="0.65"/>
            </svg>`
        },

        // ====================================================================
        // KAPADOKYA (BALON) KOSTÜMLERİ
        // ====================================================================
        {
            id: 'balon_klasik',
            kategori: 'balon',
            sehirEtiketi: 'KAPADOKYA · BALON',
            nadirlik: 'Klasik',
            nadirlikSinif: 'klasik',
            ad: 'Klasik Göreme Balonu',
            aciklama: 'Turkuaz, krem ve kiremit dilimleri üzerinde Anadolu koçboynuzu kilim motifli geleneksel balon.',
            fiyat: 0,
            renkPaleti: ['#1F6E8C', '#F6EFE0', '#C83E31', '#EBC067'],
            onizlemeSvg: `<svg viewBox="0 0 220 120" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
                <defs>
                    <linearGradient id="bgB1" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stop-color="#3A243B"/>
                        <stop offset="60%" stop-color="#C86D51"/>
                        <stop offset="100%" stop-color="#F3B562"/>
                    </linearGradient>
                </defs>
                <rect width="220" height="120" rx="10" fill="url(#bgB1)"/>
                <!-- Peribacası Silüetleri -->
                <polygon points="18,120 26,88 34,120" fill="#4A2521" opacity="0.65"/>
                <polygon points="182,120 191,82 200,120" fill="#4A2521" opacity="0.65"/>
                <!-- Balon Kubbesi -->
                <ellipse cx="110" cy="48" rx="34" ry="36" fill="#F6EFE0"/>
                <path d="M110 12 C93 12 84 30 88 64 L100 84 L120 84 L132 64 C136 30 127 12 110 12 Z" fill="#1F6E8C"/>
                <path d="M110 12 C103 12 99 30 101 64 L106 84 L114 84 L119 64 C121 30 117 12 110 12 Z" fill="#C83E31"/>
                <!-- Kilim Kuşağı -->
                <rect x="77" y="42" width="66" height="12" rx="2" fill="#9E2A22" stroke="#EBC067" stroke-width="1.5"/>
                <polygon points="94,48 98,44 102,48 98,52" fill="#FFF5DC"/>
                <polygon points="110,48 114,44 118,48 114,52" fill="#FFF5DC"/>
                <polygon points="126,48 122,44 118,48 122,52" fill="#FFF5DC" opacity="0"/>
                <!-- Alev & Sepet -->
                <line x1="102" y1="84" x2="104" y2="96" stroke="#EBC067" stroke-width="1.2"/>
                <line x1="118" y1="84" x2="116" y2="96" stroke="#EBC067" stroke-width="1.2"/>
                <circle cx="110" cy="90" r="3.5" fill="#FFB347"/>
                <rect x="101" y="96" width="18" height="13" rx="2.5" fill="#8B5A2E" stroke="#4A2916" stroke-width="1.2"/>
            </svg>`
        },
        {
            id: 'balon_ayyildiz',
            kategori: 'balon',
            sehirEtiketi: 'KAPADOKYA · BALON',
            nadirlik: 'Destansı',
            nadirlikSinif: 'destansi',
            ad: 'Kırmızı-Beyaz Ay Yıldız',
            aciklama: 'Al kırmızı ve sedef beyazı kubbe dilimleri üzerinde parlayan Ay-Yıldız motifli şafak balonu.',
            fiyat: 80,
            renkPaleti: ['#E30A17', '#FFFFFF', '#9E0B14', '#F5D061'],
            onizlemeSvg: `<svg viewBox="0 0 220 120" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
                <defs>
                    <linearGradient id="bgB2" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stop-color="#2B090E"/>
                        <stop offset="55%" stop-color="#7A1621"/>
                        <stop offset="100%" stop-color="#D96B43"/>
                    </linearGradient>
                </defs>
                <rect width="220" height="120" rx="10" fill="url(#bgB2)"/>
                <polygon points="22,120 30,85 38,120" fill="#3B1014" opacity="0.65"/>
                <polygon points="180,120 190,80 200,120" fill="#3B1014" opacity="0.65"/>
                <!-- Kırmızı-Beyaz Balon Kubbesi -->
                <ellipse cx="110" cy="48" rx="35" ry="36" fill="#E30A17" stroke="#FFFFFF" stroke-width="1.5"/>
                <path d="M84 24 Q110 18 136 24" fill="none" stroke="#FFFFFF" stroke-width="2.5" opacity="0.9"/>
                <path d="M95 82 L125 82" stroke="#FFFFFF" stroke-width="3"/>
                <!-- Ay ve Yıldız -->
                <circle cx="105" cy="47" r="12" fill="#FFFFFF"/>
                <circle cx="108.5" cy="47" r="9.5" fill="#E30A17"/>
                <polygon points="122,47 125,49 124,45.5 127,43.5 123.3,43.5 122,40 120.7,43.5 117,43.5 120,45.5 119,49" fill="#FFFFFF"/>
                <!-- Sepet -->
                <line x1="102" y1="84" x2="104" y2="96" stroke="#FFFFFF" stroke-width="1.2"/>
                <line x1="118" y1="84" x2="116" y2="96" stroke="#FFFFFF" stroke-width="1.2"/>
                <circle cx="110" cy="90" r="3.8" fill="#FFE082"/>
                <rect x="101" y="96" width="18" height="13" rx="2.5" fill="#7A1218" stroke="#F5EFE6" stroke-width="1.3"/>
            </svg>`
        },
        {
            id: 'balon_altin_mor',
            kategori: 'balon',
            sehirEtiketi: 'KAPADOKYA · BALON',
            nadirlik: 'Efsanevi',
            nadirlikSinif: 'efsanevi',
            ad: 'Altın & Mor Sinematik Balon',
            aciklama: 'İmparatorluk kadife moru ve 24 ayar altın varak dilimleriyle Kapadokya semalarının en görkemli balonu.',
            fiyat: 130,
            renkPaleti: ['#4C1D95', '#FACC15', '#2E1065', '#FEF08A'],
            onizlemeSvg: `<svg viewBox="0 0 220 120" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
                <defs>
                    <linearGradient id="bgB3" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stop-color="#170926"/>
                        <stop offset="55%" stop-color="#3B155E"/>
                        <stop offset="100%" stop-color="#9A5B25"/>
                    </linearGradient>
                    <linearGradient id="morAltin" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stop-color="#C89328"/>
                        <stop offset="50%" stop-color="#FEF08A"/>
                        <stop offset="100%" stop-color="#CA8A04"/>
                    </linearGradient>
                </defs>
                <rect width="220" height="120" rx="10" fill="url(#bgB3)"/>
                <circle cx="175" cy="28" r="14" fill="#FDE047" opacity="0.75"/>
                <polygon points="20,120 29,84 38,120" fill="#240B36" opacity="0.75"/>
                <polygon points="182,120 191,80 200,120" fill="#240B36" opacity="0.75"/>
                <!-- Mor & Altın Kubbe -->
                <ellipse cx="110" cy="48" rx="35" ry="36" fill="#3B1254" stroke="url(#morAltin)" stroke-width="2"/>
                <path d="M110 12 C94 12 86 30 90 64 L100 84 L120 84 L130 64 C134 30 126 12 110 12 Z" fill="url(#morAltin)"/>
                <path d="M110 12 C103 12 99 30 101 64 L106 84 L114 84 L119 64 C121 30 117 12 110 12 Z" fill="#4C1D95"/>
                <!-- Altın İşlemeli Kuşak -->
                <rect x="76" y="42" width="68" height="12" rx="2" fill="#240A38" stroke="#FDE047" stroke-width="1.6"/>
                <circle cx="94" cy="48" r="3" fill="#FDE047"/>
                <circle cx="110" cy="48" r="3.8" fill="#FEF08A"/>
                <circle cx="126" cy="48" r="3" fill="#FDE047"/>
                <!-- Altın Sepet -->
                <line x1="102" y1="84" x2="104" y2="96" stroke="#FDE047" stroke-width="1.4"/>
                <line x1="118" y1="84" x2="116" y2="96" stroke="#FDE047" stroke-width="1.4"/>
                <circle cx="110" cy="90" r="4" fill="#FEF08A"/>
                <rect x="101" y="96" width="18" height="13" rx="2.5" fill="url(#morAltin)" stroke="#3B1254" stroke-width="1.3"/>
            </svg>`
        }
    ];

    let aktifKategoriFiltresi = 'tumu';
    let bildirimZamanlayici = null;

    function aktifKullaniciAnahtari() {
        const k = (typeof durum !== 'undefined' && durum && durum.kullanici) ? durum.kullanici : null;
        return KULLANICI_DEPO_ONEK + (k && k.id ? k.id : 'misafir');
    }

    function varsayilanDepo() {
        return {
            alinanlar: ['vapur_klasik', 'balon_klasik'],
            seciliVapur: 'vapur_klasik',
            seciliBalon: 'balon_klasik',
            harcananPara: 0
        };
    }

    function depoOku() {
        const varsayilan = varsayilanDepo();
        try {
            const ham = localStorage.getItem(aktifKullaniciAnahtari());
            if (!ham) return varsayilan;
            const veri = JSON.parse(ham);
            const alinanSet = new Set(['vapur_klasik', 'balon_klasik', ...(Array.isArray(veri.alinanlar) ? veri.alinanlar : [])]);
            const seciliVapur = alinanSet.has(veri.seciliVapur) ? veri.seciliVapur : 'vapur_klasik';
            const seciliBalon = alinanSet.has(veri.seciliBalon) ? veri.seciliBalon : 'balon_klasik';
            const harcananPara = Math.max(0, Number(veri.harcananPara) || 0);
            return {
                alinanlar: Array.from(alinanSet),
                seciliVapur,
                seciliBalon,
                harcananPara
            };
        } catch (_) {
            return varsayilan;
        }
    }

    function depoKaydet(veri) {
        try {
            localStorage.setItem(aktifKullaniciAnahtari(), JSON.stringify(veri));
            // 3D oyun modüllerinin doğrudan okuyabilmesi için aktif kostüm anahtarlarını da senkronla
            localStorage.setItem(ANAHTAR_SECILI_VAPUR, veri.seciliVapur);
            localStorage.setItem(ANAHTAR_SECILI_BALON, veri.seciliBalon);
            localStorage.setItem(ANAHTAR_ALINANLAR, JSON.stringify(veri.alinanlar));
        } catch (e) {
            console.warn('Mağaza verisi localStorage üzerine yazılamadı:', e);
        }
    }

    function senkronizeEt() {
        const veri = depoOku();
        depoKaydet(veri);
        return veri;
    }

    function sunucuParaGetir() {
        if (typeof durum !== 'undefined' && durum && durum.kullanici && typeof durum.kullanici.para === 'number') {
            return durum.kullanici.para;
        }
        return 0;
    }

    function bakiyeGetir() {
        const veri = depoOku();
        return Math.max(0, sunucuParaGetir() - veri.harcananPara);
    }

    function hudBakiyeGuncelle() {
        const bakiye = bakiyeGetir();
        const ustParaEl = document.getElementById('ustPara');
        if (ustParaEl) ustParaEl.textContent = bakiye;
        const magazaBakiyeEl = document.getElementById('magazaBakiye');
        if (magazaBakiyeEl) magazaBakiyeEl.textContent = bakiye;
    }

    function bildirimGoster(mesaj, tip = 'basari') {
        const el = document.getElementById('magazaBildirim');
        if (!el) return;
        el.textContent = mesaj;
        el.className = `magaza-bildirim goster ${tip}`;
        if (bildirimZamanlayici) clearTimeout(bildirimZamanlayici);
        bildirimZamanlayici = setTimeout(() => {
            el.classList.remove('goster');
        }, 3200);
    }

    function urunBul(urunId) {
        return MAGAZA_URUNLERI.find(u => u.id === urunId) || null;
    }

    function satinAl(urunId) {
        const urun = urunBul(urunId);
        if (!urun) return;

        const veri = depoOku();
        if (veri.alinanlar.includes(urun.id)) {
            kusan(urun.id);
            return;
        }

        const mevcutBakiye = bakiyeGetir();
        if (mevcutBakiye < urun.fiyat) {
            if (window.ses) window.ses.hasar();
            bildirimGoster(`Yetersiz bakiye! "${urun.ad}" için ${urun.fiyat - mevcutBakiye} ₺ daha harçlık gerekiyor.`, 'hata');
            return;
        }

        veri.harcananPara += urun.fiyat;
        veri.alinanlar.push(urun.id);

        depoKaydet(veri);
        hudBakiyeGuncelle();
        kartlariCiz();

        if (window.ses) {
            window.ses.altin();
        }
        bildirimGoster(`✦ "${urun.ad}" satın alındı! Şimdi "Seç / Kuşan" butonuna tıklayarak kuşanabilirsin.`, 'basari');
    }

    function kusan(urunId) {
        const urun = urunBul(urunId);
        if (!urun) return;

        const veri = depoOku();
        if (!veri.alinanlar.includes(urun.id)) {
            satinAl(urun.id);
            return;
        }

        if (urun.kategori === 'vapur') {
            veri.seciliVapur = urun.id;
        } else if (urun.kategori === 'balon') {
            veri.seciliBalon = urun.id;
        }

        depoKaydet(veri);
        kartlariCiz();

        if (window.ses) {
            window.ses.tiklama();
            window.ses.muhurSesi();
        }
        const oyunAdi = urun.kategori === 'vapur' ? '3D İstanbul Boğaz' : '3D Kapadokya Balon';
        bildirimGoster(`✓ "${urun.ad}" kuşanıldı! ${oyunAdi} oyununda yeni görünümün aktif.`, 'bilgi');
    }

    function kategoriSec(kategori) {
        aktifKategoriFiltresi = kategori || 'tumu';
        if (window.ses) window.ses.tiklama();
        document.querySelectorAll('.magaza-sekme-btn').forEach(btn => {
            btn.classList.toggle('aktif', btn.dataset.kategori === aktifKategoriFiltresi);
        });
        kartlariCiz();
    }

    function kartlariCiz() {
        const izgara = document.getElementById('magazaUrunIzgara');
        if (!izgara) return;

        const veri = depoOku();
        const bakiye = bakiyeGetir();
        hudBakiyeGuncelle();

        const gosterilecekler = MAGAZA_URUNLERI.filter(u =>
            aktifKategoriFiltresi === 'tumu' ? true : u.kategori === aktifKategoriFiltresi
        );

        izgara.innerHTML = '';

        gosterilecekler.forEach(urun => {
            const alindi = veri.alinanlar.includes(urun.id) || urun.fiyat === 0;
            const secili = (urun.kategori === 'vapur' && veri.seciliVapur === urun.id) ||
                           (urun.kategori === 'balon' && veri.seciliBalon === urun.id);
            const bakiyeYeterli = bakiye >= urun.fiyat;

            const kart = document.createElement('div');
            kart.className = `magaza-urun-kart ${secili ? 'kusanildi' : ''} ${alindi ? 'sahip' : ''}`;

            const renkNoktalari = urun.renkPaleti
                .map(r => `<span class="magaza-renk-nokta" style="background:${r};"></span>`)
                .join('');

            const fiyatEtiketi = urun.fiyat === 0
                ? `<span class="magaza-fiyat-rozet ucretsiz">Ücretsiz</span>`
                : (alindi
                    ? `<span class="magaza-fiyat-rozet sahip-rozet">Envanterde</span>`
                    : `<span class="magaza-fiyat-rozet">🪙 ${urun.fiyat} ₺</span>`);

            let aksiyonHtml = '';
            if (secili) {
                aksiyonHtml = `
                    <button type="button" class="btn magaza-aksiyon-btn aktif-kusanildi" disabled>
                        ✓ Kuşanıldı
                    </button>
                `;
            } else if (alindi) {
                aksiyonHtml = `
                    <button type="button" class="btn btn-altin magaza-aksiyon-btn" data-islem="kusan" data-id="${urun.id}">
                        Seç / Kuşan
                    </button>
                `;
            } else {
                aksiyonHtml = `
                    <button type="button" class="btn btn-birincil magaza-aksiyon-btn ${!bakiyeYeterli ? 'yetersiz' : ''}" data-islem="satinAl" data-id="${urun.id}">
                        🪙 Satın Al · ${urun.fiyat} ₺
                    </button>
                `;
            }

            kart.innerHTML = `
                <div class="magaza-onizleme-kutu">
                    ${urun.onizlemeSvg}
                    <span class="magaza-kategori-etiket">${urun.sehirEtiketi}</span>
                    <span class="magaza-nadirlik-etiket ${urun.nadirlikSinif}">${urun.nadirlik}</span>
                </div>
                <div class="magaza-kart-govde">
                    <div class="magaza-kart-ust-satir">
                        <h3 class="magaza-urun-ad">${urun.ad}</h3>
                        ${fiyatEtiketi}
                    </div>
                    <p class="magaza-urun-aciklama">${urun.aciklama}</p>
                    <div class="magaza-kart-alt-satir">
                        <div class="magaza-palet-kutu" title="3D Materyal Renk Paleti">
                            ${renkNoktalari}
                        </div>
                        ${aksiyonHtml}
                    </div>
                </div>
            `;

            const btn = kart.querySelector('button[data-islem]');
            if (btn) {
                btn.addEventListener('click', () => {
                    if (btn.dataset.islem === 'satinAl') satinAl(urun.id);
                    else if (btn.dataset.islem === 'kusan') kusan(urun.id);
                });
            }

            izgara.appendChild(kart);
        });
    }

    function ac() {
        if (window.ses) window.ses.tiklama();
        senkronizeEt();
        kartlariCiz();
        const modal = document.getElementById('modalMagaza');
        if (modal) modal.classList.add('acik');
    }

    function kapat() {
        if (window.ses) window.ses.tiklama();
        const modal = document.getElementById('modalMagaza');
        if (modal) modal.classList.remove('acik');
    }

    function seciliVapurKostumuGetir() {
        try {
            return localStorage.getItem(ANAHTAR_SECILI_VAPUR) || depoOku().seciliVapur || 'vapur_klasik';
        } catch (_) {
            return 'vapur_klasik';
        }
    }

    function seciliBalonKostumuGetir() {
        try {
            return localStorage.getItem(ANAHTAR_SECILI_BALON) || depoOku().seciliBalon || 'balon_klasik';
        } catch (_) {
            return 'balon_klasik';
        }
    }

    // ESC ile mağaza modalını kapatma ve perde tıklaması desteği
    document.addEventListener('keydown', (e) => {
        if (e.code === 'Escape') {
            const modal = document.getElementById('modalMagaza');
            if (modal && modal.classList.contains('acik')) {
                e.stopPropagation();
                kapat();
            }
        }
    });

    window.magaza = {
        urunler: MAGAZA_URUNLERI,
        senkronizeEt,
        bakiyeGetir,
        hudBakiyeGuncelle,
        satinAl,
        kusan,
        kategoriSec,
        ac,
        kapat,
        seciliVapurKostumuGetir,
        seciliBalonKostumuGetir
    };

    window.magazaModalAc = ac;
    window.magazaModalKapat = kapat;
    window.magazaKategoriSec = kategoriSec;
})();
