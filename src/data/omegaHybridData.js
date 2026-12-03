export const CONTACT = {
  person: 'Роман Михайлов',
  role: 'CPO, Omega Vision',
  phoneDisplay: '+7 (903) 578-27-77',
  phoneHref: 'tel:+79035782777',
  email: 'R.mikhaylov@omegapartners.ru',
  emailHref: 'mailto:R.mikhaylov@omegapartners.ru',
  cities: 'Москва · Санкт-Петербург',
  studioTitle: 'Omega Vision — Phygital & 3D Studio',
};

export const PORTAL_PILLARS = [
  {
    id: 'installations',
    route: 'installations',
    prefix: 'O',
    name: 'Аренда',
    kicker: 'ТЕХНОЛОГИИ И ЖЕЛЕЗО',
    tags: ['TOUCH', '86″ 4K 60 Гц', 'Unreal Engine 6', 'Three.js', 'WebGL/WebGPU', 'LLM'],
    summary: 'Вертикальные экраны VisionBox 86″ 4K 60 Гц на RTX 5090, мультитач, CV-трекинг и мгновенная выдача по QR.',
    image: './media/event-dual-crowd-neon.jpg',
    reelLabel: 'REEL · VISIONBOX 86″ 4K',
    reelDuration: '0:45',
    hasVideoPlaceholder: true,
    accent: '#E300C6',
  },
  {
    id: 'studio',
    route: 'studio',
    prefix: 'O',
    name: 'Контент',
    kicker: '3D, MOTION И РАЗРАБОТКА',
    tags: ['Геймификации', 'AI-генерации', 'AI-аватары', '3D-конфигураторы', 'Демонстрация продукта'],
    summary: 'Геймификации, AI-генерации, полноростовые AI-аватары, 3D-конфигураторы и эффектная демонстрация продукта.',
    image: './media/visionbox-auto-configurator.jpg',
    reelLabel: 'REEL · 3D & MOTION',
    reelDuration: '1:10',
    hasVideoPlaceholder: true,
    accent: '#BF56FF',
  },
  {
    id: 'indoor',
    route: 'indoor',
    prefix: 'O',
    name: 'Indoor',
    kicker: 'ТОРГОВЫЕ СЕТИ И РИТЕЙЛ',
    tags: ['12 падел-клубов', '108 падел-кортов', 'Премиум-аудитория', '135 тыс. чел/мес', 'Пилотный запуск Магнит СПб'],
    summary: 'Собственная сеть VisionBox в 12 падел-клубах (108 кортов, 135 тыс. чел/мес) и пилотный запуск в гипермаркете «Магнит» в СПб.',
    image: './media/padel-lunda-wide.jpg',
    reelLabel: 'REEL · INDOOR СЕТЬ',
    reelDuration: '0:52',
    hasVideoPlaceholder: true,
    accent: '#2400FF',
  },
];

