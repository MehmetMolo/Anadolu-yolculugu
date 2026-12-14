param(
    [string]$ApiKey = $env:GEMINI_API_KEY
)

$ErrorActionPreference = "Stop"
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

if (-not $ApiKey) {
    Write-Host "MISSING_GEMINI_API_KEY"
    exit 3
}

$projeKoku = Split-Path -Parent $MyInvocation.MyCommand.Path
$dublajKlasoru = Join-Path $projeKoku "src\main\resources\static\ses\dublaj"
New-Item -ItemType Directory -Force -Path $dublajKlasoru | Out-Null

function Invoke-GeminiJson {
    param(
        [string]$Uri,
        [string]$JsonBody
    )
    $hdrs = @{
        "x-goog-api-key" = $ApiKey
        "Content-Type"   = "application/json; charset=utf-8"
    }

    for ($deneme = 1; $deneme -le 6; $deneme++) {
        try {
            return Invoke-RestMethod -Uri $Uri -Method Post -Headers $hdrs -Body ([System.Text.Encoding]::UTF8.GetBytes($JsonBody))
        } catch {
            $detay = $_.Exception.Message
            if ($_.ErrorDetails -and $_.ErrorDetails.Message) {
                $detay = $_.ErrorDetails.Message
            }
            if ($detay -match "429|Too Many Requests|RESOURCE_EXHAUSTED" -and $deneme -lt 6) {
                $bekle = 16 * $deneme
                Write-Host "Dakikalik hiz siniri (429) - $bekle sn bekleniyor ($deneme/6)..."
                Start-Sleep -Seconds $bekle
                continue
            }
            throw "HTTP Hatasi ($Uri): $detay"
        }
    }
}

