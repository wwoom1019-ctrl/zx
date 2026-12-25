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
    heroBadge: 'Open beta is live now',
    heroTag: 'Tactical warfare on a frozen front',
    heroLead: "Command your army in real-time battles on an arctic front. Capture towns, blow up depots and cut bridges, and break the enemy's reserves — a complete tactics game that runs offline, by ZX Company.",
    dlBtn: 'Download the beta',
    dlBtnSub: 'AntiGem package · 131 KB',
    playBtn: 'Play in browser',
    playBtnSub: 'No install needed',
    factOffline: 'Works offline',
    factFree: 'Free open beta',
    factTouch: 'Built for touch',
    fcTopB: 'Version 1.2.1',
    fcTopS: 'Open beta build',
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
    feat1D: 'Infantry, sniper, anti-tank, recon, tank and rocket artillery — every unit has its own role and behaviour on the field.',
    feat2T: 'Buildings and bridges come down',
    feat2D: 'Blow up fuel depots for chain explosions, cut bridges in front of the enemy and reshape the battlefield.',
    feat3T: 'A commander at the heart of battle',
    feat3D: 'Call in artillery, lay smoke, repair in the field and send out a recon drone — abilities that swing the decisive moment.',
    feat4T: 'Three ways to play',
    feat4D: 'Hold the towns in Conquest, beat the clock in Blitz, or defend the city against wave after wave of attackers.',
    feat5T: 'Weather, night and day',
    feat5D: 'Blizzards hide units and cut visibility, while a full day–night cycle makes every battle different.',
    feat6T: 'Upgrades, veterancy and achievements',
    feat6D: 'Research base upgrades, raise units to three-star veterancy and collect achievements across all three maps.',
    weatherTitle: 'A blizzard over River Island',
    weatherText: 'Light and weather shift with every battle: snow thickens into a storm that coats tanks and rooftops in white and cuts visibility. Watch the sky, and time your push before the polar night sets in.',
    chip1: 'Blizzards',
    chip2: 'Polar night',
    chip3: 'Drifting snow',
    chip4: 'Shifting visibility',
    dlTitle: 'Try Sector Zero now',
    dlLead: 'Version 1.2.1 is a free open beta. Install the signed AntiGem package for the full offline game, or play straight from your browser with nothing to install.',
    dlTagApp: 'For AntiGem users',
    dlAppTitle: 'Full app package',
    metaVerL: 'Version',
    metaSizeL: 'Size',
    metaIdL: 'App ID',
    dlPrimaryBtn: 'Download package (.agapp)',
    dlCopyBtn: 'Copy download link',
    dlSigned: 'Digitally signed with developer key',
    stepsTitle: 'How to install',
    step1B: 'Download the package',
    step1S: 'On a phone with AntiGem installed.',
    step2B: 'Open it to install',
    step2S: 'Tap the file in Downloads and choose “Mini app installer”, or use Mini Apps → Install from a link with the copy-link button above.',
    step3B: 'Confirm the install',
    step3S: 'The game runs offline, and future updates arrive under the same signature.',
    dlTagWeb: 'No install needed',
    dlWebTitle: 'Play right in your browser',
    dlWebText: 'The complete game runs straight in your phone or desktop browser — no download, no account. Your progress is saved automatically on your device.',
    webLi1: 'Touch controls on phones and mouse on desktop.',
    webLi2: 'Same maps, modes and content as the package.',
    webLi3: 'No accounts, no ads, no tracking — we collect no data.',
    dlPlayBtn: 'Play Sector Zero now',
    dlPlayNote: 'Best played in portrait and full screen. Audio starts after your first tap.',
    betaTitle: 'About the beta',
    betaText: 'Version 1.2.1 is an open beta: features and balance may still change, and feedback on GitHub is welcome.',
    aboutTitle: 'ZX Company',
    aboutLead: 'An independent developer crafting deep tactical games that run anywhere.',
    aboutText1: 'ZX Company began with a simple idea: a deep tactical war game that runs in full on a phone, offline and without clutter. We design, code, draw and score our games ourselves, step by step.',
    aboutText2: 'Sector Zero is our first project, and we keep refining it with every piece of player feedback. Our goal is an honest experience: open it, play immediately, and fight every battle a little differently.',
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
    footPlay: 'Play in browser',
    footRights: 'ZX Company. All rights reserved.'
  };

  var META = {
    ar: {
      title: 'شركة زي اكس | Sector Zero — نسخة البيتا',
      desc: 'Sector Zero لعبة حرب تكتيكية لحظية من تطوير شركة زي اكس. حمّل نسخة البيتا المجانية لهاتفك أو العبها فورًا في المتصفح.',
      site: 'شركة زي اكس'
    },
    en: {
      title: 'ZX Company | Sector Zero — Open Beta',
      desc: 'Sector Zero is a real-time tactical war game by ZX Company. Download the free open beta for your phone or play it right in your browser.',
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

  /* ---------- copy the .agapp download link (for AntiGem "Install from a link") ---------- */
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
      var url = new URL('downloads/Sector-Zero-1.2.1-beta.agapp', window.location.href).href;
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
