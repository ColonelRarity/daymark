/* Visual layer from the design studio. Same diary, plan, energy and Mark. */
(() => {
  'use strict';
  const root = document.documentElement;
  const getTheme = () => { try { return localStorage.getItem('daymark-studio-style') === 'ink' ? 'ink' : 'fresh'; } catch { return 'fresh'; } };
  const setTheme = value => {
    root.dataset.studio = value === 'ink' ? 'ink' : 'fresh';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = root.dataset.studio === 'ink' ? '#0e1422' : '#f7f6f2';
    try { localStorage.setItem('daymark-studio-style', root.dataset.studio); } catch {}
  };
  setTheme(getTheme());
  const art = (name, cls = '') => '<img class="' + cls + '" src="assets/studio/' + name + '.webp" alt="" draggable="false">';
  const markArt = (cls = '') => art('mark', cls);
  const svg = name => {
    const paths = {
      camera:'<path d="M4 7h4l2-2h4l2 2h4a2 2 0 0 1 2 2v10H2V9a2 2 0 0 1 2-2Z"/><circle cx="12" cy="13" r="3.5"/>',
      mic:'<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 11a7 7 0 0 0 14 0m-7 7v4m-3 0h6"/>',
      plus:'<path d="M12 4v16M4 12h16"/>',
      arrow:'<path d="M5 19 19 5M8 5h11v11"/>',
      edit:'<path d="M12 20h9M16 4l4 4L8 20H4v-4z"/>',
      check:'<path d="m5 12 4 4L19 6"/>',
      sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
      bell:'<path d="M18 8a6 6 0 0 0-12 0c0 8-3 8-3 9h18c0-1-3-1-3-9m-8 12a2 2 0 0 0 4 0"/>',
      clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
      dumbbell:'<path d="M3 9v6m3-9v12m12-12v12m3-9v6M6 12h12"/>',
      grid:'<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>'
    };
    return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (paths[name] || '') + '</svg>';
  };
  const action = (id, label, css = '', ico = '') => '<button type="button" class="' + css + '" data-action="' + id + '">' + (ico ? svg(ico) : '') + '<span>' + label + '</span></button>';
  const go = (id, label, css = '', ico = '') => '<button type="button" class="' + css + '" data-view="' + id + '">' + (ico ? svg(ico) : '') + '<span>' + label + '</span></button>';
  const note = label => '<span class="studio-eyebrow">' + label + '</span>';
  const theme = () => root.dataset.studio;
  const heroArt = () => theme() === 'ink' ? 'iron' : 'ribbon';
  const trainArt = () => theme() === 'ink' ? 'training-ink' : 'training-fresh';
  const artCard = (cls, tag, title, sub, img, attr) => '<button type="button" class="studio-story ' + cls + '" ' + attr + '>' + art(img) + '<span class="studio-story-copy">' + note(tag) + '<strong>' + title + '</strong><small>' + sub + '</small></span><i>' + svg('arrow') + '</i></button>';
  const studioMark = (title, copy, extra = '') => '<section class="studio-mark">' + markArt() + '<div>' + note('ПОМІЧНИК DAYMARK') + '<h2>' + title + '</h2><p>' + copy + '</p>' + extra + '</div></section>';
  const daysBetween = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / 86400000);

  dateControl = () => '<div class="date-control studio-date"><button data-action="date-prev" aria-label="Попередній день">‹</button><button class="studio-date-current" data-action="studio-calendar-jump" aria-label="Відкрити календар"><b>' + fdate(selectedDate) + '</b><small>Календар ↓</small></button><button data-action="date-next" aria-label="Наступний день" ' + (selectedDate >= today() ? 'disabled' : '') + '>›</button></div>';
  actions['studio-calendar-jump'] = () => { if (currentView !== 'today') navigate('today'); requestAnimationFrame(() => document.querySelector('.studio-calendar')?.scrollIntoView({ behavior: 'smooth', block: 'start' })); };

  const mealIllustration = type => ({
    breakfast:'<svg viewBox="0 0 88 70" aria-hidden="true"><circle cx="44" cy="29" r="17" fill="#ffb237"/><path d="M19 47c9-18 40-18 50 0" fill="#fff8db" stroke="#6831ca" stroke-width="3"/><path d="M12 53h64" stroke="#6831ca" stroke-width="4" stroke-linecap="round"/><path d="M44 2v7M15 26l7 4M73 26l-7 4" stroke="#fff8db" stroke-width="4" stroke-linecap="round"/></svg>',
    lunch:'<svg viewBox="0 0 88 70" aria-hidden="true"><ellipse cx="44" cy="39" rx="31" ry="19" fill="#fff9df"/><path d="M14 39c0 19 13 25 30 25s30-6 30-25" fill="#6334c9"/><path d="M22 35c3-12 11-15 18-11 6-13 15-9 19 0 9-2 15 5 12 13" fill="#71bd5b"/><circle cx="38" cy="35" r="7" fill="#ff8268"/><circle cx="55" cy="33" r="6" fill="#fce987"/><path d="M15 40c11 7 46 8 59 0" fill="none" stroke="#fdf1ff" stroke-width="3"/></svg>',
    dinner:'<svg viewBox="0 0 88 70" aria-hidden="true"><circle cx="45" cy="36" r="26" fill="#f9ebff"/><circle cx="45" cy="36" r="18" fill="#fff9e7" stroke="#8550d5" stroke-width="3"/><path d="M29 12a13 13 0 1 0 21 14 16 16 0 1 1-21-14" fill="#6b3ed7"/><path d="M63 6v19m-5-16v10m10-10v10m-10 0h10" stroke="#fff2a5" stroke-width="3" stroke-linecap="round"/><circle cx="68" cy="35" r="2" fill="#ffc966"/></svg>'
  })[type];
  const quickMeal = (type, label) => {
    const meals = (state.logs[selectedDate]?.meals || []).filter(meal => meal.type === type);
    const count = meals.length;
    const word = typeof vpPlural === 'function' ? vpPlural(count, 'запис', 'записи', 'записів') : 'записів';
    return '<button type="button" data-action="studio-meal" data-type="' + type + '" class="studio-meal-link studio-meal-' + type + '" aria-label="' + label + ': ' + (count ? 'переглянути та додати їжу' : 'додати їжу') + '"><span class="studio-meal-art">' + mealIllustration(type) + '</span><span class="studio-meal-copy"><b>' + label + '</b><small>' + (count ? num(meals.reduce((sum, meal) => sum + (meal.kcal || 0), 0)) + ' ккал · ' + count + ' ' + word : 'Додати їжу ↗') + '</small></span></button>';
  };
  actions['studio-meal'] = button => diaryOpen(button.dataset.type, selectedDate);
  const homeCalendar = goalItem => {
    const ym = selectedDate.slice(0, 7);
    const done = completed(goalItem);
    const days = total(goalItem);
    return '<section class="studio-calendar"><div class="studio-calendar-head"><div>' + note('МІЙ КАЛЕНДАР / ' + monthTitle(ym).toUpperCase()) + '<h2>Видно кожен твій крок.</h2></div>' + go('journey', 'Увесь шлях', 'studio-text', 'arrow') + '</div><div class="studio-calendar-stats"><div><b>' + done + '</b><span>закреслено з ' + days + '</span></div><div><b>' + Math.max(0, diff(today(), goalItem.end)) + '</b><span>днів до твоєї дати</span></div></div>' + victoryCalendar(goalItem, ym) + '<div class="studio-calendar-foot"><span>Торкнися дати, щоб її закреслити</span>' + action('studio-check', goalItem.checks[selectedDate] ? 'Змінити позначку' : 'Закреслити день', 'studio-primary', 'check') + '</div></section>';
  };

  homeApp = function () {
    const goalItem = goal();
    const day = Math.max(1, Math.min(total(goalItem), daysBetween(goalItem.start, selectedDate) + 1 || 1));
    const eaten = totals(selectedDate);
    const target = dayEnergy(selectedDate).target;
    const ratio = target ? Math.min(100, Math.round(eaten.kcal / target * 100)) : 0;
    const macros = [['Білки', 'p', '#a076ff'], ['Жири', 'f', '#ff9a70'], ['Вуглеводи', 'c', '#afd64a']];
    const goalBlock = '<section class="studio-hero studio-hero-v2">' + art(heroArt()) + '<div class="studio-hero-copy">' + note('DAYMARK / ТВОЯ ЦІЛЬ') + '<div class="studio-day"><span>День</span> <strong>' + day + '</strong><small> / ' + total(goalItem) + '</small></div><p>' + esc(goalItem.title) + '</p>' + go('journey', 'Побачити прогрес', 'studio-pill', 'arrow') + '</div></section>';
    const energy = '<section class="studio-energy-v2"><div class="studio-energy-top"><div>' + note('ЇЖА / ' + (selectedDate === today() ? 'СЬОГОДНІ' : 'ОБРАНИЙ ДЕНЬ')) + '<h2>Що вже з’їдено?</h2></div>' + go('food', 'Щоденник', 'studio-text', 'arrow') + '</div><div class="studio-energy-main"><div><strong>' + num(eaten.kcal) + '</strong><span>ккал внесено</span><small>' + (target ? 'орієнтир на день ' + num(target) + ' ккал' : 'Орієнтир ще не задано') + '</small></div><div class="studio-energy-ring" style="--percent:' + ratio + '%"><b>' + ratio + '%</b><small>від орієнтира</small></div></div><div class="studio-meter"><i style="--meter:' + ratio + '%"></i></div><div class="studio-macro-cards">' + macros.map(([label, key, color]) => '<div style="--macro:' + color + '"><span>' + label + '</span><b>' + num(eaten[key], 1) + '<small> г</small></b></div>').join('') + '</div><div class="studio-energy-actions">' + action('photo', 'Сфоткати їжу', 'studio-primary', 'camera') + action('studio-voice', 'Сказати Марку', 'studio-secondary', 'mic') + action('food-add', 'Знайти продукт', 'studio-secondary', 'plus') + '<button type="button" class="studio-secondary studio-scan" data-action="scan">' + (typeof icon === 'function' ? icon('barcode') : '') + '<span>Штрихкод</span></button>' + '</div><div class="studio-meal-line">' + quickMeal('breakfast', 'Сніданок') + quickMeal('lunch', 'Обід') + quickMeal('dinner', 'Вечеря') + '</div></section>';
    const movement = movementTotals(selectedDate);
    const dayLog = state.logs[selectedDate];
    const slept = sleepDuration(dayLog?.sleep);
    const shortcut = '<button type="button" class="studio-training-shortcut" data-action="training-home"><span class="training-shortcut-symbol" aria-hidden="true">' + svg('dumbbell') + '</span><span><small>ТРЕНУВАННЯ / НА СЬОГОДНІ</small><strong>Знайти своє заняття</strong><em>Дім, зал або прогулянка · вправи й плеєр</em></span></button>';
    const pulse = '<section class="studio-pulse"><div class="studio-pulse-head"><div>' + note('РУХ + ВІДНОВЛЕННЯ / ' + (selectedDate === today() ? 'СЬОГОДНІ' : 'ОБРАНИЙ ДЕНЬ')) + '<h2>Твій день у цифрах</h2></div>' + go('move', 'Деталі руху', 'studio-text', 'arrow') + '</div><div class="studio-pulse-grid">' +
      '<button class="studio-pulse-stat steps" data-action="steps"><span class="pulse-symbol">↗</span><small>Кроки</small><b>' + (dayLog?.steps ? num(dayLog.steps) : '—') + '</b><em>' + (dayLog?.steps ? 'внесено за день' : 'Додати кроки') + '</em></button>' +
      '<button class="studio-pulse-stat burnt" data-action="watch-day"><span class="pulse-symbol">✦</span><small>Активні ккал</small><b>' + (movement.activeKcal === null ? '—' : '≈ ' + num(movement.activeKcal)) + '</b><em>' + (movement.activeKcal === null ? 'Ще немає оцінки' : movement.hasDayWatch ? 'з годинника, вручну' : 'за записаним рухом') + '</em></button>' +
      '<button class="studio-pulse-stat workout" data-view="move"><span class="pulse-symbol">' + svg('dumbbell') + '</span><small>Тренування</small><b>' + (movement.sessions ? num(movement.minutes) + ' хв' : '—') + '</b><em>' + (movement.sessions ? movement.sessions + ' ' + (typeof vpPlural === 'function' ? vpPlural(movement.sessions, 'активність', 'активності', 'активностей') : 'активностей') : 'Додати активність') + '</em></button>' +
      '<button class="studio-pulse-stat sleep" data-action="sleep-log"><span class="pulse-symbol">☾</span><small>Сон</small><b>' + (slept ? hoursText(slept) : '—') + '</b><em>' + (slept ? 'запис цієї ночі' : 'Додати сон') + '</em></button></div><p>Показуємо лише внесені дані. Кроки не перетворюємо на калорії й не додаємо витрати тренувань поверх денного показника годинника.</p></section>';
    const markDoor = '<button type="button" class="studio-mark-door" data-action="mark">' + markArt() + '<span>' + note('МАРК / ПОМІЧНИК') + '<b>Запитай про свій день</b><small>Їжа, план чи тренування — скажи або напиши</small></span><i>' + svg('arrow') + '</i></button>';
    const currentProgram = typeof myPlanActive === 'function' ? myPlanActive() : null;
    const programDates = currentProgram?.food?.days || [];
    const programStatus = programDates.length ? fdate(programDates[0].date, true) + ' — ' + fdate(programDates[programDates.length - 1].date, true) : 'ПЕРСОНАЛЬНИЙ ПЛАН / 7 ДНІВ';
    const weekly = '<section class="studio-program"><div class="studio-program-head"><span class="studio-program-kicker">' + esc(programStatus) + '</span><span class="studio-program-badge">' + (currentProgram ? 'Моя програма' : 'Почнемо?') + '</span></div><h2>Твоя програма.<br><span>Твій темп.</span></h2><p>' + (currentProgram ? 'Твоє меню та розклад тренувань на тиждень.' : 'Склади програму харчування й тренувань під свою ціль.') + '</p><div class="studio-program-grid"><button type="button" class="studio-program-food" data-action="studio-week-food"><span class="studio-program-picture">' + art('food-bowl') + '<i>01 / ЇЖА</i></span><span class="studio-program-label"><b>Харчування</b><small>Меню, порції та рецепти</small></span><span class="studio-program-arrow">↗</span></button><button type="button" class="studio-program-move" data-action="studio-week-move"><span class="studio-program-picture">' + art(trainArt()) + '<i>02 / РУХ</i></span><span class="studio-program-label"><b>Тренування</b><small>Розклад, вправи й відпочинок</small></span><span class="studio-program-arrow">↗</span></button></div>' + action('my-plan', currentProgram ? 'Відкрити всю програму' : 'Скласти мою програму', 'studio-program-open', 'arrow') + '<small class="studio-program-foot">' + (currentProgram ? 'Меню та заняття можна переглянути окремо.' : 'Коротка анкета → твоя програма на тиждень') + '</small></section>';
    return '<div class="studio-home studio-home-v2"><div class="studio-page-heading"><div>' + note('ТВОЯ СТОРІНКА') + '<h1>Мій день</h1></div>' + dateControl() + '</div>' + goalBlock + energy + weekly + shortcut + pulse + homeCalendar(goalItem) + markDoor +
      '<div class="studio-section-title studio-rhythm-title"><div>' + note('ТЕ, ЩО РОБИТЬ ДЕНЬ ТВОЇМ') + '<h2>Твій ритм <span>✳</span></h2></div>' + action('my-plan', 'План на тиждень', 'studio-text', 'arrow') + '</div><div class="studio-stories">' +
      artCard('studio-train', 'ТРЕНУВАННЯ', 'Обрати рух', 'Дім, зал і кардіо', theme() === 'ink' ? 'workout-gym' : 'workout-band', 'data-view="move"') +
      artCard('studio-recipes', 'РЕЦЕПТИ', 'Знайти страву', 'Ідеї на сьогодні', 'food-syrnyky', 'data-view="recipes"') + '</div><div class="studio-utilities studio-utilities-v2">' +
      go('supports', 'Мої дії', 'studio-secondary', 'check') + go('sleep', 'Сон', 'studio-secondary', 'clock') + action('wellbeing', 'Медитації', 'studio-secondary', 'sun') + go('coach', 'Підсумок дня', 'studio-secondary', 'bell') + '</div>' +
      (state.demo ? '<button type="button" class="studio-start-cta" data-action="onboard"><span>Це приклад дня. Налаштуй свою ціль і отримай план.</span><b>Почати ↗</b></button>' : '') + '</div>';
  };

  foodView = () => '<div class="studio-diary-page"><div class="studio-page-heading"><div>' + note('DAYMARK / ХАРЧУВАННЯ') + '<h1>Моя їжа</h1></div>' + dateControl() + '</div><div class="studio-diary-tools">' + action('photo', 'Фото тарілки', 'studio-primary', 'camera') + action('studio-voice', 'Сказати Марку', 'studio-secondary', 'mic') + action('food-add', 'Знайти продукт', 'studio-secondary', 'plus') + '<button type="button" class="studio-secondary studio-scan" data-action="scan">' + (typeof icon === 'function' ? icon('barcode') : '') + '<span>Штрихкод</span></button>' + '</div>' + diaryDaySummary() + '<h2 class="studio-diary-caption">Додавай у свій прийом їжі</h2><div class="diary-meals">' + DIARY_MEALS.map(([type, name, iconText]) => diaryMealSection(type, name, iconText)).join('') + '</div>' + diaryWaterPanel() + '<div class="studio-diary-end">' + go('recipes', 'Ідеї страв', 'studio-secondary', 'arrow') + action('mark', 'Порада Марка', 'studio-secondary', 'arrow') + '</div></div>';

  const themes = () => '<section class="studio-style"><div>' + note('НАЛАШТУВАННЯ') + '<h2>Оформлення</h2><p>Міняється вигляд. Записи, цілі й план залишаються.</p></div><div class="studio-theme-grid">' +
    [['fresh', 'Жіночий', 'Fresh', 'ribbon'], ['ink', 'Чоловічий', 'Ink', 'iron']].map(([key, label, en, asset]) => '<button type="button" class="studio-theme-option" data-action="studio-theme" data-id="' + key + '" aria-pressed="' + (theme() === key) + '">' + art(asset) + '<span><small>' + en + '</small><b>' + label + '</b></span><i>' + svg('check') + '</i></button>').join('') + '</div></section>';
  const baseProfile = profileView;
  profileView = () => themes() + baseProfile();
  const baseMove = sportView;
  sportView = () => trainingTab === 'plans'
    ? '<div class="training-page">' + trainingTabs() + trainingStudio() + '</div>'
    : '<div class="studio-training-head">' + art(trainArt()) + '<div>' + note('DAYMARK TRAINING') + '<h1>Тренування</h1><p>Зал, дім, кардіо або просто прогулянка.</p><div class="studio-inline">' + action('training-setup', 'Підібрати програму', 'studio-primary') + action('studio-log-move', 'Записати рух', 'studio-secondary', 'plus') + '</div></div></div>' + baseMove();

  const trainingPhotoById = {
    'home-start':'workout-home', 'home-all':'../home-lunge-v2',
    'home-legs':'../training-legs-v2', 'home-upper':'workout-band-portrait-v2',
    'home-dumbbell':'workout-dumbbell-portrait-v2', 'home-bands':'../home-band-v2',
    'gym-first':'workout-gym', 'gym-full':'../gym-cable-v2',
    'gym-legs':'../training-gear-v2', 'gym-back':'workout-cable-portrait-v2',
    'walk-easy':'workout-walk', 'run-steps':'workout-run-portrait-v2',
    'treadmill':'training-ink', 'reset':'training-fresh'
  };
  const trainingPhoto = id => 'assets/studio/' + (trainingPhotoById[id] || 'workout-home') + '.webp';
  const previousTrainingStudio = trainingStudio;
  trainingStudio = function () {
    let html = previousTrainingStudio();
    html = html.replace('Тренування<br><em>під твою</em><br>ціль.', 'Твій рух.<br><em>Твій ритм.</em>')
      .replace('Вдома, у залі чи надворі. Обери план і проходь вправи крок за кроком.', 'Твоя програма на тиждень, заняття на сьогодні й підказки до кожної вправи — в одному місці.')
      .replace('<div class="training-cover-count">', '<button type="button" class="training-cover-cta" data-action="training-scroll-list">Обрати заняття</button><div class="training-cover-count">')
      .replace('<section class="training-browse">', '<section class="training-browse"><div class="training-pick-intro"><span>ХОЧЕШ ПОЧАТИ ЗАРАЗ?</span><strong>Обери заняття на сьогодні</strong><small>Подивись вправи й час до старту. Плеєр проведе крок за кроком.</small></div>');
    html = html.replace(/<section class="training-guide-links">[\s\S]*?<\/section>/, '');
    html = html.replaceAll('<b>↗</b>', '').replaceAll('Відкрити ↗', 'Відкрити');
    html = html.replace(/<button class="training-card\b[\s\S]*?<\/button>/g, card => {
      const id = card.match(/data-id="([^"]+)"/)?.[1];
      return id && trainingPhotoById[id] ? card.replace(/<img src="[^"]+" alt="" loading="lazy">/, '<img src="' + trainingPhoto(id) + '" alt="" loading="lazy">') : card;
    });
    return html;
  };
  const previousTrainingOpen = trainingOpen;
  trainingOpen = function (id) {
    previousTrainingOpen(id);
    const photo = document.querySelector('#modalBody .training-detail-photo');
    if (photo && trainingPhotoById[id]) photo.src = trainingPhoto(id);
  };
  actions['training-home'] = () => { trainingTab = 'plans'; navigate('move'); };
  actions['training-scroll-list'] = () => document.querySelector('.training-browse')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const previousSpaces = actions.spaces;
  if (typeof previousSpaces === 'function') {
    actions.spaces = () => {
      previousSpaces();
      const card = document.querySelector('#modalBody .switch-card[data-view="move"]');
      if (!card) return;
      card.removeAttribute('data-view');
      card.dataset.action = 'training-home';
      const cap = card.querySelector('.tiny-cap');
      const title = card.querySelector('h2');
      const value = card.querySelector('b');
      const copy = card.querySelector('p');
      if (cap) cap.textContent = 'ПРОСТІР / Тренування';
      if (title) title.textContent = 'Тренування.';
      if (value) { value.textContent = TRAINING_PLANS.length + ' планів'; value.style.fontSize = '38px'; }
      if (copy) copy.textContent = 'Тижнева програма, вправи й плеєр.';
    };
  }
  const baseCoach = coachView;
  coachView = () => studioMark('Запитай Марка про свій день', 'Підсумок спирається на записи, які є у щоденнику.', action('mark', 'Відкрити Марка', 'studio-primary', 'arrow')) + baseCoach();

  const baseAppNav = appNav;
  appNav = () => baseAppNav().replace('class="nav-item camera-nav" data-action="photo"', 'class="nav-item camera-nav" data-action="studio-add"').replace('<b>Сфоткай</b>', '<b>Додати</b>');
  const baseRender = render;
  render = function () {
    root.dataset.studioView = currentView;
    baseRender();
    const badge = $('coachCount')?.textContent;
    $('coachNotice')?.setAttribute('aria-label', badge ? 'Марк: підказок ' + badge : 'Відкрити Марка');
  };
  const baseOpenModal = openModal;
  openModal = function (eyebrow, html) {
    const sheet = $('modal');
    sheet.querySelector('.studio-training-footer')?.remove();
    const kind = /recipe-detail-image/.test(html) ? 'recipe' : /(?:flow|show)-shell/.test(html) ? 'training' : /snap-sheet/.test(html) ? 'mark' : 'standard';
    sheet.dataset.studioSheet = kind;
    baseOpenModal(eyebrow, html);
    if (kind === 'training') {
      const body = $('modalBody');
      const next = body.querySelector('.show-stage [data-action="training-flow-next"], .flow-stage [data-action="training-flow-next"]');
      const pause = body.querySelector('[data-action="training-flow-pause"]');
      if (next) {
        const footer = document.createElement('div');
        footer.className = 'studio-training-footer';
        footer.append(next);
        if (pause) {
          pause.textContent = 'Пауза';
          pause.setAttribute('aria-label', 'Пауза й збереження тренування');
          footer.append(pause);
        }
        sheet.append(footer);
      }
    }
    if (kind !== 'recipe' && !sheet.classList.contains('diary-sheet')) $('modalBody').scrollTop = 0;
  };

  function studioAdd() {
    openModal('НОВИЙ ЗАПИС', '<h2 class="modal-title">Що додати?</h2><div class="studio-action-list">' +
      [['photo', 'camera', 'Сфоткати їжу', 'Марк запропонує, що на фото'], ['studio-voice', 'mic', 'Записати голосом', 'Назви страву й порцію'], ['food-add', 'edit', 'Знайти продукт', 'Обери прийом їжі й додавай по черзі'], ['studio-log-move', 'clock', 'Записати рух', 'Кроки або завершене тренування']]
        .map(([id, ic, title, copy]) => '<button type="button" data-action="' + id + '">' + svg(ic) + '<span><b>' + title + '</b><small>' + copy + '</small></span>' + svg('arrow') + '</button>').join('') + '</div>');
  }
  actions['studio-add'] = studioAdd;
  actions.onboard = () => openStartFlow();
  actions['studio-check'] = () => markModal(false, selectedDate);
  actions['studio-settings'] = () => openModal('DAYMARK / ВИГЛЯД', themes());
  actions['studio-theme'] = button => {
    setTheme(button.dataset.id);
    if ($('modal').open) actions['studio-settings']();
    render();
  };
  actions['studio-log-move'] = () => openModal('РУХ / НОВИЙ ЗАПИС', '<h2 class="modal-title">Записати рух</h2><div class="studio-action-list">' +
    action('steps', 'Додати кроки', 'studio-secondary', 'plus') + action('studio-workout-log', 'Додати тренування', 'studio-secondary', 'clock') + action('integration', 'Підключення годинника', 'studio-secondary', 'arrow') + '</div>');
  actions['studio-workout-log'] = () => legacyWorkoutModal();
  actions['studio-voice'] = () => {
    snapOpen();
    const snap = document.querySelector('.snap-sheet');
    if (!snap) return;
    const title = snap.querySelector('.modal-title');
    const sub = snap.querySelector('.modal-sub');
    if (title) title.textContent = 'Скажи Марку, що ти їла чи їв';
    if (sub) sub.textContent = 'Наприклад: «На обід 150 г курки». У щоденник запис лягає лише після «Записати».';
    const form = snap.querySelector('#snapForm');
    const zone = snap.querySelector('#snapZone');
    if (form && zone) snap.insertBefore(form, zone);
    form?.elements?.text?.focus();
  };
  ['food', 'move'].forEach(kind => {
    actions['studio-week-' + kind] = () => {
      openMyPlan();
      const heading = Array.from(document.querySelectorAll('.plan-scroll .mp-block h3')).find(el => kind === 'food' ? el.textContent.startsWith('Їжа на') : el.textContent === 'Рух на тиждень');
      if (heading) heading.closest('.mp-block').scrollIntoView({ block: 'start' });
    };
  });

  document.querySelector('.top-actions').insertAdjacentHTML('afterbegin', '<button class="studio-theme-short" type="button" data-action="studio-settings" aria-label="Змінити оформлення">' + svg('sun') + '</button>');
  const coach = $('coachNotice');
  coach.dataset.action = 'mark';
  delete coach.dataset.view;
  coach.setAttribute('aria-label', 'Відкрити Марка');
  coach.firstChild.textContent = '';
  coach.insertAdjacentHTML('afterbegin', markArt());
  document.querySelector('.mobile-brand').insertAdjacentHTML('afterbegin', '<img src="assets/studio/brand.webp" alt="">');
  document.querySelector('.brand .brand-icon').innerHTML = '<img src="assets/studio/brand.webp" alt="">';
  document.querySelector('.top-actions [data-action="spaces"]').innerHTML = svg('grid');
  render();
})();
