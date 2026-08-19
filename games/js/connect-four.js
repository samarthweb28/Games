(function () {
  const ROWS = 6, COLS = 7;
  const boardEl = document.getElementById('board');
  const colsEl = document.getElementById('cols');
  const statusEl = document.getElementById('status');
  const chip1 = document.getElementById('chip-1');
  const chip2 = document.getElementById('chip-2');
  const score1El = document.getElementById('score-1');
  const score2El = document.getElementById('score-2');
  const resetRoundBtn = document.getElementById('reset-round');
  const resetMatchBtn = document.getElementById('reset-match');

  boardEl.style.gridTemplateRows = `repeat(${ROWS}, 44px)`;
  colsEl.style.gridTemplateColumns = `repeat(${COLS}, 44px)`;
  colsEl.style.display = 'grid';

  let grid; // grid[row][col] = 0 empty, 1 or 2
  let current = 1;
  let gameOver = false;
  let scores = { 1: 0, 2: 0 };
  let starter = 1;

  function emptyGrid() {
    return Array.from({ length: ROWS }, () => Array(COLS).fill(0));
  }

  function buildDom() {
    colsEl.innerHTML = '';
    for (let c = 0; c < COLS; c++) {
      const btn = document.createElement('button');
      btn.className = 'btn-sm';
      btn.style.padding = '6px 0';
      btn.textContent = '▼';
      btn.setAttribute('aria-label', `Drop in column ${c + 1}`);
      btn.addEventListener('click', () => handleDrop(c));
      colsEl.appendChild(btn);
    }
    boardEl.innerHTML = '';
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const cell = document.createElement('div');
        cell.className = 'cell';
        cell.dataset.row = r;
        cell.dataset.col = c;
        cell.addEventListener('click', () => handleDrop(c));
        boardEl.appendChild(cell);
      }
    }
  }

  function render() {
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const idx = r * COLS + c;
        const cellEl = boardEl.children[idx];
        cellEl.className = 'cell' + (grid[r][c] === 1 ? ' p1' : grid[r][c] === 2 ? ' p2' : '');
      }
    }
    chip1.classList.toggle('active', current === 1 && !gameOver);
    chip2.classList.toggle('active', current === 2 && !gameOver);
    score1El.textContent = scores[1];
    score2El.textContent = scores[2];
  }

  function lowestEmptyRow(col) {
    for (let r = ROWS - 1; r >= 0; r--) {
      if (grid[r][col] === 0) return r;
    }
    return -1;
  }

  function checkWinner(row, col, player) {
    const dirs = [[0,1],[1,0],[1,1],[1,-1]];
    for (const [dr, dc] of dirs) {
      let count = 1;
      let r = row + dr, c = col + dc;
      while (r >= 0 && r < ROWS && c >= 0 && c < COLS && grid[r][c] === player) { count++; r += dr; c += dc; }
      r = row - dr; c = col - dc;
      while (r >= 0 && r < ROWS && c >= 0 && c < COLS && grid[r][c] === player) { count++; r -= dr; c -= dc; }
      if (count >= 4) return true;
    }
    return false;
  }

  function boardFull() {
    return grid[0].every(v => v !== 0);
  }

  function handleDrop(col) {
    if (gameOver) return;
    const row = lowestEmptyRow(col);
    if (row === -1) return; // column full

    grid[row][col] = current;
    render();

    if (checkWinner(row, col, current)) {
      gameOver = true;
      scores[current]++;
      statusEl.textContent = `Player ${current} connects four!`;
      statusEl.classList.add('win');
      starter = current === 1 ? 2 : 1;
      render();
      return;
    }

    if (boardFull()) {
      gameOver = true;
      statusEl.textContent = "It's a tie!";
      statusEl.classList.add('win');
      return;
    }

    current = current === 1 ? 2 : 1;
    statusEl.textContent = `Player ${current}'s turn`;
  }

  function newRound() {
    grid = emptyGrid();
    current = starter;
    gameOver = false;
    statusEl.classList.remove('win');
    statusEl.textContent = `Player ${current}'s turn`;
    render();
  }

  function resetMatch() {
    scores = { 1: 0, 2: 0 };
    starter = 1;
    newRound();
  }

  resetRoundBtn.addEventListener('click', newRound);
  resetMatchBtn.addEventListener('click', resetMatch);

  buildDom();
  grid = emptyGrid();
  render();
  statusEl.textContent = `Player ${current}'s turn`;
})();
