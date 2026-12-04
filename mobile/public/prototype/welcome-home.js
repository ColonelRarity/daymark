/* Home card after the welcome (welcome-flow.js): an invitation to tell about food and movement.
   Loaded last, because studio-look.js replaces the home screen as a whole. */
(function () {
  const homeBeforeWelcome = homeApp;
  homeApp = function () {
    const html = homeBeforeWelcome();
    const welcome = state.startChoices && state.startChoices.meta && state.startChoices.meta.welcome;
    if (state.demo || !welcome || (welcome.hiddenUntil && welcome.hiddenUntil > today())) return html;
    const card = '<section class="wf-home"><span>ЗРОБИМО ПЛАН ТОЧНІШИМ</span><b>Розкажи, як ти їси і рухаєшся</b><small>Дві-три хвилини: улюблені страви, алергії, час на тренування.</small><div><button type="button" data-action="welcome-rest">Розповісти ↗</button><button type="button" class="ghost" data-action="welcome-rest-hide">Пізніше</button></div></section>';
    for (const anchor of ['<section class="studio-energy-v2">', '<section class="day-plan-card">']) {
      const at = html.indexOf(anchor);
      if (at >= 0) return html.slice(0, at) + card + html.slice(at);
    }
    return card + html;
  };
  try { render(); } catch (error) {}
})();