export const WORKS_COLLECTION = [
  {
    id: 'intercharm-steritimer',
    index: '01',
    client: 'Выставка InterCHARM. Стенд Steritimer',
    category: 'Выставки',
    metric: 'Pixar AI',
    metricLabel: 'генератив + игровая механика',
    format: 'Pixar AI + игровая механика',
    short: 'Генеративная механика в стиле Pixar и игровая механика, нативно позволяющая лучше познакомиться с продуктом.',
    challenge: 'Привлечь гостей выставки InterCHARM к стенду Steritimer и нативно познакомить аудиторию с продуктом без навязчивых презентаций.',
    solution: 'Запустили на VisionBox 86″ 4K генеративную механику в стиле Pixar и интерактивную игру, встроенную в сценарий знакомства с брендом Steritimer.',
    result: 'Плотный поток гостей у стенда, глубокое вовлечение в продукт через игру и брендированные Pixar-портреты в телефонах посетителей.',
    image: './media/event-intercharm-steritimer.jpg',
    video: './media/event-intercharm-steritimer.mp4',
    reelDuration: '1:24',
    hasVideoPlaceholder: false,
  },
  {
    id: 'rodnaya-rech',
    index: '02',
    client: 'ГК «Родная речь»',
    category: 'Форумы и ивенты',
    metric: '200+',
    metricLabel: 'взаимодействий за событие',
    format: 'AI-фотобудка + 3D-инсталляция',
    short: 'Полноростовая AI-фотобудка и объёмная 3D-визуализация стали главной точкой притяжения площадки.',
    challenge: 'Выделить бренд-зону на деловом событии группы и без навязчивых промоутеров собрать живой UGC.',
    solution: 'Установили VisionBox 86″ 4K с локальным AI-пайплайном на RTX 5090 и выдачей брендированных портретов по QR.',
    result: 'Более 200 уникальных взаимодействий за одно мероприятие, нулевой простой и десятки сторис гостей.',
    image: './media/event-pink-sculpture-hr.jpg',
    reelDuration: '0:38',
    hasVideoPlaceholder: true,
  },
  {
    id: 'subbotin-conf',
    index: '03',
    client: 'Субботин Конф',
    category: 'Форумы и ивенты',
    metric: '150 лидов',
    metricLabel: 'тёплых контактов за 3 часа',
    format: 'Колесо Фортуны + QR-лидген',
    short: 'Сбор 150 валидных контактов участников конференции за 3 часа непрерывного потока.',
    challenge: 'Привлечь участников в перерывах между докладами и мгновенно верифицировать базу лидов.',
    solution: 'Запустили 3D «Колесо Фортуны» на VisionBox 86″ с авторизацией через QR и контролем остатков призов.',
    result: '150 тёплых лидов за 3 часа (почти 1 контакт в минуту) с автоматической выгрузкой в CRM.',
    image: './media/event-wheel-of-fortune.jpg',
    reelDuration: '0:32',
    hasVideoPlaceholder: true,
  },
  {
    id: 'hr-forum',
    index: '04',
    client: 'HR-форум',
    category: 'Выставки',
    metric: 'Каждый 2-й',
    metricLabel: 'участник форума у стенда',
    format: '«Сухой бассейн» + Pixar AI',
    short: '50% всех гостей форума прошли бесконтактный интерактив с физикой 3D-шаров и получили подарок.',
    challenge: 'Пробить баннерную слепоту выставочного павильона и удержать гостя дольше 1 минуты.',
    solution: 'Жест 👍 запускает 2K Pixar AI портрет, пока гость руками перемешивает 3D-шары с Verlet-физикой и лопает призовой шар.',
    result: 'Вовлечение каждого второго участника форума и постоянная очередь перед экраном.',
    image: './media/event-qr-lead-scan.jpg',
    reelDuration: '0:44',
    hasVideoPlaceholder: true,
  },
  {
    id: 'kapitoliy',
    index: '05',
    client: 'ТЦ «Капитолий»',
    category: 'AI & Консультанты',
    metric: 'Сотни / день',
    metricLabel: 'живых диалогов с AI',
    format: '3D-нейроконсультант Лия в атриуме',
    short: 'Полноростовой 3D нейроконсультант Лия консультировала посетителей ТЦ и повышала продажи брендов и магазинов, представленных в ТЦ.',
    challenge: 'Оживить навигацию и промо в проходной зоне ТЦ без постоянного штата промоутеров.',
    solution: 'Развернули 3D AI-аватара Лию на базе Unreal Engine + LLM + массива из 8 микрофонов с выдачей акций по QR.',
    result: 'Сотни живых диалогов ежедневно и измеримый рост покупок в брендах и магазинах ТЦ.',
    image: './media/event-ai-ambassador.jpg',
    video: './media/event-kapitoliy-liya.mp4',
    reelDuration: '5:19',
    hasVideoPlaceholder: false,
  },
  {
    id: 'yandex-saves',
    index: '06',
    client: 'Яндекс Сейвы / Пэй',
    category: 'Игры и геймификация',
    metric: '60 сек',
    metricLabel: 'глубокого бренд-контакта',
    format: 'Гироскоп-лабиринт со смартфона',
    short: 'Смартфон гостя превращается в беспроводной 3D-контроллер: наклон телефона управляет лабиринтом на 86″.',
    challenge: 'Сделать цифровой финансовый продукт осязаемым на ивенте и довести гостей до действия в приложении.',
    solution: 'Связка WebSocket-гироскопа по одноразовому QR (без общего Wi-Fi) + 4 уровня за 60 сек + AI-фото.',
    result: 'Плотное вовлечение от 1 до 3 минут на гостя и высокая конверсия в активацию сервиса.',
    image: './media/event-yandex-pay-guests.jpg',
    reelDuration: '0:41',
    hasVideoPlaceholder: true,
  },
  {
    id: 'bmw-configurator',
    index: '07',
    client: 'BMW M4 Competition',
    category: '3D & Motion',
    metric: '1:1 4K',
    metricLabel: 'интерактивный автостенд',
    format: '3D-конфигуратор автомобиля',
    short: 'Фотореалистичный 3D-автомобиль парит внутри световой камеры с вращением и сменой комплектации.',
    challenge: 'Показать модельный ряд и опции в компактной бренд-зоне 1,5 × 0,8 м без физического автомобиля.',
    solution: 'Real-time Unreal Engine 5 / Three.js сцена 60 FPS с управлением по тач-стеклу 86″ и отправкой спеки в QR.',
    result: 'Прямой захват заявок на тест-драйв прямо с экрана без участия менеджера.',
    image: './media/visionbox-auto-configurator.jpg',
    reelDuration: '0:48',
    hasVideoPlaceholder: true,
  },
  {
    id: 'lime-olfactory',
    index: '08',
    client: 'LIMÉ «Сад Ароматов»',
    category: 'BTL и сенсорика',
    metric: '8 ароматов',
    metricLabel: 'тест + печать 10×15 см',
    format: 'Ольфакторный киоск с термопечатью',
    short: '5-шаговый ассоциативный тест подбирает аромат коллекции и за 3 секунды печатает карточку 300 DPI.',
    challenge: 'Соединить цифровой подбор парфюма с тактильным физическим артефактом для корнера.',
    solution: 'Автономный оффлайн-киоск с визуализацией пирамиды нот (TOP / MIDDLE / BASE) и принтером Xprinter XP-420B.',
    result: 'Гости уносили персональную карточку к полке с тестерами коллекции.',
    image: './media/projects/visionbox-interface-detail.jpg',
    reelDuration: '0:39',
    hasVideoPlaceholder: true,
  },
  {
    id: 'holo-teleport',
    index: '09',
    client: 'Голографический спикер 2,2 м',
    category: '3D & Motion',
    metric: '1:1 Live',
    metricLabel: 'телепортация на сцену',
    format: 'WebRTC голографический эфир',
    short: 'Выступление спикера из другого города в полный рост 2,2 м на сцене форума с живым диалогом.',
    challenge: 'Обеспечить физическое присутствие ключевого эксперта на конференции без перелёта.',
    solution: 'Студийный захват с низкой задержкой + объёмная подача внутри VisionBox и синхронизация со звуком зала.',
    result: 'Полный эффект присутствия и живые Q&A-сессии в реальном времени.',
    image: './media/event-holo-teleport.jpg',
    reelDuration: '0:47',
    hasVideoPlaceholder: true,
  },
  {
    id: 'vocal-fly',
    index: '10',
    client: 'Vocal Fly & Motion-аркады',
    category: 'Игры и геймификация',
    metric: '60 FPS',
    metricLabel: 'голос + трекинг тела',
    format: 'Вокальная и бесконтактная 3D-игра',
    short: 'Гость управляет полётом оригами-птицы высотой голоса или ловит голографические объекты руками.',
    challenge: 'Создать громкий фестивальный стоппер, который собирает зрителей вокруг стенда с 25 метров.',
    solution: 'Анализ питча с массива из 8 микрофонов и скелетный MediaPipe-трекинг без контроллеров и шлемов.',
    result: 'Максимальная вовлечённость гостей любого возраста и азарт таблицы лидеров.',
    image: './media/event-motion-game-kid.jpg',
    reelDuration: '0:34',
    hasVideoPlaceholder: true,
  },
  {
    id: 'padel-network',
    index: '11',
    client: 'Падел-сеть Москвы (10 клубов)',
    category: 'Indoor-сеть',
    metric: '165 тыс.',
    metricLabel: 'контактов в месяц',
    format: '5 сетей · 89 кортов · 3D-эфир',
    short: 'Реклама брендов (Яндекс, МегаФон, Самокат, Lacoste) перед платёжеспособной lifestyle-аудиторией.',
    challenge: 'Донести бренд-сообщение до предпринимателей и топ-специалистов вне цифровой баннерной слепоты.',
    solution: 'Размещение 86″ 4K VisionBox в лаунж-зонах и у панорамных кортов Padel Hub, Champion, First, Lunda, Nevel.',
    result: 'Повторяемый контакт ~5,5 тыс. раз в день, спецпроекты с 3D-ракетками и эксклюзивным эфиром.',
    image: './media/padel-network-matte-grey.jpg',
    reelDuration: '0:43',
    hasVideoPlaceholder: true,
  },
  {
    id: 'magnit-pilot',
    index: '12',
    client: 'Гипермаркет «Магнит» (СПб)',
    category: 'Indoor-сеть',
    metric: '250+ точек',
    metricLabel: 'федеральный roadmap · 18 городов',
    format: 'Retail Advantage · Пилот СПб',
    short: 'Короткий путь от 3D-объёма у входа до полки: интерактивное вовлечение покупателя прямо в торговом зале.',
    challenge: 'Превратить холодный трафик гипермаркета в измеримое взаимодействие с продуктом и промо-переход.',
    solution: 'Пилотный VisionBox в Санкт-Петербурге с воронкой «Увидел 3D → Вовлёкся → Получил промо → Купил на полке».',
    result: 'Спецусловия для первого рекламодателя и план масштабирования до 1 млн+ контактов/день.',
    image: './media/magnit-extra-entrance.jpg',
    reelDuration: '0:50',
    hasVideoPlaceholder: true,
  },
];

