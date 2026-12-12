(function () {
  const $ = id => document.getElementById(id);

  const I18N = {
    en: {
      demoMode: 'Demo Mode',
      navPond: 'My Pond',
      navForecast: 'Next 6 Hours',
      navCam: 'Water & Guard',
      navUnit: 'Pond Unit',
      navPondMob: 'Pond',
      navForecastMob: '6h Watch',
      navCamMob: 'Guard',
      navUnitMob: 'Unit',
      smsLabel: 'Phone SMS',
      seePhoto: 'See Photo',
      pondCheck: 'Pond Check',
      comfortLabel: 'Comfort',
      whatToDo: 'What To Do Now',
      lblWarmth: 'Water Warmth',
      lblLevel: 'Water Level',
      lblActivity: 'Fish Activity',
      lblPower: 'Pump & Power',
      forecastTitle: 'Hourly Pond Outlook (Next 6 Hours)',
      forecastSub: 'Just like a weather report: see at a glance if fish stay comfortable or need extra air.',
      camTitle: 'Pond Camera & Predator AI',
      camSub: 'Pretrained AI checks pond photos for predators, people, algae, muddy water and foam. No training needed.',
      uploadPhoto: 'Upload Photo',
      trainTitle: 'Teach Your Phone AI (Works Offline)',
      trainSub: 'Snap or upload any photo above, then tap what it shows so your phone detects it next time.',
      resetTrain: 'Reset',
      unitTitle: 'Theme, Fish & Language',
      lblTheme: 'Theme',
      lblSpecies: 'Fish Species',
      lblLang: 'Language',
      feedNow: 'Feed Now',
      speakAlert: 'Speak',
      unitStatsTitle: 'NEPA & Unit Health Scorecard',
      statOutages: 'Power Cuts',
      statAirtime: 'SIM Credit',
      statWeather: 'Rain Filter',
      demoTitle: 'Test Farm Situations',
      demoSub: 'Try real pond problems including predator detection and watch alerts trigger right away.',
      brandTag: 'Offline pond monitor',
      takeawayTitle: 'Bottom line',
      themeLight: 'Light',
      themeDark: 'Dark',
      speciesCatfish: 'Catfish',
      speciesTilapia: 'Tilapia',
      langEnglish: 'English',
      langPidgin: 'Pidgin',
      demoBadge: 'Demo',
      demoNote: 'Demo data only — these buttons simulate pond events on this phone.',
      scnNormal: 'Normal Day',
      scnPredator: 'Predator',
      scnPower: 'Power Cut',
      scnAir: 'Air Hose Blocked',
      scnWarm: 'Too Hot / Low Water',
      scnGreen: 'Water Too Green',
      trainGood: '+ Good Pond',
      trainAlgae: '+ Algae',
      trainMuddy: '+ Muddy',
      trainFoam: '+ Foam / Dead Fish',
      trainPredator: '+ Predator / Animal',
      trainHuman: '+ Human',
      autoCamOn: 'Auto-Cam: ON',
      autoCamOff: 'Auto-Cam: OFF',
      feedWatching: 'Feed timer running for 5 minutes — feed slowly and watch the fish.',
      devicesTitle: 'My Pond Units',
      addDevice: 'Add Unit',
      notifyTitle: 'Phone Alerts',
      notifyBtn: 'Enable Phone Alerts',
      notifyOn: 'Alerts on — you will get a notification on this phone',
      notifyOff: 'Enable to get alert notifications on this phone',
      cloudNote: 'Cloud relay'
    },
    pcm: {
      demoMode: 'Demo Mode',
      navPond: 'My Pond',
      navForecast: 'Next 6 Hrs',
      navCam: 'Camera Guard',
      navUnit: 'Settings',
      navPondMob: 'Pond',
      navForecastMob: '6h Watch',
      navCamMob: 'Guard',
      navUnitMob: 'Setup',
      smsLabel: 'Phone SMS',
      seePhoto: 'See Picture',
      pondCheck: 'How Pond Be',
      comfortLabel: 'Peace',
      whatToDo: 'Wetin You Go Do',
      lblWarmth: 'Water Hot/Cool',
      lblLevel: 'Water Height',
      lblActivity: 'How Fish Dey',
      lblPower: 'Pump & NEPA',
      forecastTitle: 'Next 6 Hours Pond Report',
      forecastSub: 'Like weather forecast: check sharp-sharp if fish go get peace or need fresh air.',
      camTitle: 'Pond Camera & Thief/Animal Guard',
      camSub: 'Pretrained AI dey check pond photo for bird, animal, thief, algae, dirty water and foam. No training needed.',
      uploadPhoto: 'Put Photo',
      trainTitle: 'Teach Your Phone AI (No Data Needed)',
      trainSub: 'Snap or put picture above, then tap wetin e show make your phone sabi am next time.',
      resetTrain: 'Clear AI',
      unitTitle: 'Color Theme, Fish & Language',
      lblTheme: 'Color',
      lblSpecies: 'Fish Type',
      lblLang: 'Language',
      feedNow: 'I Dey Feed',
      speakAlert: 'Talk Am',
      unitStatsTitle: 'NEPA & Unit Health Check',
      statOutages: 'Light Cuts',
      statAirtime: 'SIM Credit',
      statWeather: 'Rain Check',
      demoTitle: 'Test Farm Wahala',
      demoSub: 'Test animal alert, NEPA cut, hot water & green water make you see how app dey work.',
      brandTag: 'Pond monitor for farm',
      takeawayTitle: 'Bottom line',
      themeLight: 'Light',
      themeDark: 'Dark',
      speciesCatfish: 'Catfish',
      speciesTilapia: 'Tilapia',
      langEnglish: 'English',
      langPidgin: 'Pidgin',
      demoBadge: 'Demo',
      demoNote: 'Na demo data — dis button dey simulate pond wahala for this phone.',
      scnNormal: 'Normal Day',
      scnPredator: 'Animal',
      scnPower: 'NEPA Cut',
      scnAir: 'Air Hose Block',
      scnWarm: 'Too Hot / Low Water',
      scnGreen: 'Green Water',
      trainGood: '+ Good Water',
      trainAlgae: '+ Algae',
      trainMuddy: '+ Muddy Water',
      trainFoam: '+ Foam / Dead Fish',
      trainPredator: '+ Animal / Thief',
      trainHuman: '+ Person',
      autoCamOn: 'Auto-Cam: ON',
      autoCamOff: 'Auto-Cam: OFF',
      feedWatching: 'Feed timer dey run for 5 minutes — feed small-small, watch the fish.',
      devicesTitle: 'My Pond Units',
      addDevice: 'Add Unit',
      notifyTitle: 'Phone Alerts',
      notifyBtn: 'Enable Phone Alerts',
      notifyOn: 'Alerts on — you go get notification for dis phone',
      notifyOff: 'On am make you dey get alert notification for dis phone',
      cloudNote: 'Cloud relay'
    },
    ha: {
      demoMode: 'Demo Mode',
      navPond: 'Tafkina',
      navForecast: 'Sa\u2019o\u2019i 6 masu zuwa',
      navCam: 'Kariyar Ruwa',
      navUnit: 'Saitin Raka\u2019a',
      navPondMob: 'Tafki',
      navForecastMob: 'Sa\u2019o\u2019i 6',
      navCamMob: 'Kariya',
      navUnitMob: 'Saiti',
      smsLabel: 'SMS na waya',
      seePhoto: 'Duba Hoto',
      pondCheck: 'Duban Tafki',
      comfortLabel: 'Kwanciyar Hankali',
      whatToDo: 'Abin Yi Yanzu',
      lblWarmth: 'Zafin Ruwa',
      lblLevel: 'Matakin Ruwa',
      lblActivity: 'Aikin Kifi',
      lblPower: 'Pump & Wuta',
      forecastTitle: 'Hasashen Tafki (Sa\u2019o\u2019i 6)',
      forecastSub: 'Kamar rahoton yanayi: duba idan kifin za su yi kwanciyar hankali ko suna bu\u0199atar \u0199arin iska.',
      camTitle: 'Kamara Tafki & AI Kariya',
      camSub: 'AI yana duba hotunan tafki don mafarauta, mutane, algae da ruwan laka. Ba a bu\u0199atar horarwa.',
      uploadPhoto: 'Loda Hoto',
      trainTitle: 'Koyar da Wayarka AI (Yana Aiki Offline)',
      trainSub: '\u018aauki ko loda hoton tafki a sama, sannan danna abin da yake nuna don wayarka ta gane shi.',
      resetTrain: 'Sake saitin',
      unitTitle: 'Jigo, Kifi & Harshe',
      lblTheme: 'Jigo',
      lblSpecies: 'Nau\u2019in Kifi',
      lblLang: 'Harshe',
      feedNow: 'Ciyar Yanzu',
      speakAlert: 'Magana',
      unitStatsTitle: 'Bayanin Lafiyar Raka\u2019a',
      statOutages: 'Yankan Wuta',
      statAirtime: 'Kiredit SIM',
      statWeather: 'Tace Ruwan Sama',
      demoTitle: 'Yanayin Gwajin Gona',
      demoSub: 'Gwada matsalolin tafki na gaske ciki har da ganin mafarauta, kuma kalla fa\u0257akarwa nan take.',
      brandTag: 'Mai kula tafki ba tare da intanet ba',
      takeawayTitle: '\u0198arshe',
      themeLight: 'Haske',
      themeDark: 'Duhu',
      speciesCatfish: 'Catfish',
      speciesTilapia: 'Tilapia',
      langEnglish: 'Turanci',
      langPidgin: 'Pidgin',
      langHausa: 'Hausa',
      langYoruba: 'Yor\u00f9b\u00e1',
      langIgbo: 'Igbo',
      demoBadge: 'Demo',
      demoNote: 'Bayanan demo ne kawai \u2014 wa\u0257annan ma\u0253allan suna kwaikwayon abubuwan tafki a wayar nan kawai.',
      scnNormal: 'Ranar Gaba\u0257aya',
      scnPredator: 'Mafarauta',
      scnPower: 'Yanke Wuta',
      scnAir: 'Bututu Ya Toshe',
      scnWarm: 'Zafi Sosai / \u0198aramin Ruwa',
      scnGreen: 'Ruwa Ya Yi Kore Sosai',
      trainGood: '+ Tafki Mai Kyau',
      trainAlgae: '+ Algae',
      trainMuddy: '+ Ruwan Laka',
      trainFoam: '+ Kumfa / Kifi Ya Mutu',
      trainPredator: '+ Mafarauta/Dabba',
      trainHuman: '+ Mutum',
      autoCamOn: 'Kamarar atomatik: ON',
      autoCamOff: 'Kamarar atomatik: OFF',
      feedWatching: 'Lokacin ciyar yana gudana mintuna 5 \u2014 ciyar sannu-sannu ka kalli kifin.',
      devicesTitle: 'Raka\u2019unan Tafki Na',
      addDevice: 'Ƙara Raka\u2019a',
      notifyTitle: 'Fa\u0257akarwar Waya',
      notifyBtn: 'Kunna Fa\u0257akarwar Waya',
      notifyOn: 'Fa\u0257akarwa ta kunna \u2014 za ka samu sanarwa a waya nan',
      notifyOff: 'Kunna don samun sanarwar fa\u0257akarwa a waya nan',
      cloudNote: 'Cloud relay'
    },
    yo: {
      demoMode: 'Demo Mode',
      navPond: 'Ad\u00e1g\u00fan Mi',
      navForecast: 'Aw\u1ecdn w\u00e1k\u00e0t\u00ed 6 t\u00f3 ń b\u1ecd\u0300',
      navCam: 'Ol\u00fa\u1e63\u1ecd\u0301 Omi',
      navUnit: 'Eto Ẹrọmù',
      navPondMob: 'Ad\u00e1g\u00fan',
      navForecastMob: 'W\u00e1k\u00e0t\u00ed 6',
      navCamMob: 'Ol\u00fa\u1e63\u1ecd\u0301',
      navUnitMob: 'Ẹr\u1ecdm\u00f9',
      smsLabel: 'SMS Foonu',
      seePhoto: 'Wo F\u1ecdto',
      pondCheck: '\u1e62ay\u1eb9wo Ad\u00e1g\u00fan',
      comfortLabel: '\u00ccf\u1ecd\u0300kanbal\u1eb9\u0300',
      whatToDo: 'Ohun T\u00ed \u00d3 Y\u1eb9 K\u00ed \u00d3 \u1e62e B\u00e1y\u00ec\u00ed',
      lblWarmth: 'Gb\u00edgb\u00f3n\u00e1 Omi',
      lblLevel: 'Il\u00e9 Omi',
      lblActivity: 'I\u1e63\u1eb9\u0301 \u1ebaja',
      lblPower: 'P\u1ecd\u0301\u1ecdm\u00f9 & In\u00e1',
      forecastTitle: '\u00ccf\u1ecd\u0300r\u1ecd\u0300s\u1ecd\u0300n\u00e0 Ad\u00e1g\u00fan (Aw\u1ecdn w\u00e1k\u00e0t\u00ed 6)',
      forecastSub: 'B\u00ed oj\u00fa \u1ecd\u0300r\u00fan \u1e63e m\u00e1a r\u00ed: wo boya \u1eb9ja y\u00f3\u00f2 n\u00ed \u00ecf\u1ecd\u0300kanbal\u1eb9\u0300 t\u00e0b\u00ed t\u00ed w\u1ecdn n\u00edl\u00f2 af\u1eb9\u0301f\u1eb9\u0301 d\u00ed\u1eb9\u0300.',
      camTitle: 'Kamẹra Ad\u00e1g\u00fan & AI Ol\u00fa\u1e63\u1ecd\u0301 \u1ecd\u0301d\u1eb9',
      camSub: 'AI t\u00ed a ti k\u1ecd\u0301 t\u1eb9\u0301l\u1eb9\u0300 \u0144 \u1e63ay\u1eb9wo f\u1ecdto ad\u00e1g\u00fan f\u00fan \u1ecd\u0301d\u1eb9, \u00e8n\u00ecy\u00e0n, algae \u00e0ti omi b\u00f9k\u00fat\u00f9. K\u00f2 n\u00edl\u00f2 \u00eck\u1ecd\u0301nil\u1eb9\u0301k\u1ecd\u0300\u1ecd\u0301.',
      uploadPhoto: 'Gb\u00e9 F\u1ecdto S\u00f3k\u00e8',
      trainTitle: 'K\u1ecd\u0301 Foonu R\u1eb9 n\u00ed AI (\u0143 \u1e63i\u1e63\u1eb9\u0301 l\u00e0\u00eds\u00ed \u00cdnt\u00e1n\u1eb9\u0301\u1eb9t\u00ec)',
      trainSub: 'Ya t\u00e0b\u00ed gb\u00e9 f\u1ecdto ad\u00e1g\u00fan s\u00f3k\u00e8, n\u00edgb\u1eb9y\u00ecn t\u1eb9 ohun t\u00ed \u00f3 h\u00e0n k\u00ed foonu r\u1eb9 l\u00e8 m\u1ecd\u0300 \u1ecd l\u1ecd\u0301la.',
      resetTrain: 'Pa r\u1eb9\u0301',
      unitTitle: '\u00c0w\u1ecd\u0300, \u1ebaja & \u00c8d\u00e8',
      lblTheme: '\u00c0w\u1ecd\u0300',
      lblSpecies: 'Ir\u00fa \u1ebaja',
      lblLang: '\u00c8d\u00e8',
      feedNow: 'F\u00fan-un Je B\u00e1y\u00ec\u00ed',
      speakAlert: 'S\u1ecd\u0300r\u1ecd\u0300',
      unitStatsTitle: '\u00cc\u1e63\u00e0y\u1eb9\u0300w\u00f2 \u00cclera \u1eb8r\u1ecd\u0300m\u00f9',
      statOutages: '\u00ccj\u00e1gb\u00e1 In\u00e1',
      statAirtime: 'K\u00edr\u00e9\u1eb9\u0300d\u00ec SIM',
      statWeather: '\u00ccd\u00e1\u1e63\u1eb9\u0300 \u00d2j\u00f2',
      demoTitle: '\u00c0w\u1ecdn Ip\u00f2 \u00ccd\u00e1nw\u00f2 Oko',
      demoSub: 'Gb\u00ecy\u00e0nj\u00fa \u00e0w\u1ecdn \u00ec\u1e63\u00f2ro ad\u00e1g\u00fan gidi p\u1eb9l\u00fa \u1e63\u00ed\u1e63\u00e0w\u00e1r\u00ed \u1ecd\u0301d\u1eb9, k\u00ed o s\u00ec wo b\u00ed \u00ec\u00eck\u00ec\u1ecd\u0300l\u1ecd\u0300 \u1e63e \u0144 \u1e63i\u1e63\u1eb9\u0301 l\u1eb9\u0301s\u1eb9\u0300k\u1eb9\u0301s\u1eb9\u0300.',
      brandTag: 'Ol\u00f9t\u00f3j\u00fa ad\u00e1g\u00fan l\u00e0\u00eds\u00ed \u00ednt\u00e1n\u1eb9\u0301\u1eb9t\u00ec',
      takeawayTitle: '\u1ecc\u0300r\u1ecd\u0300 p\u00e0t\u00e0k\u00ec',
      themeLight: 'F\u1eb9\u0301l\u1eb9\u0301',
      themeDark: '\u00d2k\u00f9nk\u00f9n',
      speciesCatfish: 'Catfish',
      speciesTilapia: 'Tilapia',
      langEnglish: 'G\u1eb9\u1eb9s\u00ec',
      langPidgin: 'Pidgin',
      langHausa: 'Hausa',
      langYoruba: 'Yor\u00f9b\u00e1',
      langIgbo: 'Igbo',
      demoBadge: 'Demo',
      demoNote: '\u00cc\u1e63\u00e0y\u1eb9\u0300w\u1ecd\u0300 n\u00eck\u00e0n ni \u2014 \u00e0w\u1ecdn b\u1ecd\u0301t\u00ecn\u00ec w\u1ecd\u0300ny\u00ed \u0144 \u1e63e afiwe i\u1e63\u1eb9\u0301 ad\u00e1g\u00fan l\u00f3r\u00ed foonu y\u00ec\u00ed n\u00eck\u00e0n.',
      scnNormal: '\u1eccj\u1ecd\u0301 D\u00e9\u00e9d\u00e9',
      scnPredator: '\u1e90d\u1eb9',
      scnPower: '\u00ccj\u00e1gb\u00e1 In\u00e1',
      scnAir: '\u1ecc\u0300n\u00e0 Af\u1eb9\u0301f\u1eb9\u0301 D\u00ec',
      scnWarm: 'Gb\u00edgb\u00f3n\u00e1 / Omi D\u00ed\u1eb9\u0300',
      scnGreen: 'Omi J\u00f9 N\u00e9 Ew\u00e9',
      trainGood: '+ Ad\u00e1g\u00fan \u0143\u00e1\u00e0\u0300',
      trainAlgae: '+ Algae',
      trainMuddy: '+ Omi Al\u00e1f\u1eb9\u0300',
      trainFoam: '+ F\u1ecd\u0300f\u1ecd\u0300 / \u1ebaja K\u00f9',
      trainPredator: '+ \u1e90d\u1eb9/\u1eb8ranko',
      trainHuman: '+ \u00c8n\u00ecy\u00e0n',
      autoCamOn: 'Kam\u1eb9ra Ada: ON',
      autoCamOff: 'Kam\u1eb9ra Ada: OFF',
      feedWatching: '\u00c0k\u00f3k\u00f2 \u00ecf\u00fan\u00adj\u1eb9 ń l\u1ecd f\u00fan \u00ec\u1e63\u1eb9\u0301j\u00fa 5 \u2014 m\u00e1a f\u00fan-un l\u1ecdra k\u00ed o s\u00ec wo \u1eb9ja n\u00e0\u00e0.',
      devicesTitle: '\u00c0w\u1ecdn \u1eb8r\u1ecd\u0300m\u00f9 Ad\u00e1g\u00fan Mi',
      addDevice: 'Fi \u1eb8r\u1ecd\u0300m\u00f9 K\u00fan',
      notifyTitle: '\u00cc\u00eck\u00ec\u1ecd\u0300l\u1ecd\u0300 Foonu',
      notifyBtn: 'Mu \u00cc\u00eck\u00ec\u1ecd\u0300l\u1ecd\u0300 Foonu \u1e62i\u1e63\u1eb9\u0301',
      notifyOn: '\u00cc\u00eck\u00ec\u1ecd\u0300l\u1ecd\u0300 ti \u1e63i\u1e63\u1eb9\u0301 \u2014 \u00eck\u00e9de y\u00f3\u00f2 d\u00e9 s\u00ed foonu r\u1eb9',
      notifyOff: 'Mu \u1e63i\u1e63\u1eb9\u0301 l\u00e1ti gba \u00ec\u00eck\u00ec\u1ecd\u0300l\u1ecd\u0300 l\u00f3r\u00ed foonu y\u00ec\u00ed',
      cloudNote: 'Cloud relay'
    },
    ig: {
      demoMode: 'Demo Mode',
      navPond: '\u1eccd\u1ee5da Mmiri M',
      navForecast: '\u1eccg\u1ee5g\u1ecd 6 Na-ab\u1ecba',
      navCam: 'Nche Mmiri',
      navUnit: 'Nt\u1ecdala Ngwa',
      navPondMob: '\u1eccd\u1ee5da',
      navForecastMob: '\u1eccg\u1ee5g\u1ecd 6',
      navCamMob: 'Nche',
      navUnitMob: 'Nt\u1ecdala',
      smsLabel: 'SMS Ekwent\u1ecb',
      seePhoto: 'Le Foto',
      pondCheck: 'Nyocha \u1eccd\u1ee5da',
      comfortLabel: 'Obi Ike',
      whatToDo: 'Ihe \u1eca Ga-eme Ugbua',
      lblWarmth: 'Okpom\u1ecdk\u1ee5 Mmiri',
      lblLevel: '\u1ecckwa Mmiri',
      lblActivity: 'Ihe Az\u1ee5 Na-eme',
      lblPower: 'Mgbap\u1ee5ta & \u1ecck\u1ee5',
      forecastTitle: 'Am\u1ee5ma \u1eccd\u1ee5da (\u1eccg\u1ee5g\u1ecd 6)',
      forecastSub: 'D\u1ecb ka ak\u1ee5k\u1ecd ihu igwe: h\u1ee5 ma az\u1ee5 ga-an\u1ecb nobi ike ma \u1ecb d\u1ecb ha mkpa ikuku \u1ecdz\u1ecd.',
      camTitle: 'Kamper \u1eccd\u1ee5da & Nche AI',
      camSub: 'AI a z\u1ee5chara na-enyocha foto \u1ecdd\u1ee5da maka an\u1ee5 oriri, mmad\u1ee5, algae na mmiri j\u1ee5r\u1ee5 aj\u1ee5. \u1ecc d\u1ecbgh\u1ecb mkpa \u1ecdz\u1ee5z\u1ee5.',
      uploadPhoto: 'Debe Foto',
      trainTitle: 'Kuzi Ekwent\u1ecb G\u1ecb AI (Na-ar\u1ee5 \u1eccr\u1ee5 Offline)',
      trainSub: 'Were ma \u1ecb debe foto \u1ecdd\u1ee5da n\u2019elu, wee p\u1ecba ihe \u1ecb na-egosi ka ekwent\u1ecb g\u1ecb m\u1ee5ta ya.',
      resetTrain: 'Kpochap\u1ee5',
      unitTitle: 'Agba, Az\u1ee5 & As\u1ee5s\u1ee5',
      lblTheme: 'Agba',
      lblSpecies: '\u1ee4d\u1ecb Az\u1ee5',
      lblLang: 'As\u1ee5s\u1ee5',
      feedNow: 'Na-az\u1ee5 Ugbua',
      speakAlert: 'Gwa',
      unitStatsTitle: 'Ak\u1ee5k\u1ecd Ah\u1ee5ike Ngwa',
      statOutages: 'Mbelata \u1ecck\u1ee5',
      statAirtime: 'Ego SIM',
      statWeather: 'Ihe Nzacha Mmiri Ozuzo',
      demoTitle: '\u1eccn\u1ecd\u1ecbd\u1ee5 \u1eccr\u1ee5 Ugbo Nwale',
      demoSub: 'Nwale nsogbu \u1ecdd\u1ee5da n\u2019ezie g\u1ee5nyere \u1ecbch\u1ecbta an\u1ee5 oriri, ma lee \u1ecbd\u1ecd aka na-egosi ozugbo.',
      brandTag: 'Ngwa nlek\u1ecbta \u1ecdd\u1ee5da offline',
      takeawayTitle: 'Isiokwu',
      themeLight: 'Ihe',
      themeDark: '\u1eccch\u1ecbch\u1ecbr\u1ecb',
      speciesCatfish: 'Catfish',
      speciesTilapia: 'Tilapia',
      langEnglish: 'Bekee',
      langPidgin: 'Pidgin',
      langHausa: 'Hausa',
      langYoruba: 'Yor\u00f9b\u00e1',
      langIgbo: 'Igbo',
      demoBadge: 'Demo',
      demoNote: 'Naan\u1ecb data nnwale \u2014 b\u1ecdt\u1ecbn\u1ecb nd\u1ecb a na-eme ka ihe \u1ecdd\u1ee5da n\u2019ezie mere na ekwent\u1ecb a.',
      scnNormal: '\u1ee4b\u1ecdch\u1ecb Nk\u1ecbt\u1ecb',
      scnPredator: 'An\u1ee5 Oriri',
      scnPower: 'Mbelata \u1ecck\u1ee5',
      scnAir: '\u1ecckp\u1ee5kp\u1ecd Ikuku Block',
      scnWarm: 'Okpom\u1ecdk\u1ee5 / Mmiri D\u1ecb Ala',
      scnGreen: 'Mmiri Na-agba Aka',
      trainGood: '+ \u1eccd\u1ee5da \u1eccma',
      trainAlgae: '+ Algae',
      trainMuddy: '+ Mmiri J\u1ee5r\u1ee5 Aj\u1ee5',
      trainFoam: '+ \u1ee4f\u1ee5f\u1ee5 / Az\u1ee5 Nr\u1ee5r\u1ee5',
      trainPredator: '+ An\u1ee5 Oriri',
      trainHuman: '+ Mmad\u1ee5',
      autoCamOn: 'Kamper Auto: ON',
      autoCamOff: 'Kamper Auto: OFF',
      feedWatching: 'Oge inye nri na-agba nkeji 5 \u2014 nye nri nway\u1ecd ma lee az\u1ee5.',
      devicesTitle: 'Ngwa \u1eccd\u1ee5da M',
      addDevice: 'Tinye Ngwa',
      notifyTitle: 'Ido Aka Ekwent\u1ecb',
      notifyBtn: 'Kwuo Ido Aka Ekwent\u1ecb',
      notifyOn: 'Ihe ido aka di on \u2014 iga enweta ozi na ekwent\u1ecb a',
      notifyOff: 'Kwuo ya inweta ido aka na ekwent\u1ecb a',
      cloudNote: 'Cloud relay'
    }
  };

  // Fallback: any missing translation uses English.
  for (const k of Object.keys(I18N.en)) {
    for (const l of ['pcm', 'ha', 'yo', 'ig']) if (!I18N[l][k]) I18N[l][k] = I18N.en[k];
  }

  let history = [];
  let isPlaying = true;
  let scenario = 'normal';
  let species = 'catfish';
  let lang = localStorage.getItem('ag_lang') || 'en';
  if (!I18N[lang]) lang = 'en';
  let pidgin = (lang === 'pcm');
  let customRgb = null;
  let lastVisionResult = null;
  let lastSnapshotSource = null;
  let autoCamEnabled = true;
  let lastCamFetchMs = 0;
  let lastAlertSnapId = -1;
  let feedWatchUntil = 0;
  let theme = localStorage.getItem('ag_theme') || 'light';
  let activeTab = 'pond';
  let tick = 0;
  let deviceTimer = null;
  const reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  const state = {
    waterLevelTarget: 0.72,
    waterLevelNow: 0.72,
    pumpOn: true,
    gasping: false,
    eatingFast: true,
    predatorNear: false,
    rgb: { r: 46, g: 128, b: 118 },
    tone: 'good'
  };

  const fish = Array.from({ length: 7 }, (_, i) => ({
    x: 0.15 + (i * 0.11) % 0.70,
    y: 0.25 + (i % 4) * 0.14,
    vx: (0.0010 + (i % 3) * 0.00045) * (i % 2 ? 1 : -1),
    scale: 0.78 + (i % 3) * 0.20,
    phase: i * 1.1
  }));

  const bubbles = Array.from({ length: 24 }, (_, i) => ({
    x: 0.10 + (i % 7) * 0.015,
    y: Math.random(),
    r: 1.5 + (i % 4) * 0.7,
    speed: 0.0028 + (i % 5) * 0.0008
  }));

  const ripples = [];

  function playAlertTone() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.setValueAtTime(1180, ctx.currentTime + 0.12);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.36);
    } catch (_) {}
  }

  function makeReading(scen, step) {
    const base = {
      temp_c: 28.1 + Math.sin(step * 0.25) * 0.5 + (Math.random() - 0.5) * 0.2,
      water_ok: 1,
      pump_current_a: 2.3,
      grid_ok: 1,
      battery_v: 13.1,
      piezo_rms: 0.72 + (Math.random() - 0.5) * 0.1,
      piezo_zcr: 0.52 + (Math.random() - 0.5) * 0.06,
      bloom_risk: 24,
      sms_sent: 0,
      predator: 0,
      air_fault: 0,
      rain: 0,
      batt_hrs: 11.4,
      outages: 0,
      airtime_ngn: 350,
      rgb: { r: 46, g: 128, b: 118 }
    };

    if (scen === 'predator') {
      base.predator = 1;
      base.piezo_rms = 0.88;
      base.piezo_zcr = 0.68;
      base.sms_sent = 1;
    } else if (scen === 'air_fault') {
      base.grid_ok = 0;
      base.pump_current_a = 0;
      base.air_fault = 1;
      base.piezo_rms = 0.04;
      base.batt_hrs = 6.2;
      base.outages = 2;
      base.sms_sent = 1;
    } else if (scen === 'power_cut') {
      if (step >= 3) {
        base.grid_ok = 0;
        base.pump_current_a = 0;
        base.battery_v = Math.max(11.5, 13.0 - (step - 3) * 0.12);
        base.batt_hrs = Math.max(2.1, 8.5 - (step - 3) * 0.6);
        base.outages = 1;
        base.piezo_rms = Math.min(0.95, 0.58 + (step - 3) * 0.06);
        base.piezo_zcr = 0.65;
        base.sms_sent = 1;
      }
    } else if (scen === 'warm_stress') {
      base.temp_c = Math.min(34.2, 29.5 + step * 0.42);
      base.water_ok = step >= 4 ? 0 : 1;
      base.piezo_rms = 0.16;
      base.piezo_zcr = 0.20;
      if (base.temp_c > 32.5) base.sms_sent = 1;
    } else if (scen === 'green_water') {
      base.bloom_risk = Math.min(92, 52 + step * 5);
      base.rgb = { r: 38, g: Math.min(172, 138 + step * 4), b: 44 };
      base.piezo_rms = 0.22;
      base.piezo_zcr = 0.22;
    }
    return base;
  }

  function resetStream() {
    history = [];
    tick = 0;
    for (let i = 0; i < 8; i++) history.push(makeReading(scenario, tick++));
    render();
  }

  function drawRealisticCatfish(ctx, scale, t, phase, fastSwim, stressed) {
    const wag = Math.sin(t * (fastSwim ? 11 : 5.5) + phase) * 5.2;
    const bodyGrad = ctx.createLinearGradient(0, -11, 0, 11);
    if (stressed) {
      bodyGrad.addColorStop(0, '#523b32');
      bodyGrad.addColorStop(0.55, '#7a5c51');
      bodyGrad.addColorStop(1, '#d6c5bd');
    } else {
      bodyGrad.addColorStop(0, '#0f272e');
      bodyGrad.addColorStop(0.55, '#1d444d');
      bodyGrad.addColorStop(1, '#9cc2c7');
    }

    ctx.save();
    ctx.scale(scale, scale);

    ctx.strokeStyle = 'rgba(15, 39, 46, 0.85)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(22, 1); ctx.quadraticCurveTo(30, 5 + wag * 0.15, 34, 9 + wag * 0.25);
    ctx.moveTo(21, -2); ctx.quadraticCurveTo(28, -5 - wag * 0.1, 32, -4);
    ctx.moveTo(19, 3); ctx.quadraticCurveTo(24, 8, 26, 12);
    ctx.stroke();

    ctx.fillStyle = 'rgba(15, 42, 48, 0.72)';
    ctx.beginPath();
    ctx.moveTo(4, -6);
    ctx.quadraticCurveTo(-12, -13 + wag * 0.25, -26, -4 + wag * 0.7);
    ctx.lineTo(-22, -2 + wag * 0.5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(19, 49, 56, 0.85)';
    ctx.beginPath();
    ctx.moveTo(-22, -3 + wag * 0.45);
    ctx.bezierCurveTo(-34, -10 + wag, -38, wag, -34, 8 + wag);
    ctx.quadraticCurveTo(-28, 5 + wag * 0.6, -22, 3 + wag * 0.45);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(24, 0);
    ctx.bezierCurveTo(24, -8, 8, -9, -10, -5 + wag * 0.2);
    ctx.quadraticCurveTo(-20, -3 + wag * 0.4, -24, 0 + wag * 0.5);
    ctx.quadraticCurveTo(-20, 4 + wag * 0.4, -10, 6 + wag * 0.2);
    ctx.bezierCurveTo(8, 10, 24, 7, 24, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(20, 52, 58, 0.8)';
    ctx.beginPath();
    ctx.moveTo(10, 3);
    ctx.quadraticCurveTo(4, 12, -3, 9);
    ctx.quadraticCurveTo(4, 5, 10, 3);
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(17.5, -2.2, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(18.0, -2.2, 1.0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawRealisticTilapia(ctx, scale, t, phase, fastSwim, stressed) {
    const wag = Math.sin(t * (fastSwim ? 12 : 6) + phase) * 5;
    const bodyGrad = ctx.createLinearGradient(0, -14, 0, 14);
    bodyGrad.addColorStop(0, stressed ? '#5b463d' : '#164e63');
    bodyGrad.addColorStop(0.55, stressed ? '#8a7266' : '#0d9488');
    bodyGrad.addColorStop(1, '#e0f2fe');

    ctx.save();
    ctx.scale(scale, scale);

    ctx.fillStyle = 'rgba(13, 115, 119, 0.78)';
    ctx.beginPath();
    ctx.moveTo(8, -9); ctx.lineTo(-2, -16);
    ctx.lineTo(-14, -14 + wag * 0.25); ctx.lineTo(-16, -6 + wag * 0.35);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(15, 118, 110, 0.85)';
    ctx.beginPath();
    ctx.moveTo(-17, -4 + wag * 0.45);
    ctx.lineTo(-30, -10 + wag);
    ctx.quadraticCurveTo(-28, wag * 0.8, -30, 10 + wag);
    ctx.lineTo(-17, 4 + wag * 0.45);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.bezierCurveTo(15, -13, -6, -13, -18, 0 + wag * 0.4);
    ctx.bezierCurveTo(-6, 13, 15, 13, 20, 0);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(11, 31, 51, 0.22)';
    ctx.lineWidth = 1.6;
    for (let sx = 4; sx >= -10; sx -= 4.5) {
      ctx.beginPath(); ctx.moveTo(sx, -7); ctx.lineTo(sx - 1, 7); ctx.stroke();
    }

    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(14, -2.5, 2.0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#09090b';
    ctx.beginPath(); ctx.arc(14.5, -2.5, 1.1, 0, Math.PI * 2); ctx.fill();

    ctx.restore();
  }

  // Draws a predator bird silhouette sweeping above water when predator mode is active
  function drawPredatorBird(ctx, w, topY, t) {
    const bx = w * 0.56 + Math.sin(t * 1.4) * (w * 0.16);
    const by = topY * 0.48 + Math.cos(t * 2.2) * 8;
    const flap = Math.sin(t * 7.5) * 14;
    ctx.save();
    ctx.translate(bx, by);
    ctx.fillStyle = '#ea580c';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-26, -4 + flap);
    ctx.quadraticCurveTo(-8, -14, 0, -2);
    ctx.quadraticCurveTo(8, -14, 26, -4 + flap);
    ctx.quadraticCurveTo(8, 2, 0, 5);
    ctx.quadraticCurveTo(-8, 2, -26, -4 + flap);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawPondFrame(ts) {
    // Pause canvas painting when minimized or viewing other tabs -> zero phone battery waste!
    if (document.hidden || activeTab !== 'pond') return;
    const canvas = $('pondScene');
    if (canvas) {
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && (canvas.width !== Math.round(rect.width) || canvas.height !== Math.round(rect.height))) {
        canvas.width = Math.round(rect.width);
        canvas.height = Math.round(rect.height);
      }
      if (canvas.width > 0 && canvas.height > 0) {
        const w = canvas.width, h = canvas.height;
        const ctx = canvas.getContext('2d');
        const t = ts * 0.001;

        state.waterLevelNow += (state.waterLevelTarget - state.waterLevelNow) * 0.05;
        const topY = h * (1 - state.waterLevelNow * 0.68);
        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';

        const sky = ctx.createLinearGradient(0, 0, 0, topY);
        if (isDark) {
          sky.addColorStop(0, '#0c0c10');
          sky.addColorStop(1, '#1a1a22');
        } else {
          sky.addColorStop(0, '#eef2f6');
          sky.addColorStop(1, '#dce3ec');
        }
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, w, h);

        ctx.fillStyle = isDark ? '#18181b' : '#d4d4d8';
        ctx.fillRect(0, h - 10, w, 10);

        const r = Math.round(state.rgb.r), g = Math.round(state.rgb.g), b = Math.round(state.rgb.b);
        const waterGrad = ctx.createLinearGradient(0, topY, 0, h);
        waterGrad.addColorStop(0, `rgba(${Math.min(230, r + 40)}, ${Math.min(245, g + 55)}, ${Math.min(245, b + 55)}, 0.85)`);
        waterGrad.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, 0.92)`);
        waterGrad.addColorStop(1, `rgba(${Math.max(8, r - 25)}, ${Math.max(35, g - 35)}, ${Math.max(45, b - 35)}, 0.97)`);

        ctx.beginPath();
        ctx.moveTo(0, h);
        ctx.lineTo(0, topY);
        for (let x = 0; x <= w; x += 16) {
          const amp = state.eatingFast ? 4.0 : state.gasping ? 4.8 : 2.0;
          const wave = Math.sin(x * 0.025 + t * 2.1) * amp + Math.cos(x * 0.015 - t * 1.3) * 1.4;
          ctx.lineTo(x, topY + wave);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fillStyle = waterGrad;
        ctx.fill();

        if (state.predatorNear) drawPredatorBird(ctx, w, topY, t);

        ctx.save();
        ctx.globalAlpha = 0.09;
        ctx.fillStyle = '#ffffff';
        for (let s = 0; s < 3; s++) {
          const sx = w * (0.22 + s * 0.28) + Math.sin(t * 0.4 + s) * 18;
          ctx.beginPath();
          ctx.moveTo(sx - 18, topY); ctx.lineTo(sx + 32, topY);
          ctx.lineTo(sx + 85, h); ctx.lineTo(sx - 50, h);
          ctx.closePath(); ctx.fill();
        }
        ctx.restore();

        ctx.beginPath();
        for (let x = 0; x <= w; x += 16) {
          const amp = state.eatingFast ? 4.0 : state.gasping ? 4.8 : 2.0;
          const wave = Math.sin(x * 0.025 + t * 2.1) * amp + Math.cos(x * 0.015 - t * 1.3) * 1.4;
          if (x === 0) ctx.moveTo(x, topY + wave);
          else ctx.lineTo(x, topY + wave);
        }
        ctx.strokeStyle = 'rgba(255,255,255,0.82)';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        const pumpX = w * 0.14, pumpY = h - 14;
        ctx.fillStyle = state.pumpOn ? '#f97316' : '#dc2626';
        ctx.beginPath();
        ctx.roundRect(pumpX - 16, pumpY - 8, 32, 9, 4);
        ctx.fill();
        if (state.pumpOn) {
          bubbles.forEach(bub => {
            bub.y -= bub.speed;
            if (bub.y * (h - topY) < 6) bub.y = 0.96;
            const by = topY + bub.y * (h - topY - 18);
            const bx = pumpX + Math.sin(t * 3 + bub.y * 12) * 12 + (bub.x - 0.14) * 50;
            ctx.fillStyle = 'rgba(255,255,255,0.72)';
            ctx.beginPath();
            ctx.arc(bx, by, bub.r, 0, Math.PI * 2);
            ctx.fill();
          });
        }

        const buoyX = w * 0.85, buoyY = topY + Math.sin(t * 1.8) * 3;
        ctx.strokeStyle = 'rgba(255,255,255,0.38)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(buoyX, buoyY + 11); ctx.lineTo(buoyX, h - 10); ctx.stroke();
        ctx.fillStyle = '#111113';
        ctx.beginPath(); ctx.roundRect(buoyX - 15, buoyY - 10, 30, 20, 7); ctx.fill();
        ctx.fillStyle = state.tone === 'danger' ? '#ef4444' : state.tone === 'warn' ? '#fbbf24' : '#f97316';
        ctx.beginPath(); ctx.arc(buoyX, buoyY, 4, 0, Math.PI * 2); ctx.fill();

        if ((state.eatingFast || state.gasping) && Math.random() < 0.04) {
          ripples.push({ x: w * (0.22 + Math.random() * 0.52), y: topY + 5, r: 4, a: 0.75 });
        }
        for (let i = ripples.length - 1; i >= 0; i--) {
          const rp = ripples[i];
          rp.r += 0.9; rp.a -= 0.015;
          if (rp.a <= 0) { ripples.splice(i, 1); continue; }
          ctx.strokeStyle = state.gasping ? `rgba(254,202,202,${rp.a})` : `rgba(255,255,255,${rp.a})`;
          ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.ellipse(rp.x, rp.y, rp.r * 1.6, rp.r * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
        }

        fish.forEach((f, idx) => {
          const speedMult = state.eatingFast ? 1.4 : state.gasping ? 0.75 : 0.65;
          f.x += f.vx * speedMult;
          if (f.x > 0.86) { f.x = 0.86; f.vx = -Math.abs(f.vx); }
          if (f.x < 0.14) { f.x = 0.14; f.vx = Math.abs(f.vx); }

          const targetDepth = state.gasping ? 0.14 : state.eatingFast ? 0.28 + (idx % 3) * 0.14 : 0.45 + (idx % 3) * 0.14;
          f.y += (targetDepth - f.y) * 0.03;
          const fx = f.x * w;
          const fy = topY + 20 + f.y * Math.max(40, h - topY - 46) + Math.sin(t * 2.2 + f.phase) * 4;
          const dir = f.vx >= 0 ? 1 : -1;

          ctx.save();
          ctx.translate(fx, fy);
          ctx.scale(dir, 1);
          if (species === 'tilapia') drawRealisticTilapia(ctx, f.scale, t, f.phase, state.eatingFast, state.gasping);
          else drawRealisticCatfish(ctx, f.scale, t, f.phase, state.eatingFast, state.gasping);
          ctx.restore();
        });
      }
    }
  }

  function animatePond(ts) {
    drawPondFrame(ts);
    requestAnimationFrame(animatePond);
  }

  // Sleek Horizontal Weather-App Row Strip (proven easiest format in UX studies — zero squeezed vertical sticks!)
  function renderHourlyStrip(forecast, tempNow) {
    const strip = $('hourlyStrip');
    if (!strip) return;
    const curHour = new Date().getHours();
    const curComfort = history.length ? AquaAI.estimateComfort(history[history.length - 1], species) : 90;
    const hours = [
      { label: pidgin ? 'Now' : 'Now', comfort: curComfort, temp: tempNow },
      ...forecast.points.map((p, i) => {
        const hr = (curHour + i + 1) % 24;
        const ampm = hr === 0 ? '12 AM' : hr < 12 ? `${hr} AM` : hr === 12 ? '12 PM' : `${hr - 12} PM`;
        return { label: ampm, comfort: p.comfort, temp: tempNow + (i * 0.2) };
      })
    ];

    strip.innerHTML = hours.map((h, i) => {
      const danger = h.comfort <= 45;
      const warn = h.comfort <= 68 && !danger;
      const tone = danger ? 'danger' : warn ? 'warn' : 'good';
      const stateWord = danger
        ? (pidgin ? 'Air Low' : 'Needs Air')
        : warn ? (pidgin ? 'Watch Am' : 'Watch') : (pidgin ? 'Fine' : 'Safe');
      const tempTxt = `${h.temp.toFixed(1)}°C`;
      return `
        <div class="fc-row ${i === 0 ? 'is-now' : ''}" role="listitem" aria-label="${h.label}, ${stateWord}, ${h.comfort}% comfort, ${tempTxt}">
          <span class="fc-time">${h.label}</span>
          <div class="fc-main">
            <div class="fc-meta">
              <span class="fc-state ${tone}">${stateWord}</span>
              <span class="fc-temp">${tempTxt}</span>
            </div>
            <div class="fc-track">
              <div class="fc-fill" style="width: ${h.comfort}%; background-color: var(--fc-${tone});"></div>
            </div>
          </div>
          <span class="fc-pct">${h.comfort}%</span>
        </div>
      `;
    }).join('');

    const takeaway = $('forecastTakeaway');
    if (takeaway) {
      const tone = forecast.riskLevel === 'danger' ? 'danger' : forecast.riskLevel === 'warn' ? 'warn' : 'good';
      const iconEl = $('forecastTakeawayIcon');
      const textEl = $('forecastTakeawayText');
      takeaway.dataset.tone = tone;
      if (iconEl) iconEl.textContent = tone === 'good' ? '✓' : '!';
      let text = '';
      if (tone === 'danger') {
        text = pidgin
          ? 'Warning: Pond air fit drop sharp inside next 6 hours. Prepare solar pump or generator.'
          : 'Warning: Fish comfort drops into the danger zone within 6 hours. Turn on backup air early.';
      } else if (tone === 'warn') {
        text = pidgin
          ? 'Small drop fit happen later. Watch pond around afternoon heat.'
          : 'Slight drop expected ahead. Keep pump running and check pond before evening.';
      } else {
        text = pidgin
          ? 'Pond go stay kampe for next 6 hours. Feed fish normal.'
          : 'Pond stays safe and steady for the next 6 hours. Normal feeding is fine.';
      }
      if (textEl) textEl.textContent = text;
    }
  }

  function paintPredatorSample(canvas) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#335c50';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    // Simulated captured predator shadow silhouette on pond bank
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.ellipse(canvas.width * 0.52, canvas.height * 0.56, 22, 13, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(canvas.width * 0.62, canvas.height * 0.48);
    ctx.lineTo(canvas.width * 0.85, canvas.height * 0.25);
    ctx.lineTo(canvas.width * 0.72, canvas.height * 0.55);
    ctx.fill();
  }

  function paintWaterPreview(rgb) {
    if (customRgb) return;
    const c = $('photoPreviewCanvas');
    if (!c) return;
    const ctx = c.getContext('2d');
    const r = Math.round(rgb.r), g = Math.round(rgb.g), b = Math.round(rgb.b);
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1.5;
    for (let y = 18; y < c.height; y += 22) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(40, y - 4, 110, y + 4, c.width, y);
      ctx.stroke();
    }
  }

  function applyI18n() {
    const dict = (I18N[lang] || I18N.en);
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const k = el.dataset.i18n;
      if (dict[k]) el.textContent = dict[k];
    });
    const smsDesk = $('smsStatusDesk');
    if (smsDesk && smsDesk.textContent.includes('Ready')) {
      smsDesk.textContent = pidgin ? 'SMS Don Ready' : 'Phone Alerts Ready';
    }
  }

  function render() {
    if (!history.length) return;
    const latest = history[history.length - 1];
    const sound = AquaAI.classifyFishSound(latest, pidgin);
    const forecast = AquaAI.forecastComfort(history, species);
    const waterInput = customRgb || latest.rgb || { r: 46, g: 128, b: 118 };
    paintWaterPreview(latest.rgb || { r: 46, g: 128, b: 118 });
    const waterLook = AquaAI.analyzeWaterLook(waterInput, pidgin);
    const advisor = AquaAI.buildAdvisor(latest, sound, forecast, waterLook, species, pidgin);

    const hasPred = latest.predator === 1 || (lastVisionResult && (lastVisionResult.category === 'ANIMAL' || lastVisionResult.category === 'HUMAN'));
    const hasAirFault = latest.air_fault === 1;
    const isFeedWatch = Date.now() < feedWatchUntil;

    state.waterLevelTarget = latest.water_ok !== 0 ? 0.74 : 0.42;
    state.pumpOn = Number(latest.pump_current_a ?? 0) > 0.25;
    state.gasping = sound.tone === 'danger';
    state.eatingFast = sound.tone === 'good';
    state.predatorNear = hasPred;
    state.rgb = (customRgb && customRgb.avgRgb) ? customRgb.avgRgb : (latest.rgb || { r: 46, g: 128, b: 118 });
    state.tone = (hasPred || hasAirFault) ? 'danger' : advisor.tone;

    // Show / Hide automatic Predator Banner on My Pond
    const predBanner = $('predatorBanner');
    if (predBanner) {
      if (hasPred) {
        predBanner.classList.remove('hidden');
        if (!lastSnapshotSource) paintPredatorSample($('predatorThumb'));
        $('predatorTitle').textContent = lastVisionResult
          ? lastVisionResult.label
          : (pidgin ? 'SHARP ALERT: Animal / Bird Dey Pond!' : 'Predator / Movement Detected at Pond!');
        $('predatorSub').textContent = pidgin
          ? 'Camera snap picture automatically! Tap See Photo to check am.'
          : 'Pond unit captured a picture automatically — tap See Photo to inspect.';
      } else {
        predBanner.classList.add('hidden');
      }
    }

    $('heroHeadline').textContent = hasPred
      ? (pidgin ? 'Animal or Person near pond! Check camera.' : 'Predator or visitor spotted! Check pond bank.')
      : hasAirFault
        ? (pidgin ? 'Backup air pump silent! Check hose sharp!' : 'Backup air pump silent! Check air hose.')
        : advisor.headline;
    $('comfortScore').textContent = `${advisor.comfortNow}%`;
    const comfortChip = $('comfortChip');
    if (comfortChip) {
      comfortChip.style.setProperty('--val', Math.max(0, Math.min(100, advisor.comfortNow)));
      comfortChip.dataset.tone = state.tone;
    }
    const statusDotEl = $('statusDot');
    if (statusDotEl) statusDotEl.dataset.tone = state.tone;

    const iconWrap = $('adviceIconWrap');
    if (iconWrap) {
      iconWrap.textContent = (hasPred || hasAirFault || advisor.tone !== 'good') ? '!' : '✓';
      iconWrap.dataset.tone = state.tone;
    }

    const stepsList = [...advisor.steps];
    if (hasAirFault) {
      stepsList.unshift(pidgin
        ? 'Backup air pump ON but no bubble vibration! Check hose or air stone.'
        : 'Relay turned ON backup pump, but piezo hears zero bubbles. Check clogged stone or loose hose.');
    }
    if (isFeedWatch) {
      const fishFull = Number(latest.piezo_rms ?? 0) < 0.35;
      stepsList.unshift(fishFull
        ? (pidgin ? 'Feed Timer: Fish don chop belle full — STOP pouring feed!' : 'Feed Timer: Fish biting slowed down — STOP pouring pellets to save money!')
        : (pidgin ? 'Feed Timer Active: Fish still dey chop well-well.' : 'Feed Timer Active: Fish biting strongly — continue slow feeding.'));
    }
    const adviceList = $('heroAdviceList');
    if (adviceList) {
      adviceList.dataset.tone = state.tone;
      adviceList.innerHTML = stepsList.map(s => `<li>${s}</li>`).join('');
    }

    const actionStatus = $('actionStatus');
    if (actionStatus) {
      const dict = (I18N[lang] || I18N.en);
      if (isFeedWatch) {
        actionStatus.dataset.for = 'feed';
        actionStatus.textContent = dict.feedWatching;
      } else if (actionStatus.dataset.for === 'feed') {
        actionStatus.textContent = '';
        delete actionStatus.dataset.for;
      }
    }
    const feedBtn = $('feedNowBtn');
    if (feedBtn) {
      const dict = (I18N[lang] || I18N.en);
      feedBtn.textContent = isFeedWatch ? (pidgin ? '✓ Dey Watch' : '✓ Watching') : dict.feedNow;
      feedBtn.setAttribute('aria-pressed', String(isFeedWatch));
    }

    const temp = Number(latest.temp_c ?? 28);
    $('valTemp').textContent = `${temp.toFixed(1)}°C`;
    $('subTemp').textContent = temp > 31.5 ? (pidgin ? 'Water hot!' : 'Getting warm') : (pidgin ? 'Cool & fine' : 'Comfortable');

    const full = latest.water_ok !== 0;
    $('valLevel').textContent = full ? (pidgin ? 'Full / Fine' : 'Full / OK') : (pidgin ? 'Water Low!' : 'Low — Top Up');
    $('valLevel').className = `metric-value ${full ? '' : 'is-danger'}`;
    $('subLevel').textContent = full ? (pidgin ? 'Height correct' : 'Normal depth') : (pidgin ? 'Add water sharp' : 'Add fresh water');

    $('valSound').textContent = sound.shortLabel;
    $('subSound').textContent = latest.rain ? (pidgin ? 'Rain noise filtered' : 'Rain sound filtered') : sound.label;

    const gridOn = latest.grid_ok !== 0;
    const hrsLeft = Number(latest.batt_hrs ?? 11.4).toFixed(1);
    $('valPower').textContent = hasAirFault
      ? (pidgin ? 'Air Blocked!' : 'Air Fault!')
      : state.pumpOn ? (pidgin ? 'Pump Dey Work' : 'Running') : (pidgin ? 'Pump Off!' : 'Pump Off');
    $('valPower').className = `metric-value metric-value--sm ${(state.pumpOn && !hasAirFault) ? 'is-good' : 'is-danger'}`;
    $('subPower').textContent = gridOn
      ? `${pidgin ? 'NEPA On' : 'Power On'} · ${Number(latest.battery_v ?? 13).toFixed(1)}V`
      : `${pidgin ? 'NEPA Off' : 'Battery'} · ~${hrsLeft}h ${pidgin ? 'remain' : 'left'}`;

    if ($('statOutages')) $('statOutages').textContent = latest.outages ?? 0;
    if ($('statAirtime')) {
      const ngn = Number(latest.airtime_ngn ?? 350);
      $('statAirtime').textContent = ngn >= 0 ? `₦${Math.round(ngn)}` : '--';
      $('statAirtime').className = `stat-value ${ngn >= 0 && ngn < 60 ? 'is-danger' : ''}`;
    }
    if ($('statWeather')) $('statWeather').textContent = latest.rain ? (pidgin ? 'Rainy' : 'Rainy') : (pidgin ? 'Clear' : 'Clear');

    $('waterStatus').textContent = lastVisionResult ? lastVisionResult.label : waterLook.label;
    $('waterAction').textContent = lastVisionResult ? lastVisionResult.action : waterLook.action;
    if ($('visionConfBadge')) {
      $('visionConfBadge').textContent = lastVisionResult ? `${lastVisionResult.confidence}% · ${lastVisionResult.engine}` : (pidgin ? 'Pond Preview' : 'Simulated Water');
    }
    const smsSent = !!(latest.sms_sent || hasPred);
    const smsTxt = smsSent ? (pidgin ? 'SMS Don Go Phone' : 'Alert Sent to Phone') : (pidgin ? 'SMS Don Ready' : 'Phone Alerts Ready');
    if ($('smsStatus')) {
      $('smsStatus').textContent = smsTxt;
      $('smsStatus').className = `chip ${smsSent ? 'chip-warn' : 'chip-good'}`;
    }
    if ($('smsStatusDesk')) $('smsStatusDesk').textContent = smsTxt;
    if ($('forecastBadge')) {
      const badge = $('forecastBadge');
      badge.className = `chip ${forecast.riskLevel === 'danger' ? 'chip-bad' : forecast.riskLevel === 'warn' ? 'chip-warn' : 'chip-good'}`;
      badge.textContent = forecast.riskLevel === 'danger'
        ? (pidgin ? 'Air Fit Drop!' : 'Needs Check')
        : forecast.riskLevel === 'warn' ? (pidgin ? 'Watch Pond' : 'Slight Drop') : (pidgin ? 'Safe 6 Hrs' : 'Steady');
    }

    renderHourlyStrip(forecast, temp);
    applyI18n();
    if (reduceMotion) drawPondFrame(performance.now());
  }

  function applyTheme(mode) {
    theme = mode === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('ag_theme', theme);
    document.querySelectorAll('.theme-icon').forEach(el => {
      el.textContent = theme === 'dark' ? '☀' : '☾';
    });
    document.querySelectorAll('[data-theme-toggle]').forEach(b => {
      b.setAttribute('aria-label', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
    });
    document.querySelectorAll('[data-theme-set]').forEach(b => {
      const isAct = b.dataset.themeSet === theme;
      b.className = `pill-btn ${isAct ? 'active' : 'inactive'} flex-1 h-10 rounded-xl text-xs font-bold transition`;
      b.setAttribute('aria-pressed', String(isAct));
    });
  }

  function syncTabButtons() {
    document.querySelectorAll('[data-tab]').forEach(btn => {
      const isAct = btn.dataset.tab === activeTab;
      const isSidebar = !!btn.closest('aside');
      btn.className = isSidebar
        ? `nav-btn sidebar-btn ${isAct ? 'active' : 'inactive'}`
        : `nav-btn ${isAct ? 'active' : 'inactive'}`;
      if (isAct) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });
  }

  function switchTab(tabId) {
    activeTab = tabId;
    document.querySelectorAll('.tab-view').forEach(v => {
      v.classList.toggle('active', v.id === `tab-${tabId}`);
    });
    syncTabButtons();
    const mainEl = $('appMain');
    if (mainEl) mainEl.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    if (reduceMotion) drawPondFrame(performance.now());
    // Load the ~18 MB pretrained detector only when the camera tab is actually opened.
    if (tabId === 'camera' && window.PondVisionAI) {
      if ($('visionEngineBadge')) $('visionEngineBadge').textContent = 'Loading detector...';
      window.PondVisionAI.ensureModel().then(() => {
        if ($('visionEngineBadge')) $('visionEngineBadge').textContent = window.PondVisionAI.getStatus();
      });
    }
  }

  if ($('feedNowBtn')) {
    $('feedNowBtn').addEventListener('click', () => {
      feedWatchUntil = Date.now() + 300000;
      render();
    });
  }

  if ($('speakBtn')) {
    $('speakBtn').addEventListener('click', () => {
      if (!('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();
      const headline = $('heroHeadline')?.textContent || '';
      const steps = Array.from(document.querySelectorAll('#heroAdviceList li')).map(li => li.textContent.replace(/^•\s*/, '')).join('. ');
      const utter = new SpeechSynthesisUtterance(`${headline}. ${steps}`);
      utter.rate = 0.96;
      window.speechSynthesis.speak(utter);
    });
  }

  document.querySelectorAll('[data-tab]').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });
  if ($('viewPredatorBtn')) $('viewPredatorBtn').addEventListener('click', () => switchTab('camera'));

  document.querySelectorAll('[data-theme-toggle]').forEach(btn => {
    btn.addEventListener('click', () => applyTheme(theme === 'dark' ? 'light' : 'dark'));
  });
  document.querySelectorAll('[data-theme-set]').forEach(btn => {
    btn.addEventListener('click', () => applyTheme(btn.dataset.themeSet));
  });

  document.querySelectorAll('[data-species]').forEach(btn => {
    btn.addEventListener('click', () => {
      species = btn.dataset.species;
      document.querySelectorAll('[data-species]').forEach(b => {
        const isAct = b === btn;
        b.className = `pill-btn ${isAct ? 'active' : 'inactive'} flex-1 h-10 rounded-xl text-xs font-bold transition`;
        b.setAttribute('aria-pressed', String(isAct));
      });
      render();
    });
  });

  const LANG_CYCLE = ['en', 'pcm', 'ha', 'yo', 'ig'];
  const LANG_NAMES = { en: 'English', pcm: 'Pidgin', ha: 'Hausa', yo: 'Yor\u00f9b\u00e1', ig: 'Igbo' };
  function setLanguage(key) {
    lang = I18N[key] ? key : 'en';
    pidgin = (lang === 'pcm');
    try { localStorage.setItem('ag_lang', lang); } catch (_) {}
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-lang]').forEach(b => {
      const isAct = b.dataset.lang === lang;
      b.className = `pill-btn ${isAct ? 'active' : 'inactive'} flex-1 h-10 rounded-xl text-xs font-bold transition`;
      b.setAttribute('aria-pressed', String(isAct));
    });
    const next = LANG_CYCLE[(LANG_CYCLE.indexOf(lang) + 1) % LANG_CYCLE.length];
    document.querySelectorAll('[data-lang-toggle]').forEach(b => {
      b.textContent = LANG_NAMES[next] || 'Pidgin';
    });
    updateAutoCamUI();
    render();
  }

  document.querySelectorAll('[data-lang]').forEach(btn => {
    btn.addEventListener('click', () => setLanguage(btn.dataset.lang));
  });
  document.querySelectorAll('[data-lang-toggle]').forEach(btn => {
    btn.addEventListener('click', () => {
      const next = LANG_CYCLE[(LANG_CYCLE.indexOf(lang) + 1) % LANG_CYCLE.length];
      setLanguage(next);
    });
  });

  document.querySelectorAll('[data-scenario]').forEach(btn => {
    btn.addEventListener('click', () => {
      scenario = btn.dataset.scenario;
      customRgb = null;
      lastVisionResult = null;
      lastSnapshotSource = null;
      document.querySelectorAll('[data-scenario]').forEach(b => {
        const isAct = b === btn;
        b.className = `pill-btn ${isAct ? 'active' : 'inactive'} h-11 rounded-xl text-xs font-bold transition`;
        b.setAttribute('aria-pressed', String(isAct));
      });
      if (scenario === 'predator') playAlertTone();
      resetStream();
    });
  });

  function updateTrainCounts() {
    if (!window.PondVisionAI) return;
    const c = window.PondVisionAI.getTrainedCounts();
    Object.entries(c).forEach(([k, v]) => {
      const el = $(`cnt-${k}`);
      if (el) el.textContent = v;
    });
  }

  async function processPhotoSource(imgEl, sourceLabel) {
    lastSnapshotSource = imgEl;
    const preview = $('photoPreviewCanvas');
    if (preview) preview.getContext('2d').drawImage(imgEl, 0, 0, preview.width, preview.height);
    const thumb = $('predatorThumb');
    if (thumb) thumb.getContext('2d').drawImage(imgEl, 0, 0, thumb.width, thumb.height);

    const c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    const ctx = c.getContext('2d');
    ctx.drawImage(imgEl, 0, 0, 64, 64);
    const d = ctx.getImageData(0, 0, 64, 64).data;
    let r = 0, g = 0, b = 0, n = d.length / 4;
    for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
    customRgb = { pixels: d, width: 64, height: 64, avgRgb: { r: r / n, g: g / n, b: b / n } };

    if (window.PondVisionAI) {
      if ($('visionEngineBadge')) $('visionEngineBadge').textContent = 'Analyzing...';
      lastVisionResult = await window.PondVisionAI.classifyImage(imgEl, pidgin);
      if ($('visionEngineBadge')) $('visionEngineBadge').textContent = window.PondVisionAI.getStatus();
      if (lastVisionResult.category === 'ANIMAL' || lastVisionResult.category === 'HUMAN') {
        playAlertTone();
      }
    }
    if ($('camFeedMeta')) $('camFeedMeta').textContent = `${sourceLabel} · ${new Date().toLocaleTimeString()}`;
    render();
  }

  if ($('photoInput')) {
    $('photoInput').addEventListener('change', e => {
      const file = e.target.files[0];
      if (!file) return;
      const img = new Image();
      img.onload = () => processPhotoSource(img, `Uploaded: ${file.name}`);
      img.src = URL.createObjectURL(file);
    });
  }
  if ($('uploadPhotoBtn')) {
    $('uploadPhotoBtn').addEventListener('click', () => $('photoInput')?.click());
  }

  function updateAutoCamUI() {
    const dict = (I18N[lang] || I18N.en);
    const label = $('autoCamLabel');
    if (label) label.textContent = autoCamEnabled ? dict.autoCamOn : dict.autoCamOff;
    const btn = $('snapFromUnitBtn');
    if (btn) btn.setAttribute('aria-pressed', String(autoCamEnabled));
    const dot = $('autoCamDot');
    if (dot) dot.dataset.tone = autoCamEnabled ? 'good' : 'warn';
  }

  if ($('snapFromUnitBtn')) {
    $('snapFromUnitBtn').addEventListener('click', () => {
      autoCamEnabled = !autoCamEnabled;
      updateAutoCamUI();
    });
  }

  document.querySelectorAll('[data-train]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const target = lastSnapshotSource || $('photoPreviewCanvas');
      if (!target || !window.PondVisionAI) return;
      const res = await window.PondVisionAI.trainExample(target, btn.dataset.train);
      if (res.ok) {
        updateTrainCounts();
        if (lastSnapshotSource) await processPhotoSource(lastSnapshotSource, 'Re-checked with Your AI');
      }
    });
  });

  if ($('clearTrainBtn')) {
    $('clearTrainBtn').addEventListener('click', () => {
      if (window.PondVisionAI) window.PondVisionAI.clearTraining();
      updateTrainCounts();
      lastVisionResult = null;
      render();
    });
  }

  // Cloud relay (optional): set once with ?cloud=https://your-server — the relay must
  // expose GET /api (same JSON shape as the device) and GET /alert.jpg, /cam.jpg.
  // Local device Wi-Fi (192.168.4.1) is always tried first and works fully offline.
  let cloudBase = '';
  let viaCloud = false;
  let historyLoaded = false;
  function loadDevices() {
    try { return JSON.parse(localStorage.getItem('ag_devices') || '[]'); } catch (_) { return []; }
  }
  function saveDevices(list) { try { localStorage.setItem('ag_devices', JSON.stringify(list)); } catch (_) {} }
  try {
    const devices = loadDevices();
    const selected = devices.find(d => d.name === localStorage.getItem('ag_selected_device'));
    const q = new URLSearchParams(location.search).get('cloud');
    if (selected) cloudBase = (selected.url || '').replace(/\/+$/, '');
    else if (q) { cloudBase = q.replace(/\/+$/, ''); localStorage.setItem('ag_cloud_url', cloudBase); }
    else cloudBase = (localStorage.getItem('ag_cloud_url') || '').replace(/\/+$/, '');
  } catch (_) {}

  function showPhoneNotification(title, body) {
    try {
      if (!('Notification' in window) || Notification.permission !== 'granted') return;
      if (!document.hidden) return;
      const n = new Notification(title, { body: body, icon: 'icon.svg', tag: 'aquaguard-alert' });
      n.onclick = () => { window.focus(); n.close(); };
    } catch (_) {}
  }

  function fetchUnitPicture(urgentAlert) {
    if (!autoCamEnabled && !urgentAlert) return;
    const now = Date.now();
    if (!urgentAlert && now - lastCamFetchMs < 10000) return;
    lastCamFetchMs = now;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => processPhotoSource(img, urgentAlert ? 'Predator Alert Snapshot' : 'Auto-Captured from Unit');
    const base = (viaCloud && cloudBase) ? cloudBase : 'http://192.168.4.1';
    img.src = `${base}/${urgentAlert ? 'alert.jpg' : 'cam.jpg'}?t=${now}`;
  }

  function toggleConnect() {
    const desk = $('connectBtnDesk');
    const mob = $('connectBtnMob');
    const setStatus = (btnTxt, badgeTxt) => {
      if (desk) desk.textContent = btnTxt;
      if (mob) mob.textContent = btnTxt === 'Connect AquaGuard' ? 'Connect' : btnTxt;
      if ($('liveBadgeDesk')) $('liveBadgeDesk').textContent = badgeTxt;
      if ($('liveBadgeMob')) $('liveBadgeMob').textContent = badgeTxt;
    };
    if (deviceTimer) {
      clearInterval(deviceTimer);
      deviceTimer = null;
      setStatus('Connect AquaGuard', 'Demo Mode');
      isPlaying = true;
      return;
    }
    isPlaying = false;
    setStatus('Connecting...', 'Searching...');
    const toHistoryEntry = (d) => ({
      temp_c: Number(d.t ?? 28.5),
      water_ok: d.low ? 0 : 1,
      pump_current_a: d.pump ? 2.4 : 0.0,
      grid_ok: d.pump ? 1 : 0,
      battery_v: Number(d.bv ?? 12.8),
      piezo_rms: Math.min(0.95, Number(d.pz ?? 120) / 400),
      piezo_zcr: 0.45,
      bloom_risk: Math.round(Number(d.cam ?? 10) * 0.8 + 20),
      predator: d.pred ? 1 : 0,
      air_fault: d.airFault ? 1 : 0,
      rain: d.rain ? 1 : 0,
      batt_hrs: Number(d.bhrs ?? 11.4),
      outages: Number(d.outages ?? 0),
      airtime_ngn: Number(d.ngn ?? 350),
      sms_sent: (d.ml === 'PANIC' || d.ml === 'HYPOXIA' || d.pred || d.airFault) ? 1 : 0
    });

    const handleData = (d) => {
        setStatus('Connected', viaCloud ? 'Cloud Pond' : 'Live Pond');
        history.push(toHistoryEntry(d));
        if (history.length > 50) history.shift();
        render();
        // Immediate alert snapshot pull when ESP32 spots animal/human movement!
        if (d.snapId !== undefined && d.snapId !== lastAlertSnapId && d.snapId > 0) {
          lastAlertSnapId = d.snapId;
          showPhoneNotification('AquaGuard', pidgin ? 'Animal or person dey pond side! Check camera.' : 'Predator or visitor spotted at the pond! Check camera.');
          fetchUnitPicture(true);
        } else if (d.camOk) {
          fetchUnitPicture(false);
        }
    };

    const fetchT = async (url, ms) => {
      const ctl = new AbortController();
      const to = setTimeout(() => ctl.abort(), ms);
      try { return await fetch(url, { cache: 'no-store', signal: ctl.signal }); }
      finally { clearTimeout(to); }
    };

    const poll = async () => {
      try {
        const res = await fetchT('http://192.168.4.1/api', 2500);
        if (!res.ok) throw new Error('offline');
        viaCloud = false;
        handleData(await res.json());
      } catch (_) {
        if (cloudBase) {
          try {
            const res = await fetchT(cloudBase + '/api', 5000);
            if (!res.ok) throw new Error('cloud-offline');
            viaCloud = true;
            const d = await res.json();
            if (!historyLoaded) {
              historyLoaded = true;
              try {
                const hres = await fetchT(cloudBase + '/history', 6000);
                if (hres.ok) {
                  const rows = await hres.json();
                  if (Array.isArray(rows) && rows.length > 1) history = rows.slice(0, -1).slice(-59).map(toHistoryEntry);
                }
              } catch (_) {}
            }
            handleData(d);
            return;
          } catch (_) {}
        }
        setStatus('Retry', cloudBase ? 'Join AquaGuard Wi-Fi or check cloud' : 'Join AquaGuard Wi-Fi');
      }
    };
    poll();
    deviceTimer = setInterval(poll, 3000);
  }

  // --- Multi-device units (Unit tab): local Wi-Fi or a cloud relay per pond ---
  const devSelect = $('deviceSelect');
  function refreshDeviceSelect() {
    if (!devSelect) return;
    devSelect.innerHTML = '';
    const mk = (val, label) => {
      const o = document.createElement('option');
      o.value = val;
      o.textContent = label;
      devSelect.appendChild(o);
    };
    mk('', 'Local pond Wi-Fi (192.168.4.1)');
    loadDevices().forEach(d => mk(d.name, d.name));
    try { devSelect.value = localStorage.getItem('ag_selected_device') || ''; } catch (_) {}
  }
  if (devSelect) {
    refreshDeviceSelect();
    devSelect.addEventListener('change', () => {
      try { localStorage.setItem('ag_selected_device', devSelect.value); } catch (_) {}
      location.reload();
    });
  }
  const addDevBtn = $('addDeviceBtn');
  if (addDevBtn) addDevBtn.addEventListener('click', () => {
    const nameEl = $('deviceName');
    const urlEl = $('deviceUrl');
    const name = nameEl ? nameEl.value.trim() : '';
    const url = urlEl ? urlEl.value.trim().replace(/\/+$/, '') : '';
    if (!name) return;
    const list = loadDevices().filter(d => d.name !== name);
    list.push({ name: name, url: url });
    saveDevices(list);
    try { localStorage.setItem('ag_selected_device', name); } catch (_) {}
    location.reload();
  });

  // --- Phone alerts: Notification permission + optional Web Push subscription ---
  function urlB64ToUint8(base64) {
    const pad = '='.repeat((4 - (base64.length % 4)) % 4);
    const b64 = (base64 + pad).replace(/-/g, '+').replace(/_/g, '/');
    const raw = atob(b64);
    const out = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }
  function refreshNotifyStatus() {
    const el = $('notifyStatus');
    if (!el || !('Notification' in window)) return;
    const dict = I18N[lang] || I18N.en;
    el.textContent = Notification.permission === 'granted' ? dict.notifyOn : dict.notifyOff;
  }
  const notifyBtn = $('notifyBtn');
  if (notifyBtn) notifyBtn.addEventListener('click', async () => {
    try {
      if (!('Notification' in window)) return;
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') { refreshNotifyStatus(); return; }
      try {
        const key = new URLSearchParams(location.search).get('push') || localStorage.getItem('ag_push_key');
        if (key && 'serviceWorker' in navigator && 'PushManager' in window) {
          const reg = await navigator.serviceWorker.ready;
          const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlB64ToUint8(key) });
          try { localStorage.setItem('ag_push_sub', JSON.stringify(sub)); } catch (_) {}
          if (cloudBase) fetch(cloudBase + '/push/subscribe', { method: 'POST', body: JSON.stringify(sub) }).catch(() => {});
        }
      } catch (_) {}
      showPhoneNotification('AquaGuard', pidgin ? 'Alert don on for dis phone!' : 'Phone alerts are on.');
      refreshNotifyStatus();
    } catch (_) {}
  });
  refreshNotifyStatus();

  // --- PWA service worker (offline app shell; secure contexts only) ---
  if ('serviceWorker' in navigator) {
    const secureCtx = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    if (secureCtx) navigator.serviceWorker.register('sw.js').catch(() => {});
  }

  if ($('connectBtnDesk')) $('connectBtnDesk').addEventListener('click', toggleConnect);
  if ($('connectBtnMob')) $('connectBtnMob').addEventListener('click', toggleConnect);

  if (window.PondVisionAI) {
    updateTrainCounts();
    if ($('visionEngineBadge')) $('visionEngineBadge').textContent = window.PondVisionAI.getStatus();
  }

  applyTheme(theme);
  syncTabButtons();
  setLanguage(lang);
  resetStream();
  if (reduceMotion) drawPondFrame(performance.now());
  else requestAnimationFrame(animatePond);
  setInterval(() => {
    if (!isPlaying) return;
    history.push(makeReading(scenario, tick++));
    if (history.length > 50) history.shift();
    render();
  }, 2500);
})();
