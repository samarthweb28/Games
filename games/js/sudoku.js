(function () {
  const boardEl = document.getElementById('board');
  const timeEl = document.getElementById('time');
  const givenEl = document.getElementById('given');
  const mistakesEl = document.getElementById('mistakes');
  const statusEl = document.getElementById('status');
  const checkBtn = document.getElementById('check');
  const newGameBtn = document.getElementById('new-game');
  const revealBtn = document.getElementById('reveal');
  const difficultyBtns = document.querySelectorAll('#difficulty-row .filter-btn');

  let solution = [];
  let puzzle = [];
  let level = 'easy';
  let timerId = null;
  let seconds = 0;
  let mistakes = 0;

  const CLUES = { easy: 40, medium: 32, hard: 26 }; // filled squares kept

  function formatTime(s) {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, '0')}`;
  }
  function startTimer() {
    stopTimer();
    seconds = 0;
    timeEl.textContent = formatTime(seconds);
    timerId = setInterval(() => { seconds++; timeEl.textContent = formatTime(seconds); }, 1000);
  }
  function stopTimer() { if (timerId) clearInterval(timerId); timerId = null; }

  // ---------- Sudoku generation via randomized backtracking ----------
  function emptyGrid() { return Array.from({ length: 9 }, () => Array(9).fill(0)); }

  function shuffleArr(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function isValidPlacement(grid, row, col, num) {
    for (let i = 0; i < 9; i++) {
      if (grid[row][i] === num || grid[i][col] === num) return false;
    }
    const br = row - row % 3, bc = col - col % 3;
    for (let r = br; r < br + 3; r++) {
      for (let c = bc; c < bc + 3; c++) {
        if (grid[r][c] === num) return false;
      }
    }
    return true;
  }

  function fillGrid(grid) {
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (grid[r][c] === 0) {
          const nums = shuffleArr([1,2,3,4,5,6,7,8,9]);
          for (const n of nums) {
            if (isValidPlacement(grid, r, c, n)) {
              grid[r][c] = n;
              if (fillGrid(grid)) return true;
              grid[r][c] = 0;
            }
          }
          return false;
        }
      }
    }
    return true;
  }

  function makePuzzle(fullGrid, clueCount) {
    const grid = fullGrid.map(row => [...row]);
    const cellsOrder = shuffleArr(Array.from({ length: 81 }, (_, i) => i));
    let removed = 0;
    const toRemove = 81 - clueCount;
    for (const idx of cellsOrder) {
      if (removed >= toRemove) break;
      const r = Math.floor(idx / 9), c = idx % 9;
      if (grid[r][c] !== 0) {
        grid[r][c] = 0;
        removed++;
      }
    }
    return grid;
  }

  function generatePuzzle(diff) {
    const grid = emptyGrid();
    fillGrid(grid);
    solution = grid.map(row => [...row]);
    puzzle = makePuzzle(solution, CLUES[diff]);
  }

  // ---------- DOM ----------
  function buildBoard() {
    boardEl.innerHTML = '';
    let filledCount = 0;
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const wrap = document.createElement('div');
        wrap.className = 'cell-wrap';
        if ((c + 1) % 3 === 0) wrap.style.borderRight = '2px solid var(--amber)';
        if ((r + 1) % 3 === 0) wrap.classList.add('sudoku-row-end');

        const input = document.createElement('input');
        input.type = 'text';
        input.inputMode = 'numeric';
        input.maxLength = 1;
        input.dataset.row = r;
        input.dataset.col = c;

        if (puzzle[r][c] !== 0) {
          input.value = puzzle[r][c];
          input.disabled = true;
          filledCount++;
        } else {
          input.addEventListener('input', () => handleInput(input));
        }
        wrap.appendChild(input);
        boardEl.appendChild(wrap);
      }
    }
    givenEl.textContent = filledCount;
  }

  function handleInput(input) {
    let v = input.value.replace(/[^1-9]/g, '');
    input.value = v.slice(-1);
    input.classList.remove('error');
    checkComplete();
  }

  function getGridFromDom() {
    const grid = emptyGrid();
    [...boardEl.querySelectorAll('input')].forEach(input => {
      const r = +input.dataset.row, c = +input.dataset.col;
      grid[r][c] = input.value ? +input.value : 0;
    });
    return grid;
  }

  function checkComplete() {
    const grid = getGridFromDom();
    const full = grid.every(row => row.every(v => v !== 0));
    if (full) {
      const correct = grid.every((row, r) => row.every((v, c) => v === solution[r][c]));
      if (correct) {
        stopTimer();
        statusEl.textContent = `Solved in ${formatTime(seconds)}! 🎉`;
        statusEl.style.color = 'var(--amber)';
      }
    }
  }

  function validateBoard() {
    const grid = getGridFromDom();
    let conflicts = new Set();

    function markGroup(cellsList) {
      const seen = {};
      cellsList.forEach(([r, c]) => {
        const v = grid[r][c];
        if (!v) return;
        const key = `${r}-${c}`;
        if (seen[v] !== undefined) {
          conflicts.add(seen[v]);
          conflicts.add(key);
        } else {
          seen[v] = key;
        }
      });
    }

    for (let r = 0; r < 9; r++) markGroup(Array.from({length:9}, (_,c) => [r,c]));
    for (let c = 0; c < 9; c++) markGroup(Array.from({length:9}, (_,r) => [r,c]));
    for (let br = 0; br < 9; br += 3) {
      for (let bc = 0; bc < 9; bc += 3) {
        const box = [];
        for (let r = br; r < br+3; r++) for (let c = bc; c < bc+3; c++) box.push([r,c]);
        markGroup(box);
      }
    }

    [...boardEl.querySelectorAll('input')].forEach(input => {
      const key = `${input.dataset.row}-${input.dataset.col}`;
      input.classList.toggle('error', conflicts.has(key));
    });

    if (conflicts.size > 0) {
      mistakes++;
      mistakesEl.textContent = mistakes;
      statusEl.textContent = 'Found some conflicts — highlighted in red';
      statusEl.style.color = 'var(--pink)';
    } else {
      statusEl.textContent = 'No conflicts so far — keep going!';
      statusEl.style.color = '';
      checkComplete();
    }
  }

  function revealSolution() {
    stopTimer();
    [...boardEl.querySelectorAll('input')].forEach(input => {
      const r = +input.dataset.row, c = +input.dataset.col;
      input.value = solution[r][c];
      input.disabled = true;
      input.classList.remove('error');
    });
    statusEl.textContent = 'Solution revealed';
    statusEl.style.color = '';
  }

  function newGame() {
    mistakes = 0;
    mistakesEl.textContent = mistakes;
    statusEl.textContent = 'Fill in every empty square';
    statusEl.style.color = '';
    generatePuzzle(level);
    buildBoard();
    startTimer();
  }

  difficultyBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      difficultyBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      level = btn.dataset.level;
      newGame();
    });
  });

  checkBtn.addEventListener('click', validateBoard);
  newGameBtn.addEventListener('click', newGame);
  revealBtn.addEventListener('click', revealSolution);

  newGame();
})();