export const CLIENT_COLUMNS = [
  [
    { name: 'STERITIMER', tag: 'InterCHARM · Pixar AI', h: 'h-56' },
    { name: 'ЯНДЕКС', tag: 'Сейвы · Пэй · Ultima', h: 'h-36' },
    { name: 'BMW', tag: 'M4 3D-стенд', h: 'h-48' },
    { name: 'МАГНИТ', tag: 'Пилот СПб · 250+', h: 'h-40' },
    { name: 'PADEL HUB', tag: '5 локаций · 33 корта', h: 'h-48' },
    { name: 'FORBES', tag: 'Event / Media', h: 'h-36' },
  ],
  [
    { name: 'SAMSUNG', tag: 'Galaxy Fold8 Квиз', h: 'h-40' },
    { name: 'LIMÉ', tag: 'Сад Ароматов', h: 'h-52' },
    { name: 'МЕГАФОН', tag: '3D Padel Эфир', h: 'h-36' },
    { name: 'АФИМОЛЛ СИТИ', tag: '3D-Инсталляция', h: 'h-56' },
    { name: 'LUNDA PADEL', tag: 'Фили · 10 кортов', h: 'h-40' },
    { name: 'РБК', tag: 'Форумы', h: 'h-36' },
  ],
  [
    { name: 'ADIDAS', tag: '3D Studio Padel', h: 'h-48' },
    { name: 'ГК «РОДНАЯ РЕЧЬ»', tag: '200+ контактов', h: 'h-56' },
    { name: 'САМОКАТ', tag: '3D Активация', h: 'h-44' },
    { name: 'ТЦ «КАПИТОЛИЙ»', tag: 'Нейроконсультант', h: 'h-44' },
    { name: 'CHAMPION PADEL', tag: '18 кортов', h: 'h-40' },
    { name: 'СНОБ', tag: 'Спецпроекты', h: 'h-36' },
  ],
  [
    { name: 'OZON', tag: 'Бренд-активации', h: 'h-44' },
    { name: 'LACOSTE', tag: 'First Padel 3D', h: 'h-52' },
    { name: 'ГПМ РАДИО', tag: '«Кофе в твоём ритме»', h: 'h-48' },
    { name: 'ТРЦ «ОКЕАНИЯ»', tag: 'Цифровой аквариум', h: 'h-48' },
    { name: 'ТРЦ «РИВЬЕРА»', tag: 'Nevel Padel + 3 экрана', h: 'h-40' },
    { name: 'ЧИТАЙ-ГОРОД', tag: 'Ритейл-интерактив', h: 'h-40' },
  ],
];

