/* The classic movements the first library lacked, the programmes built from them,
   and the switch from nine shared sketches to one moving figure per exercise. */
Object.assign(TRAINING_EXERCISES, {
  pushup: { name: 'Віджимання від підлоги', group: 'Груди · руки · корпус', pose: 'push', cue: 'Долоні трохи ширше плечей, тіло одна лінія. Опустись, доки груди не наблизяться до підлоги, і виштовхнись.', check: 'Не провалюй поперек і не задирай таз. Якщо лінія ламається, перейди на коліна.', swap: 'kneepush' },
  kneepush: { name: 'Віджимання з колін', group: 'Груди · руки', pose: 'push', cue: 'Коліна на килимку, тіло пряме від колін до голови. Опустись на згинанні ліктів і виштовхнись.', check: 'Лікті йдуть під кутом близько 45° до тулуба, не в сторони.', swap: 'inclinepush' },
  dips: { name: 'Зворотні віджимання від стільця', group: 'Трицепс · плечі', pose: 'push', cue: 'Долоні на краю стійкого стільця, ноги попереду. Згинай лікті назад і опускай таз, потім випрями руки.', check: 'Не опускайся нижче прямого кута в ліктях; при болю в плечі заміни вправу.', swap: 'dbtriceps' },
  plank: { name: 'Планка на передпліччях', group: 'Корпус', pose: 'core', cue: 'Лікті під плечима, тіло пряме від п’ят до маківки. Тримай позицію і рівно дихай.', check: 'Таз не провисає і не йде вгору. Зупинись, коли лінія ламається.', swap: 'bird' },
  crunch: { name: 'Скручування на прес', group: 'Прес', pose: 'core', cue: 'Лежачи на спині, стопи на підлозі. Підніми лопатки, скручуючи ребра до таза, і повільно опустись.', check: 'Не тягни голову руками; поперек лишається на килимку.', swap: 'deadbug' },
  legraise: { name: 'Підйом ніг лежачи', group: 'Прес · низ живота', pose: 'core', cue: 'Лежачи на спині, підніми прямі ноги до вертикалі й повільно опусти, не торкаючись підлоги.', check: 'Якщо поперек відривається, зігни коліна або скороти амплітуду.', swap: 'deadbug' },
  superman: { name: 'Супермен', group: 'Спина · сідниці', pose: 'core', cue: 'Лежачи на животі, одночасно підніми руки, груди й ноги на кілька сантиметрів і затримайся на секунду.', check: 'Погляд у підлогу, шия довга. Рух невеликий і без ривка.', swap: 'bird' },
  mountain: { name: 'Скелелаз', group: 'Корпус · пульс', pose: 'core', cue: 'З упору лежачи по черзі підтягуй коліна до грудей у рівному темпі.', check: 'Плечі над долонями, таз не підстрибує. Сповільнись, якщо збивається дихання.', swap: 'plank' },
  burpee: { name: 'Берпі без стрибка', group: 'Усе тіло · пульс', pose: 'squat', cue: 'Присядь, постав долоні на підлогу, відступи в упор лежачи, поверни ноги й підведись з руками вгору.', check: 'Роби кроками, не стрибками, поки не звикнеш. При запамороченні зупинись.', swap: 'squat' },
  jack: { name: 'Стрибки «зірочка»', group: 'Кардіо · координація', pose: 'walk', cue: 'Стрибком розведи ноги й підніми руки над головою, наступним стрибком повернись.', check: 'Приземляйся м’яко на передню частину стопи. Без стрибків: відставляй ногу кроком.', swap: 'sidewalk' },
  highknees: { name: 'Біг на місці з високими колінами', group: 'Кардіо · ноги', pose: 'walk', cue: 'Біжи на місці, піднімаючи коліна до рівня таза й працюючи руками.', check: 'Корпус рівний, не відхиляйся назад. Легший варіант: марш на місці.', swap: 'walk' },
  lunge: { name: 'Випад уперед', group: 'Ноги · сідниці', pose: 'lunge', cue: 'Зроби широкий крок уперед, опусти заднє коліно майже до підлоги й відштовхнись назад.', check: 'Переднє коліно над стопою, корпус рівний.', swap: 'reverse' },
  sidelunge: { name: 'Випад убік', group: 'Ноги · внутрішня поверхня стегна', pose: 'lunge', cue: 'Зроби широкий крок убік, відведи таз назад і зігни опорне коліно; друга нога пряма.', check: 'Стопи дивляться вперед, п’ята опорної ноги на підлозі.', swap: 'sidewalk' },
  wallsit: { name: 'Стільчик біля стіни', group: 'Ноги · витривалість', pose: 'squat', cue: 'Притиснись спиною до стіни й сповзи, доки стегна не стануть паралельні підлозі. Тримай.', check: 'Коліна над стопами, не далі носків. Не затримуй дихання.', swap: 'sit' },
  hipthrust: { name: 'Сідничний міст з опорою на лаву', group: 'Сідниці', pose: 'bridge', cue: 'Лопатки на краю лави, стопи на підлозі. Підніми таз до прямої лінії плечі–коліна й стисни сідниці.', check: 'Підборіддя до грудей, не прогинай поперек у верхній точці.', swap: 'bridge' },
  kickback: { name: 'Відведення ноги назад на четвереньках', group: 'Сідниці', pose: 'bridge', cue: 'З упору на долонях і колінах підніми зігнуту ногу п’ятою до стелі й повільно опусти.', check: 'Поперек нерухомий; рух іде лише з кульшового суглоба.', swap: 'bridge' },
  deadlift: { name: 'Станова тяга зі штангою', group: 'Спина · ноги · сідниці', pose: 'hinge', cue: 'Штанга над серединою стопи. Спина рівна, відштовхнись ногами від підлоги й випрямись, ведучи гриф уздовж ніг.', check: 'Не округлюй спину. Почни з порожнього грифа й попроси тренера перевірити техніку.', swap: 'hinge', machine: 'Постав блини на обидва боки однаково й закрий замки. Гриф має лежати на підлозі або на плінтах на рівні середини гомілки.' },
  backsquat: { name: 'Присідання зі штангою', group: 'Ноги · сідниці · корпус', pose: 'squat', cue: 'Гриф на верхній частині спини. Відведи таз назад і вниз, тримай груди розкритими, підведись через усю стопу.', check: 'Коліна йдуть у напрямку носків. Працюй у стійці з обмежувачами.', swap: 'goblet', machine: 'Виставити гачки трохи нижче плечей, а страхувальні упори на рівень нижньої точки присіду.' },
  benchpress: { name: 'Жим штанги лежачи', group: 'Груди · руки', pose: 'push', cue: 'Лопатки зведені, стопи на підлозі. Опусти гриф до нижньої частини грудей і вижми вгору.', check: 'Не відбивай гриф від грудей. З вагою, близькою до межі, проси страхувати.', swap: 'dbfloor', machine: 'Ляж так, щоб очі були під грифом. Закрий замки на обох боках.' },
  ohp: { name: 'Жим штанги стоячи', group: 'Плечі · руки', pose: 'push', cue: 'Гриф на рівні ключиць, сідниці й прес напружені. Вижми гриф над головою й поверни під контролем.', check: 'Не відхиляйся назад; якщо поперек прогинається, зменш вагу.', swap: 'press' },
  pullup: { name: 'Підтягування', group: 'Спина · руки', pose: 'pull', cue: 'Хват трохи ширше плечей. Потягни лікті вниз, доки підборіддя не пройде перекладину, і опустись повністю.', check: 'Без розгойдування. Поки важко, використовуй гумову петлю або тренажер із підтримкою.', swap: 'lat' },
  childpose: { name: 'Поза дитини', group: 'Розтяжка · спина', pose: 'core', cue: 'Сядь на п’яти, потягнись руками вперед і опусти лоб до килимка. Дихай повільно.', check: 'Якщо тисне в колінах, поклади валик між стегнами й гомілками.', swap: 'breathing' },
  forwardfold: { name: 'Нахил до ніг сидячи', group: 'Розтяжка · задня поверхня ніг', pose: 'hinge', cue: 'Сидячи з прямими ногами, тягнись грудьми до стегон на видиху.', check: 'Не тягни ривками; коліна можна трохи зігнути.', swap: 'mobility' },
  hipflexor: { name: 'Розтяжка стегна у випаді', group: 'Розтяжка · стегно', pose: 'lunge', cue: 'З низького випаду опусти заднє коліно на килимок і м’яко подай таз уперед.', check: 'Переднє коліно над п’ятою, корпус рівний.', swap: 'mobility' }
});

