// Закрытая база треков для игры «Что звучит?»
// Все 40 YouTube-ссылок проверены на доступность без возрастных ограничений.

window.GAME_THEMES = [
  {
    id: 'newyear',
    title: 'Новый год',
    shortHint: 'Достаточно угадать название песни',
    accent: 'ruby',
    emoji: '🎄',
    tracks: [
      { id: 'ny-1', answer: 'Новогодняя', artist: 'Дискотека Авария', videoId: 'xviBEvbxgZ0' },
      { id: 'ny-2', answer: 'Новый год', artist: 'Стекловата', videoId: 'b0_gPESZYxc' },
      { id: 'ny-3', answer: 'Три белых коня', artist: 'Лариса Долина', videoId: 'eRB45a3gCb4' },
      { id: 'ny-4', answer: 'Новогодняя песня', artist: 'Блестящие', videoId: 'wK-mblgRKsM' },
      { id: 'ny-5', answer: 'Last Christmas', artist: 'Wham!', videoId: 'E8gmARGvPlI' },
      { id: 'ny-6', answer: 'All I Want for Christmas Is You', artist: 'Mariah Carey', videoId: 'fRyhqobl0sk' },
      { id: 'ny-7', answer: 'Happy New Year', artist: 'ABBA', videoId: 'dpdz82zW0kU' },
      { id: 'ny-8', answer: 'Jingle Bell Rock', artist: 'Bobby Helms', videoId: 'Z0ajuTaHBtM' }
    ]
  },
  {
    id: 'ru2000s',
    title: 'Наши нулевые',
    shortHint: 'Достаточно угадать название песни',
    accent: 'magenta',
    emoji: '📼',
    tracks: [
      { id: 'r00-1', answer: 'Невозможное возможно', artist: 'Дима Билан', videoId: 'zcoGTd6I1PM' },
      { id: 'r00-2', answer: 'Нас не догонят', artist: 't.A.T.u.', videoId: 'KA3Jb6eA0uo' },
      { id: 'r00-3', answer: 'Районы, кварталы', artist: 'Звери', videoId: '2C-XqZL63_w' },
      { id: 'r00-4', answer: 'Знаешь ли ты', artist: 'МакSим', videoId: 'Q8WJz-DmPVg' },
      { id: 'r00-5', answer: 'Коламбия Пикчерз не представляет', artist: 'Банд’Эрос', videoId: 'z2AmjZbEWgE' },
      { id: 'r00-6', answer: 'Невеста', artist: 'Глюк’oZa', videoId: 'u1ekWih_7V8' },
      { id: 'r00-7', answer: 'Салют, Вера', artist: 'Валерий Меладзе', videoId: 'y0o4j1qnO6Y' },
      { id: 'r00-8', answer: 'Сойти с ума', artist: 'REFLEX', videoId: 'Zmdg7CUn9cw' }
    ]
  },
  {
    id: 'ru2010s',
    title: 'Наши 2010-е',
    shortHint: 'Достаточно угадать название песни',
    accent: 'violet',
    emoji: '🎧',
    tracks: [
      { id: 'r10-1', answer: 'Мама Люба', artist: 'SEREBRO', videoId: 'UGXOlNt9-mU' },
      { id: 'r10-2', answer: 'Прованс', artist: 'Ёлка', videoId: 'U0vduC21YwI' },
      { id: 'r10-3', answer: 'Маршрутка', artist: 'IOWA', videoId: '_TazBWWgOeQ' },
      { id: 'r10-4', answer: 'Тает лёд', artist: 'Грибы', videoId: 'mzsqGIj20mo' },
      { id: 'r10-5', answer: 'Грустный дэнс', artist: 'Artik & Asti feat. Артём Качер', videoId: 'XnrXCpHBor8' },
      { id: 'r10-6', answer: 'Имя 505', artist: 'Время и Стекло', videoId: 'n3Go8ub9a1k' },
      { id: 'r10-7', answer: 'Самая Самая', artist: 'Егор Крид', videoId: 'bFHak21e230' },
      { id: 'r10-8', answer: 'Капкан', artist: 'Мот', videoId: 'U9vbmWx4zt0' }
    ]
  },
  {
    id: 'world',
    title: 'Мировые хиты',
    shortHint: 'Достаточно угадать название песни',
    accent: 'sapphire',
    emoji: '✨',
    tracks: [
      { id: 'w-1', answer: 'Toxic', artist: 'Britney Spears', videoId: 'tVdr_JWmnsA' },
      { id: 'w-2', answer: 'Hips Don’t Lie', artist: 'Shakira feat. Wyclef Jean', videoId: 'nOj6d-HOw2w' },
      { id: 'w-3', answer: 'Poker Face', artist: 'Lady Gaga', videoId: 'oG-4Uvhm4lI' },
      { id: 'w-4', answer: 'I Gotta Feeling', artist: 'The Black Eyed Peas', videoId: 'OIPmhkzN2ug' },
      { id: 'w-5', answer: 'Call Me Maybe', artist: 'Carly Rae Jepsen', videoId: 'dlObDivWgx8' },
      { id: 'w-6', answer: 'Wake Me Up', artist: 'Avicii', videoId: '5y_KJAg8bHI' },
      { id: 'w-7', answer: 'Uptown Funk', artist: 'Mark Ronson feat. Bruno Mars', videoId: '7Ya2U8XN_Zw' },
      { id: 'w-8', answer: 'Blinding Lights', artist: 'The Weeknd', videoId: 'fHI8X4OXluQ' }
    ]
  },
  {
    id: 'cinema',
    title: 'Кино и сериалы',
    shortHint: 'Нужно угадать название фильма, мультфильма или сериала',
    accent: 'emerald',
    emoji: '🎬',
    isCinema: true,
    tracks: [
      { id: 'c-1', answer: 'Гарри Поттер', artist: 'John Williams · Hedwig’s Theme', videoId: 'wtHra9tFISY' },
      { id: 'c-2', answer: 'Пираты Карибского моря', artist: 'Klaus Badelt · He’s a Pirate', videoId: 'wRfSeZSc3zc' },
      { id: 'c-3', answer: 'Очень странные дела', artist: 'Kyle Dixon & Michael Stein · Stranger Things', videoId: '2obv0DHuhu4' },
      { id: 'c-4', answer: 'Друзья', artist: 'The Rembrandts · I’ll Be There for You', videoId: 'S8PNXgLhkT0' },
      { id: 'c-5', answer: 'Шрек', artist: 'Smash Mouth · All Star', videoId: 'JlqwNvePzOs' },
      { id: 'c-6', answer: 'Холодное сердце', artist: 'Анна Бутурлина · Отпусти и забудь', videoId: 'Hu1Ynl2rRos' },
      { id: 'c-7', answer: 'Игра престолов', artist: 'Ramin Djawadi · Main Title', videoId: 'Ov5ljc44Ajs' },
      { id: 'c-8', answer: 'Титаник', artist: 'Céline Dion · My Heart Will Go On', videoId: 'Siz-xBfIqpg' }
    ]
  }
];
