(function () {
  const SIZE = 10;
  const WORD_BANK = ['ARCADE','PIXEL','JOYSTICK','COMBO','LEVEL','SCORE','RETRO','BONUS','QUEST','TOKEN','WINNER','PLAYER'];
  const WORDS_PER_GAME = 8;

  const boardEl = document.getElementById('board');
  const wordListEl = document.getElementById('word-list');
  const foundCountEl = document.getElementById('found-count');
  const timeEl = document.getElementById('time');
  const statusEl = document.getElementById('status');
  const newGameBtn = document.getElementById('new-game');

  boardEl.style.gridTemplateColumns = `repeat(${SIZE}, 34px)`;
  boardEl.style.gridTemplateRows = `repeat(${SIZE}, 34px)`;

  const DIRS = [
    [0,1],[0,-1],[1,0],[-1,0],[1,1],[1,-1],[-1,1],[-1,-1]
  ];

  let grid = [];
  let placedWords = []; // {word, cells:[[r,c],...]}
  let foundWords = new Set();
  let selecting = false;
  let selection = [];
  let firstTapCell = null;
  let timerId = null;
  let seconds = 0;

  function formatTime(s) {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, '0')}`;
  }
  function startTimer() {
    stopTimer(); seconds = 0; timeEl.textContent = formatTime(seconds);
    timerId = setInterval(() => { seconds++; timeEl.textContent = formatTime(seconds); }, 1000);
  }
  function stopTimer() { if (timerId) clearInterval(timerId); timerId = null; }

  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function emptyGrid() {
    return Array.from({ length: SIZE }, () => Array(SIZE).fill(''));
  }

  function tryPlaceWord(word) {
    const attempts = 60;
    for (let a = 0; a < attempts; a++) {
      const dir = DIRS[Math.floor(Math.random() * DIRS.length)];
      const row = Math.floor(Math.random() * SIZE);
      const col = Math.floor(Math.random() * SIZE);
      const endRow = row + dir[0] * (word.length - 1);
      const endCol = col + dir[1] * (word.length - 1);
      if (endRow < 0 || endRow >= SIZE || endCol < 0 || endCol >= SIZE) continue;

      const cells = [];
      let ok = true;
      for (let i = 0; i < word.length; i++) {
        const r = row + dir[0] * i, c = col + dir[1] * i;
        const existing = grid[r][c];
        if (existing !== '' && existing !== word[i]) { ok = false; break; }
        cells.push([r, c]);
      }
      if (!ok) continue;

      cells.forEach(([r, c], i) => { grid[r][c] = word[i]; });
      return cells;
    }
    return null;
  }

  function generatePuzzle() {
    grid = emptyGrid();
    placedWords = [];
    const words = shuffle(WORD_BANK).slice(0, WORDS_PER_GAME).sort((a,b) => b.length - a.length);
    words.forEach(word => {
      const cells = tryPlaceWord(word);
      if (cells) placedWords.push({ word, cells });
    });
    // fill remaining blanks with random letters
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (!grid[r][c]) grid[r][c] = alphabet[Math.floor(Math.random() * alphabet.length)];
      }
    }
  }

  function buildBoard() {
    boardEl.innerHTML = '';
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const cell = document.createElement('div');
        cell.className = 'cell';
        cell.dataset.row = r;
        cell.dataset.col = c;
        cell.textContent = grid[r][c];
        cell.addEventListener('mousedown', () => startSelect(r, c));
        cell.addEventListener('mouseenter', () => moveSelect(r, c));
        cell.addEventListener('click', () => tapSelect(r, c));
        boardEl.appendChild(cell);
      }
    }
  }

  function buildWordList() {
    wordListEl.innerHTML = '';
    placedWords.forEach(({ word }) => {
      const li = document.createElement('li');
      li.textContent = word;
      li.dataset.word = word;
      wordListEl.appendChild(li);
    });
    foundCountEl.textContent = `0 / ${placedWords.length}`;
  }

  function cellEl(r, c) {
    return boardEl.children[r * SIZE + c];
  }

  function clearSelectingHighlight() {
    [...boardEl.querySelectorAll('.cell.selecting')].forEach(el => el.classList.remove('selecting'));
  }

  function cellsInLine(r1, c1, r2, c2) {
    const dr = r2 - r1, dc = c2 - c1;
    const steps = Math.max(Math.abs(dr), Math.abs(dc));
    if (steps === 0) return [[r1, c1]];
    const stepR = dr === 0 ? 0 : dr / Math.abs(dr);
    const stepC = dc === 0 ? 0 : dc / Math.abs(dc);
    // only allow straight rows/cols/diagonals
    if (!(dr === 0 || dc === 0 || Math.abs(dr) === Math.abs(dc))) return null;
    const cells = [];
    for (let i = 0; i <= steps; i++) {
      cells.push([r1 + stepR * i, c1 + stepC * i]);
    }
    return cells;
  }

  function highlightSelection(cells) {
    clearSelectingHighlight();
    cells.forEach(([r, c]) => cellEl(r, c).classList.add('selecting'));
  }

  function startSelect(r, c) {
    selecting = true;
    selection = [[r, c]];
    highlightSelection(selection);
  }

  function moveSelect(r, c) {
    if (!selecting) return;
    const [r1, c1] = selection[0];
    const line = cellsInLine(r1, c1, r, c);
    if (line) { selection = line; highlightSelection(selection); }
  }

  document.addEventListener('mouseup', () => {
    if (selecting) { finishSelection(); selecting = false; }
  });

  function tapSelect(r, c) {
    // touch-friendly fallback: tap first cell, tap last cell
    if (!firstTapCell) {
      firstTapCell = [r, c];
      clearSelectingHighlight();
      cellEl(r, c).classList.add('selecting');
      return;
    }
    const [r1, c1] = firstTapCell;
    const line = cellsInLine(r1, c1, r, c);
    if (line) {
      selection = line;
      highlightSelection(selection);
      finishSelection();
    }
    firstTapCell = null;
  }

  function finishSelection() {
    if (selection.length < 2) { clearSelectingHighlight(); selection = []; return; }
    const selStr = selection.map(([r,c]) => grid[r][c]).join('');
    const selStrRev = selStr.split('').reverse().join('');

    const match = placedWords.find(pw => {
      if (foundWords.has(pw.word)) return false;
      if (pw.word !== selStr && pw.word !== selStrRev) return false;
      const pwCells = new Set(pw.cells.map(([r,c]) => `${r}-${c}`));
      const selCells = new Set(selection.map(([r,c]) => `${r}-${c}`));
      if (pwCells.size !== selCells.size) return false;
      for (const key of pwCells) if (!selCells.has(key)) return false;
      return true;
    });

    if (match) {
      foundWords.add(match.word);
      selection.forEach(([r, c]) => {
        const el = cellEl(r, c);
        el.classList.remove('selecting');
        el.classList.add('found');
      });
      const li = wordListEl.querySelector(`li[data-word="${match.word}"]`);
      if (li) li.classList.add('found');
      foundCountEl.textContent = `${foundWords.size} / ${placedWords.length}`;

      if (foundWords.size === placedWords.length) {
        stopTimer();
        statusEl.textContent = `All words found in ${formatTime(seconds)}! 🎉`;
        statusEl.style.color = 'var(--amber)';
      } else {
        statusEl.textContent = `Found "${match.word}"!`;
        statusEl.style.color = 'var(--cyan)';
      }
    } else {
      clearSelectingHighlight();
      statusEl.textContent = 'Not quite — try another line';
      statusEl.style.color = '';
    }
    selection = [];
  }

  function newGame() {
    foundWords = new Set();
    selection = [];
    firstTapCell = null;
    statusEl.textContent = 'Drag across letters to select a word';
    statusEl.style.color = '';
    generatePuzzle();
    buildBoard();
    buildWordList();
    startTimer();
  }

  newGameBtn.addEventListener('click', newGame);
  newGame();
})();
