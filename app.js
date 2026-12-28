(() => {
  'use strict';

  const STORAGE_KEY = 'chto_zvuchit_ny_state_v1';
  const PLAYERS = {
    polina: { id: 'polina', name: 'Полина', genitive: 'Полины', dative: 'Полине', short: 'П' },
    sasha: { id: 'sasha', name: 'Саша', genitive: 'Саши', dative: 'Саше', short: 'С' }
  };

  const SPEED_TIERS = [
    { maxSec: 3, points: 5, label: '≤ 3 с' },
    { maxSec: 6, points: 4, label: '4–6 с' },
    { maxSec: 10, points: 3, label: '7–10 с' },
    { maxSec: 15, points: 2, label: '11–15 с' },
    { maxSec: Infinity, points: 1, label: '16+ с' }
  ];

  const THEMES = window.GAME_THEMES || [];
  const TRACK_BY_ID = new Map();
  const THEME_BY_ID = new Map();

  THEMES.forEach((theme) => {
    THEME_BY_ID.set(theme.id, theme);
    theme.tracks.forEach((track) => {
      TRACK_BY_ID.set(track.id, { ...track, themeId: theme.id });
    });
  });

  // DOM
  const els = {
    garlandBulbs: document.getElementById('garlandBulbs'),
    remainingBadge: document.getElementById('remainingBadge'),
    undoBtn: document.getElementById('undoBtn'),
    finishBtn: document.getElementById('finishBtn'),
    resetBtn: document.getElementById('resetBtn'),
    cardPolina: document.getElementById('cardPolina'),
    cardSasha: document.getElementById('cardSasha'),
    rolePolina: document.getElementById('rolePolina'),
    roleSasha: document.getElementById('roleSasha'),
    scorePolina: document.getElementById('scorePolina'),
    scoreSasha: document.getElementById('scoreSasha'),
    subPolina: document.getElementById('subPolina'),
    subSasha: document.getElementById('subSasha'),
    starterControl: document.getElementById('starterControl'),
    starterPolina: document.getElementById('starterPolina'),
    starterSasha: document.getElementById('starterSasha'),
    modeFree: document.getElementById('modeFree'),
    modeShort: document.getElementById('modeShort'),
    scoringSpeed: document.getElementById('scoringSpeed'),
    scoringClassic: document.getElementById('scoringClassic'),
    turnBannerText: document.getElementById('turnBannerText'),
    gameBoard: document.getElementById('gameBoard'),

    turnModal: document.getElementById('turnModal'),
    modalThemeChip: document.getElementById('modalThemeChip'),
    modalCardTitle: document.getElementById('modalCardTitle'),
    cancelCardBtn: document.getElementById('cancelCardBtn'),
    peekHeadline: document.getElementById('peekHeadline'),
    peekSubline: document.getElementById('peekSubline'),
    modalThemeHint: document.getElementById('modalThemeHint'),
    openYoutubeBtn: document.getElementById('openYoutubeBtn'),

    speedBox: document.getElementById('speedBox'),
    stopwatchDisplay: document.getElementById('stopwatchDisplay'),
    stopwatchToggleBtn: document.getElementById('stopwatchToggleBtn'),
    stopwatchResetBtn: document.getElementById('stopwatchResetBtn'),
    speedTiers: document.getElementById('speedTiers'),

    revealAnswerBtn: document.getElementById('revealAnswerBtn'),
    answerCard: document.getElementById('answerCard'),
    answerLabel: document.getElementById('answerLabel'),
    answerMain: document.getElementById('answerMain'),
    answerArtist: document.getElementById('answerArtist'),
    hideAnswerBtn: document.getElementById('hideAnswerBtn'),

    guessedBtn: document.getElementById('guessedBtn'),
    guessedPtsLabel: document.getElementById('guessedPtsLabel'),
    missedBtn: document.getElementById('missedBtn'),
    searchAltBtn: document.getElementById('searchAltBtn'),
    skipBrokenBtn: document.getElementById('skipBrokenBtn'),

    confirmModal: document.getElementById('confirmModal'),
    confirmTitle: document.getElementById('confirmTitle'),
    confirmDesc: document.getElementById('confirmDesc'),
    confirmCancelBtn: document.getElementById('confirmCancelBtn'),
    confirmOkBtn: document.getElementById('confirmOkBtn'),

    finaleModal: document.getElementById('finaleModal'),
    confettiCanvas: document.getElementById('confettiCanvas'),
    finaleCrown: document.getElementById('finaleCrown'),
    finaleTitle: document.getElementById('finaleTitle'),
    finaleSubtitle: document.getElementById('finaleSubtitle'),
    finalePolinaBox: document.getElementById('finalePolinaBox'),
    finaleSashaBox: document.getElementById('finaleSashaBox'),
    finaleScorePolina: document.getElementById('finaleScorePolina'),
    finaleScoreSasha: document.getElementById('finaleScoreSasha'),
    finaleStatsPolina: document.getElementById('finaleStatsPolina'),
    finaleStatsSasha: document.getElementById('finaleStatsSasha'),
    finaleNewGameBtn: document.getElementById('finaleNewGameBtn'),
    finaleBackBtn: document.getElementById('finaleBackBtn'),

    toast: document.getElementById('toast')
  };

  // Эфемерное (не сохраняемое) состояние UI
  let answerRevealed = false;
  let isSubmittingTurn = false;
  let selectedTierIndex = 2; // По умолчанию 7–10 с (+3), легко меняется в 1 тап
  let swRunning = false;
  let swElapsedMs = 0;
  let swStartTimestamp = 0;
  let swRafId = null;
  let confirmCallback = null;
  let toastTimer = null;
  let confettiAnimId = null;

  // Утилиты
  function otherPlayer(pid) {
    return pid === 'polina' ? 'sasha' : 'polina';
  }

  function shuffleArray(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function buildShuffledOrder() {
    const order = {};
    THEMES.forEach((theme) => {
      order[theme.id] = shuffleArray(theme.tracks.map((t) => t.id));
    });
    return order;
  }

  function createInitialState(options = {}) {
    const starter = options.starter === 'sasha' ? 'sasha' : 'polina';
    const mode = options.mode === 'short' ? 'short' : 'free';
    const scoring = options.scoring === 'classic' ? 'classic' : 'speed';
    return {
      version: 1,
      starter,
      currentGuesser: starter,
      mode,
      scoring,
      scores: { polina: 0, sasha: 0 },
      turns: { polina: 0, sasha: 0 },
      guessedCount: { polina: 0, sasha: 0 },
      order: buildShuffledOrder(),
      played: {}, // trackId -> { guesser, guessed, points }
      skipped: {}, // trackId -> true (нерабочая кассета заменена без потери хода)
      shortUsedThemes: { polina: [], sasha: [] }, // themeId[]
      activeCard: null, // { themeId, slotIndex, trackId }
      history: [],
      finished: false
    };
  }

  function isValidState(s) {
    if (!s || typeof s !== 'object') return false;
    if (!s.scores || !s.turns || !s.order || !s.played || !s.shortUsedThemes) return false;
    for (const theme of THEMES) {
      if (!Array.isArray(s.order[theme.id]) || s.order[theme.id].length !== theme.tracks.length) {
        return false;
      }
      for (const tid of s.order[theme.id]) {
        if (!TRACK_BY_ID.has(tid)) return false;
      }
    }
    return true;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createInitialState();
      const parsed = JSON.parse(raw);
      if (!isValidState(parsed)) return createInitialState();
      if (!parsed.skipped) parsed.skipped = {};
      if (!parsed.guessedCount) parsed.guessedCount = { polina: 0, sasha: 0 };
      if (!parsed.history) parsed.history = [];
      return parsed;
    } catch (_) {
      return createInitialState();
    }
  }

  let state = loadState();

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {
      // Игнорируем переполнение/приватный режим без падения
    }
  }

  function cloneSnapshot() {
    return {
      currentGuesser: state.currentGuesser,
      scores: { ...state.scores },
      turns: { ...state.turns },
      guessedCount: { ...state.guessedCount },
      played: JSON.parse(JSON.stringify(state.played)),
      skipped: { ...state.skipped },
      shortUsedThemes: {
        polina: state.shortUsedThemes.polina.slice(),
        sasha: state.shortUsedThemes.sasha.slice()
      },
      finished: state.finished
    };
  }

  function pluralize(n, one, few, many) {
    const abs = Math.abs(n) % 100;
    const n1 = abs % 10;
    if (abs > 10 && abs < 20) return many;
    if (n1 > 1 && n1 < 5) return few;
    if (n1 === 1) return one;
    return many;
  }

  function showToast(msg) {
    if (!els.toast) return;
    els.toast.textContent = msg;
    els.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.hidden = true;
    }, 2600);
  }

  // Гирлянда
  function initGarland() {
    const colors = ['#ffd166', '#ff4d6d', '#2ec4b6', '#4cc9f0', '#ff9f1c', '#c77dff'];
    const count = 22;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < count; i += 1) {
      const bulb = document.createElement('span');
      bulb.className = 'bulb';
      const color = colors[i % colors.length];
      const wave = Math.sin((i / (count - 1)) * Math.PI * 4);
      const drop = Math.round(12 + Math.abs(wave) * 14);
      bulb.style.setProperty('--bulb-color', color);
      bulb.style.setProperty('--drop', `${drop}px`);
      bulb.style.setProperty('--dur', `${(1.8 + (i % 5) * 0.35).toFixed(2)}s`);
      bulb.style.setProperty('--delay', `${((i % 6) * 0.28).toFixed(2)}s`);
      frag.appendChild(bulb);
    }
    els.garlandBulbs.appendChild(frag);
  }

  // Подсчёты
  function getTotalTurnsPlayed() {
    return state.turns.polina + state.turns.sasha;
  }

  function getRemainingPlayableCount() {
    if (state.mode === 'short') {
      const target = THEMES.length * 2; // 10
      const done = state.shortUsedThemes.polina.length + state.shortUsedThemes.sasha.length;
      return Math.max(0, target - done);
    }
    let left = 0;
    THEMES.forEach((theme) => {
      state.order[theme.id].forEach((tid) => {
        if (!state.played[tid] && !state.skipped[tid]) left += 1;
      });
    });
    return left;
  }

  function isThemeLockedForCurrentGuesser(themeId) {
    if (state.mode !== 'short') return false;
    const used = state.shortUsedThemes[state.currentGuesser] || [];
    return used.includes(themeId);
  }

  function isShortGameComplete() {
    if (state.mode !== 'short') return false;
    return (
      state.shortUsedThemes.polina.length >= THEMES.length &&
      state.shortUsedThemes.sasha.length >= THEMES.length
    );
  }

  function isBoardExhausted() {
    if (state.mode === 'short') {
      // В коротком режиме проверяем, остались ли вообще доступные кассеты в неиспользованных темах текущего игрока
      if (isShortGameComplete()) return true;
      const g = state.currentGuesser;
      const neededThemes = THEMES.filter((t) => !(state.shortUsedThemes[g] || []).includes(t.id));
      const anyAvail = neededThemes.some((t) =>
        state.order[t.id].some((tid) => !state.played[tid] && !state.skipped[tid])
      );
      return !anyAvail;
    }
    return getRemainingPlayableCount() === 0;
  }

  function getSelectedPoints() {
    if (state.scoring === 'classic') return 1;
    const tier = SPEED_TIERS[selectedTierIndex] || SPEED_TIERS[2];
    return tier.points;
  }

  function tierIndexForSeconds(sec) {
    for (let i = 0; i < SPEED_TIERS.length; i += 1) {
      if (sec <= SPEED_TIERS[i].maxSec) return i;
    }
    return SPEED_TIERS.length - 1;
  }

  // Секундомер
  function stopStopwatch() {
    swRunning = false;
    if (swRafId !== null) {
      cancelAnimationFrame(swRafId);
      swRafId = null;
    }
    updateStopwatchUI();
  }

  function resetStopwatch() {
    stopStopwatch();
    swElapsedMs = 0;
    swStartTimestamp = 0;
    selectedTierIndex = 2; // 7–10 с (+3) по умолчанию
    updateStopwatchUI();
    updateSpeedTierUI();
  }

  function tickStopwatch() {
    if (!swRunning) return;
    const now = performance.now();
    const totalMs = swElapsedMs + (now - swStartTimestamp);
    const sec = totalMs / 1000;
    els.stopwatchDisplay.textContent = `${sec.toFixed(1)} с`;
    const autoTier = tierIndexForSeconds(sec);
    if (autoTier !== selectedTierIndex) {
      selectedTierIndex = autoTier;
      updateSpeedTierUI();
    }
    swRafId = requestAnimationFrame(tickStopwatch);
  }

  function toggleStopwatch() {
    if (swRunning) {
      swElapsedMs += performance.now() - swStartTimestamp;
      stopStopwatch();
      const sec = swElapsedMs / 1000;
      selectedTierIndex = tierIndexForSeconds(sec);
      updateSpeedTierUI();
    } else {
      swRunning = true;
      swStartTimestamp = performance.now();
      updateStopwatchUI();
      swRafId = requestAnimationFrame(tickStopwatch);
    }
  }

  function updateStopwatchUI() {
    const sec = (swRunning ? swElapsedMs + (performance.now() - swStartTimestamp) : swElapsedMs) / 1000;
    els.stopwatchDisplay.textContent = `${sec.toFixed(1)} с`;
    els.stopwatchToggleBtn.textContent = swRunning ? 'Стоп' : (swElapsedMs > 0 ? 'Дальше' : 'Старт');
    els.stopwatchToggleBtn.classList.toggle('is-running', swRunning);
  }

  function updateSpeedTierUI() {
    const pts = getSelectedPoints();
    els.guessedPtsLabel.textContent = `+${pts}`;
    const buttons = els.speedTiers.querySelectorAll('.tier-btn');
    buttons.forEach((btn) => {
      const idx = Number(btn.dataset.tier);
      btn.classList.toggle('is-selected', idx === selectedTierIndex);
    });
  }

  // Отрисовка
  function renderHeader() {
    const guesser = PLAYERS[state.currentGuesser];
    const host = PLAYERS[otherPlayer(state.currentGuesser)];

    const rem = getRemainingPlayableCount();
    const word = pluralize(rem, 'кассета', 'кассеты', 'кассет');
    if (state.mode === 'short') {
      els.remainingBadge.textContent = `Осталось: ${rem} из 10`;
    } else {
      els.remainingBadge.textContent = `Осталось: ${rem} ${word}`;
    }

    els.scorePolina.textContent = String(state.scores.polina);
    els.scoreSasha.textContent = String(state.scores.sasha);

    const pTurns = state.turns.polina;
    const sTurns = state.turns.sasha;
    els.subPolina.textContent =
      state.mode === 'short'
        ? `${state.shortUsedThemes.polina.length} из 5 тем`
        : `${pTurns} ${pluralize(pTurns, 'ход', 'хода', 'ходов')}`;
    els.subSasha.textContent =
      state.mode === 'short'
        ? `${state.shortUsedThemes.sasha.length} из 5 тем`
        : `${sTurns} ${pluralize(sTurns, 'ход', 'хода', 'ходов')}`;

    const polinaGuessing = state.currentGuesser === 'polina';
    els.cardPolina.classList.toggle('is-guesser', polinaGuessing);
    els.cardPolina.classList.toggle('is-host', !polinaGuessing);
    els.cardSasha.classList.toggle('is-guesser', !polinaGuessing);
    els.cardSasha.classList.toggle('is-host', polinaGuessing);

    els.rolePolina.textContent = polinaGuessing ? '🎧 Угадывает' : '▶ Включает';
    els.roleSasha.textContent = !polinaGuessing ? '🎧 Угадывает' : '▶ Включает';

    // Настройки
    const started = getTotalTurnsPlayed() > 0 || state.history.length > 0;
    els.starterControl.classList.toggle('is-locked', started);
    els.starterPolina.disabled = started;
    els.starterSasha.disabled = started;
    els.starterPolina.classList.toggle('is-active', state.starter === 'polina');
    els.starterSasha.classList.toggle('is-active', state.starter === 'sasha');

    els.modeFree.classList.toggle('is-active', state.mode === 'free');
    els.modeShort.classList.toggle('is-active', state.mode === 'short');
    els.scoringSpeed.classList.toggle('is-active', state.scoring === 'speed');
    els.scoringClassic.classList.toggle('is-active', state.scoring === 'classic');

    els.undoBtn.disabled = state.history.length === 0;

    if (state.finished) {
      els.turnBannerText.textContent = 'Партия завершена! Нажми «Итог» или начни новую игру.';
    } else {
      els.turnBannerText.textContent = `${guesser.name} называет тему и номер кассеты — ${host.name} открывает её на экране`;
    }
  }

  function renderBoard() {
    const frag = document.createDocumentFragment();
    const guesser = PLAYERS[state.currentGuesser];

    THEMES.forEach((theme) => {
      const section = document.createElement('section');
      section.className = 'theme-row';
      section.dataset.accent = theme.accent;

      const lockedForGuesser = isThemeLockedForCurrentGuesser(theme.id);
      const bothDoneShort =
        state.mode === 'short' &&
        state.shortUsedThemes.polina.includes(theme.id) &&
        state.shortUsedThemes.sasha.includes(theme.id);

      if (lockedForGuesser) {
        section.classList.add('is-locked-for-guesser');
      }

      const header = document.createElement('div');
      header.className = 'theme-header';

      const titleWrap = document.createElement('div');
      titleWrap.className = 'theme-title-wrap';

      const emoji = document.createElement('span');
      emoji.className = 'theme-emoji';
      emoji.setAttribute('aria-hidden', 'true');
      emoji.textContent = theme.emoji;

      const h2 = document.createElement('h2');
      h2.className = 'theme-title';
      h2.textContent = theme.title;

      titleWrap.appendChild(emoji);
      titleWrap.appendChild(h2);
      header.appendChild(titleWrap);

      const statusPill = document.createElement('span');
      statusPill.className = 'theme-status-pill';

      const trackIds = state.order[theme.id];
      const availableInTheme = trackIds.filter((tid) => !state.played[tid] && !state.skipped[tid]).length;

      if (state.mode === 'short') {
        if (bothDoneShort) {
          statusPill.textContent = 'Сыграно обоими ✓';
          statusPill.classList.add('is-done');
        } else if (lockedForGuesser) {
          statusPill.textContent = `${guesser.name} уже играл${guesser.id === 'polina' ? 'а' : ''} эту тему`;
          statusPill.classList.add('is-locked');
        } else {
          const otherId = otherPlayer(state.currentGuesser);
          const otherPlayed = state.shortUsedThemes[otherId].includes(theme.id);
          statusPill.textContent = otherPlayed
            ? `Осталось для ${guesser.genitive}`
            : `Доступно: ${availableInTheme}`;
        }
      } else {
        if (availableInTheme === 0) {
          statusPill.textContent = 'Все сыграны ✓';
          statusPill.classList.add('is-done');
        } else {
          statusPill.textContent = `${availableInTheme} из ${trackIds.length}`;
        }
      }

      header.appendChild(statusPill);
      section.appendChild(header);

      const grid = document.createElement('div');
      grid.className = 'cassette-grid';

      trackIds.forEach((trackId, index) => {
        const number = index + 1;
        const playedInfo = state.played[trackId];
        const isSkipped = Boolean(state.skipped[trackId]);
        const isOpen = Boolean(state.activeCard && state.activeCard.trackId === trackId);

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cassette';
        // Строго без спойлеров: только тема и номер
        btn.setAttribute('aria-label', `${theme.title}, кассета ${number}`);

        if (isOpen) btn.classList.add('is-open');

        if (playedInfo) {
          btn.classList.add('is-played', playedInfo.guessed ? 'is-win' : 'is-miss');
          btn.disabled = true;
        } else if (isSkipped) {
          btn.classList.add('is-skipped');
          btn.disabled = true;
        } else if (lockedForGuesser || state.finished) {
          btn.classList.add('is-locked-theme');
          btn.disabled = true;
        }

        const label = document.createElement('div');
        label.className = 'cassette-label';
        const numSpan = document.createElement('span');
        numSpan.className = 'cassette-num';
        numSpan.textContent = String(number);
        label.appendChild(numSpan);

        const win = document.createElement('div');
        win.className = 'cassette-window';
        win.setAttribute('aria-hidden', 'true');
        win.innerHTML = '<span class="reel"></span><span class="tape-strip"></span><span class="reel"></span>';

        const screws = document.createElement('div');
        screws.className = 'cassette-screws';
        screws.setAttribute('aria-hidden', 'true');
        screws.innerHTML = '<span class="screw"></span><span class="screw"></span>';

        btn.appendChild(label);
        btn.appendChild(win);
        btn.appendChild(screws);

        if (playedInfo) {
          const badge = document.createElement('span');
          badge.className = 'cassette-result-badge';
          const pShort = PLAYERS[playedInfo.guesser].short;
          badge.textContent = playedInfo.guessed ? `${pShort} +${playedInfo.points}` : `${pShort} 0`;
          btn.appendChild(badge);
        } else if (isSkipped) {
          const badge = document.createElement('span');
          badge.className = 'cassette-result-badge';
          badge.textContent = '—';
          btn.appendChild(badge);
        }

        if (!btn.disabled) {
          btn.addEventListener('click', () => openCard(theme.id, index, trackId));
        }

        grid.appendChild(btn);
      });

      section.appendChild(grid);
      frag.appendChild(section);
    });

    els.gameBoard.innerHTML = '';
    els.gameBoard.appendChild(frag);
  }

  function renderTurnModal() {
    if (!state.activeCard) {
      els.turnModal.hidden = true;
      updateBodyScrollLock();
      return;
    }

    const { themeId, slotIndex, trackId } = state.activeCard;
    const theme = THEME_BY_ID.get(themeId);
    const track = TRACK_BY_ID.get(trackId);
    if (!theme || !track) {
      state.activeCard = null;
      saveState();
      els.turnModal.hidden = true;
      updateBodyScrollLock();
      return;
    }

    const guesser = PLAYERS[state.currentGuesser];
    const host = PLAYERS[otherPlayer(state.currentGuesser)];

    els.modalThemeChip.textContent = `${theme.emoji} ${theme.title}`;
    els.modalCardTitle.textContent = `Кассета №${slotIndex + 1}`;
    els.peekHeadline.textContent = `Отверни экран от ${guesser.genitive}!`;
    els.peekSubline.textContent = `Ведущий: ${host.name} — включает запись`;
    els.modalThemeHint.textContent = theme.isCinema
      ? `🎬 ${theme.shortHint}`
      : `🎵 ${theme.shortHint}`;

    // Прямая ссылка на YouTube — без автовоспроизведения
    els.openYoutubeBtn.href = `https://www.youtube.com/watch?v=${encodeURIComponent(track.videoId)}`;

    // Режим скорости
    const isSpeed = state.scoring === 'speed';
    els.speedBox.hidden = !isSpeed;
    updateSpeedTierUI();
    updateStopwatchUI();

    // Ответ всегда скрыт, пока ведущий не нажал кнопку
    renderAnswerVisibility(track, theme);

    els.guessedBtn.disabled = isSubmittingTurn;
    els.missedBtn.disabled = isSubmittingTurn;

    els.turnModal.hidden = false;
    updateBodyScrollLock();
  }

  function renderAnswerVisibility(track, theme) {
    if (answerRevealed) {
      els.revealAnswerBtn.hidden = true;
      els.answerCard.hidden = false;
      els.answerLabel.textContent = theme.isCinema ? 'Фильм / сериал' : 'Название песни';
      els.answerMain.textContent = track.answer;
      els.answerArtist.textContent = track.artist;
    } else {
      els.revealAnswerBtn.hidden = false;
      els.answerCard.hidden = true;
      els.answerMain.textContent = '';
      els.answerArtist.textContent = '';
    }
  }

  function updateBodyScrollLock() {
    const anyOpen = !els.turnModal.hidden || !els.confirmModal.hidden || !els.finaleModal.hidden;
    document.body.classList.toggle('modal-open', anyOpen);
  }

  function renderAll() {
    renderHeader();
    renderBoard();
    renderTurnModal();
  }

  // Действия
  function openCard(themeId, slotIndex, trackId) {
    if (state.played[trackId] || state.skipped[trackId] || state.finished) return;
    if (isThemeLockedForCurrentGuesser(themeId)) {
      showToast('Эта тема уже сыграна в короткой партии');
      return;
    }

    answerRevealed = false;
    isSubmittingTurn = false;
    resetStopwatch();
    state.activeCard = { themeId, slotIndex, trackId };
    saveState();
    renderAll();
  }

  function closeCardWithoutPenalty() {
    stopStopwatch();
    answerRevealed = false;
    isSubmittingTurn = false;
    state.activeCard = null;
    saveState();
    renderAll();
  }

  function skipBrokenCard() {
    if (!state.activeCard || isSubmittingTurn) return;
    const { trackId } = state.activeCard;
    state.history.push(cloneSnapshot());
    state.skipped[trackId] = true;
    stopStopwatch();
    answerRevealed = false;
    state.activeCard = null;
    saveState();
    renderAll();
    showToast('Кассета пропущена — можно выбрать другую без потери хода');
  }

  function submitTurn(guessed) {
    if (isSubmittingTurn || !state.activeCard) return;
    const { themeId, trackId } = state.activeCard;
    if (state.played[trackId]) return;

    // Защита от двойного клика
    isSubmittingTurn = true;
    els.guessedBtn.disabled = true;
    els.missedBtn.disabled = true;
    stopStopwatch();

    const guesserId = state.currentGuesser;
    const points = guessed ? getSelectedPoints() : 0;

    state.history.push(cloneSnapshot());

    state.played[trackId] = {
      guesser: guesserId,
      guessed: Boolean(guessed),
      points
    };
    state.turns[guesserId] += 1;
    if (guessed) {
      state.scores[guesserId] += points;
      state.guessedCount[guesserId] += 1;
    }

    if (state.mode === 'short') {
      if (!state.shortUsedThemes[guesserId].includes(themeId)) {
        state.shortUsedThemes[guesserId].push(themeId);
      }
    }

    // Меняем роли и всегда скрываем ответ для следующего хода
    state.currentGuesser = otherPlayer(guesserId);
    state.activeCard = null;
    answerRevealed = false;

    const endedNow = isBoardExhausted();
    if (endedNow) {
      state.finished = true;
    }

    saveState();
    renderAll();

    const pName = PLAYERS[guesserId].name;
    if (guessed) {
      showToast(`${pName}: +${points} ${pluralize(points, 'балл', 'балла', 'баллов')}!`);
    } else {
      showToast(`${pName}: мимо (0)`);
    }

    if (endedNow) {
      setTimeout(() => openFinale(), 280);
    }

    setTimeout(() => {
      isSubmittingTurn = false;
    }, 220);
  }

  function undoLastTurn() {
    if (state.history.length === 0) return;
    const prev = state.history.pop();
    state.currentGuesser = prev.currentGuesser;
    state.scores = prev.scores;
    state.turns = prev.turns;
    state.guessedCount = prev.guessedCount;
    state.played = prev.played;
    state.skipped = prev.skipped;
    state.shortUsedThemes = prev.shortUsedThemes;
    state.finished = prev.finished;
    state.activeCard = null;
    answerRevealed = false;
    isSubmittingTurn = false;
    stopStopwatch();
    closeFinale();
    saveState();
    renderAll();
    showToast('Последний ход отменён');
  }

  function setStarter(playerId) {
    if (getTotalTurnsPlayed() > 0 || state.history.length > 0) return;
    state.starter = playerId;
    state.currentGuesser = playerId;
    saveState();
    renderAll();
  }

  function setMode(newMode) {
    if (state.mode === newMode) return;
    if (getTotalTurnsPlayed() > 0) {
      openConfirmDialog({
        title: newMode === 'short' ? 'Переключить на короткую партию?' : 'Переключить на свободный режим?',
        desc:
          newMode === 'short'
            ? 'Короткая партия — 10 кассет (по одной из каждой темы каждому). Текущий прогресс начнётся заново.'
            : 'В свободном режиме можно сыграть все 40 кассет или подвести итог в любой момент. Текущие очки сохранятся.',
        okLabel: 'Переключить',
        onConfirm: () => {
          if (newMode === 'short') {
            state = createInitialState({ starter: state.starter, mode: 'short', scoring: state.scoring });
            answerRevealed = false;
            saveState();
            renderAll();
            showToast('Короткая партия (10 кассет) началась');
          } else {
            state.mode = 'free';
            state.finished = false;
            saveState();
            renderAll();
            showToast('Свободный режим: все 40 кассет');
          }
        }
      });
      return;
    }

    state.mode = newMode;
    state.finished = false;
    saveState();
    renderAll();
    showToast(newMode === 'short' ? 'Короткая партия: 10 кассет' : 'Свободный режим: все 40 кассет');
  }

  function setScoring(newScoring) {
    if (state.scoring === newScoring) return;
    state.scoring = newScoring;
    saveState();
    renderAll();
    showToast(
      newScoring === 'speed'
        ? 'Подсчёт на скорость: быстрее ответ — больше баллов'
        : 'Классический подсчёт: +1 за каждый правильный ответ'
    );
  }

  function requestReset() {
    openConfirmDialog({
      title: 'Начать игру заново?',
      desc: 'Счёт обнулится, а песни внутри всех пяти тем снова перемешаются.',
      okLabel: 'Да, заново',
      onConfirm: () => {
        stopStopwatch();
        closeFinale();
        answerRevealed = false;
        isSubmittingTurn = false;
        state = createInitialState({
          starter: state.starter,
          mode: state.mode,
          scoring: state.scoring
        });
        saveState();
        renderAll();
        showToast('Новая партия! Кассеты перемешаны');
      }
    });
  }

  function requestFinish() {
    if (getTotalTurnsPlayed() === 0) {
      showToast('Сыграйте хотя бы один ход, чтобы подвести итог');
      return;
    }

    const diff = Math.abs(state.turns.polina - state.turns.sasha);
    if (diff > 0 && !isBoardExhausted()) {
      const lagging = state.turns.polina < state.turns.sasha ? PLAYERS.polina : PLAYERS.sasha;
      const pT = state.turns.polina;
      const sT = state.turns.sasha;
      openConfirmDialog({
        title: 'Неравное число ходов',
        desc: `У Полины ${pT} ${pluralize(pT, 'ход', 'хода', 'ходов')}, у Саши ${sT}. Лучше дать ${lagging.dative} доиграть ещё ${diff} ${pluralize(diff, 'ход', 'хода', 'ходов')} для честного итога.`,
        cancelLabel: 'Доиграть ход',
        okLabel: 'Всё равно подвести итог',
        onConfirm: () => {
          state.finished = true;
          saveState();
          renderHeader();
          renderBoard();
          openFinale();
        }
      });
      return;
    }

    state.finished = true;
    saveState();
    renderHeader();
    renderBoard();
    openFinale();
  }

  // Диалог подтверждения
  function openConfirmDialog({ title, desc, cancelLabel = 'Отмена', okLabel = 'Да', onConfirm }) {
    els.confirmTitle.textContent = title;
    els.confirmDesc.textContent = desc;
    els.confirmCancelBtn.textContent = cancelLabel;
    els.confirmOkBtn.textContent = okLabel;
    confirmCallback = onConfirm;
    els.confirmModal.hidden = false;
    updateBodyScrollLock();
  }

  function closeConfirmDialog() {
    confirmCallback = null;
    els.confirmModal.hidden = true;
    updateBodyScrollLock();
  }

  // Финал + конфетти
  function openFinale() {
    const pScore = state.scores.polina;
    const sScore = state.scores.sasha;

    els.finaleScorePolina.textContent = String(pScore);
    els.finaleScoreSasha.textContent = String(sScore);
    els.finaleStatsPolina.textContent = `${state.guessedCount.polina} из ${state.turns.polina} угадано`;
    els.finaleStatsSasha.textContent = `${state.guessedCount.sasha} из ${state.turns.sasha} угадано`;

    els.finalePolinaBox.classList.toggle('is-winner', pScore > sScore);
    els.finaleSashaBox.classList.toggle('is-winner', sScore > pScore);

    if (pScore > sScore) {
      els.finaleCrown.textContent = '👑';
      els.finaleTitle.textContent = 'Победила Полина!';
      els.finaleSubtitle.textContent = 'С Новым годом! Отличный музыкальный слух!';
    } else if (sScore > pScore) {
      els.finaleCrown.textContent = '👑';
      els.finaleTitle.textContent = 'Победил Саша!';
      els.finaleSubtitle.textContent = 'С Новым годом! Отличный музыкальный слух!';
    } else {
      els.finaleCrown.textContent = '🥂';
      els.finaleTitle.textContent = 'Ничья!';
      els.finaleSubtitle.textContent = 'Идеальный баланс на Новый год — победила музыка!';
    }

    els.finaleModal.hidden = false;
    updateBodyScrollLock();
    startConfetti();
  }

  function closeFinale() {
    els.finaleModal.hidden = true;
    stopConfetti();
    updateBodyScrollLock();
  }

  function startConfetti() {
    stopConfetti();
    const canvas = els.confettiCanvas;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();

    const palette = ['#ffd166', '#ff4d6d', '#2ec4b6', '#4cc9f0', '#c77dff', '#ffffff'];
    const particles = Array.from({ length: 75 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * -canvas.height,
      w: 6 + Math.random() * 6,
      h: 4 + Math.random() * 5,
      color: palette[Math.floor(Math.random() * palette.length)],
      vx: (Math.random() - 0.5) * 1.6,
      vy: 1.6 + Math.random() * 2.4,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.14
    }));

    const loop = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.angle += p.spin;
        if (p.y > canvas.height + 20) {
          p.y = -15;
          p.x = Math.random() * canvas.width;
        }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });
      confettiAnimId = requestAnimationFrame(loop);
    };

    confettiAnimId = requestAnimationFrame(loop);
  }

  function stopConfetti() {
    if (confettiAnimId !== null) {
      cancelAnimationFrame(confettiAnimId);
      confettiAnimId = null;
    }
  }

  // Слушатели событий
  els.starterPolina.addEventListener('click', () => setStarter('polina'));
  els.starterSasha.addEventListener('click', () => setStarter('sasha'));
  els.modeFree.addEventListener('click', () => setMode('free'));
  els.modeShort.addEventListener('click', () => setMode('short'));
  els.scoringSpeed.addEventListener('click', () => setScoring('speed'));
  els.scoringClassic.addEventListener('click', () => setScoring('classic'));

  els.undoBtn.addEventListener('click', undoLastTurn);
  els.finishBtn.addEventListener('click', requestFinish);
  els.resetBtn.addEventListener('click', requestReset);

  els.cancelCardBtn.addEventListener('click', closeCardWithoutPenalty);
  els.skipBrokenBtn.addEventListener('click', skipBrokenCard);
  els.searchAltBtn.addEventListener('click', () => {
    if (!state.activeCard) return;
    const track = TRACK_BY_ID.get(state.activeCard.trackId);
    const theme = THEME_BY_ID.get(state.activeCard.themeId);
    if (!track || !theme) return;
    const searchQuery = theme.isCinema
      ? `${track.answer} ${track.artist.replace(/·/g, ' ')} soundtrack`
      : `${track.artist} ${track.answer}`;
    const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(searchQuery)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  });

  els.stopwatchToggleBtn.addEventListener('click', toggleStopwatch);
  els.stopwatchResetBtn.addEventListener('click', resetStopwatch);

  els.speedTiers.addEventListener('click', (e) => {
    const btn = e.target.closest('.tier-btn');
    if (!btn) return;
    stopStopwatch();
    selectedTierIndex = Number(btn.dataset.tier);
    updateSpeedTierUI();
  });

  els.revealAnswerBtn.addEventListener('click', () => {
    if (!state.activeCard) return;
    const track = TRACK_BY_ID.get(state.activeCard.trackId);
    const theme = THEME_BY_ID.get(state.activeCard.themeId);
    if (!track || !theme) return;
    answerRevealed = true;
    renderAnswerVisibility(track, theme);
  });

  els.hideAnswerBtn.addEventListener('click', () => {
    if (!state.activeCard) return;
    const track = TRACK_BY_ID.get(state.activeCard.trackId);
    const theme = THEME_BY_ID.get(state.activeCard.themeId);
    if (!track || !theme) return;
    answerRevealed = false;
    renderAnswerVisibility(track, theme);
  });

  els.guessedBtn.addEventListener('click', () => submitTurn(true));
  els.missedBtn.addEventListener('click', () => submitTurn(false));

  els.confirmCancelBtn.addEventListener('click', closeConfirmDialog);
  els.confirmOkBtn.addEventListener('click', () => {
    const cb = confirmCallback;
    closeConfirmDialog();
    if (typeof cb === 'function') cb();
  });

  els.finaleNewGameBtn.addEventListener('click', () => {
    closeFinale();
    answerRevealed = false;
    isSubmittingTurn = false;
    state = createInitialState({
      starter: state.starter,
      mode: state.mode,
      scoring: state.scoring
    });
    saveState();
    renderAll();
    showToast('Новая партия! Кассеты перемешаны');
  });

  els.finaleBackBtn.addEventListener('click', () => {
    closeFinale();
    if (!isBoardExhausted()) {
      state.finished = false;
      saveState();
      renderAll();
    }
  });

  // При возврате с YouTube / другой вкладки ответ снова скрыт!
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && state.activeCard && answerRevealed) {
      answerRevealed = false;
      const track = TRACK_BY_ID.get(state.activeCard.trackId);
      const theme = THEME_BY_ID.get(state.activeCard.themeId);
      if (track && theme) {
        renderAnswerVisibility(track, theme);
      }
    }
  });

  // Escape закрывает подтверждение
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!els.confirmModal.hidden) {
        closeConfirmDialog();
      }
    }
  });

  // Старт
  initGarland();
  renderAll();
})();
