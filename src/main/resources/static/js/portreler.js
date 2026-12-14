/**
 * Karakter Portreleri (SVG Illustrasyon Portre Motoru):
 * - Dede (Seyyah Kemal Dede)
 * - Istanbul: Kaptan Haydar Reis
 * - Kapadokya: Pilot Nevzat Usta
 * - Gaziantep: Baklavaci Mehmet Usta
 */
const KarakterPortreleri = {
    dede: `
    <svg viewBox="0 0 220 240" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="bgDede" cx="50%" cy="45%" r="55%">
          <stop offset="0%" stop-color="#F6E2B8"/>
          <stop offset="100%" stop-color="#9E6B3B"/>
        </radialGradient>
        <linearGradient id="yelekDede" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#6B482F"/>
          <stop offset="100%" stop-color="#422B1B"/>
        </linearGradient>
      </defs>
      <circle cx="110" cy="120" r="102" fill="url(#bgDede)" stroke="#C49533" stroke-width="4"/>
      <!-- Omuz ve Yelek -->
      <path d="M35,222 Q110,170 185,222 Z" fill="#FAF4E6"/>
      <path d="M44,222 Q72,175 110,192 Q148,175 176,222 Z" fill="url(#yelekDede)" stroke="#2A1A10" stroke-width="2.5"/>
      <!-- Cep saati zinciri -->
      <path d="M110,202 Q132,216 148,204" fill="none" stroke="#D9A83E" stroke-width="2.5"/>
      <!-- Boyun ve Yuz -->
      <rect x="95" y="146" width="30" height="28" rx="10" fill="#E5B892"/>
      <ellipse cx="110" cy="112" rx="44" ry="52" fill="#EFC5A1" stroke="#5A3D28" stroke-width="2.2"/>
      <!-- Kulaklar -->
      <ellipse cx="65" cy="115" rx="7" ry="13" fill="#E5B892"/>
      <ellipse cx="155" cy="115" rx="7" ry="13" fill="#E5B892"/>
      <!-- Gumus Beyaz Saclar & Kasket -->
      <path d="M64,98 Q62,56 110,54 Q158,56 156,98 Q144,76 110,76 Q76,76 64,98 Z" fill="#E8E6E1" stroke="#6E6A63" stroke-width="2"/>
      <path d="M58,82 Q110,48 162,82 Q135,68 85,72 Z" fill="#5A4230" stroke="#2A1A10" stroke-width="2.2"/>
      <!-- Sicak Kaslar ve Gozler -->
      <path d="M82,98 Q93,92 102,97" fill="none" stroke="#DCD9D2" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M118,97 Q127,92 138,98" fill="none" stroke="#DCD9D2" stroke-width="4.5" stroke-linecap="round"/>
      <circle cx="92" cy="108" r="4.5" fill="#2A211B"/>
      <circle cx="128" cy="108" r="4.5" fill="#2A211B"/>
      <circle cx="93.5" cy="106.5" r="1.5" fill="#FFF"/>
      <circle cx="129.5" cy="106.5" r="1.5" fill="#FFF"/>
      <!-- Yuvarlak Gozluk -->
      <circle cx="92" cy="108" r="12" fill="none" stroke="#B8892D" stroke-width="2"/>
      <circle cx="128" cy="108" r="12" fill="none" stroke="#B8892D" stroke-width="2"/>
      <line x1="104" y1="108" x2="116" y2="108" stroke="#B8892D" stroke-width="2"/>
      <!-- Burun ve Pos Biyik + Tebessum -->
      <path d="M110,108 L106,123 Q110,126 114,123" fill="none" stroke="#B88764" stroke-width="2.2"/>
      <path d="M84,134 Q98,124 110,131 Q122,124 136,134 Q124,142 110,137 Q96,142 84,134 Z" fill="#EAE8E3" stroke="#7A746C" stroke-width="1.8"/>
      <path d="M97,143 Q110,151 123,143" fill="none" stroke="#7D4A38" stroke-width="2.2" stroke-linecap="round"/>
    </svg>`,

    istanbul: `
    <svg viewBox="0 0 220 240" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="bgKaptan" cx="50%" cy="45%" r="55%">
          <stop offset="0%" stop-color="#CFEAF4"/>
          <stop offset="100%" stop-color="#184E68"/>
        </radialGradient>
      </defs>
      <circle cx="110" cy="120" r="102" fill="url(#bgKaptan)" stroke="#C49533" stroke-width="4"/>
      <!-- Lacivert Kaptan Ceketi & Altin Apoletler -->
      <path d="M36,222 Q110,172 184,222 Z" fill="#16354D" stroke="#0E2233" stroke-width="2.5"/>
      <polygon points="94,182 126,182 110,216" fill="#FAF7F0"/>
      <polygon points="107,188 113,188 115,214 105,214" fill="#9E2F28"/>
      <rect x="48" y="188" width="24" height="8" rx="3" fill="#D9A83E"/>
      <rect x="148" y="188" width="24" height="8" rx="3" fill="#D9A83E"/>
      <!-- Yuz -->
      <rect x="95" y="146" width="30" height="28" rx="10" fill="#DFAD87"/>
      <ellipse cx="110" cy="115" rx="42" ry="49" fill="#E9BA94" stroke="#5A3D28" stroke-width="2.2"/>
      <!-- Beyaz Denizci Sakali ve Biyigi -->
      <path d="M69,122 Q72,166 110,170 Q148,166 151,122 Q140,144 110,145 Q80,144 69,122 Z" fill="#F0EEE9" stroke="#7A7670" stroke-width="1.8"/>
      <path d="M86,133 Q110,124 134,133 Q120,141 110,137 Q100,141 86,133 Z" fill="#FFFFFF" stroke="#7A7670" stroke-width="1.6"/>
      <!-- Gozler -->
      <circle cx="93" cy="109" r="4.5" fill="#1B2631"/>
      <circle cx="127" cy="109" r="4.5" fill="#1B2631"/>
      <path d="M82,99 Q93,95 102,99" fill="none" stroke="#524A42" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M118,99 Q127,95 138,99" fill="none" stroke="#524A42" stroke-width="3.5" stroke-linecap="round"/>
      <!-- Beyaz Sehir Hatlari Kaptan Sapkasi -->
      <path d="M60,86 Q110,96 160,86 L152,96 Q110,104 68,96 Z" fill="#16232E"/>
      <path d="M56,84 Q62,48 110,48 Q158,48 164,84 Z" fill="#FCF9F2" stroke="#1B2631" stroke-width="2.2"/>
      <rect x="65" y="76" width="90" height="9" fill="#16354D"/>
      <circle cx="110" cy="66" r="8" fill="#D9A83E"/>
    </svg>`,

    kapadokya: `
    <svg viewBox="0 0 220 240" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="bgPilot" cx="50%" cy="45%" r="55%">
          <stop offset="0%" stop-color="#FCE3BE"/>
          <stop offset="100%" stop-color="#C86D3B"/>
        </radialGradient>
      </defs>
      <circle cx="110" cy="120" r="102" fill="url(#bgPilot)" stroke="#C49533" stroke-width="4"/>
      <!-- Deri Pilot Ceketi ve Krem Atki -->
      <path d="M36,222 Q110,172 184,222 Z" fill="#6E3F24" stroke="#331B0E" stroke-width="2.5"/>
      <path d="M78,168 Q110,186 142,168 L136,198 Q110,208 84,198 Z" fill="#F6EBD6" stroke="#8C7355" stroke-width="2"/>
      <!-- Yuz -->
      <ellipse cx="110" cy="116" rx="41" ry="48" fill="#E8B68E" stroke="#5A3D28" stroke-width="2.2"/>
      <!-- Kahverengi Sac & Pilot Bere/Gozlugu -->
      <path d="M67,96 Q68,56 110,56 Q152,56 153,96 Z" fill="#4A2E1B"/>
      <rect x="70" y="68" width="80" height="20" rx="9" fill="#3B2416" stroke="#D9A83E" stroke-width="2"/>
      <circle cx="92" cy="78" r="11" fill="#7EC4CF" stroke="#D9A83E" stroke-width="3"/>
      <circle cx="128" cy="78" r="11" fill="#7EC4CF" stroke="#D9A83E" stroke-width="3"/>
      <!-- Gozler ve Gulumseme -->
      <circle cx="93" cy="112" r="4.5" fill="#2A1B12"/>
      <circle cx="127" cy="112" r="4.5" fill="#2A1B12"/>
      <path d="M88,134 Q110,127 132,134" fill="none" stroke="#4A2E1B" stroke-width="4" stroke-linecap="round"/>
      <path d="M96,142 Q110,152 124,142" fill="none" stroke="#6E3528" stroke-width="2.5" stroke-linecap="round"/>
    </svg>`,

    gaziantep: `
    <svg viewBox="0 0 220 240" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="bgUsta" cx="50%" cy="45%" r="55%">
          <stop offset="0%" stop-color="#EBF4DF"/>
          <stop offset="100%" stop-color="#497236"/>
        </radialGradient>
      </defs>
      <circle cx="110" cy="120" r="102" fill="url(#bgUsta)" stroke="#C49533" stroke-width="4"/>
      <!-- Beyaz Usta Onlugu -->
      <path d="M36,222 Q110,172 184,222 Z" fill="#FCF9F2" stroke="#8C8272" stroke-width="2.2"/>
      <path d="M76,178 L76,222 M144,178 L144,222" stroke="#497236" stroke-width="3"/>
      <!-- Yuz -->
      <ellipse cx="110" cy="118" rx="43" ry="49" fill="#ECC09B" stroke="#5A3D28" stroke-width="2.2"/>
      <!-- Geleneksel Beyaz Usta Kepi -->
      <path d="M68,92 Q70,54 110,54 Q150,54 152,92 Q110,84 68,92 Z" fill="#FFFFFF" stroke="#6E675C" stroke-width="2.2"/>
      <!-- Gozler ve Babacan Antep Biyigi -->
      <path d="M83,103 Q93,97 102,102" fill="none" stroke="#6E6A63" stroke-width="4" stroke-linecap="round"/>
      <path d="M118,102 Q127,97 137,103" fill="none" stroke="#6E6A63" stroke-width="4" stroke-linecap="round"/>
      <circle cx="93" cy="113" r="4.5" fill="#2A1D15"/>
      <circle cx="127" cy="113" r="4.5" fill="#2A1D15"/>
      <path d="M78,136 Q96,123 110,132 Q124,123 142,136 Q128,146 110,139 Q92,146 78,136 Z" fill="#D8D4CC" stroke="#666058" stroke-width="1.8"/>
      <path d="M96,146 Q110,155 124,146" fill="none" stroke="#7A4432" stroke-width="2.4" stroke-linecap="round"/>
    </svg>`
};

window.KarakterPortreleri = KarakterPortreleri;