export const VISIONBOX_SPECS = [
  { label: 'Экран', value: '86″ 4K UHD (2160 × 3840 px, 9:16)' },
  { label: 'Высота корпуса', value: '2,20 м (глубина световой камеры 51,5 см)' },
  { label: 'Пятно установки', value: '1,3 × 0,6 м (рекомендуемая зона 1,5 × 0,8 м)' },
  { label: 'Потолок и питание', value: 'Потолок ≥ 2,3–3,0 м · розетка 220 В / 1,2 кВт' },
  { label: 'Вычислитель', value: 'RTX 5090 / SSD 1 ТБ / Windows (UE5, WebGL, AI)' },
  { label: 'Сенсорика', value: 'Мультитач 86″ · CV-камера 4K · 8 микрофонов · QR-мост' },
  { label: 'Запуск и поддержка', value: 'Монтаж 1–2 ч, декларация соответствия, техподдержка 24/7' },
];

export const VISIONBOX_SENSORS = [
  {
    id: 'touch',
    title: 'Тач-стекло 86″',
    short: 'Ёмкостный мультитач по антибликовому фронтальному стеклу.',
    detail: 'Вращение 3D-объектов 1:1, свайпы по меню и интерактивные конфигураторы в 2160×3840.',
  },
  {
    id: 'cv',
    title: 'CV-камера 4K',
    short: 'Трекинг тела и жестов (MediaPipe) + портреты в полный рост.',
    detail: 'Бесконтактное управление играми без контроллеров и съёмка для генеративных AI-фотобудок.',
  },
  {
    id: 'mic',
    title: 'Массив 8 микрофонов',
    short: 'Чистый захват голоса даже на шумной выставке.',
    detail: 'Направленное шумоподавление для живых диалогов с 3D-нейроконсультантом и игры Vocal Fly.',
  },
  {
    id: 'audio',
    title: 'Направленная акустика',
    short: 'Объёмный звук сфокусирован перед экраном.',
    detail: 'Сопровождает 3D-сцены и речь аватара, не перегружая соседние выставочные стенды.',
  },
  {
    id: 'qr',
    title: 'QR-мост со смартфоном',
    short: 'Телефон становится гироскоп-джойстиком или забирает AI-фото.',
    detail: 'Работает через HTTPS/WebSocket — смартфону гостя и VisionBox не нужен общий Wi-Fi.',
  },
  {
    id: 'rtx',
    title: 'RTX 5090 внутри корпуса',
    short: 'Локальный 4K 60 FPS рендер и нейросети без облачных лагов.',
    detail: 'Unreal Engine 5, Unity, Three.js и генеративные модели работают стабильно 12+ часов подряд.',
  },
];

