/* SECTOR ZERO — DOM HUD, menus, overlays, abilities, upgrades, records, pointer/touch controls, minimap input */
window.FL = window.FL || {};
(function () {
  const U = FL.U, W = FL.World, Game = FL.Game, I18N = FL.I18N, Audio = FL.Audio, R = FL.Render, Units = FL.Units;
  const UI = FL.UI = {};
  const $ = id => document.getElementById(id);
  const t = (k, p) => I18N.t(k, p);
  let E = {};
  const sig = {
    tickets: '', bar: '', enemy: '', timer: '', urgent: null, status: '', atmos: '',
    cp: '', rate: '', hint: '', sel: '', selIcon: '', barrageLbl: '', cards: '', abs: '', tech: '', towns: ['', '', ''], mini: 0,
  };
  const S = { tutIdx: 0, tutPre: false, tutFromPause: false, confirm: null, pauseOpen: false, overTimer: 0, setOpen: false, upgOpen: false, recOpen: false };
  let ptrs = new Map(), pinch = null, lastTap = { t: 0, type: '' }, miniDrag = false, keys = {};

  function hap(kind) {
    if (Game.settings && Game.settings.haptics === false) return;
    try { if (window.AntiGem && AntiGem.device && AntiGem.device.haptic) { AntiGem.device.haptic(kind || 'light'); return; } } catch (e) {}
    try { if (navigator.vibrate) navigator.vibrate(kind === 'heavy' || kind === 'success' ? 26 : 12); } catch (e) {}
  }
  function fmtTime(sec) {
    sec = Math.max(0, Math.round(sec));
    const m = Math.floor(sec / 60), s = sec % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }
  function setText(el, s) { if (el && el.textContent !== s) el.textContent = s; }
  function resetSigs() {
    sig.tickets = ''; sig.bar = ''; sig.enemy = ''; sig.timer = ''; sig.urgent = null; sig.status = ''; sig.atmos = '';
    sig.cp = ''; sig.rate = ''; sig.hint = ''; sig.sel = ''; sig.selIcon = ''; sig.barrageLbl = '';
    sig.cards = ''; sig.abs = ''; sig.tech = ''; sig.towns = ['', '', ''];
  }

  /* ================================ inline SVG icons ================================ */
  const ICON = {
    infantry: '<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="5" y="8" width="30" height="24" rx="4" class="ic-frame"/><path d="M8.5 11.5L31.5 28.5M31.5 11.5L8.5 28.5" class="ic-line" stroke-width="2.5"/><circle cx="20" cy="20" r="2.3" class="ic-fill"/></svg>',
    sniper: '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="11" class="ic-soft" stroke-width="2"/><path d="M20 5v8M20 27v8M5 20h8M27 20h8" class="ic-line" stroke-width="2.2"/><circle cx="20" cy="20" r="2.4" class="ic-fill"/></svg>',
    atgm: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8 31L20 9l12 22z" class="ic-soft" stroke-width="2.2"/><path d="M20 9v22M13 24h14" class="ic-line" stroke-width="2"/></svg>',
    recon: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M6 20l14-9 14 9-14 9z" class="ic-soft" stroke-width="2.1"/><circle cx="20" cy="20" r="3" class="ic-fill"/><path d="M20 6v5" class="ic-thin" stroke-width="2"/></svg>',
    tank: '<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="5" y="23.2" width="30" height="9.8" rx="4.9" class="ic-soft" stroke-width="1.7"/><circle cx="10.5" cy="28.1" r="1.7" class="ic-fill"/><circle cx="16" cy="28.1" r="1.7" class="ic-fill"/><circle cx="21.5" cy="28.1" r="1.7" class="ic-fill"/><circle cx="27" cy="28.1" r="1.7" class="ic-fill"/><path d="M12 23v-5.2a3 3 0 0 1 3-3h7.2a3.4 3.4 0 0 1 3.4 3.4V23" class="ic-soft" stroke-width="1.9"/><path d="M25.5 17.6H35" class="ic-line" stroke-width="2.7"/></svg>',
    mlrs: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M7 29.5h25.5l2.8-6.2H7z" class="ic-soft" stroke-width="1.7"/><circle cx="12.5" cy="30.6" r="2.9" class="ic-fill"/><circle cx="19.5" cy="30.6" r="2.9" class="ic-fill"/><circle cx="28" cy="30.6" r="2.9" class="ic-fill"/><path d="M11.5 22.4L22.8 9.8M17 22.4l11.3-12.6M22.5 22.4l11.3-12.6" class="ic-line" stroke-width="2.2"/></svg>',
    group: '<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="6" y="6.5" width="12" height="12" rx="3" class="ic-soft" stroke-width="1.8"/><path d="M8.5 9.5L15.5 15.5M15.5 9.5L8.5 15.5" class="ic-line" stroke-width="2"/><rect x="20.5" y="20.5" width="13.5" height="13" rx="3.6" class="ic-soft" stroke-width="1.8"/><path d="M24 24.5h6.5M23 29h9" class="ic-line" stroke-width="2"/></svg>',
  };
  const TUT = [
    { key: 1, icon: '<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="21" stroke-dasharray="5 6"/><circle cx="32" cy="32" r="6.5" class="fi"/><path d="M32 5v7M32 52v7M5 32h7M52 32h7"/><path d="M40 40l13 5-6 2.5-2.5 6z" class="fi"/></svg>' },
    { key: 2, icon: '<svg viewBox="0 0 64 64"><rect x="8" y="10" width="20" height="18" rx="4"/><rect x="36" y="10" width="20" height="18" rx="4"/><rect x="8" y="36" width="20" height="18" rx="4"/><rect x="36" y="36" width="20" height="18" rx="4"/></svg>' },
    { key: 3, icon: '<svg viewBox="0 0 64 64"><path d="M12 48h40v-22l-20-14-20 14z"/><path d="M26 24l12 16M40 20l-14 14"/></svg>' },
    { key: 4, icon: '<svg viewBox="0 0 64 64"><path d="M12 52L36 16M24 52l22-30"/><circle cx="48" cy="14" r="4" class="fi"/><path d="M16 28a16 16 0 0 1 28-6"/></svg>' },
    { key: 5, icon: '<svg viewBox="0 0 64 64"><path d="M32 9l6 12 13 2-9.5 9 2.2 13L32 39l-11.7 6 2.2-13L13 23l13-2z"/></svg>' },
    { key: 6, icon: '<svg viewBox="0 0 64 64"><path d="M10 14h44v36H10z"/><path d="M10 34l14-12 12 10 10-8 8 10"/></svg>' },
  ];
  const EMB = {
    win: '<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="29" fill="none" stroke="currentColor" stroke-width="2.2" stroke-dasharray="3 6"/><path d="M32 10l6.6 13.4 14.8 2.2-10.7 10.4 2.5 14.8L32 43.8 18.8 50.8 21.3 36 10.6 25.6l14.8-2.2z" fill="currentColor" stroke="none"/></svg>',
    lose: '<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="29" fill="none" stroke="currentColor" stroke-width="2.2" stroke-dasharray="3 6"/><path d="M32 8l21 24-21 24L11 32z" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linejoin="round"/><path d="M33 12l-6 13 9 6-7 9 5 11" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  };

  /* ================================ init ================================ */
  UI.init = function () {
    E = {
      hud: $('hud'), menu: $('menu'), tutorial: $('tutorial'), pause: $('pause'), gameover: $('gameover'),
      upgrades: $('upgrades'), upgList: $('upgList'), upgCP: $('upgCP'), btnTech: $('btnTech'), techCount: $('techCount'),
      records: $('records'), recSummary: $('recSummary'), achList: $('achList'), btnRecords: $('btnRecords'),
      ticketsBox: document.querySelector('.tickets'), tickets: $('hudTickets'), ticketsBar: $('hudTicketsBar'),
      enemy: $('hudEnemy'), timerBox: $('hudTimer'), timer: $('hudTimer').parentElement, status: $('hudStatus'), atmos: $('hudAtmos'),
      cp: $('hudCP'), cpRate: $('hudCPRate'), hint: $('hint'), selbar: $('selbar'), selIcon: $('selIcon'),
      selName: $('selName'), selCount: $('selCount'), selMeta: $('selMeta'), selHp: $('selHp'), selHpNum: $('selHpNum'),
      btnBarrage: $('btnBarrage'), barrageLabel: $('barrageLabel'), btnDeselect: $('btnDeselect'),
      cards: $('cards'), cardsList: Array.from(document.querySelectorAll('#cards .card')),
      abRail: $('abRail'), abBtns: Array.from(document.querySelectorAll('#abRail .ab-btn')),
      notes: $('notes'), btnAll: $('btnAll'), stage: $('stage'), minimap: $('minimap'), towns: {},
      mapSeg: $('mapSeg'), modeSeg: $('modeSeg'), diffSeg: $('diffSeg'),
      btnContinue: $('btnContinue'), saveLine: $('saveLine'), btnLang: $('btnLang'), btnSound: $('btnSound'),
      soundLabel: $('soundLabel'), pauseSoundLabel: $('pauseSoundLabel'), btnSoundPause: $('btnPauseSound'),
      pauseStats: $('pauseStats'), confirmBox: $('confirmBox'), confirmText: $('confirmText'),
      tut: { num: $('tutNum'), ico: $('tutIco'), title: $('tutTitle'), text: $('tutText'), dots: $('tutDots'), prev: $('tutPrev'), next: $('tutNext'), nextLabel: $('tutNextLabel') },
      overSheet: $('overSheet'), overEmblem: $('overEmblem'), overKicker: $('overKicker'), overTitle: $('overTitle'),
      overStars: $('overStars'), overReason: $('overReason'), overAchs: $('overAchs'), overStats: $('overStats'),
      settings: $('settings'), qSeg: $('qSeg'), qHint: $('qHint'), setClose: $('setClose'), setDone: $('setDone'),
      setSound: $('setSound'), setShake: $('setShake'), setBadges: $('setBadges'), setHaptics: $('setHaptics'), setWeather: $('setWeather'),
      setLangSeg: $('setLangSeg'), btnSettings: $('btnSettings'), btnPauseSettings: $('btnPauseSettings'),
    };
    for (const b of document.querySelectorAll('.towns .diamond')) E.towns[b.dataset.town] = b;
    for (const el of document.querySelectorAll('[data-icon]')) el.innerHTML = ICON[el.dataset.icon] || '';
    E.timerBox.setAttribute('dir', 'ltr');
    E.cpRate.setAttribute('dir', 'ltr');
    bindMenu(); bindSettings(); bindUpgrades(); bindRecords(); bindHud(); bindPause(); bindTutorial(); bindOverlay(); bindInput();
    window.addEventListener('fl-lang', () => applyI18n());
    try { if (window.AntiGem && AntiGem.onBack) UI._rmBack = AntiGem.onBack(() => UI.onBack()); } catch (e) {}
    applyI18n();
  };

  function applyI18n() {
    for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = t(el.getAttribute('data-i18n'));
    updateSoundLabels();
    updateSeg();
    resetSigs();
    if (S.setOpen) refreshSettings();
    if (S.upgOpen) refreshUpgrades();
    if (S.recOpen) refreshRecords();
    if (!E.menu.classList.contains('hidden')) refreshMenuSave();
    if (S.pauseOpen) refreshPause();
    if (!E.tutorial.classList.contains('hidden')) renderTut();
  }

  /* ================================ settings & menu ================================ */
  function updateSoundLabels() {
    const on = !!Game.settings.sound;
    const s = t(on ? 'soundOn' : 'soundOff');
    setText(E.soundLabel, s); setText(E.pauseSoundLabel, s);
    E.btnSound.classList.toggle('off', !on);
    E.btnSoundPause.classList.toggle('off', !on);
  }
  function updateSeg() {
    if (E.mapSeg) for (const b of E.mapSeg.children) {
      const on = b.dataset.map === (Game.settings.map || 'crossroads');
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    if (E.modeSeg) for (const b of E.modeSeg.children) {
      const on = b.dataset.mode === (Game.settings.mode || 'conquest');
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    if (E.diffSeg) for (const b of E.diffSeg.children) {
      const on = b.dataset.diff === Game.settings.difficulty;
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  }
  function refreshMenuSave() {
    const info = Game.saveInfo();
    if (info) { E.btnContinue.classList.remove('hidden'); setText(E.saveLine, t('hasSave', { t: fmtTime(info.left) })); }
    else { E.btnContinue.classList.add('hidden'); setText(E.saveLine, t('noSave')); }
  }
  function setSound(on) {
    Game.settings.sound = !!on; Game.saveSettings(); Audio.setEnabled(!!on); updateSoundLabels(); refreshSettings();
    if (on) { Audio.unlock(); Audio.play('ui'); }
  }
  function toggleSound() { setSound(!Game.settings.sound); }
  function setLang(l) {
    l = l === 'en' ? 'en' : 'ar';
    if (Game.settings.lang === l) return;
    Game.settings.lang = l; Game.saveSettings(); I18N.set(l); Audio.play('ui');
  }
  function toggleLang() { setLang(Game.settings.lang === 'ar' ? 'en' : 'ar'); }
  function setDiff(d) { if (Game.DIFF[d]) { Game.settings.difficulty = d; Game.saveSettings(); updateSeg(); Audio.play('ui'); hap('selection'); } }
  function setMap(m) {
    if (!W.MAPS[m] || Game.settings.map === m) return;
    Game.settings.map = m; Game.saveSettings(); updateSeg();
    if (Game.mode === 'menu') Game.menuScene();
    Audio.play('ui'); hap('selection');
  }
  function setMode(m) { if (Game.MODES[m]) { Game.settings.mode = m; Game.saveSettings(); updateSeg(); Audio.play('ui'); hap('selection'); } }

  function bindMenu() {
    $('btnNew').addEventListener('click', () => {
      Audio.unlock();
      if (!Game.settings.seenTutorial) openTutorial(true, false);
      else startBattle(Game.settings.difficulty, Game.settings.map, Game.settings.mode);
    });
    E.btnContinue.addEventListener('click', () => { Audio.unlock(); continueBattle(); });
    $('btnHow').addEventListener('click', () => { Audio.unlock(); openTutorial(false, false); });
    E.btnRecords.addEventListener('click', () => { Audio.unlock(); openRecords(); });
    E.btnSettings.addEventListener('click', () => { Audio.unlock(); openSettings(); });
    E.btnLang.addEventListener('click', toggleLang);
    E.btnSound.addEventListener('click', toggleSound);
    E.mapSeg.addEventListener('click', e => { const b = e.target.closest('button[data-map]'); if (b) setMap(b.dataset.map); });
    E.modeSeg.addEventListener('click', e => { const b = e.target.closest('button[data-mode]'); if (b) setMode(b.dataset.mode); });
    E.diffSeg.addEventListener('click', e => { const b = e.target.closest('button[data-diff]'); if (b) setDiff(b.dataset.diff); });
  }

  /* ================================ upgrades overlay ================================ */
  function refreshUpgrades() {
    const st = Game.state;
    if (!st || !E.upgList) return;
    setText(E.upgCP, Math.floor(st.cp) + ' ' + t('cp'));
    const keys = Object.keys(Game.UPGRADES);
    E.upgList.innerHTML = keys.map(k => {
      const u = Game.UPGRADES[k];
      const owned = !!st.upgrades.p[k];
      const can = !owned && st.cp >= u.cost;
      return '<button type="button" class="upg-item' + (owned ? ' owned' : (!can ? ' off' : '')) + '" data-upg="' + k + '">' +
        '<span class="upg-info"><b>' + t('upg_' + k) + '</b><span>' + t('upg_' + k + '_d') + '</span></span>' +
        '<span class="upg-badge">' + (owned ? t('upgOwned') : u.cost + ' ' + t('cp')) + '</span></button>';
    }).join('');
  }
  function openUpgrades() {
    if (Game.mode !== 'playing' || !Game.state || Game.state.victory || S.upgOpen) return;
    S.upgOpen = true;
    Game.paused = true;
    refreshUpgrades();
    E.upgrades.classList.remove('hidden');
    Audio.play('ui'); hap('light');
  }
  function closeUpgrades(silent) {
    if (!S.upgOpen) return;
    S.upgOpen = false;
    E.upgrades.classList.add('hidden');
    if (!S.pauseOpen) Game.paused = false;
    if (!silent) Audio.play('ui');
  }
  function bindUpgrades() {
    E.btnTech.addEventListener('click', () => { Audio.unlock(); openUpgrades(); });
    $('upgClose').addEventListener('click', () => closeUpgrades());
    $('upgDone').addEventListener('click', () => closeUpgrades());
    E.upgList.addEventListener('click', e => {
      const b = e.target.closest('button[data-upg]');
      if (!b) return;
      if (Game.buyUpgrade(b.dataset.upg)) { refreshUpgrades(); hap('success'); sig.tech = ''; sig.cards = ''; }
      else hap('warning');
    });
  }

  /* ================================ records overlay ================================ */
  function refreshRecords() {
    const rec = Game.loadRecords();
    const cells = [
      [rec.wins || 0, t('totalWins')],
      [rec.kills || 0, t('totalKills')],
      [rec.buildings || 0, t('totalBuildings')],
      ['★'.repeat(rec.maxStars || 0) || '0', t('bestStars')],
    ];
    E.recSummary.innerHTML = cells.map(c => '<div class="pstat"><b>' + c[0] + '</b><span>' + c[1] + '</span></div>').join('');
    E.achList.innerHTML = Game.ACHIEVEMENTS.map(id => {
      const on = !!rec.unlocked[id];
      return '<div class="ach-card' + (on ? ' on' : '') + '"><b>' + (on ? '★ ' : '') + t('ach_' + id) + '</b><span>' + t('ach_' + id + '_d') + '</span></div>';
    }).join('');
  }
  function openRecords() {
    if (!E.records || S.recOpen) return;
    S.recOpen = true; refreshRecords(); E.records.classList.remove('hidden'); Audio.play('ui'); hap('light');
  }
  function closeRecords(silent) {
    if (!S.recOpen) return;
    S.recOpen = false; E.records.classList.add('hidden'); if (!silent) Audio.play('ui');
  }
  function bindRecords() {
    $('recClose').addEventListener('click', () => closeRecords());
    $('recDone').addEventListener('click', () => closeRecords());
  }

  /* ================================ settings overlay ================================ */
  function refreshSettings() {
    if (!E.settings) return;
    const s = Game.settings, qv = s.quality || 'veryhigh';
    for (const b of E.qSeg.children) {
      const on = b.dataset.q === qv;
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    setText(E.qHint, t('qHint_' + qv));
    const togs = [
      [E.setSound, s.sound !== false], [E.setShake, s.shake !== false],
      [E.setBadges, s.badges !== false], [E.setHaptics, s.haptics !== false], [E.setWeather, s.weatherCycle !== false],
    ];
    for (const [el, on] of togs) if (el) el.setAttribute('aria-pressed', on ? 'true' : 'false');
    if (E.setLangSeg) for (const b of E.setLangSeg.children) {
      const on = b.dataset.lang === (s.lang === 'en' ? 'en' : 'ar');
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  }
  function openSettings() {
    if (!E.settings || S.setOpen) return;
    S.setOpen = true; refreshSettings(); E.settings.classList.remove('hidden'); Audio.play('ui'); hap('light');
  }
  function closeSettings(silent) {
    if (!S.setOpen) return;
    S.setOpen = false; E.settings.classList.add('hidden'); if (!silent) Audio.play('ui');
  }
  function toggleSetting(k) {
    const s = Game.settings;
    s[k] = s[k] === false;
    Game.saveSettings(); refreshSettings(); Audio.play('ui');
    if (k === 'haptics' && s[k]) hap('selection');
  }
  function setQuality(qv) {
    if (!Game.QUALITY[qv] || Game.settings.quality === qv) return;
    Game.settings.quality = qv; Game.saveSettings(); refreshSettings();
    try { R.applyQuality(); } catch (e) {}
    Audio.play('ui'); hap('light');
  }
  function bindSettings() {
    E.setClose.addEventListener('click', () => closeSettings());
    E.setDone.addEventListener('click', () => closeSettings());
    E.qSeg.addEventListener('click', e => { const b = e.target.closest('button[data-q]'); if (b) setQuality(b.dataset.q); });
    E.setSound.addEventListener('click', () => setSound(!Game.settings.sound));
    E.setShake.addEventListener('click', () => toggleSetting('shake'));
    E.setBadges.addEventListener('click', () => toggleSetting('badges'));
    E.setHaptics.addEventListener('click', () => toggleSetting('haptics'));
    E.setWeather.addEventListener('click', () => toggleSetting('weatherCycle'));
    E.setLangSeg.addEventListener('click', e => { const b = e.target.closest('button[data-lang]'); if (b) setLang(b.dataset.lang); });
    $('btnReplayTut').addEventListener('click', () => {
      const fromPause = Game.mode === 'playing' && S.pauseOpen;
      closeSettings(true); openTutorial(false, fromPause);
    });
  }

  /* ================================ screens ================================ */
  UI.showMenu = function () {
    clearTimeout(S.overTimer);
    closeSettings(true); closeUpgrades(true); closeRecords(true);
    E.menu.classList.remove('hidden'); E.hud.classList.add('hidden'); E.pause.classList.add('hidden');
    E.gameover.classList.add('hidden'); E.tutorial.classList.add('hidden');
    S.pauseOpen = false; S.confirm = null; clearPointers(); hideConfirm();
    refreshMenuSave(); updateSeg(); updateSoundLabels(); resetSigs();
  };
  function startBattle(diff, mapId, gmode) {
    clearTimeout(S.overTimer);
    closeSettings(true); closeUpgrades(true); closeRecords(true);
    E.menu.classList.add('hidden'); E.tutorial.classList.add('hidden'); E.pause.classList.add('hidden'); E.gameover.classList.add('hidden');
    S.pauseOpen = false; S.confirm = null; clearPointers(); hideConfirm();
    Game.clearSave();
    Game.newGame(diff || Game.settings.difficulty, mapId || Game.settings.map, gmode || Game.settings.mode);
    E.hud.classList.remove('hidden');
    resetSigs(); UI.frame(0);
  }
  function continueBattle() {
    if (!Game.loadGame()) { UI.showMenu(); return; }
    E.menu.classList.add('hidden'); E.hud.classList.remove('hidden');
    lastTap = { t: 0, type: '' }; clearPointers(); resetSigs(); UI.frame(0);
    Audio.play('ui'); hap('light');
  }
  function toMenu() {
    const st = Game.state;
    if (st && st.playing && !st.victory && Game.mode === 'playing') { try { Game.save(); } catch (e) {} }
    clearPointers(); hideConfirm();
    Game.menuScene();
    UI.showMenu();
  }
  UI.startBattle = startBattle;

  /* ================================ tutorial ================================ */
  function openTutorial(pre, fromPause) {
    S.tutPre = !!pre; S.tutFromPause = !!fromPause; S.tutIdx = 0;
    closeSettings(true);
    if (fromPause) E.pause.classList.add('hidden'); else E.menu.classList.add('hidden');
    renderTut(); E.tutorial.classList.remove('hidden'); Audio.play('ui');
  }
  function renderTut() {
    const step = TUT[S.tutIdx] || TUT[0];
    setText(E.tut.num, '0' + (S.tutIdx + 1) + ' / 0' + TUT.length);
    E.tut.ico.innerHTML = step.icon;
    setText(E.tut.title, t('tut' + step.key + 't'));
    setText(E.tut.text, t('tut' + step.key + 'x'));
    E.tut.dots.innerHTML = TUT.map((_, i) => '<button type="button" class="tut-dot' + (i === S.tutIdx ? ' on' : '') + '" data-i="' + i + '" aria-label="' + (i + 1) + '"></button>').join('');
    E.tut.prev.disabled = S.tutIdx === 0;
    E.tut.prev.style.visibility = S.tutIdx === 0 ? 'hidden' : 'visible';
    setText(E.tut.nextLabel, S.tutIdx < TUT.length - 1 ? t('next') : (S.tutPre ? t('startBattle') : t('close')));
  }
  function tutStep(d) {
    const n = U.clamp(S.tutIdx + d, 0, TUT.length - 1);
    if (n === S.tutIdx) return;
    S.tutIdx = n; renderTut(); Audio.play('ui', { vol: 0.6 });
  }
  function tutFinish() {
    Game.settings.seenTutorial = true; Game.saveSettings();
    const pre = S.tutPre, fromPause = S.tutFromPause;
    S.tutPre = false; S.tutFromPause = false;
    E.tutorial.classList.add('hidden');
    if (pre) startBattle(Game.settings.difficulty, Game.settings.map, Game.settings.mode);
    else if (fromPause) E.pause.classList.remove('hidden');
    else E.menu.classList.remove('hidden');
  }
  function tutDismiss() {
    const fromPause = S.tutFromPause;
    S.tutPre = false; S.tutFromPause = false;
    E.tutorial.classList.add('hidden');
    if (fromPause) E.pause.classList.remove('hidden');
    else { E.menu.classList.remove('hidden'); refreshMenuSave(); }
  }
  function bindTutorial() {
    $('tutClose').addEventListener('click', tutDismiss);
    E.tut.prev.addEventListener('click', () => tutStep(-1));
    E.tut.next.addEventListener('click', () => { if (S.tutIdx < TUT.length - 1) tutStep(1); else tutFinish(); });
    E.tut.dots.addEventListener('click', e => { const b = e.target.closest('.tut-dot'); if (b) { S.tutIdx = +b.dataset.i || 0; renderTut(); Audio.play('ui', { vol: 0.6 }); } });
  }

  /* ================================ notifications ================================ */
  UI.note = function (text, kind) {
    if (!E.notes || !text) return;
    const last = E.notes.lastElementChild;
    if (last && last.dataset.text === text && performance.now() - (+last.dataset.t || 0) < 1500) return;
    while (E.notes.children.length >= 3) E.notes.removeChild(E.notes.firstElementChild);
    const el = document.createElement('div');
    el.className = 'note ' + (kind || 'info');
    el.dataset.text = text; el.dataset.t = performance.now();
    const ic = document.createElement('i'), sp = document.createElement('span');
    sp.textContent = text; el.appendChild(ic); el.appendChild(sp);
    E.notes.appendChild(el);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => { try { el.remove(); } catch (e) {} }, 380); }, 3000);
  };
  UI.flashRecruit = function () { if (E.cards) { E.cards.classList.remove('flash'); void E.cards.offsetWidth; E.cards.classList.add('flash'); } };
  UI.onTownChanged = function (tw) {
    if (tw.owner === 'p') hap('success');
    else if (tw.owner === 'e') hap('warning');
    const i = 'ABC'.indexOf(tw.id);
    if (i >= 0) sig.towns[i] = '';
  };

  /* ================================ pause ================================ */
  UI.openPause = function () {
    const st = Game.state;
    if (Game.mode !== 'playing' || !st || st.victory || S.pauseOpen) return;
    closeSettings(true); closeUpgrades(true);
    Game.paused = true; S.pauseOpen = true;
    clearPointers(); hideConfirm();
    try { Game.save(); } catch (e) {}
    refreshPause(); E.pause.classList.remove('hidden'); Audio.play('ui');
  };
  UI.closePause = function () {
    if (!S.pauseOpen) return;
    closeSettings(true);
    S.pauseOpen = false; Game.paused = false; hideConfirm();
    E.pause.classList.add('hidden'); Audio.play('ui');
  };
  function refreshPause() {
    const st = Game.state; if (!st) return;
    const pT = st.towns.filter(x => x.owner === 'p').length;
    const cells = [
      [Math.round(st.tickets.p), t('tickets')],
      [pT + '/3', t('townsHeld')],
      [Math.floor(st.cp), t('cp')],
      [fmtTime(st.dur - st.time), t('timeLeft')],
    ];
    E.pauseStats.innerHTML = cells.map(c => '<div class="pstat"><b>' + c[0] + '</b><span>' + c[1] + '</span></div>').join('');
  }
  function askConfirm(kind) {
    S.confirm = kind; setText(E.confirmText, t(kind === 'restart' ? 'confirmRestart' : 'confirmMenu'));
    E.confirmBox.classList.remove('hidden'); Audio.play('ui');
  }
  function hideConfirm() { S.confirm = null; if (E.confirmBox) E.confirmBox.classList.add('hidden'); }
  function bindPause() {
    $('btnPause').addEventListener('click', () => { if (Game.mode === 'playing' && !S.pauseOpen) UI.openPause(); });
    $('btnResume').addEventListener('click', () => UI.closePause());
    $('btnRestart').addEventListener('click', () => askConfirm('restart'));
    $('btnToMenu').addEventListener('click', () => askConfirm('menu'));
    $('btnPauseHow').addEventListener('click', () => { hideConfirm(); openTutorial(false, true); });
    E.btnPauseSettings.addEventListener('click', () => { hideConfirm(); openSettings(); });
    E.btnSoundPause.addEventListener('click', toggleSound);
    $('confirmNo').addEventListener('click', () => { hideConfirm(); Audio.play('ui'); });
    $('confirmYes').addEventListener('click', () => {
      const k = S.confirm; hideConfirm();
      if (k === 'restart') { const st = Game.state; startBattle(st ? st.diff : Game.settings.difficulty, st ? st.map : Game.settings.map, st ? st.gmode : Game.settings.mode); }
      else if (k === 'menu') toMenu();
    });
  }

  /* ================================ game over ================================ */
  Game.onVictory = function (v, st) {
    clearTimeout(S.overTimer);
    S.overTimer = setTimeout(() => { if (Game.state === st && st.victory) showGameOver(v, st); }, 950);
  };
  function showGameOver(v, st) {
    const win = !!v.win;
    closeSettings(true); closeUpgrades(true);
    E.pause.classList.add('hidden'); S.pauseOpen = false; Game.paused = false; hideConfirm();
    E.overSheet.classList.toggle('win', win); E.overSheet.classList.toggle('lose', !win);
    E.overEmblem.innerHTML = win ? EMB.win : EMB.lose;
    setText(E.overKicker, t('overline'));
    setText(E.overTitle, t(win ? 'victory' : 'defeat'));
    const whyKey = v.reason === 'defenseWin' ? 'whyDefenseWin' : v.reason === 'defenseLose' ? 'whyDefenseLose' : v.reason === 'time' ? 'whyTime' : (win ? 'whyTickets' : 'whyTicketsLose');
    setText(E.overReason, t(whyKey));
    const stars = v.stars || 0;
    E.overStars.innerHTML = win ? ('<span>' + '★'.repeat(stars) + '</span><span class="dim">' + '★'.repeat(3 - stars) + '</span>') : '';
    const newAchs = st.newAchievements || [];
    E.overAchs.innerHTML = newAchs.map(id => '<span class="over-ach-pill">★ ' + t('achUnlocked', { name: t('ach_' + id) }) + '</span>').join('');
    const cells = [
      [st.stats.kills || 0, t('statsKills')],
      [st.stats.losses || 0, t('statsLosses')],
      [st.stats.caps || 0, t('statsCaps')],
      [st.stats.buildings || 0, t('statsBuildings')],
      ['★'.repeat(st.stats.maxVet || 0) || '0', t('statsVet')],
      [fmtTime(v.time || st.time), t('statsTime')],
    ];
    E.overStats.innerHTML = cells.map(c => '<div class="ostat"><b>' + c[0] + '</b><span>' + c[1] + '</span></div>').join('');
    clearPointers();
    E.gameover.classList.remove('hidden');
    hap(win ? 'success' : 'warning');
    Audio.play(win ? 'capture' : 'lost');
  }
  function bindOverlay() {
    $('btnAgain').addEventListener('click', () => {
      clearTimeout(S.overTimer);
      const st = Game.state;
      startBattle(st ? st.diff : Game.settings.difficulty, st ? st.map : Game.settings.map, st ? st.gmode : Game.settings.mode);
    });
    $('btnOverMenu').addEventListener('click', () => {
      clearTimeout(S.overTimer); Game.clearSave(); Game.menuScene(); UI.showMenu();
    });
  }

  /* ================================ HUD frame ================================ */
  UI.frame = function (dt) {
    const st = Game.state;
    if (!st || !E.hud) return;
    if (dt > 0 && Game.mode === 'playing' && !Game.paused) {
      let kx = 0, ky = 0;
      if (keys.ArrowLeft || keys.KeyA) kx += 1;
      if (keys.ArrowRight || keys.KeyD) kx -= 1;
      if (keys.ArrowUp || keys.KeyW) ky += 1;
      if (keys.ArrowDown || keys.KeyS) ky -= 1;
      if (kx || ky) Game.panBy(kx * 520 * dt, ky * 520 * dt);
    }
    if (Game.mode !== 'playing' || E.hud.classList.contains('hidden')) return;

    const tk = Math.max(0, Math.ceil(st.tickets.p));
    if (sig.tickets !== tk) { sig.tickets = tk; E.tickets.textContent = tk; }
    const bp = Math.round(U.clamp(st.tickets.p / st.maxTickets, 0, 1) * 100);
    if (sig.bar !== bp) { sig.bar = bp; E.ticketsBar.style.width = bp + '%'; E.ticketsBox.classList.toggle('low', st.tickets.p <= 25); }

    let en = 0;
    for (const u of st.units) if (!u.dead && u.team === 'e') en++;
    if (sig.enemy !== en) { sig.enemy = en; E.enemy.textContent = en; }

    const uCnt = Object.keys(st.upgrades.p).filter(k => st.upgrades.p[k]).length;
    const canBuyAny = Object.keys(Game.UPGRADES).some(k => !st.upgrades.p[k] && st.cp >= Game.UPGRADES[k].cost);
    const tKey = uCnt + '|' + (canBuyAny ? 1 : 0);
    if (sig.tech !== tKey) {
      sig.tech = tKey;
      setText(E.techCount, uCnt + '/4');
      E.btnTech.classList.toggle('can', canBuyAny);
    }

    for (let i = 0; i < st.towns.length; i++) {
      const tw = st.towns[i];
      const pct = tw.owner ? 100 : Math.round(U.clamp(tw.prog, 0, 1) * 100);
      const key = (tw.owner || 'n') + '|' + (tw.contested ? 1 : 0) + '|' + pct + '|' + (tw.progSide || '') + '|' + I18N.lang;
      if (sig.towns[i] === key) continue;
      sig.towns[i] = key;
      const el = E.towns[tw.id]; if (!el) continue;
      el.classList.toggle('own-p', tw.owner === 'p'); el.classList.toggle('own-e', tw.owner === 'e');
      el.classList.toggle('contested', !!tw.contested); el.classList.toggle('capturing', tw.prog > 0.01 && !!tw.progSide);
      el.style.setProperty('--prog', pct + '%'); el.dataset.side = tw.progSide || '';
      el.setAttribute('aria-label', t('selectTown', { id: tw.id }));
    }

    const left = Math.max(0, st.dur - st.time);
    const mins = Math.floor(left / 60), secs = Math.floor(left % 60);
    const ts = mins + ':' + (secs < 10 ? '0' : '') + secs;
    if (sig.timer !== ts) { sig.timer = ts; E.timerBox.textContent = ts; }
    const urg = left <= 30;
    if (sig.urgent !== urg) { sig.urgent = urg; E.timer.classList.toggle('urgent', urg); }

    let pT = 0, eT = 0;
    for (const tw of st.towns) { if (tw.owner === 'p') pT++; else if (tw.owner === 'e') eT++; }
    let sk, sp = null, scls;
    if (st.gmode === 'defense' && st.defense) {
      sk = 'statusDefense'; sp = { w: st.defense.wave, max: st.defense.total }; scls = 'warn';
    } else if (pT >= 2) { sk = 'statusHold'; sp = { n: pT, b: Math.round(15 * pT * 1.3) }; scls = 'good'; }
    else if (eT >= 2) { sk = 'statusUnheld'; sp = { b: Math.round(15 * eT * 1.3) }; scls = 'bad'; }
    else if (pT === 1) { sk = 'statusHold'; sp = { n: 1, b: 15 }; scls = 'good'; }
    else if (eT === 1) { sk = 'statusUnheld'; sp = { b: 15 }; scls = 'bad'; }
    else { sk = 'statusContest'; scls = 'warn'; }
    const sstr = sk + '|' + JSON.stringify(sp) + '|' + I18N.lang;
    if (sig.status !== sstr) { sig.status = sstr; E.status.textContent = t(sk, sp); E.status.className = 'hud-status ' + scls; }

    // atmosphere pill
    const storm = st.blizzard && st.blizzard.intensity > 0.35;
    const todKey = st.nightAmt > 0.38 ? 'todNight' : st.duskAmt > 0.25 ? (st.tod < 0.5 ? 'todDusk' : 'todDawn') : 'todDay';
    const atmKey = (storm ? 'S|' : '') + todKey + '|' + I18N.lang;
    if (sig.atmos !== atmKey) {
      sig.atmos = atmKey;
      const ico = storm ? '❄ ' : todKey === 'todNight' ? '🌙 ' : todKey === 'todDay' ? '☀ ' : '◐ ';
      E.atmos.textContent = ico + (storm ? t('weatherBlizzard') : t(todKey));
      E.atmos.className = 'hud-atmos' + (storm ? ' storm' : todKey === 'todNight' ? ' night' : '');
    }

    const cpT = Math.floor(st.cp);
    if (sig.cp !== cpT) { sig.cp = cpT; E.cp.textContent = cpT; }
    const rt = '+' + (st.cpRate || 0).toFixed(1) + '/s';
    if (sig.rate !== rt) { sig.rate = rt; E.cpRate.textContent = rt; }

    // 6 recruit cards (cost updates dynamically with Logistics)
    let army = 0;
    for (const u of st.units) if (!u.dead && u.team === 'p') army++;
    const full = army >= Game.MAX_PLAYER_UNITS;
    let cs = '';
    for (const c of E.cardsList) {
      const cost = Units.effCost(st, c.dataset.unit);
      cs += (st.cp >= cost && !full ? 'r' : 'o') + cost + ':' + Math.round(U.clamp(st.cp / cost, 0, 1) * 20) + '|';
    }
    if (sig.cards !== cs) {
      sig.cards = cs;
      for (const c of E.cardsList) {
        const type = c.dataset.unit, cost = Units.effCost(st, type);
        const ok = st.cp >= cost && !full;
        c.classList.toggle('off', !ok); c.classList.toggle('ready', ok);
        c.style.setProperty('--fill', Math.round(U.clamp(st.cp / cost, 0, 1) * 100) + '%');
        const ce = c.querySelector('[data-cost]');
        if (ce && ce.textContent !== String(cost)) ce.textContent = String(cost);
      }
    }

    // commander abilities rail
    let abs = '';
    for (const b of E.abBtns) {
      const k = b.dataset.ab, ab = Game.ABILITIES[k], cd = st.abCd[k] || 0;
      const armed = st.armedAbility === k;
      abs += k + (armed ? 'a' : st.cp >= ab.cost && cd <= 0.05 ? 'r' : 'o') + Math.round((cd / ab.cd) * 20) + '|';
    }
    if (sig.abs !== abs) {
      sig.abs = abs;
      for (const b of E.abBtns) {
        const k = b.dataset.ab, ab = Game.ABILITIES[k], cd = st.abCd[k] || 0;
        const armed = st.armedAbility === k;
        const ok = !armed && st.cp >= ab.cost && cd <= 0.05;
        b.classList.toggle('armed', armed);
        b.classList.toggle('ready', ok);
        b.classList.toggle('off', !armed && !ok);
        b.style.setProperty('--cd', Math.round(U.clamp(cd / ab.cd, 0, 1) * 100) + '%');
      }
    }

    // selection bar
    const sel = st.selected ? st.selected.filter(u => !u.dead) : [];
    if (!sel.length) {
      if (sig.sel !== 'none') { sig.sel = 'none'; E.selbar.classList.add('hidden'); }
    } else {
      let hp = 0, mhp = 0, hasMlrs = false, readyMlrs = 0, minCd = 1e9, maxVet = 0, anyCover = false, anyCamo = false;
      const counts = {};
      for (const u of sel) {
        hp += Math.max(0, u.hp); mhp += u.maxHp;
        counts[u.type] = (counts[u.type] || 0) + 1;
        if ((u.vet || 0) > maxVet) maxVet = u.vet;
        if (u.inCover) anyCover = true;
        if (u.cloaked) anyCamo = true;
        if (u.type === 'mlrs') { hasMlrs = true; minCd = Math.min(minCd, u.barrageCd); if (u.barrageCd <= 0.05) readyMlrs++; }
      }
      const types = Object.keys(counts);
      const same = types.length === 1 ? types[0] : null;
      const armed = !!st.armedUnitId;
      const frac = mhp > 0 ? U.clamp(hp / mhp, 0, 1) : 0;
      let bLabel = '', bCls = '';
      if (hasMlrs) {
        if (armed) { bLabel = t('tapTarget'); bCls = 'armed'; }
        else if (readyMlrs > 0) { bLabel = t('barrage'); bCls = 'ready'; }
        else { bLabel = t('rearm', { s: Math.ceil(Math.max(0, minCd)) }); bCls = 'cool'; }
      }
      const meta = [maxVet ? '★'.repeat(maxVet) : '', anyCamo ? t('camoTag') : anyCover ? t('coverTag') : ''].filter(Boolean).join(' · ');
      const key = [sel.length, same || 'mix', Math.ceil(hp), mhp, bLabel, bCls, meta, I18N.lang, sel.map(u => u.id).join('.')].join('|');
      if (sig.sel !== key) {
        sig.sel = key;
        E.selbar.classList.remove('hidden');
        const ik = (same || 'group') + I18N.lang;
        if (sig.selIcon !== ik) { sig.selIcon = ik; E.selIcon.innerHTML = ICON[same || 'group']; }
        setText(E.selName, same ? t(FL.DEFS[same].nameKey) : t('groupMixed'));
        setText(E.selCount, '× ' + sel.length);
        setText(E.selMeta, meta);
        E.selHp.style.width = Math.round(frac * 100) + '%';
        E.selHp.className = frac > 0.5 ? 'ok' : frac > 0.25 ? 'warn' : 'bad';
        setText(E.selHpNum, Math.ceil(hp) + ' / ' + mhp);
        E.btnBarrage.classList.toggle('hidden', !hasMlrs);
        if (hasMlrs) { E.btnBarrage.className = 'barrage-btn ' + bCls; setText(E.barrageLabel, bLabel); }
      }
    }

    let hk, hcls;
    if (st.armedAbility) { hk = 'hintAb' + st.armedAbility[0].toUpperCase() + st.armedAbility.slice(1); hcls = 'hint armed'; }
    else if (st.armedUnitId) { hk = 'hintArmed'; hcls = 'hint armed'; }
    else if (sel.length) { hk = 'hintMove'; hcls = 'hint sel'; }
    else { hk = 'hintSelect'; hcls = 'hint'; }
    const hkey = hk + I18N.lang;
    if (sig.hint !== hkey) { sig.hint = hkey; E.hint.className = hcls; setText(E.hint, t(hk)); }

    const now = performance.now();
    if (now - sig.mini > 125) { sig.mini = now; try { R.drawMinimap(); } catch (e) {} }
  };

  /* ================================ HUD & pointer bindings ================================ */
  function clearPointers() { ptrs.clear(); pinch = null; miniDrag = false; if (Game.cam) Game.cam.dragging = false; }
  function zoomCenter(f) { Game.zoomAt(Game.view.w / 2, Game.view.h / 2, Game.cam.tzoom * f); }

  function bindHud() {
    for (const c of E.cardsList) {
      c.addEventListener('click', () => {
        if (Game.mode !== 'playing' || Game.paused) return;
        Audio.unlock();
        let ok = false;
        try { ok = Game.buyUnit(c.dataset.unit); } catch (e) {}
        if (ok) hap('medium'); else hap('warning');
      });
    }
    for (const b of E.abBtns) {
      b.addEventListener('click', () => {
        if (Game.mode !== 'playing' || Game.paused) return;
        Audio.unlock();
        if (Game.armAbility(b.dataset.ab)) hap('medium'); else hap('warning');
      });
    }
    E.btnAll.addEventListener('click', () => {
      const st = Game.state; if (!st || Game.mode !== 'playing' || Game.paused) return;
      const all = st.units.filter(u => !u.dead && u.team === 'p'); if (!all.length) return;
      if (all.every(u => u.selected) && st.selected.length === all.length) Game.deselect();
      else Game.selectAll();
      hap('selection');
    });
    E.btnDeselect.addEventListener('click', () => { Game.deselect(); Audio.play('ui', { vol: 0.6 }); hap('light'); });
    E.btnBarrage.addEventListener('click', () => {
      const st = Game.state; if (!st || Game.mode !== 'playing' || Game.paused) return;
      if (st.armedUnitId) { st.armedUnitId = null; Audio.play('ui'); return; }
      if (Game.armBarrage()) hap('medium');
    });
    for (const id in E.towns) {
      E.towns[id].addEventListener('click', () => {
        const st = Game.state; if (!st || Game.mode !== 'playing' || Game.paused) return;
        const tw = st.towns.find(o => o.id === id); if (!tw) return;
        if (Game.cam.tzoom > 1.05) Game.focusOn(tw.x, tw.y, 0.95); else Game.focusOn(tw.x, tw.y);
        Audio.play('ui', { vol: 0.7 }); hap('selection');
      });
    }
  }

  function handleTap(sx, sy) {
    const st = Game.state;
    if (!st || Game.mode !== 'playing' || Game.paused || st.victory) return;
    const wp = Game.screenToWorld(sx, sy);

    if (st.armedAbility || st.armedUnitId) {
      lastTap = { t: 0, type: '' };
      Game.handleGroundTap(wp.x, wp.y);
      hap('medium');
      return;
    }

    const z = Game.cam.zoom;
    let hit = null, hd = 1e9;
    for (const u of st.units) {
      if (u.dead) continue;
      if (u.team === 'e' && u.cloaked && !Units.isSpotted(st, u, 'p')) continue;
      const p = Game.worldToScreen(u.x, u.y, Units.isFoot(u.type) ? 9 : 12);
      const r = (Units.isFoot(u.type) ? 26 : 28) * U.clamp(z, 0.85, 1.3);
      const d = Math.hypot(p.x - sx, p.y - sy);
      if (d < r && d < hd) { hd = d; hit = u; }
    }
    const now = performance.now();
    if (hit && hit.team === 'p') {
      if (lastTap.type === hit.type && now - lastTap.t < 360) {
        lastTap = { t: 0, type: '' }; Game.selectType(hit); hap('medium');
      } else {
        Game.selectOnly([hit]); lastTap = { t: now, type: hit.type }; hap('selection');
      }
      return;
    }
    if (hit) {
      lastTap = { t: 0, type: '' };
      if (st.selected.some(u => !u.dead)) { Game.handleEnemyTap(hit); hap('medium'); }
      return;
    }
    if (st.selected.some(u => !u.dead)) {
      // tapping directly on a destructible building targets it
      for (const b of W.BUILDINGS) {
        if (b.destroyed || b.hqSafe) continue;
        if (W.pointInBuilding(b, wp.x, wp.y, 4)) {
          lastTap = { t: 0, type: '' }; Game.handleBuildingTap(b); hap('medium'); return;
        }
      }
      lastTap = { t: 0, type: '' };
      Game.handleGroundTap(wp.x, wp.y);
      hap('light');
    }
  }

  function bindInput() {
    const cv = E.stage;
    cv.addEventListener('pointerdown', e => {
      if (Game.mode !== 'playing' || Game.paused || !Game.state || Game.state.victory) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault(); Audio.unlock();
      try { cv.setPointerCapture(e.pointerId); } catch (err) {}
      const p = { id: e.pointerId, sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, t0: performance.now(), moved: false };
      ptrs.set(e.pointerId, p);
      if (ptrs.size === 1) { pinch = null; Game.cam.dragging = true; }
      else if (ptrs.size === 2) {
        const a = Array.from(ptrs.values());
        pinch = { d0: Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) || 1, z0: Game.cam.tzoom };
        for (const q of a) q.moved = true;
      }
    });
    cv.addEventListener('pointermove', e => {
      const p = ptrs.get(e.pointerId); if (!p) return;
      p.x = e.clientX; p.y = e.clientY;
      if (ptrs.size >= 2) {
        const a = Array.from(ptrs.values());
        const d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y);
        if (pinch && d > 8) Game.zoomAt((a[0].x + a[1].x) / 2, (a[0].y + a[1].y) / 2, pinch.z0 * (d / pinch.d0));
        for (const q of a) { q.lx = q.x; q.ly = q.y; }
        return;
      }
      if (!p.moved) { if (Math.hypot(p.x - p.sx, p.y - p.sy) <= 9) return; p.moved = true; }
      const dx = p.x - p.lx, dy = p.y - p.ly;
      if (dx || dy) Game.panBy(dx, dy);
      p.lx = p.x; p.ly = p.y;
    });
    const end = (e, cancelled) => {
      const p = ptrs.get(e.pointerId); if (!p) return;
      p.x = e.clientX; p.y = e.clientY;
      const wasMulti = ptrs.size > 1 || p.moved || !!pinch;
      ptrs.delete(e.pointerId);
      try { cv.releasePointerCapture(e.pointerId); } catch (err) {}
      if (ptrs.size === 1) { const q = Array.from(ptrs.values())[0]; q.lx = q.x; q.ly = q.y; q.moved = true; pinch = null; }
      else if (ptrs.size === 0) {
        pinch = null; Game.cam.dragging = false;
        if (!cancelled && !p.moved && !wasMulti && performance.now() - p.t0 < 650) handleTap(p.x, p.y);
      }
    };
    cv.addEventListener('pointerup', e => end(e, false));
    cv.addEventListener('pointercancel', e => end(e, true));
    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('wheel', e => {
      if (Game.mode !== 'playing' || Game.paused) return;
      e.preventDefault();
      Game.zoomAt(e.clientX, e.clientY, Game.cam.tzoom * Math.exp(-U.clamp(e.deltaY, -120, 120) * 0.0016));
    }, { passive: false });

    const mini = E.minimap;
    const miniGo = e => {
      if (Game.mode !== 'playing' || Game.paused) return;
      const r = mini.getBoundingClientRect();
      Game.focusOn(U.clamp((e.clientX - r.left) / r.width, 0, 1) * W.MW, U.clamp((e.clientY - r.top) / r.height, 0, 1) * W.MH);
    };
    mini.addEventListener('pointerdown', e => {
      if (Game.mode !== 'playing' || Game.paused) return;
      e.preventDefault(); miniDrag = true;
      try { mini.setPointerCapture(e.pointerId); } catch (err) {}
      miniGo(e); Audio.play('ui', { vol: 0.5 }); hap('light');
    });
    mini.addEventListener('pointermove', e => { if (miniDrag) miniGo(e); });
    const miniEnd = e => { miniDrag = false; try { mini.releasePointerCapture(e.pointerId); } catch (err) {} };
    mini.addEventListener('pointerup', miniEnd); mini.addEventListener('pointercancel', miniEnd);

    window.addEventListener('keydown', e => {
      const tag = e.target && e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      keys[e.code] = true;
      if (e.code === 'Escape') { if (UI.onBack()) e.preventDefault(); }
      else if (e.code === 'Space') {
        const st = Game.state;
        if (Game.mode === 'playing' && !Game.paused && st && !st.victory) {
          e.preventDefault();
          if (st.armedAbility) { st.armedAbility = null; Audio.play('ui'); }
          else if (st.armedUnitId) { st.armedUnitId = null; Audio.play('ui'); }
          else if (st.selected.some(u => !u.dead && u.type === 'mlrs')) Game.armBarrage();
        }
      } else if (e.code === 'Equal' || e.code === 'NumpadAdd') { if (Game.mode === 'playing' && !Game.paused) zoomCenter(1.14); }
      else if (e.code === 'Minus' || e.code === 'NumpadSubtract') { if (Game.mode === 'playing' && !Game.paused) zoomCenter(1 / 1.14); }
    });
    window.addEventListener('keyup', e => { keys[e.code] = false; });
    window.addEventListener('blur', () => { keys = {}; });
  }

  UI.onBack = function () {
    if (S.setOpen) { closeSettings(); return true; }
    if (S.recOpen) { closeRecords(); return true; }
    if (S.upgOpen) { closeUpgrades(); return true; }
    if (E.tutorial && !E.tutorial.classList.contains('hidden')) { tutDismiss(); return true; }
    if (E.confirmBox && !E.confirmBox.classList.contains('hidden')) { hideConfirm(); return true; }
    if (E.gameover && !E.gameover.classList.contains('hidden')) { clearTimeout(S.overTimer); Game.clearSave(); Game.menuScene(); UI.showMenu(); return true; }
    if (S.pauseOpen) { if (S.confirm) { hideConfirm(); return true; } UI.closePause(); return true; }
    if (Game.mode === 'playing' && Game.state && !Game.state.victory) { UI.openPause(); return true; }
    return false;
  };
})();