TRAINING_PLANS.push(
  { id: 'home-classic-25', name: 'Класика без інвентарю', place: 'home', goal: 'strength', gear: 'none', level: 'all', minutes: 25, tone: 'violet', tag: 'Усе тіло', items: [['squat', '3 × 12'], ['pushup', '3 × 6–10'], ['lunge', '2 × 8 / нога'], ['plank', '3 × 30 с'], ['superman', '2 × 10']] },
  { id: 'home-first-push-20', name: 'Перші віджимання й планка', place: 'home', goal: 'start', gear: 'none', level: 'beginner', minutes: 20, tone: 'lime', tag: 'Для початку', items: [['sit', '2 × 10'], ['kneepush', '2 × 6–8'], ['bridge', '2 × 12'], ['plank', '2 × 20 с']] },
  { id: 'home-intervals-15', name: 'Інтервали вдома · 15 хв', place: 'home', goal: 'cardio', gear: 'none', level: 'all', minutes: 15, tone: 'peach', tag: 'Пульс без бігу', items: [['jack', '4 × 30 с'], ['highknees', '4 × 20 с'], ['mountain', '4 × 20 с'], ['burpee', '3 × 6']] },
  { id: 'home-abs-15', name: 'Прес і корпус · 15 хв', place: 'home', goal: 'strength', gear: 'none', level: 'all', minutes: 15, tone: 'blue', tag: 'Корпус', items: [['crunch', '3 × 12'], ['legraise', '2 × 10'], ['plank', '3 × 30 с'], ['superman', '2 × 10']] },
  { id: 'home-glutes-25', name: 'Сідниці та стегна вдома', place: 'home', goal: 'muscle', gear: 'none', level: 'all', minutes: 25, tone: 'peach', tag: 'Нижня частина', items: [['bridge', '3 × 15'], ['kickback', '3 × 12 / нога'], ['sidelunge', '2 × 8 / бік'], ['wallsit', '2 × 30 с']] },
  { id: 'home-burn-30', name: 'Усе тіло · активний день', place: 'home', goal: 'cardio', gear: 'none', level: 'all', minutes: 30, tone: 'lime', tag: 'Більше руху', items: [['jack', '3 × 30 с'], ['squat', '3 × 15'], ['pushup', '3 × 8'], ['lunge', '3 × 8 / нога'], ['mountain', '3 × 20 с'], ['plank', '2 × 30 с']] },
  { id: 'home-stretch-12', name: 'Розтяжка після дня', place: 'home', goal: 'start', gear: 'none', level: 'beginner', minutes: 12, tone: 'blue', tag: 'Відновлення', items: [['mobility', '2 × 8'], ['childpose', '2 × 40 с'], ['hipflexor', '2 × 30 с / бік'], ['forwardfold', '2 × 30 с'], ['breathing', '2 хв']] },
  { id: 'home-morning-10', name: 'Ранкова розминка · 10 хв', place: 'home', goal: 'start', gear: 'none', level: 'beginner', minutes: 10, tone: 'lime', tag: 'Прокинутись', items: [['breathing', '1 хв'], ['mobility', '2 × 8'], ['sit', '2 × 10'], ['wallpush', '2 × 10'], ['sidewalk', '2 × 30 с']] },
  { id: 'home-db-full-35', name: 'Гантелі · усе тіло', place: 'home', goal: 'muscle', gear: 'dumbbell', level: 'all', minutes: 35, tone: 'violet', tag: 'Усе тіло', items: [['goblet', '3 × 10'], ['dbrow', '3 × 10 / рука'], ['press', '3 × 8–10'], ['hinge', '3 × 10'], ['lunge', '2 × 8 / нога'], ['plank', '2 × 30 с']] },
  { id: 'gym-barbell-base-50', name: 'Зал · база зі штангою', place: 'gym', goal: 'strength', gear: 'machine', level: 'all', minutes: 50, tone: 'violet', tag: 'Штанга', items: [['backsquat', '3 × 6–8'], ['benchpress', '3 × 6–8'], ['deadlift', '3 × 5'], ['ohp', '2 × 8'], ['plank', '2 × 30 с']] },
  { id: 'gym-pull-45', name: 'Зал · тяговий день', place: 'gym', goal: 'muscle', gear: 'machine', level: 'all', minutes: 45, tone: 'blue', tag: 'Спина й біцепс', items: [['pullup', '3 × 4–8'], ['seatedrow', '3 × 10'], ['lat', '3 × 10'], ['cableface', '2 × 12'], ['cablecurl', '2 × 12']] },
  { id: 'gym-push-45', name: 'Зал · жимовий день', place: 'gym', goal: 'muscle', gear: 'machine', level: 'all', minutes: 45, tone: 'peach', tag: 'Груди, плечі, трицепс', items: [['benchpress', '3 × 8'], ['seatedpress', '3 × 10'], ['pecdeck', '2 × 12'], ['cabletriceps', '3 × 12'], ['pushup', '2 × 8']] },
  { id: 'gym-glutes-45', name: 'Зал · сідниці й ноги', place: 'gym', goal: 'muscle', gear: 'machine', level: 'all', minutes: 45, tone: 'lime', tag: 'Нижня частина', items: [['hipthrust', '3 × 10'], ['backsquat', '3 × 8'], ['hamcurl', '3 × 10'], ['hipabduct', '2 × 15'], ['calf', '2 × 15']] }
);

/* Every exercise shows its own movement. An exercise without its own figure falls back to the
   closest shared one, so nothing is ever drawn as an empty box. */
(function () {
  if (!window.ExerciseMotion) return;
  const FALLBACK = { squat: 'squat', hinge: 'hinge', push: 'pushup', pull: 'rowband', lunge: 'lunge', bridge: 'bridge', core: 'plank', step: 'step', walk: 'walk' };
  for (const [id, exercise] of Object.entries(TRAINING_EXERCISES)) {
    exercise.family = exercise.family || exercise.pose;
    exercise.pose = ExerciseMotion.has(id) ? id : (FALLBACK[exercise.pose] || 'walk');
  }
  trainingFigure = function (key) {
    const exercise = TRAINING_EXERCISES[key];
    return ExerciseMotion.html(ExerciseMotion.has(key) ? key : (FALLBACK[key] || 'walk'), { name: exercise ? exercise.name : '' });
  };
})();
