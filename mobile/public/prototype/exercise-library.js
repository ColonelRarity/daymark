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
  warmup: { name: 'Розминка суглобів і пульсу', group: 'Розминка', pose: 'walk', cue: 'Шия, плечі, лікті, таз, коліна — по 8 кругів у кожен бік. Потім хвилина маршу на місці й 10 легких присідань.', check: 'Без різких ривків. Тіло має зігрітися, а не втомитися.', swap: 'mobility' },
  airsquat: { name: 'Присідання з власною вагою', group: 'Ноги · сідниці', pose: 'squat', cue: 'Стопи на ширині плечей. Відведи таз назад і вниз до паралелі стегон з підлогою, руки вперед, і підведись через усю стопу.', check: 'Коліна йдуть у напрямку носків, п’яти не відриваються, спина рівна.', swap: 'squat' },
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
  { id: 'home-base-30', name: 'База: віджимання, присідання, прес', place: 'home', goal: 'strength', gear: 'none', level: 'all', minutes: 30, tone: 'violet', tag: 'Класична база', items: [['warmup', '5 хв'], ['airsquat', '4 × 15'], ['pushup', '4 × 8–12'], ['crunch', '3 × 15'], ['plank', '3 × 40 с'], ['superman', '2 × 12']] },
  { id: 'home-push-abs-20', name: 'Віджимання, прес і планка', place: 'home', goal: 'strength', gear: 'none', level: 'all', minutes: 20, tone: 'blue', tag: 'Верх і корпус', items: [['warmup', '3 хв'], ['pushup', '4 × 8–10'], ['dips', '3 × 10'], ['legraise', '3 × 10'], ['plank', '3 × 30 с']] },
  { id: 'home-legs-base-25', name: 'Присідання й випади', place: 'home', goal: 'strength', gear: 'none', level: 'all', minutes: 25, tone: 'lime', tag: 'Ноги', items: [['warmup', '5 хв'], ['airsquat', '4 × 15'], ['lunge', '3 × 10 / нога'], ['wallsit', '3 × 40 с'], ['calf', '3 × 15'], ['plank', '2 × 40 с']] },
  { id: 'home-circuit-20', name: 'Кругове тренування · 20 хв', place: 'home', goal: 'cardio', gear: 'none', level: 'all', minutes: 20, tone: 'peach', tag: 'Коло без пауз', items: [['warmup', '3 хв'], ['jack', '3 × 30 с'], ['airsquat', '3 × 15'], ['pushup', '3 × 8'], ['mountain', '3 × 20 с'], ['crunch', '3 × 15']] },
  { id: 'home-first-base-20', name: 'Перша база: розминка, присідання, віджимання', place: 'home', goal: 'start', gear: 'none', level: 'beginner', minutes: 20, tone: 'lime', tag: 'Для початку', items: [['warmup', '5 хв'], ['airsquat', '3 × 10'], ['kneepush', '3 × 8'], ['crunch', '2 × 12'], ['plank', '2 × 20 с']] },
  { id: 'gym-glutes-45', name: 'Зал · сідниці й ноги', place: 'gym', goal: 'muscle', gear: 'machine', level: 'all', minutes: 45, tone: 'lime', tag: 'Нижня частина', items: [['hipthrust', '3 × 10'], ['backsquat', '3 × 8'], ['hamcurl', '3 × 10'], ['hipabduct', '2 × 15'], ['calf', '2 × 15']] }
);

/* Short words for the plan card, where a session is described by what is in it. */
Object.entries({ pushup: 'віджимання', kneepush: 'віджимання з колін', dips: 'зворотні віджимання', plank: 'планка', crunch: 'прес', legraise: 'підйом ніг', superman: 'супермен', mountain: 'скелелаз', burpee: 'берпі', jack: 'стрибки «зірочка»', airsquat: 'присідання', lunge: 'випади', wallsit: 'стільчик біля стіни', pullup: 'підтягування', backsquat: 'присідання зі штангою', benchpress: 'жим лежачи', deadlift: 'станова тяга', ohp: 'жим стоячи' }).forEach(([id, short]) => { if (TRAINING_EXERCISES[id]) TRAINING_EXERCISES[id].short = short; });

