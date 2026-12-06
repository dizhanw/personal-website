/* Original, dependency-free Minesweeper engine and accessible browser controller. */
(() => {
  'use strict';

  const LEVELS = Object.freeze({
    beginner: Object.freeze({ rows: 9, columns: 9, mines: 10 }),
    intermediate: Object.freeze({ rows: 16, columns: 16, mines: 40 }),
    expert: Object.freeze({ rows: 16, columns: 30, mines: 99 }),
  });
  const STORAGE_KEY = 'portfolio.minesweeper';
  const MAX_SECONDS = 31536000;
  const validSeconds = (value) => Number.isInteger(value) && value >= 0 && value <= MAX_SECONDS;

  class Game {
    constructor({ rows = 16, columns = 16, mines = 40, random = Math.random, previousLayout = '' } = {}) {
      if (![rows, columns, mines].every(Number.isInteger) || rows < 4 || columns < 4
        || rows > 64 || columns > 64 || mines < 1 || mines > rows * columns - 9
        || typeof random !== 'function') throw new RangeError('Invalid board configuration');
      Object.assign(this, { rows, columns, mines, random, previousLayout });
      this.cells = Array.from({ length: rows * columns }, () => ({ mine: false, adjacent: 0, revealed: false, flagged: false }));
      this.state = 'ready';
      this.flags = 0;
      this.opened = 0;
      this.exploded = -1;
    }

    snapshot() {
      return { rows: this.rows, columns: this.columns, mines: this.mines, state: this.state, exploded: this.exploded,
        mineCells: this.cells.flatMap((cell, index) => cell.mine ? [index] : []),
        revealed: this.cells.flatMap((cell, index) => cell.revealed ? [index] : []),
        flagged: this.cells.flatMap((cell, index) => cell.flagged ? [index] : []) };
    }

    static restore(data, configuration) {
      if (!data || data.rows !== configuration.rows || data.columns !== configuration.columns || data.mines !== configuration.mines
        || !['ready', 'playing', 'won', 'lost'].includes(data.state)) throw new TypeError('Invalid saved game');
      const game = new Game(configuration);
      for (const [key, property] of [['mineCells', 'mine'], ['revealed', 'revealed'], ['flagged', 'flagged']]) {
        const values = data[key];
        if (!Array.isArray(values) || values.length > game.cells.length || new Set(values).size !== values.length
          || !values.every((index) => game.valid(index))) throw new TypeError('Invalid saved cells');
        values.forEach((index) => { game.cells[index][property] = true; });
      }
      game.state = data.state;
      game.exploded = data.exploded;
      game.flags = data.flagged.length;
      game.opened = game.cells.filter((cell) => cell.revealed && !cell.mine).length;
      game.cells.forEach((cell, index) => { cell.adjacent = game.neighbors(index).filter((neighbor) => game.cells[neighbor].mine).length; });
      const safeCount = game.cells.length - game.mines;
      const revealedMines = game.cells.filter((cell) => cell.mine && cell.revealed).length;
      if (game.flags > game.mines || game.cells.some((cell) => cell.flagged && cell.revealed && !(cell.mine && game.state === 'lost'))
        || (game.state !== 'lost' && game.exploded !== -1)
        || (game.state === 'ready' && (data.mineCells.length || game.opened))
        || (game.state !== 'ready' && data.mineCells.length !== game.mines)
        || (game.state === 'playing' && (!game.opened || game.opened >= safeCount || revealedMines))
        || (game.state === 'won' && (game.opened !== safeCount || game.flags !== game.mines || revealedMines || game.cells.some((cell) => cell.mine && !cell.flagged)))
        || (game.state === 'lost' && (!game.valid(game.exploded) || !game.cells[game.exploded].mine || revealedMines !== game.mines))) {
        throw new TypeError('Inconsistent saved game');
      }
      return game;
    }

    get finished() { return this.state === 'won' || this.state === 'lost'; }
    get signature() { return this.cells.flatMap((cell, index) => cell.mine ? [index] : []).join(','); }
    valid(index) { return Number.isInteger(index) && index >= 0 && index < this.cells.length; }

    neighbors(index) {
      if (!this.valid(index)) return [];
      const row = Math.floor(index / this.columns);
      const column = index % this.columns;
      const result = [];
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const y = row + dy;
          const x = column + dx;
          if ((dx || dy) && y >= 0 && y < this.rows && x >= 0 && x < this.columns) result.push(y * this.columns + x);
        }
      }
      return result;
    }

    placeMines(firstIndex) {
      const safe = new Set([firstIndex, ...this.neighbors(firstIndex)]);
      const candidates = this.cells.flatMap((_, index) => safe.has(index) ? [] : [index]);
      for (let index = candidates.length - 1; index > 0; index--) {
        const swap = Math.floor(this.random() * (index + 1));
        [candidates[index], candidates[swap]] = [candidates[swap], candidates[index]];
      }
      const selected = candidates.slice(0, this.mines);
      // Even an unlikely repeated shuffle must differ from the last played board.
      if ([...selected].sort((a, b) => a - b).join(',') === this.previousLayout) selected[selected.length - 1] = candidates[this.mines];
      selected.forEach((index) => { this.cells[index].mine = true; });
      this.cells.forEach((cell, index) => { cell.adjacent = this.neighbors(index).filter((neighbor) => this.cells[neighbor].mine).length; });
      this.state = 'playing';
    }

    toggleFlag(index) {
      if (!this.valid(index) || this.finished || this.cells[index].revealed) return false;
      const cell = this.cells[index];
      if (!cell.flagged && this.flags === this.mines) return false;
      cell.flagged = !cell.flagged;
      this.flags += cell.flagged ? 1 : -1;
      return true;
    }

    reveal(index) {
      if (!this.valid(index) || this.finished || this.cells[index].flagged || this.cells[index].revealed) return false;
      if (this.state === 'ready') this.placeMines(index);
      if (this.cells[index].mine) {
        this.state = 'lost';
        this.exploded = index;
        this.cells.forEach((cell) => { if (cell.mine) cell.revealed = true; });
        return true;
      }
      const queue = [index];
      while (queue.length) {
        const next = queue.pop();
        const cell = this.cells[next];
        if (cell.revealed || cell.flagged || cell.mine) continue;
        cell.revealed = true;
        this.opened++;
        if (cell.adjacent === 0) queue.push(...this.neighbors(next));
      }
      if (this.opened === this.cells.length - this.mines) {
        this.state = 'won';
        this.cells.forEach((cell) => { if (cell.mine) cell.flagged = true; });
        this.flags = this.mines;
      }
      return true;
    }

    chord(index) {
      if (!this.valid(index) || this.finished || !this.cells[index].revealed || this.cells[index].adjacent === 0) return false;
      const neighbors = this.neighbors(index);
      if (neighbors.filter((neighbor) => this.cells[neighbor].flagged).length !== this.cells[index].adjacent) return false;
      let changed = false;
      for (const neighbor of neighbors) {
        changed = this.reveal(neighbor) || changed;
        if (this.finished) break;
      }
      return changed;
    }
  }

  function readSavedState(storage) {
    const result = { level: 'intermediate', game: null, elapsed: 0, records: {}, flagMode: false, focusIndex: 0, previousLayout: '' };
    try {
      const raw = storage?.getItem(STORAGE_KEY);
      if (!raw || raw.length > 20000) return result;
      const data = JSON.parse(raw);
      if (!data || data.version !== 1 || !Object.hasOwn(LEVELS, data.level)) return result;
      result.level = data.level;
      for (const key of Object.keys(LEVELS)) {
        if (data.records && validSeconds(data.records[key])) result.records[key] = data.records[key];
      }
      const game = Game.restore(data.game, LEVELS[result.level]);
      if (!validSeconds(data.elapsed) || (game.state === 'ready' && data.elapsed !== 0)) return result;
      result.game = game;
      result.elapsed = data.elapsed;
      result.flagMode = data.flagMode === true;
      result.focusIndex = game.valid(data.focusIndex) ? data.focusIndex : 0;
      if (typeof data.previousLayout === 'string' && data.previousLayout.length <= 2000
        && /^(?:\d{1,3},)*\d{1,3}$/.test(data.previousLayout)
        && data.previousLayout.split(',').every((value) => game.valid(Number(value)))) result.previousLayout = data.previousLayout;
    } catch {
      // Malformed data or denied storage must never prevent a fresh game.
    }
    return result;
  }

  function mount(host, { text, locale, storage }) {
    if (storage === undefined) { try { storage = window.localStorage; } catch { /* In-memory play remains available. */ } }
    const board = host.querySelector('[data-game-board]');
    const viewport = host.querySelector('[data-game-viewport]');
    const message = host.querySelector('[data-game-message]');
    const mineCount = host.querySelector('[data-game-mines]');
    const time = host.querySelector('[data-game-time]');
    const newButton = host.querySelector('[data-game-new]');
    const flagButton = host.querySelector('[data-game-flag-mode]');
    const levelSelect = host.querySelector('[data-game-level]');
    const difficulty = host.querySelector('[data-game-difficulty]');
    const record = host.querySelector('[data-game-record]');
    const storageNote = host.querySelector('[data-game-storage]');
    host.querySelector('[data-game-fallback]').hidden = true;
    const saved = readSavedState(storage);
    let level = saved.level;
    let game = saved.game || new Game(LEVELS[level]);
    const records = saved.records;
    let previousLayout = saved.previousLayout;
    let flagMode = saved.flagMode;
    let focusIndex = saved.focusIndex;
    let elapsed = saved.elapsed;
    let resumed = !!saved.game && game.state === 'playing';
    let canSave = !!storage;
    let active = false;
    let startedAt = null;
    let timer;
    const cells = [];

    function format(key, values) {
      return Object.entries(values).reduce((result, [name, value]) => result.replaceAll('{' + name + '}', String(value)), text(key));
    }
    const number = (value) => new Intl.NumberFormat(locale(), { useGrouping: false }).format(value);

    function updateTime() {
      if (startedAt !== null) elapsed = Math.min(MAX_SECONDS, Math.floor((Date.now() - startedAt) / 1000));
      time.textContent = new Intl.NumberFormat(locale(), { minimumIntegerDigits: 3, useGrouping: false }).format(elapsed);
    }

    function save() {
      updateTime();
      try {
        if (!storage) throw new Error('Storage unavailable');
        storage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, level, game: game.snapshot(), elapsed,
          records, flagMode, focusIndex, previousLayout }));
        canSave = true;
      } catch { canSave = false; }
      storageNote.textContent = text(canSave ? (resumed ? 'gameRestored' : 'gameSaved') : 'gameStorageUnavailable');
    }

    function stopTimer() {
      updateTime();
      clearInterval(timer);
      timer = undefined;
      startedAt = null;
    }

    function startTimer() {
      if (timer !== undefined || !active || document.hidden || game.state !== 'playing') return;
      startedAt = Date.now() - elapsed * 1000;
      timer = setInterval(() => { updateTime(); if (elapsed % 5 === 0) save(); }, 1000);
    }

    function updateFocus(index, moveFocus = false) {
      if (cells[focusIndex]) { cells[focusIndex].tabIndex = -1; cells[focusIndex].dataset.current = 'false'; }
      focusIndex = index;
      cells[index].tabIndex = 0;
      cells[index].dataset.current = 'true';
      if (moveFocus) cells[index].focus();
    }

    function setMode(flag) {
      flagMode = flag;
      flagButton.setAttribute('aria-pressed', String(flagMode));
      flagButton.textContent = text(flagMode ? 'gameFlagMode' : 'gameOpenMode');
      flagButton.setAttribute('aria-label', text('gameModeLabel') + '. ' + flagButton.textContent);
      board.dataset.mode = flagMode ? 'flag' : 'open';
    }

    function render() {
      levelSelect.value = level;
      mineCount.textContent = number(game.mines - game.flags);
      difficulty.textContent = text({ beginner: 'gameBeginner', intermediate: 'gameIntermediate', expert: 'gameExpert' }[level]);
      setMode(flagMode);
      const label = format('gameBoardLabel', { rows: number(game.rows), columns: number(game.columns) });
      board.setAttribute('aria-label', label);
      viewport.setAttribute('aria-label', label);
      const status = text({ ready: 'gameReady', playing: 'gamePlaying', won: 'gameWon', lost: 'gameLost' }[game.state]);
      if (message.textContent !== status) message.textContent = status;
      message.dataset.state = game.state;
      const best = records[level];
      record.textContent = best === undefined ? text('gameNoRecord') : format('gameRecordTime', { seconds: number(best) });
      storageNote.textContent = text(canSave ? (resumed ? 'gameRestored' : 'gameSaved') : 'gameStorageUnavailable');
      cells.forEach((button, index) => {
        const cell = game.cells[index];
        const wrongFlag = game.state === 'lost' && cell.flagged && !cell.mine;
        button.textContent = wrongFlag ? '×' : cell.flagged ? '⚑' : cell.revealed && cell.mine ? '✹' : cell.revealed && cell.adjacent ? String(cell.adjacent) : '';
        button.className = 'mine-cell' + (cell.revealed ? ' is-open' : '') + (cell.flagged ? ' is-flagged' : '')
          + (wrongFlag ? ' is-wrong' : '') + (index === game.exploded ? ' is-exploded' : '');
        button.dataset.adjacent = cell.revealed ? String(cell.adjacent) : '';
        const state = wrongFlag ? text('gameWrongFlag') : cell.flagged ? text('gameFlagged')
          : cell.revealed && cell.mine ? text('gameMine') : cell.revealed && cell.adjacent
            ? format('gameAdjacent', { count: number(cell.adjacent) }) : cell.revealed ? text('gameEmpty') : text('gameCovered');
        button.setAttribute('aria-label', format('gameCellLabel', { row: number(Math.floor(index / game.columns) + 1), column: number(index % game.columns + 1), state }));
        button.setAttribute('aria-disabled', String(game.finished));
      });
      updateTime();
    }

    function buildBoard() {
      board.replaceChildren();
      cells.length = 0;
      board.dataset.level = level;
      board.setAttribute('aria-rowcount', String(game.rows));
      board.setAttribute('aria-colcount', String(game.columns));
      for (let row = 0; row < game.rows; row++) {
        const rowElement = document.createElement('div');
        rowElement.className = 'mine-row';
        rowElement.setAttribute('role', 'row');
        rowElement.setAttribute('aria-rowindex', String(row + 1));
        for (let column = 0; column < game.columns; column++) {
          const wrapper = document.createElement('div');
          wrapper.setAttribute('role', 'gridcell');
          wrapper.setAttribute('aria-colindex', String(column + 1));
          const button = document.createElement('button');
          button.type = 'button';
          button.tabIndex = -1;
          button.dataset.cell = String(row * game.columns + column);
          wrapper.append(button); rowElement.append(wrapper); cells.push(button);
        }
        board.append(rowElement);
      }
      const selected = focusIndex;
      focusIndex = 0;
      updateFocus(selected);
    }

    function act(index, flag = false) {
      updateFocus(index);
      const changed = flag ? game.toggleFlag(index) : game.cells[index].revealed ? game.chord(index) : game.reveal(index);
      if (!changed) return;
      if (game.finished) {
        stopTimer();
        if (game.state === 'won' && (records[level] === undefined || elapsed < records[level])) records[level] = elapsed;
      } else startTimer();
      save();
      render();
    }

    function newGame(focus = false, nextLevel = level) {
      const changedLevel = level !== nextLevel;
      previousLayout = level === nextLevel ? (game.state === 'ready' ? previousLayout : game.signature) : '';
      stopTimer();
      level = nextLevel;
      elapsed = 0; flagMode = false; resumed = false;
      game = new Game({ ...LEVELS[level], previousLayout });
      if (changedLevel) { focusIndex = 0; buildBoard(); }
      updateFocus(0, focus);
      save(); render();
    }

    board.addEventListener('click', (event) => {
      const button = event.target.closest('[data-cell]');
      if (button && board.contains(button)) act(Number(button.dataset.cell), flagMode || event.shiftKey);
    });
    board.addEventListener('contextmenu', (event) => {
      const button = event.target.closest('[data-cell]');
      if (button && board.contains(button)) { event.preventDefault(); act(Number(button.dataset.cell), true); }
    });
    board.addEventListener('keydown', (event) => {
      const button = event.target.closest('[data-cell]');
      if (!button || event.metaKey || event.ctrlKey || event.altKey) return;
      const index = Number(button.dataset.cell), columns = game.columns;
      const row = Math.floor(index / columns), column = index % columns;
      const destinations = { ArrowLeft: row * columns + Math.max(0, column - 1), ArrowRight: row * columns + Math.min(columns - 1, column + 1),
        ArrowUp: Math.max(0, row - 1) * columns + column, ArrowDown: Math.min(game.rows - 1, row + 1) * columns + column,
        Home: row * columns, End: row * columns + columns - 1 };
      if (Object.hasOwn(destinations, event.key)) { event.preventDefault(); updateFocus(destinations[event.key], true); }
      else if (event.key === ' ' || event.key.toLowerCase() === 'f') { event.preventDefault(); act(index, true); }
      else if (event.key === 'Enter') { event.preventDefault(); act(index); }
    });
    [newButton, flagButton, levelSelect].forEach((button) => { button.disabled = false; });
    newButton.addEventListener('click', () => newGame(true));
    levelSelect.addEventListener('change', () => { if (Object.hasOwn(LEVELS, levelSelect.value)) newGame(false, levelSelect.value); });
    flagButton.addEventListener('click', () => { setMode(!flagMode); save(); });
    host.addEventListener('keydown', (event) => {
      if (host.closest('section').hidden || event.repeat || event.metaKey || event.ctrlKey || event.altKey
        || event.target.closest('input, textarea, select, [contenteditable]')) return;
      if (event.code === 'KeyM' || event.key.toLowerCase() === 'm') { event.preventDefault(); setMode(!flagMode); save(); }
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopTimer(); else startTimer();
      save();
    });
    window.addEventListener('pagehide', () => { stopTimer(); save(); });
    buildBoard(); render(); save();
    return {
      refreshLanguage: render,
      setActive(value) { active = value; if (active) startTimer(); else stopTimer(); save(); },
    };
  }

  const api = { Game, LEVELS, readSavedState, mount };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else window.PortfolioMinesweeper = api;
})();
