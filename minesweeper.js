/* Original, dependency-free Minesweeper engine and accessible browser controller. */
(() => {
  'use strict';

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

  function mount(host, { text, locale }) {
    const board = host.querySelector('[data-game-board]');
    const message = host.querySelector('[data-game-message]');
    const mineCount = host.querySelector('[data-game-mines]');
    const time = host.querySelector('[data-game-time]');
    const newButton = host.querySelector('[data-game-new]');
    const flagButton = host.querySelector('[data-game-flag-mode]');
    host.querySelector('[data-game-fallback]').hidden = true;
    const cells = [];
    let game;
    let previousLayout = '';
    let flagMode = false;
    let focusIndex = 0;
    let startedAt = 0;
    let elapsed = 0;
    let timer;

    function format(key, values) {
      return Object.entries(values).reduce((result, [name, value]) => result.replaceAll('{' + name + '}', String(value)), text(key));
    }

    function updateTime() {
      if (startedAt) elapsed = Math.floor((Date.now() - startedAt) / 1000);
      time.textContent = new Intl.NumberFormat(locale(), { minimumIntegerDigits: 3, useGrouping: false }).format(elapsed);
    }

    function stopTimer() {
      updateTime();
      clearInterval(timer);
      timer = undefined;
      startedAt = 0;
    }

    function updateFocus(index, moveFocus = false) {
      cells[focusIndex].tabIndex = -1;
      cells[focusIndex].dataset.current = 'false';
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
      mineCount.textContent = new Intl.NumberFormat(locale()).format(game.mines - game.flags);
      setMode(flagMode);
      board.setAttribute('aria-label', text('gameBoardLabel'));
      const status = text({ ready: 'gameReady', playing: 'gamePlaying', won: 'gameWon', lost: 'gameLost' }[game.state]);
      if (message.textContent !== status) message.textContent = status;
      message.dataset.state = game.state;
      cells.forEach((button, index) => {
        const cell = game.cells[index];
        const wrongFlag = game.state === 'lost' && cell.flagged && !cell.mine;
        const display = wrongFlag ? '×' : cell.flagged ? '⚑' : cell.revealed && cell.mine ? '✹' : cell.revealed && cell.adjacent ? String(cell.adjacent) : '';
        button.textContent = display;
        button.className = 'mine-cell' + (cell.revealed ? ' is-open' : '') + (cell.flagged ? ' is-flagged' : '')
          + (wrongFlag ? ' is-wrong' : '') + (index === game.exploded ? ' is-exploded' : '');
        button.dataset.adjacent = String(cell.adjacent);
        const state = wrongFlag ? text('gameWrongFlag') : cell.flagged ? text('gameFlagged')
          : cell.revealed && cell.mine ? text('gameMine') : cell.revealed && cell.adjacent
            ? format('gameAdjacent', { count: cell.adjacent }) : cell.revealed ? text('gameEmpty') : text('gameCovered');
        const label = format('gameCellLabel', { row: Math.floor(index / game.columns) + 1, column: index % game.columns + 1, state });
        button.setAttribute('aria-label', label);
        button.setAttribute('aria-disabled', String(game.finished));
      });
      updateTime();
    }

    function act(index, flag = false) {
      updateFocus(index);
      const ready = game.state === 'ready';
      const changed = flag ? game.toggleFlag(index) : game.cells[index].revealed ? game.chord(index) : game.reveal(index);
      if (!changed) return;
      if (ready && game.state === 'playing') {
        startedAt = Date.now();
        timer = setInterval(updateTime, 1000);
      }
      if (game.finished) stopTimer();
      render();
    }

    function newGame(focus = false) {
      if (game && game.state !== 'ready') previousLayout = game.signature;
      stopTimer();
      elapsed = 0;
      flagMode = false;
      game = new Game({ previousLayout });
      updateFocus(0, focus);
      render();
    }

    for (let row = 0; row < 16; row++) {
      const rowElement = document.createElement('div');
      rowElement.className = 'mine-row';
      rowElement.setAttribute('role', 'row');
      rowElement.setAttribute('aria-rowindex', String(row + 1));
      for (let column = 0; column < 16; column++) {
        const wrapper = document.createElement('div');
        wrapper.setAttribute('role', 'gridcell');
        wrapper.setAttribute('aria-colindex', String(column + 1));
        const button = document.createElement('button');
        button.type = 'button';
        button.tabIndex = -1;
        button.dataset.cell = String(row * 16 + column);
        wrapper.append(button);
        rowElement.append(wrapper);
        cells.push(button);
      }
      board.append(rowElement);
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
      const index = Number(button.dataset.cell);
      const row = Math.floor(index / 16);
      const column = index % 16;
      const destinations = { ArrowLeft: row * 16 + Math.max(0, column - 1), ArrowRight: row * 16 + Math.min(15, column + 1),
        ArrowUp: Math.max(0, row - 1) * 16 + column, ArrowDown: Math.min(15, row + 1) * 16 + column,
        Home: row * 16, End: row * 16 + 15 };
      if (Object.hasOwn(destinations, event.key)) { event.preventDefault(); updateFocus(destinations[event.key], true); }
      else if (event.key === ' ' || event.key.toLowerCase() === 'f') { event.preventDefault(); act(index, true); }
      else if (event.key === 'Enter') { event.preventDefault(); act(index); }
    });
    newButton.disabled = false;
    flagButton.disabled = false;
    newButton.addEventListener('click', () => newGame(true));
    flagButton.addEventListener('click', () => setMode(!flagMode));
    // Physical KeyM also works with Russian/Kazakh keyboard layouts.
    host.addEventListener('keydown', (event) => {
      if (host.closest('section').hidden || event.repeat || event.metaKey || event.ctrlKey || event.altKey
        || event.target.closest('input, textarea, select, [contenteditable]')) return;
      if (event.code === 'KeyM' || event.key.toLowerCase() === 'm') {
        event.preventDefault();
        setMode(!flagMode);
      }
    });
    newGame();
    return { refreshLanguage: render };
  }

  const api = { Game, mount };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else window.PortfolioMinesweeper = api;
})();