export const ABOUT_SERVICES = [
  {
    num: '01',
    title: 'Аренда VisionBox 86″ 4K на ваше мероприятие',
    short: 'Доставка, монтаж за 1–2 часа, настройка и запуск, технический специалист на всё время аренды.',
    detail:
      'Выставки, форумы, корпоративы, конференции, церемонии и другие мероприятия — VisionBox будет привлекать и развлекать везде!',
  },
  {
    num: '02',
    title: 'Запуск готовых интерактивных 3D-механик',
    short:
      'Для VisionBox у нас имеется обширный каталог готовых решений для мероприятий: геймификации, розыгрыши, 3D-демонстрация продукта, генерация ИИ-образов и другие развлечения для ваших гостей.',
    detail:
      'Мы всегда кастомизируем и адаптируем наши механики под клиента, его цели и задачи. Фирстиль, айдентика, образы для генераций — всё это мы персонализируем под каждый ваш ивент.',
  },
  {
    num: '03',
    title: 'Создание новых интерактивных механик на VisionBox',
    short:
      'По вашему запросу мы в кратчайшие сроки разработаем интерактив любой сложности — от простых игр до 3D-нейроконсультантов на Unreal Engine 5.',
    detail:
      'Мы постоянно разрабатываем новые продукты. И делаем это профессионально и быстро. Есть готовая идея — озвучьте её нам, мы с лёгкостью её реализуем. Если готовой идеи ещё нет, просто опишите задачу, и мы в течение суток вернёмся к вам с подробным концептом, как эту задачу решить и вызвать WOW-эффект у гостей.',
  },
  {
    num: '04',
    title: 'Создание 3D-motion видео',
    short:
      'Заставьте людей останавливаться и замирать от удивления. Живой 3D-объём легко пробивает баннерную слепоту и не оставляет равнодушным ни одного гостя.',
    detail:
      'В видеоформате голографический эффект раскрывается максимально — за счёт идеально выверенного построения сцен, игры света и теней, профессиональной цветокоррекции и, наконец, качественного рендера.',
    video: './media/studio-3d-motion-reel.mp4',
    duration: '0:38',
  },
  {
    num: '05',
    title: 'Реклама: собственный премиальный in-door в падел-клубах',
    short:
      'Более 10 падел-клубов Москвы. Более 150 000 контактов в месяц с качественной аудиторией. 3 варианта размещения: весь эфир, 1/2 эфира и 1/4 эфира. Напишите нам, и мы пришлём вам медиаплан.',
    detail:
      'Традиционные цифровые поверхности решают задачу присутствия, но всё хуже удерживают внимание и всё слабее вовлекают покупателя. Баннерная слепота — это тенденция, с которой приходится считаться. Поэтому рынок двигается от простого показа контента к интерактивному взаимодействию и иммерсивному опыту, где пользователь может не только увидеть сообщение, но и вступить с ним в контакт.',
  },
];

