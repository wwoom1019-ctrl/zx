/* ZX Company site — Arabic-first i18n (AR captured from the HTML), English toggle, small UI helpers */
(function () {
  'use strict';

  /* ---------- English dictionary ---------- */
  var EN = {
    skip: 'Skip to content',
    brandName: 'ZX Company',
    brandRole: 'Independent Developer',
    navGame: 'The Game',
    navDownload: 'Download',
    navAbout: 'About',
    navCta: 'Get the beta',
    heroBadge: 'Version 2.0 beta is live now',
    heroTag: 'Tactical warfare on a frozen front',
    heroLead: "Command your army in real-time battles on an arctic front at 60 FPS with richly detailed HD graphics. Capture towns, level depots in layered explosions, cut bridges, call in attack jets and an attack helicopter, and enjoy a cinematic loading screen and a high-fidelity orchestral soundtrack — plus a new Online mode coming soon. A complete tactics game that runs offline, built as an Android app by ZX Company.",
    dlBtn: 'Download the beta app (APK)',
    dlBtnSub: 'Android 7.0+ · ~573 MB',
    factOffline: 'Works offline',
    factFree: 'Free open beta',
    factAndroid: 'Standalone Android app',
    fact60: '60 FPS · HD graphics',
    fcTopB: 'Version 2.0.0',
    fcTopS: '60 FPS · HD graphics',
    fcBotB: '3 maps · 3 modes',
    fcBotS: 'Six specialist units',
    stat1S: 'specialist units',
    stat2S: 'distinct battle maps',
    stat3S: 'different game modes',
    stat4S: 'offline play',
    gameTitle: 'Small-scale war. Full-scale detail.',
    gameLead: 'Every battle is a tight contest of position and timing. Capture towns to earn command points, spend them on the right unit, and use the ground before the enemy uses it against you. Three maps: Crossroads, Twin Bridges and Rail Yard.',
    gameCap: 'Real gameplay — taking Town B on Crossroads',
    feat1T: '6 specialist units',
    feat1D: 'Infantry, sniper, anti-tank, recon, tank and rocket artillery — detailed animated pieces: soldiers march with moving legs, wheels and tracks spin, and engines jolt and puff exhaust on the move.',
    feat2T: 'Buildings and bridges fall in realistic blasts',
    feat2D: 'Blow up fuel depots for chained multi-layer explosions — fireballs, flying debris, tall smoke columns and ground fires that linger — with realistic layered audio: crack, boom, debris and reverb tail. Cut bridges in front of the enemy.',
    feat3T: 'Attack jets and a gunship at the heart of battle',
    feat3D: 'Six commander abilities: artillery barrages, attack jets bombing, rocketing and strafing, and a gunship — a loitering attack helicopter that hunts targets with its chain gun and missiles — plus smoke, field repair and a recon drone.',
    feat4T: 'Three ways to play',
    feat4D: 'Hold the towns in Conquest, beat the clock in Blitz, or defend the city against wave after wave of attackers.',
    feat5T: 'Weather, night and day',
    feat5D: 'Blizzards hide units and cut visibility, while a full day–night cycle makes every battle different.',
    feat6T: 'Upgrades, veterancy and achievements',
    feat6D: 'Research base upgrades like Air Wing Doctrine: three-jet airstrikes, a stronger gunship and faster air cooldowns. Raise units to three-star veterancy and collect achievements across all three maps.',
    relTitle: 'New in version 2.0.0',
    rel1T: '60 FPS performance',
    rel1D: 'A faster renderer: pre-baked effect sprites, upgraded lighting, haze and bloom, precise 60 FPS pacing, and an adaptive performance guard that keeps battles smooth on phones.',
    rel2T: 'HD graphics and lossless music',
    rel2D: 'A 2K loading artwork, a high-resolution snow detail texture across the whole map, and three lossless 48 kHz/24-bit stereo tracks totalling 33 minutes — the app now weighs over 500 MB.',
    rel3T: 'Cinematic loading screen',
    rel3D: 'A new startup screen that shows real loading stages, a progress bar and tips, then hands off smoothly to the main menu.',
    rel4T: 'Online mode — coming soon',
    rel4D: 'A new Online mode sits in the main menu marked “Coming soon”: our next step is online multiplayer.',
    weatherTitle: 'A blizzard over River Island',
    weatherText: 'Light and weather shift with every battle: snow thickens into a storm that coats tanks and rooftops in white and cuts visibility. Watch the sky, and time your push before the polar night sets in.',
    chip1: 'Blizzards',
    chip2: 'Polar night',
    chip3: 'Drifting snow',
    chip4: 'Shifting visibility',
    dlTitle: 'Download Sector Zero now',
    dlLead: 'Version 2.0.0 is a free open beta that weighs over 500 MB. Download the APK straight to your phone and install it — the complete game at 60 FPS with HD graphics and lossless music, offline, with no accounts and no ads, and an Online mode coming soon.',
    dlTagApp: 'Android app',
    dlAppTitle: 'Phone app package',
    metaVerL: 'Version',
    metaSizeL: 'Size',
    metaAndroidL: 'Requires',
    metaIdL: 'App ID',
    metaShaL: 'SHA-256',
    dlPrimaryBtn: 'Download the Android app (.apk)',
    dlCopyBtn: 'Copy download link',
    dlSigned: 'APK file digitally signed and ready to install directly',
    stepsTitle: 'How to install on Android',
    step1B: 'Download the APK',
    step1S: 'Tap the download button above on your phone (the download is large, ~573 MB — Wi-Fi recommended).',
    step2B: 'Open the file and install',
    step2S: 'If Android asks to allow installs from this source, allow it, then tap Install.',
    step3B: 'Open the game',
    step3S: 'The Sector Zero icon appears on your home screen. The full game runs offline.',
    step4B: 'Update an earlier version',
    step4S: 'If an older version is installed, install the new file straight over it — the app updates and keeps your settings and progress.',
    dlTagAppInfo: 'On your phone',
    dlWhyTitle: 'The full game in one app',
    dlWhyText: 'A standalone phone edition of Sector Zero: open it from your home screen and play straight away — no browser, no internet.',
    appLi1: 'Standalone Android app — install directly from the APK, no store needed.',
    appLi2: 'The complete content: 6 units, 3 maps, 3 modes, an air force, weather and day–night — at 60 FPS with HD graphics.',
    appLi3: 'No accounts, no ads, no tracking — the app requests no internet permission.',
    appLi4: 'Your progress and settings save automatically on your device.',
    appLi5: 'Online mode coming soon — you will find it in the in-game main menu.',
    reqTitle: 'Requirements',
    reqText: 'Android 7.0 (Nougat) or newer · about 573 MB · around 1.3 GB of free storage is recommended during installation · portrait screen.',
    betaTitle: 'About the beta',
    betaText: 'Version 2.0.0 is an open beta: features and balance may still change, and feedback on GitHub is welcome.',
    aboutTitle: 'ZX Company',
    aboutLead: 'An independent developer crafting deep tactical games that run anywhere.',
    aboutText1: 'ZX Company began with a simple idea: a deep tactical war game that runs in full on a phone, offline and without clutter. We design, code, draw and score our games ourselves, step by step.',
    aboutText2: 'Sector Zero is our first project, and we keep refining it with every piece of player feedback — from 60 FPS performance and HD graphics to the loading screen and lossless music, with online play as our next step. Our goal is an honest experience: open it, play immediately, and fight every battle a little differently.',
    ghBtn: 'Repository on GitHub',
    issuesLink: 'Report an issue in the beta',
    brandCardName: 'ZX Company',
    brandCardRole: 'Independent Developer',
    brandMotto: 'Games crafted with care, played offline.',
    val1T: 'Fully independent',
    val1D: 'We design, code and polish everything in-house.',
    val2T: 'Offline and untracked',
    val2D: 'No accounts, no ads, no data collection — the game is yours on your device.',
    val3T: 'Always improving',
    val3D: 'Regular beta updates shaped by player feedback.',
    footTagline: 'Tactical games that run offline.',
    footRights: 'ZX Company. All rights reserved.'
  };

  var META = {
    ar: {
      title: 'شركة زي اكس | Sector Zero — تطبيق الأندرويد (بيتا 2.0)',
      desc: 'Sector Zero 2.0: لعبة حرب تكتيكية لحظية من تطوير شركة زي اكس بجودة 60 إطارًا ورسوم HD وشاشة تحميل وموسيقى عالية الجودة وطور أونلاين قريبًا. حمّل تطبيق الأندرويد (APK) المجاني والعب دون اتصال.',
      site: 'شركة زي اكس'
    },
    en: {
      title: 'ZX Company | Sector Zero — Android App (2.0 Beta)',
      desc: 'Sector Zero 2.0 is a real-time tactical war game by ZX Company at 60 FPS with HD graphics, a cinematic loading screen, lossless music and an Online mode coming soon. Download the free beta Android APK and play offline.',
      site: 'ZX Company'
    }
  };

  var EXTRA = {
    ar: { copied: 'تم نسخ رابط التحميل ✓', copyFail: 'تعذّر النسخ — انسخ الرابط من زر التحميل' },
    en: { copied: 'Download link copied ✓', copyFail: "Couldn't copy — long-press the download button" }
  };

  /* ---------- capture Arabic from the HTML ---------- */
  var AR = {};
  var i18nEls = Array.prototype.slice.call(document.querySelectorAll('[data-i18n]'));
  i18nEls.forEach(function (el) {
    var k = el.getAttribute('data-i18n');
    if (!(k in AR)) AR[k] = el.textContent.trim();
  });

  var attrEls = Array.prototype.slice.call(document.querySelectorAll('[data-en-alt],[data-en-aria]'));
  attrEls.forEach(function (el) {
    if (el.hasAttribute('data-en-alt')) el.dataset.arAlt = el.getAttribute('alt') || '';
    if (el.hasAttribute('data-en-aria')) el.dataset.arAria = el.getAttribute('aria-label') || '';
  });

  var html = document.documentElement;
  var langBtn = document.getElementById('langBtn');
  var langTxt = document.getElementById('langTxt');
  var toast = document.getElementById('toast');
  var copyBtn = document.getElementById('copyLink');
  var lang = 'ar';

  function setMeta(sel, val) {
    var el = document.querySelector(sel);
    if (el) el.setAttribute('content', val);
  }

  function applyLang(next, persist) {
    lang = next === 'en' ? 'en' : 'ar';
    var en = lang === 'en';
    html.lang = en ? 'en' : 'ar';
    html.dir = en ? 'ltr' : 'rtl';

    var D = en ? EN : AR;
    i18nEls.forEach(function (el) {
      var v = D[el.getAttribute('data-i18n')];
      if (v != null) el.textContent = v;
    });
    attrEls.forEach(function (el) {
      if (el.hasAttribute('data-en-alt')) el.setAttribute('alt', en ? el.getAttribute('data-en-alt') : (el.dataset.arAlt || ''));
      if (el.hasAttribute('data-en-aria')) el.setAttribute('aria-label', en ? el.getAttribute('data-en-aria') : (el.dataset.arAria || ''));
    });

    var M = META[lang];
    document.title = M.title;
    setMeta('meta[name="description"]', M.desc);
    setMeta('meta[property="og:title"]', M.title);
    setMeta('meta[property="og:description"]', M.desc);
    setMeta('meta[property="og:site_name"]', M.site);
    setMeta('meta[property="og:locale"]', en ? 'en_US' : 'ar_AR');
    setMeta('meta[name="twitter:title"]', M.title);
    setMeta('meta[name="twitter:description"]', M.desc);

    langTxt.textContent = en ? 'ع' : 'EN';
    langBtn.setAttribute('aria-label', en ? 'Switch to Arabic' : 'التبديل إلى الإنجليزية');

    if (persist) {
      try { localStorage.setItem('zx-lang', lang); } catch (e) {}
    }
  }

  /* ---------- initial language ---------- */
  var initial = 'ar';
  try {
    var q = new URLSearchParams(window.location.search).get('lang');
    var saved = localStorage.getItem('zx-lang');
    if (q === 'en' || q === 'ar') initial = q;
    else if (saved === 'en' || saved === 'ar') initial = saved;
  } catch (e) {}
  applyLang(initial, false);

  if (langBtn) {
    langBtn.addEventListener('click', function () {
      applyLang(lang === 'ar' ? 'en' : 'ar', true);
      try {
        var url = new URL(window.location.href);
        if (lang === 'en') url.searchParams.set('lang', 'en');
        else url.searchParams.delete('lang');
        window.history.replaceState(null, '', url.href);
      } catch (e) {}
    });
  }

  /* ---------- toast ---------- */
  var toastTimer = 0;
  function showToast(msg, isErr) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.toggle('err', !!isErr);
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('show'); }, 2700);
  }

  /* ---------- copy the APK download link ---------- */
  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, text.length);
      var ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (e) { return false; }
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return fallbackCopy(text); });
    }
    return Promise.resolve(fallbackCopy(text));
  }

  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      var url = 'https://github.com/wwoom1019-ctrl/zx/releases/download/v2.0.0-beta/Sector-Zero-2.0.0-beta.apk';
      copyText(url).then(function (ok) {
        var txt = EXTRA[lang];
        showToast(ok ? txt.copied : txt.copyFail, !ok);
      });
    });
  }

  /* ---------- header state ---------- */
  var head = document.querySelector('.site-head');
  function onScroll() {
    if (head) head.classList.toggle('scrolled', window.scrollY > 8);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- reveal on scroll ---------- */
  var reveals = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  var reduce = false;
  try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  if (!('IntersectionObserver' in window) || reduce) {
    reveals.forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -7% 0px', threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  }

  /* ---------- year ---------- */
  var yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
})();