/* ---------- harder movements for trained people ---------- */
Object.assign(TRAINING_EXERCISES, {
  bulgarian: { name: 'Болгарські випади', group: 'Ноги · сідниці', pose: 'lunge', cue: 'Задня стопа на стільці чи лаві позаду. Опустись на передній нозі, доки стегно не стане паралельним підлозі, і підведись.', check: 'Вага на передній нозі, коліно дивиться в напрямку носка. Корпус рівний.', swap: 'lunge' },
  declinepush: { name: 'Віджимання з ногами на опорі', group: 'Груди · плечі · руки', pose: 'push', cue: 'Носки на стійкій опорі, долоні на підлозі. Тіло одна лінія. Опусти груди до підлоги й виштовхнись.', check: 'Що вища опора, то важче. Не провалюй поперек.', swap: 'pushup' },
  jumpsquat: { name: 'Присідання зі стрибком', group: 'Ноги · пульс', pose: 'squat', cue: 'Присядь до паралелі, вистрибни вгору й м’яко приземлись одразу в наступне присідання.', check: 'Приземляйся на передню частину стопи, коліна м’які. Без болю в колінах.', swap: 'airsquat' },
  barrow: { name: 'Тяга штанги в нахилі', group: 'Спина · руки', pose: 'pull', cue: 'Нахились із рівною спиною, гриф у прямих руках. Потягни його до низу живота, зводячи лопатки, і повільно опусти.', check: 'Корпус нерухомий, спина рівна від таза до шиї.', swap: 'dbrow' },
  frontsquat: { name: 'Фронтальні присідання зі штангою', group: 'Ноги · корпус', pose: 'squat', cue: 'Гриф лежить на передній частині плечей, лікті високо. Присядь із рівним корпусом і підведись через усю стопу.', check: 'Лікті не опускаються. Якщо гриф скочується, зменш вагу.', swap: 'backsquat' },
  bardips: { name: 'Віджимання на брусах', group: 'Груди · трицепс · плечі', pose: 'push', cue: 'Упор на прямих руках на брусах. Опустись, доки плечі не зрівняються з ліктями, і вижми себе вгору.', check: 'Плечі не тягнуться до вух. Не опускайся глибше, ніж дозволяють плечі.', swap: 'dips' },
  hangraise: { name: 'Підйом ніг у висі', group: 'Прес · хват', pose: 'core', cue: 'Повисни на перекладині. Підніми прямі ноги до горизонталі й повільно опусти.', check: 'Без розгойдування. Легший варіант: підтягуй зігнуті коліна.', swap: 'legraise' },
  pistol: { name: 'Присідання на одній нозі', group: 'Ноги · рівновага', pose: 'squat', cue: 'Витягни одну ногу вперед. На другій повільно опустись якомога нижче й підведись, не торкаючись підлоги вільною ногою.', check: 'П’ята опорної ноги на підлозі. Спершу тримайся рукою за опору.', swap: 'bulgarian' },
  boxjump: { name: 'Стрибки на тумбу', group: 'Ноги · вибухова сила', pose: 'squat', cue: 'Стань перед стійкою тумбою. Присядь на чверть, вистрибни й м’яко приземлись на всю стопу. Вниз зійди кроком.', check: 'Тумба не ковзає. Вниз не зістрибуй: бережи ахіллові сухожилля.', swap: 'jumpsquat' },
  clappush: { name: 'Вибухові віджимання', group: 'Груди · вибухова сила', pose: 'push', cue: 'З нижньої точки відштовхнись так сильно, щоб долоні відірвались від підлоги. Приземлись на м’які лікті й одразу опускайся.', check: 'Тіло лишається прямим у польоті. Не приземляйся на прямі руки.', swap: 'pushup' },
  handstand: { name: 'Віджимання в стійці на руках біля стіни', group: 'Плечі · руки · корпус', pose: 'push', cue: 'Стань у стійку на руках п’ятами до стіни. Повільно опусти голову до килимка й вижми себе вгору.', check: 'Лише з упевненою стійкою. Під голову поклади складений килимок.', swap: 'ohp' }
});
Object.entries({ bulgarian: 'болгарські випади', declinepush: 'віджимання з опори', jumpsquat: 'присідання зі стрибком', barrow: 'тяга в нахилі', frontsquat: 'фронтальні присідання', bardips: 'бруси', hangraise: 'підйом ніг у висі', pistol: 'присідання на одній нозі', boxjump: 'стрибки на тумбу', clappush: 'вибухові віджимання', handstand: 'віджимання в стійці' }).forEach(([id, short]) => { TRAINING_EXERCISES[id].short = short; });