export const PROCESS_STEPS = [
  { num: '01', title: 'Бриф клиента', desc: 'Фиксируем площадку, аудиторию, KPI по лидам и сроки запуска.' },
  { num: '02', title: 'Креативный концепт', desc: 'Первый концепт сценария и визуала готов уже через 1 день.' },
  { num: '03', title: 'Интерактив и технологии', desc: 'Собираем техническую часть проекта: игровые сценарии, нейросети, сенсорику и интеграцию с сервисами клиента.' },
  { num: '04', title: '3D & Art Direction', desc: 'Моделируем объекты и собираем сцены, достигая эффекта объёма. Проектируем удобный UI/UX в соответствии с фирменным стилем заказчика.' },
  { num: '05', title: 'Тест на стенде', desc: 'Прогоняем сценарий 12+ часов на реальной RTX 5090 до отгрузки.' },
  { num: '06', title: 'Монтаж на площадке', desc: 'Привозим и запускаем VisionBox 86″ за 1–2 часа под ключ.' },
  { num: '07', title: 'Магия и аналитика', desc: 'Собираем очередь, лиды в CRM и передаём отчёт по контактам.' },
];

export const PADEL_METRICS = [
  { value: '5', label: 'партнёрских сетей' },
  { value: '10', label: 'центров Москвы' },
  { value: '89', label: 'падел-кортов' },
  { value: '~5,5 тыс.', label: 'контактов / день' },
  { value: '≈165 тыс.', label: 'контактов / мес' },
];

