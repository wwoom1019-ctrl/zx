/* SECTOR ZERO — bootstrap and main loop */
(function () {
  const Game = FL.Game, R = FL.Render, UI = FL.UI, W = FL.World, Audio = FL.Audio;
  let last = 0;

  function boot() {
    Game.loadSettings();
    FL.I18N.set(Game.settings.lang);
    Audio.setEnabled(Game.settings.sound);
    Audio.attach();
    R.init(document.getElementById('stage'));
    W.init();
    UI.init();
    Game.menuScene();
    UI.showMenu();

    // auto-pause + save whenever the app leaves the foreground
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        const st = Game.state;
        if (Game.mode === 'playing' && st && !st.victory) {
          if (!Game.paused) UI.openPause();
          try { Game.save(); } catch (e) {}
        }
      } else {
        last = performance.now();
        try { if (Audio.ctx && Audio.ctx.state === 'suspended') Audio.ctx.resume(); } catch (e) {}
      }
    });
    window.addEventListener('pagehide', () => {
      const st = Game.state;
      if (Game.mode === 'playing' && st && st.playing && !st.victory) { try { Game.save(); } catch (e) {} }
    });

    last = performance.now();
    requestAnimationFrame(loop);
  }

  function loop(now) {
    requestAnimationFrame(loop);
    let dt = (now - last) / 1000; last = now;
    if (!(dt > 0)) dt = 1 / 60;
    if (dt > 0.1) dt = 0.1;
    const st = Game.state;
    if (Game.mode === 'playing') {
      Game.update(dt);
      // after victory the battle pauses, but let explosions / smoke finish behind the results card
      if (st && st.victory) FL.FX.update(st, dt * 0.7);
    } else if (Game.mode === 'menu' && st) {
      st.time += dt;
      FL.FX.update(st, dt);
    }
    R.draw(dt);
    UI.frame(dt);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