TRAINING_PLANS.push(
  { id: 'home-athlete-35', name: 'Сила з власною вагою', place: 'home', goal: 'strength', gear: 'none', level: 'all', minutes: 35, tone: 'violet', tag: 'Для тренованих', items: [['warmup', '5 хв'], ['pushup', '4 × 12–15'], ['bulgarian', '3 × 10 / нога'], ['declinepush', '3 × 10'], ['legraise', '3 × 15'], ['plank', '3 × 60 с']] },
  { id: 'home-hiit-25', name: 'Інтервали високої інтенсивності', place: 'home', goal: 'cardio', gear: 'none', level: 'all', minutes: 25, tone: 'peach', tag: 'Пульс на межі', items: [['warmup', '5 хв'], ['burpee', '5 × 12'], ['jumpsquat', '5 × 15'], ['mountain', '5 × 40 с'], ['highknees', '5 × 40 с']] },
  { id: 'home-power-30', name: 'Вибухова сила вдома', place: 'home', goal: 'strength', gear: 'none', level: 'all', minutes: 30, tone: 'lime', tag: 'Для досвідчених', items: [['warmup', '5 хв'], ['pistol', '4 × 5 / нога'], ['clappush', '4 × 6'], ['jumpsquat', '4 × 12'], ['declinepush', '3 × 12'], ['plank', '3 × 90 с']] },
  { id: 'home-elite-45', name: 'Атлет без інвентарю', place: 'home', goal: 'strength', gear: 'none', level: 'all', minutes: 45, tone: 'violet', tag: 'Найвищий рівень', items: [['warmup', '8 хв'], ['handstand', '5 × 5'], ['pistol', '5 × 8 / нога'], ['clappush', '5 × 10'], ['burpee', '5 × 15'], ['legraise', '4 × 20'], ['plank', '3 × 120 с']] },
  { id: 'home-athlete-legs-30', name: 'Ноги з власною вагою · важче', place: 'home', goal: 'strength', gear: 'none', level: 'all', minutes: 30, tone: 'lime', tag: 'Для тренованих', items: [['warmup', '5 хв'], ['bulgarian', '4 × 10 / нога'], ['jumpsquat', '4 × 12'], ['lunge', '3 × 12 / нога'], ['wallsit', '3 × 60 с'], ['calf', '3 × 20']] },
  { id: 'home-athlete-upper-30', name: 'Верх і корпус · важче', place: 'home', goal: 'strength', gear: 'none', level: 'all', minutes: 30, tone: 'blue', tag: 'Для тренованих', items: [['warmup', '5 хв'], ['declinepush', '4 × 10'], ['pushup', '3 × 15'], ['dips', '3 × 15'], ['legraise', '3 × 15'], ['sideplank', '3 × 40 с / бік']] },
  { id: 'home-power-legs-30', name: 'Сила однієї ноги', place: 'home', goal: 'strength', gear: 'none', level: 'all', minutes: 30, tone: 'peach', tag: 'Для досвідчених', items: [['warmup', '5 хв'], ['pistol', '4 × 6 / нога'], ['bulgarian', '4 × 12 / нога'], ['jumpsquat', '4 × 15'], ['wallsit', '3 × 90 с'], ['legraise', '3 × 20']] },
  { id: 'home-elite-upper-35', name: 'Стійка на руках і вибухові віджимання', place: 'home', goal: 'strength', gear: 'none', level: 'all', minutes: 35, tone: 'blue', tag: 'Найвищий рівень', items: [['warmup', '8 хв'], ['handstand', '5 × 6'], ['clappush', '5 × 10'], ['declinepush', '4 × 15'], ['legraise', '4 × 20'], ['plank', '3 × 120 с']] },
  { id: 'gym-strength-60', name: 'Зал · сила', place: 'gym', goal: 'strength', gear: 'machine', level: 'all', minutes: 60, tone: 'violet', tag: 'База плюс', items: [['frontsquat', '4 × 6'], ['benchpress', '4 × 6'], ['barrow', '4 × 8'], ['bardips', '3 × 8–10'], ['hangraise', '3 × 10']] },
  { id: 'gym-athlete-60', name: 'Зал · атлетична сила', place: 'gym', goal: 'strength', gear: 'machine', level: 'all', minutes: 60, tone: 'blue', tag: 'Для досвідчених', items: [['backsquat', '5 × 5'], ['deadlift', '4 × 4'], ['ohp', '4 × 6'], ['pullup', '4 × 8'], ['bardips', '4 × 10'], ['boxjump', '4 × 5']] },
  { id: 'gym-pro-60', name: 'Зал · професійний обсяг', place: 'gym', goal: 'muscle', gear: 'machine', level: 'all', minutes: 60, tone: 'peach', tag: 'Великий обсяг', items: [['backsquat', '6 × 4'], ['benchpress', '5 × 5'], ['barrow', '5 × 6'], ['pullup', '5 × 8–10'], ['boxjump', '5 × 5'], ['hangraise', '4 × 15'], ['clappush', '4 × 8']] },
  { id: 'gym-elite-60', name: 'Зал · найвищий рівень', place: 'gym', goal: 'strength', gear: 'machine', level: 'all', minutes: 60, tone: 'violet', tag: 'Найвищий рівень', items: [['frontsquat', '6 × 3'], ['deadlift', '6 × 2'], ['ohp', '5 × 5'], ['pullup', '6 × 10'], ['bardips', '5 × 12'], ['handstand', '5 × 6'], ['hangraise', '5 × 15']] },
  { id: 'out-tempo-run-40', name: 'Темповий біг', place: 'outdoor', goal: 'cardio', gear: 'none', level: 'all', minutes: 40, tone: 'lime', tag: 'Для тренованих', tier: 5, items: [['walk', '5 хв'], ['runwalk', '30 хв рівного бігу'], ['walk', '5 хв']] },
  { id: 'out-sprint-45', name: 'Бігові інтервали', place: 'outdoor', goal: 'cardio', gear: 'none', level: 'all', minutes: 45, tone: 'peach', tag: 'Для досвідчених', tier: 7, items: [['walk', '5 хв'], ['runwalk', '10 хв легкого бігу'], ['highknees', '10 × 60 с швидко, 90 с пішки'], ['walk', '5 хв']] }
);