export const PADEL_CLUBS = [
  { network: 'Padel Hub', name: 'Padel Hub — Терехово', address: 'ул. Нижние Мнёвники, 12А', courts: 6, traffic: '~11 тыс./мес (~370/день)', screens: '1 VisionBox', image: './media/padel-terekhovo-ultima.jpg' },
  { network: 'Padel Hub', name: 'Padel Hub — Сколковское', address: 'Сколковское шоссе, вл. 33', courts: 7, traffic: '~10 тыс./мес (~341/день)', screens: '1 VisionBox', image: './media/padel-terekhovo-lobby.jpg' },
  { network: 'Padel Hub', name: 'Padel Hub — Нагатинская', address: '1-й Нагатинский проезд, 2, стр. 17', courts: 9, traffic: '~12 тыс./мес (~420/день)', screens: '1 VisionBox', image: './media/padel-nagatinskaya-courts.jpg' },
  { network: 'Padel Hub', name: 'Padel Hub — Нагатинская Premium', address: '1-й Нагатинский проезд, 2, стр. 40БН', courts: 7, traffic: '~10 тыс./мес (~345/день)', screens: '1 VisionBox', image: './media/padel-nagatinskaya-lounge.jpg' },
  { network: 'Padel Hub', name: 'Padel Hub — Селигерская', address: 'ул. Ивана Сусанина, вл. 1', courts: 4, traffic: '~6 тыс./мес (~205/день)', screens: '1 VisionBox', image: './media/padel-seligerskaya-megafon.jpg' },
  { network: 'Champion Padel', name: 'Champion Padel — Медведково', address: 'Олонецкий проезд, з.у. 5/1А', courts: 8, traffic: '~30 тыс./мес', screens: '1 VisionBox', image: './media/padel-champion-lounge.jpg' },
  { network: 'Champion Padel', name: 'Champion Padel — Парк Горького', address: 'ул. Крымский Вал, уч. 9', courts: 10, traffic: '~15 тыс./мес', screens: '1 VisionBox', image: './media/padel-first-samokat.jpg' },
  { network: 'First Padel', name: 'First Padel — Дубровка', address: 'ул. Шарикоподшипниковская, 13с5', courts: 26, traffic: '~38 тыс./мес', screens: '1 VisionBox', image: './media/padel-first-lacoste.jpg' },
  { network: 'Lunda Padel', name: 'Lunda Padel — Фили', address: 'ул. Большая Филёвская, д. 32', courts: 10, traffic: '~16 тыс./мес', screens: '1 VisionBox', image: './media/padel-lunda-wide.jpg' },
  { network: 'Nevel Padel', name: 'Nevel Padel — Ривьера', address: 'ул. Автозаводская, д. 18 (ТРЦ «Ривьера»)', courts: 10, traffic: '~15 тыс./мес', screens: '1 VisionBox + 2 доп. экрана', image: './media/padel-nevel-riviera.jpg' },
];

export const MAGNIT_CITIES = [
  'Санкт-Петербург (пилот)', 'Ижевск', 'Пермь', 'Екатеринбург', 'Тюмень', 'Курган',
  'Новосибирск', 'Тамбов', 'Воскресенск', 'Дубна', 'Павловский Посад', 'Воронеж',
  'Волгоград', 'Ростов-на-Дону', 'Владикавказ', 'Краснодар', 'Новороссийск', 'Адлер',
];

