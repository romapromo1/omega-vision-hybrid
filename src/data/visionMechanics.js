export const VISION_MECHANICS = [
  {
    id: 'sculpture',
    kind: 'object',
    title: 'Скульптура 3D',
    shortTitle: 'Скульптура 3D',
    badge: '3D-объект',
    subtitle: 'Неоновая петля с градиентным бликом',
    fullscreen: false,
  },
  {
    id: 'crystal',
    kind: 'object',
    title: 'Кристалл',
    shortTitle: 'Кристалл',
    badge: '3D-объект',
    subtitle: 'Призматическая рефракция в камере бокса',
    fullscreen: false,
  },
  {
    id: 'gyro',
    kind: 'object',
    title: 'Гироскоп',
    shortTitle: 'Гироскоп',
    badge: '3D-объект',
    subtitle: 'Трёхосевая кинетическая орбита',
    fullscreen: false,
  },
  {
    id: 'yandex-saves',
    kind: 'interactive',
    title: 'Яндекс Сейвы · Гиролабиринт',
    shortTitle: 'Яндекс Сейвы',
    badge: 'Интерактив · Игра',
    subtitle: 'Выбор сборной, авто-фото, 4 физических лабиринта и AI-образ',
    fullscreen: true,
    theme: 'light',
  },
  {
    id: 'holo-portal',
    kind: 'object',
    title: 'Голо-портал · Неон',
    shortTitle: 'Голо-портал',
    badge: '3D-объект',
    subtitle: 'Двойная тороидальная голограмма в камере бокса',
    fullscreen: false,
  },
  {
    id: 'ai-sphere',
    kind: 'object',
    title: 'Кибер-сфера · AI',
    shortTitle: 'Кибер-сфера',
    badge: '3D-объект',
    subtitle: 'Кристаллическая нейро-сфера с лаймовым каркасом',
    fullscreen: false,
  },
];

export function getMechanicById(id) {
  return VISION_MECHANICS.find((item) => item.id === id) || VISION_MECHANICS[0];
}