# Mevcut olusturulmus sesleri kontrol et ki gereksiz tekrar uretmesin
$mevcutSesler = @{}
try {
    $listeYanit = Invoke-RestMethod -Uri "https://generativelanguage.googleapis.com/v1beta/voices?type=prompted" `
        -Method Get -Headers @{ "x-goog-api-key" = $ApiKey }
    if ($listeYanit.voices) {
        foreach ($v in $listeYanit.voices) {
            if ($v.display_name -and $v.id) {
                $mevcutSesler[$v.display_name] = [string]$v.id
            }
        }
    }
} catch {}

function Tasarla-KarakterSesi {
    param(
        [string]$Ad,
        [string]$Tanim,
        [string]$YedekSes
    )
    if ($mevcutSesler.ContainsKey($Ad)) {
        $varOlanId = [string]$mevcutSesler[$Ad]
        Write-Host "Mevcut $Ad Ses ID bulundu: $varOlanId"
        return $varOlanId
    }

    Write-Host "Karakter sesi tasarlaniyor: $Ad ..."
    try {
        $escapedAd = ($Ad | ConvertTo-Json -Compress)
        $escapedTanim = ($Tanim | ConvertTo-Json -Compress)
        $voiceJson = @"
{
  "store": true,
  "voice": {
    "model": "gemini-3.8-flash-tts",
    "type": "prompted",
    "display_name": $escapedAd,
    "gender": "male",
    "language_code": "tr-TR",
    "prompted": {
      "input": $escapedTanim
    }
  }
}
"@
        $resp = Invoke-GeminiJson -Uri "https://generativelanguage.googleapis.com/v1beta/voices" -JsonBody $voiceJson
        if ($resp.id) {
            $yeniId = [string]$resp.id
            Write-Host "$Ad Ses ID: $yeniId"
            Start-Sleep -Seconds 8
            return $yeniId
        }
    } catch {
        Write-Host "$Ad icin yedek ses ($YedekSes) kullanilacak: $($_.Exception.Message)"
    }
    return $YedekSes
}

function Uret-TtsWav {
    param(
        [string]$DosyaAdi,
        [string]$Metin,
        [string]$VoiceName,
        [string]$Stil
    )
    $ciktiYolu = Join-Path $dublajKlasoru "$DosyaAdi.wav"
    if (Test-Path $ciktiYolu) {
        Write-Host "Hazir (geciliyor): $DosyaAdi.wav"
        return
    }
    Write-Host "Seslendiriliyor: $DosyaAdi.wav (Ses: $VoiceName) ..."

    $escapedText  = ($Metin | ConvertTo-Json -Compress)
    $escapedStyle = ($Stil  | ConvertTo-Json -Compress)
    $escapedVoice = ([string]$VoiceName | ConvertTo-Json -Compress)

    $istekJson = @"
{
  "model": "gemini-3.8-flash-lite-tts",
  "input": [
    {
      "type": "user_input",
      "content": [
        {
          "type": "text",
          "text": $escapedText,
          "annotations": [
            {
              "type": "speech_metadata",
              "style": $escapedStyle
            }
          ]
        }
      ]
    }
  ],
  "response_format": { "type": "audio" },
  "generation_config": {
    "speech_config": [
      { "voice": $escapedVoice }
    ]
  }
}
"@

    $yanit = Invoke-GeminiJson -Uri "https://generativelanguage.googleapis.com/v1beta/interactions" -JsonBody $istekJson

    $b64 = $null
    foreach ($step in $yanit.steps) {
        if ($step.type -eq "model_output") {
            foreach ($c in $step.content) {
                if ($c.type -eq "audio" -and $c.data) {
                    $b64 = $c.data
                }
            }
        }
    }

    if ($b64) {
        $baytlar = [Convert]::FromBase64String($b64)
        [IO.File]::WriteAllBytes($ciktiYolu, $baytlar)
        $hedefSinifKlasoru = Join-Path $projeKoku "target\classes\static\ses\dublaj"
        if (Test-Path (Join-Path $projeKoku "target\classes\static")) {
            New-Item -ItemType Directory -Force -Path $hedefSinifKlasoru | Out-Null
            [IO.File]::WriteAllBytes((Join-Path $hedefSinifKlasoru "$DosyaAdi.wav"), $baytlar)
        }
        Write-Host "Kaydedildi: $ciktiYolu"
    }
}

# 1. Kaptan Haydar Reis
$kaptanId = Tasarla-KarakterSesi `
    "Kaptan Haydar Reis" `
    "A seasoned 60-year-old Turkish Bosphorus ferry captain with a resonant, hearty, commanding yet warm baritone voice and confident maritime charm." `
    "Orus"

$kaptanStil = "hearty, warm, confident seasoned sea captain greeting an old friend's grandchild"
Uret-TtsWav "istanbul_1" "Sefalar getirdin genç gezgin! Rahmetli deden Kemal'le 1968 baharında az çay içmedik bu Haydarpaşa iskelesinde. Boğaz'ın rüzgârını herkesten iyi tanırdı." $kaptanId $kaptanStil
Uret-TtsWav "istanbul_2" "Boğaz bugün epey hareketli; kargo gemilerine, yatlara ve balıkçı takalarına çarpmadan dümen kır, altın Boğaz jetonlarını toplayarak Üsküdar'a yanaşalım!" $kaptanId $kaptanStil
Uret-TtsWav "istanbul_zafer" "Helal olsun kaptan! Vapuru Üsküdar iskelesine tereyağından kıl çeker gibi yanaştırdın!" $kaptanId "proud and celebratory sea captain"

# 2. Pilot Nevzat Usta
$pilotId = Tasarla-KarakterSesi `
    "Pilot Nevzat Usta" `
    "A friendly, energetic 38-year-old Turkish hot air balloon pilot in Cappadocia with a clear, bright, adventurous tenor-baritone voice." `
    "Puck"

$pilotStil = "calm, uplifting, enthusiastic balloon pilot at sunrise"
Uret-TtsWav "kapadokya_1" "Hoş geldin gezgin! Anadolu Ekspresi tam şafak sökerken yetişti. Dedenin Göreme vadisine hayranlıkla baktığı o sabahı hâlâ dün gibi hatırlıyorum." $pilotId $pilotStil
Uret-TtsWav "kapadokya_2" "Ateşi harladığında balonumuz göğe yükselir, bıraktığında vadiye süzülür. Peri bacalarına sürtmeden güneş kürelerini toplayalım!" $pilotId $pilotStil
Uret-TtsWav "kapadokya_zafer" "Harika bir uçuştu gezgin! Göreme vadisinin rüzgârıyla adeta dans ettin!" $pilotId "joyful and impressed pilot"

# 3. Baklavaci Mehmet Usta
$ustaId = Tasarla-KarakterSesi `
    "Baklavaci Mehmet Usta" `
    "A jovial, hospitable 62-year-old Turkish master baklava chef from Gaziantep with a rich, warm, fatherly voice full of pride and generosity." `
    "Charon"

$ustaStil = "warm, hospitable, proud traditional Gaziantep master craftsman"
Uret-TtsWav "gaziantep_1" "Başım gözüm üstüne geldin evladım! Dedenin kulakları çınlasın; Elmacı Pazarı'na her gelişinde sade yağın ve boz fıstığın kokusunu sokağın başından alırdı." $ustaId $ustaStil
Uret-TtsWav "gaziantep_2" "Bakır sininin karşısına geç bakalım! Hangi malzeme kâsesine dokunduğumu sırasıyla hafızanda tut, beş kat Antep baklavasını birlikte dizelim!" $ustaId $ustaStil
Uret-TtsWav "gaziantep_zafer" "Maşallah çırak! Kırk kat yufkayı da boz fıstıkla altın gibi dizdin, tam Antep işi oldu!" $ustaId "delighted and proud master chef"

# 4. Cini Ustasi Ismail Efendi & Dede Iznik Tren Hatirasi
$dedeId = Tasarla-KarakterSesi `
    "Seyyah Kemal Dede" `
    "A warm, gentle, nostalgic 75-year-old Turkish grandfather and seasoned Anatolian traveler with a wise, affectionate storytelling baritone voice." `
    "Charon"
Uret-TtsWav "tren_iznik" "Tren Sapanca'yı geçip İznik Gölü'ne kıvrıldığında, çini fırınlarının çam kokulu dumanı vagonumuza dolardı evladım..." $dedeId "nostalgic, gentle, warm elderly Turkish grandfather reminiscing on a train"

$ciniUstaId = Tasarla-KarakterSesi `
    "Cini Ustasi Ismail Efendi" `
    "A calm, wise, deeply dignified 65-year-old Turkish master ceramicist in Iznik with a gentle, resonant, patient baritone voice full of quiet artisan mastery." `
    "Fenrir"

$ciniStil = "calm, patient, warm and dignified elderly Turkish ceramic master in his stone workshop"
Uret-TtsWav "iznik_1" "Hoş geldin evladım! Rahmetli Kemal deden bu taş atölyeye geldiğinde saatlerce çarkın başından ayrılmaz, 'Toprak insanın sabrını ölçer usta' derdi." $ciniUstaId $ciniStil
Uret-TtsWav "iznik_2" "Gel bakalım çarkın başına! Önce ıslak kuvars hamurunu kalıba göre incelikle şekillendir, ardından dönerken kobalt mavisi ve mercan kırmızısıyla lale motiflerini işle!" $ciniUstaId $ciniStil
Uret-TtsWav "iznik_zafer" "Eline koluna sağlık çırak! Mercan kırmızısı tıpkı on altıncı yüzyıl saray çinileri gibi kor ateşten parlayarak çıktı!" $ciniUstaId "deeply proud, warm and admiring master artisan"

# 5. Kayak Ustasi Dursun Dadas & Dede Erzurum Tren Hatirasi
Uret-TtsWav "tren_erzurum" "Doğu Ekspresi Fırat vadisini tırmanıp Erzurum ovasına çıktığında, Palandöken'in bembeyaz zirvesi bulutları delerdi evladım..." $dedeId "nostalgic, gentle, warm elderly Turkish grandfather reminiscing on a train"

$dadasId = Tasarla-KarakterSesi `
    "Kayak Ustasi Dursun Dadas" `
    "A hearty, warm, charismatic 48-year-old Turkish master ski instructor from Erzurum with a resonant, spirited, brotherly baritone voice full of mountain energy and warm Anatolian Dadas hospitality." `
    "Orus"

$dadasStil = "hearty, warm, energetic and hospitable Erzurum Dadas ski master welcoming a friend's grandchild on snowy Mount Palandoken"
Uret-TtsWav "erzurum_1" "Sefalar getirdin dadaş! Rahmetli Kemal deden altmış sekiz kışında Palandöken'e çıktığında tipi dinlemez, tahta kayaklarla Ejder Pisti'nden rüzgâr gibi süzülürdü." $dadasId $dadasStil
Uret-TtsWav "erzurum_2" "Kırmızı ve mavi slalom bayraklarının tam ortasından geçip kombonu katla; çamlara ve kayalara dikkat et, üşüdükçe sıcak Erzurum çayını ve salebi kap!" $dadasId $dadasStil
Uret-TtsWav "erzurum_basla" "Haydi bakalım dadaş, yolun açık, kayakların keskin olsun!" $dadasId "enthusiastic and encouraging ski coach sending a skier down the mountain"
Uret-TtsWav "erzurum_kombo" "Helal olsun dadaş! Bayrakların arasından rüzgâr gibi süzülüyorsun!" $dadasId "excited, proud and cheering ski master"
Uret-TtsWav "erzurum_cay" "Afiyet şifa olsun dadaş, sıcak çay içini ısıtsın!" $dadasId "warm, joyful and hospitable Erzurum host"
Uret-TtsWav "erzurum_dikkat" "Aman dikkat et dadaş, çamlara teğet geç!" $dadasId "caring and alert ski instructor calling out on the slope"
Uret-TtsWav "erzurum_zafer" "Helal olsun dadaş! Palandöken'in tozunu attırdın, Ejder Pisti'ni rüzgâr gibi indin!" $dadasId "deeply proud, celebratory and joyful Erzurum Dadas master"
Uret-TtsWav "erzurum_teselli" "Canın sağ olsun dadaş! Bir bardak sıcak çay içip soluklan, yeniden zirveye çıkalım!" $dadasId "warm, comforting and encouraging brotherly ski master"

Write-Host "TUM_KARAKTERLER_TAMAMLANDI"