export const MALL_PROJECTS = [
  { name: 'ТЦ «Капитолий»', role: 'Нейроконсультант в атриуме', metric: 'Сотни диалогов в день и рост покупок в корнерах', image: './media/event-ai-ambassador.jpg' },
  { name: '«Афимолл Сити»', role: 'Цифровая 3D-инсталляция', metric: 'Флагманская точка притяжения в Москва-Сити', image: './media/mall-3d-navigation.jpg' },
  { name: 'ТРЦ «Океания»', role: '3D-спецпроект «Цифровой аквариум»', metric: 'Вертикальный 86″ экран как окно в подводный мир', image: './media/visionbox-daylight-sculpture.jpg' },
  { name: 'ТРЦ «Ривьера»', role: 'Постоянное присутствие · Nevel Padel', metric: '1 VisionBox + 2 дополнительных экрана в зоне клуба', image: './media/padel-nevel-riviera.jpg' },
];

export const CALC_CITIES = [
  { id: 'moscow', label: 'Москва', desc: 'Доставка в пределах МКАД — 10 000 ₽ в одну сторону (оплачивается отдельно).', custom: false },
  { id: 'mo', label: 'Московская обл.', desc: 'Стандартные тарифы аренды VisionBox, логистика за МКАД считается отдельно.', custom: false },
  { id: 'spb-other', label: 'СПб / Другой город', desc: 'Уточним точную стоимость доставки оборудования или предложим пилот в СПб.', custom: true },
];

export const CALC_VENUES = [
  { id: 'expo', label: 'Выставка', desc: 'Остановить поток с 25 м и собрать 150–200+ тёплых лидов в CRM.', recDays: 3 },
  { id: 'forum', label: 'Форум или конференция', desc: 'Голографический спикер 2,2 м, шоу-стоппер или сбор контактов.', recDays: 2 },
  { id: 'btl', label: 'Бренд-зона и BTL / ТЦ', desc: 'AI-фотокиоск, Telegram-стикеры, розыгрыш и вирусный UGC.', recDays: 3 },
  { id: 'showroom', label: 'Шоурум, авто, девелопмент, ритейл, офисы продаж', desc: '3D-конфигуратор 1:1 или голосовой 3D-нейроконсультант, обученный на ваших данных.', recDays: 5 },
  { id: 'indoor', label: 'Indoor-сеть (Падел / Магнит)', desc: 'Эфир на 10 падел-клубах Москвы или пилот в «Магните» СПб.', recDays: 5 },
];

export const CALC_ADDONS = [
  { id: 'ai-photo', label: 'AI-фотокиоск и Telegram-стикеры', summary: 'Образ за 12 сек + выдача по QR', price: 60000, days: 'от 2 дней' },
  { id: 'games', label: 'Игры, гироскоп-лабиринт, Vocal Fly', summary: 'Управление смартфоном, телом или голосом', price: 100000, days: 'от 5 дней' },
  { id: 'giveaway', label: 'Колесо Фортуны / Gacha / Сейф + QR', summary: 'Моментальный розыгрыш и выгрузка лидов в CRM', price: 70000, days: 'от 3 дней' },
  { id: 'motion', label: '3D-ролик / голографическая скульптура 4K', summary: 'Объёмный 3D-объект с тенями внутри камеры', price: 80000, days: 'от 5 дней' },
  { id: 'lia', label: 'Нейроконсультант', summary: 'Голосовой 3D-нейроконсультант, обученный на ваших данных', price: 150000, days: 'от 10 дней' },
];

export function getDailyRate(days) {
  if (days >= 10) return { rate: null, discount: 50, specialTerms: true };
  if (days >= 7) return { rate: 54000, discount: 40, specialTerms: false };
  if (days >= 5) return { rate: 63000, discount: 30, specialTerms: false };
  if (days >= 3) return { rate: 72000, discount: 20, specialTerms: false };
  return { rate: 90000, discount: 0, specialTerms: false };
}

export function formatRub(num) {
  return new Intl.NumberFormat('ru-RU').format(Math.round(num)) + ' ₽';
}