/* ---------- nine levels of fitness ----------
   The person names their level once; every exercise has the lowest level it suits, and a programme
   is as hard as its hardest exercise. A plan never offers a programme above the person's level,
   and for a trained person it prefers the programmes closest to that level. */
const TRAINING_LEVELS = [
  [1, 'Новачок, без досвіду тренувань'],
  [2, 'Давня спортивна база, зараз без тренувань'],
  [3, 'Недавня перерва в тренуваннях'],
  [4, 'Активне життя, зарядка й розминки вдома'],
  [5, 'Регулярні тренування в залі'],
  [6, 'Часті тренування в залі з тренером'],
  [7, 'Досвідчений фітнес-тренер'],
  [8, 'Професійний спорт'],
  [9, 'Олімпійський рівень']
];
const EXERCISE_TIER = {};
Object.entries({
  1: 'sit squat bridge wallpush bird clamshell calf walk mobility breathing posture sidewalk dance glute treadmill bike ellip legpress lat chest cable warmup childpose forwardfold hipflexor stretchcalf step deadbug lateralband pullapart rowband',
  2: 'inclinepush kneepush airsquat plank crunch split reverse runwalk cycle stair rower hamcurl seatedrow extension hipabduct hipadduct pecdeck seatedpress cableface cabletriceps cablecurl bandpress bandcurl bandhinge bandshoulder goblet curl dbcurl dbrow press dbfloor dblateral dbtriceps hinge farmer wallsit superman kickback sideplank dbreverse dbstep',
  3: 'pushup lunge sidelunge legraise dips jack highknees backext smithsit hipthrust',
  4: 'mountain burpee',
  5: 'pullup backsquat benchpress deadlift ohp bulgarian declinepush jumpsquat barrow',
  6: 'bardips hangraise frontsquat',
  7: 'pistol boxjump',
  8: 'clappush',
  9: 'handstand'
}).forEach(([tier, ids]) => ids.split(' ').forEach(id => { EXERCISE_TIER[id] = Number(tier); if (TRAINING_EXERCISES[id]) TRAINING_EXERCISES[id].tier = Number(tier); }));
function programTier(program) {
  if (!program) return 1;
  if (!program.tier) program.tier = Math.max.apply(null, [1].concat((program.baseItems || program.items).map(item => EXERCISE_TIER[item[0]] || 2)));
  return program.tier;
}

/* The same programme asks more of a stronger person: a set is added for every two levels above
   the programme's own, and holds get longer. Rounds of walking and warm-ups stay as they are. */
function scaledDose(dose, gap) {
  const extra = Math.min(2, Math.floor(gap / 2));
  if (extra <= 0) return dose;
  const match = /^(\d+)\s*×\s*(.*)$/.exec(dose);
  if (!match || /хв|,|\+/.test(match[2])) return dose; // run and walk intervals keep their length
  let rest = match[2];
  if (gap >= 4) rest = rest.replace(/^(\d+)\s*с\b/, (all, seconds) => Math.round(Number(seconds) * 1.5 / 5) * 5 + ' с');
  return (Number(match[1]) + extra) + ' × ' + rest;
}
function trainingLevelNow() {
  try {
    const answers = typeof state !== 'undefined' && state && ((state.myPlan && state.myPlan.answers) || state.startChoices);
    if (!answers || typeof PlanEngine === 'undefined' || !PlanEngine.moveLevel) return 0;
    return PlanEngine.moveLevel(answers);
  } catch (error) { return 0; }
}
TRAINING_PLANS.forEach(program => {
  const base = program.items;
  const cache = {};
  Object.defineProperty(program, 'baseItems', { value: base, enumerable: false });
  Object.defineProperty(program, 'items', {
    enumerable: true,
    get() {
      const gap = Math.max(0, trainingLevelNow() - programTier(program));
      const key = Math.min(2, Math.floor(gap / 2)) + (gap >= 4 ? 'h' : '');
      if (!cache[key]) cache[key] = base.map(item => [item[0], scaledDose(item[1], gap)].concat(item.slice(2)));
      return cache[key];
    }
  });
  programTier(program);
});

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
