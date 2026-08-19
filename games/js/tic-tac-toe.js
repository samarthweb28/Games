(function () {
  const boardEl = document.getElementById('board');
  const statusEl = document.getElementById('status');
  const chipX = document.getElementById('chip-x');
  const chipO = document.getElementById('chip-o');
  const scoreXEl = document.getElementById('score-x');
  const scoreOEl = document.getElementById('score-o');
  const scoreTEl = document.getElementById('score-t');
  const resetRoundBtn = document.getElementById('reset-round');
  const resetMatchBtn = document.getElementById('reset-match');

  const WIN_LINES = [
    [0,1,2],[3,4,5],[6,7,8],
    [0,3,6],[1,4,7],[2,5,8],
    [0,4,8],[2,4,6]
  ];

  let cells = Array(9).fill(null);
  let current = 'X';
  let gameOver = false;
  let scores = { X: 0, O: 0, T: 0 };
  let starter = 'X';

  function buildBoard() {
    boardEl.innerHTML = '';
    cells.forEach((_, i) => {
      const cell = document.createElement('button');
      cell.className = 'cell';
      cell.setAttribute('role', 'gridcell');
      cell.setAttribute('aria-label', `Square ${i + 1}`);
      cell.dataset.index = i;
      cell.addEventListener('click', () => handleMove(i));
      boardEl.appendChild(cell);
    });
  }

  function render() {
    [...boardEl.children].forEach((cellEl, i) => {
      cellEl.textContent = cells[i] || '';
      cellEl.className = 'cell' + (cells[i] ? ' filled' : '') + (cells[i] === 'O' ? ' o' : '');
    });
    chipX.classList.toggle('active', current === 'X' && !gameOver);
    chipO.classList.toggle('active', current === 'O' && !gameOver);
    scoreXEl.textContent = scores.X;
    scoreOEl.textContent = scores.O;
    scoreTEl.textContent = scores.T;
  }

  function checkWin() {
    for (const line of WIN_LINES) {
      const [a, b, c] = line;
      if (cells[a] && cells[a] === cells[b] && cells[a] === cells[c]) {
        return { winner: cells[a], line };
      }
    }
    if (cells.every(c => c)) return { winner: 'tie' };
    return null;
  }

  function handleMove(i) {
    if (gameOver || cells[i]) return;
    cells[i] = current;
    const result = checkWin();
    render();

    if (result) {
      gameOver = true;
      if (result.winner === 'tie') {
        scores.T++;
        statusEl.textContent = "It's a tie!";
        statusEl.classList.add('win');
      } else {
        scores[result.winner]++;
        statusEl.textContent = `Player ${result.winner} wins the round!`;
        statusEl.classList.add('win');
        result.line.forEach(idx => boardEl.children[idx].classList.add('win-cell'));
        starter = result.winner === 'X' ? 'O' : 'X'; // loser opens next round
      }
      render();
      return;
    }

    current = current === 'X' ? 'O' : 'X';
    statusEl.textContent = `Player ${current}'s turn`;
  }

  function newRound() {
    cells = Array(9).fill(null);
    current = starter;
    gameOver = false;
    statusEl.classList.remove('win');
    statusEl.textContent = `Player ${current}'s turn`;
    buildBoard();
    render();
  }

  function resetMatch() {
    scores = { X: 0, O: 0, T: 0 };
    starter = 'X';
    newRound();
  }

  resetRoundBtn.addEventListener('click', newRound);
  resetMatchBtn.addEventListener('click', resetMatch);

  buildBoard();
  render();
})();
