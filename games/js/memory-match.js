(function () {
  const ICONS = ['🕹️', '👾', '🎯', '🎲', '🃏', '🧩', '🏆', '⭐'];
  const boardEl = document.getElementById('board');
  const movesEl = document.getElementById('moves');
  const pairsEl = document.getElementById('pairs');
  const timeEl = document.getElementById('time');
  const statusEl = document.getElementById('status');
  const resetBtn = document.getElementById('reset');

  let deck = [];
  let flipped = [];
  let matchedCount = 0;
  let moves = 0;
  let lock = false;
  let timerId = null;
  let seconds = 0;

  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function formatTime(s) {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, '0')}`;
  }

  function startTimer() {
    stopTimer();
    seconds = 0;
    timeEl.textContent = formatTime(seconds);
    timerId = setInterval(() => {
      seconds++;
      timeEl.textContent = formatTime(seconds);
    }, 1000);
  }

  function stopTimer() {
    if (timerId) clearInterval(timerId);
    timerId = null;
  }

  function buildBoard() {
    deck = shuffle([...ICONS, ...ICONS]).map((icon, i) => ({ icon, id: i, matched: false }));
    flipped = [];
    matchedCount = 0;
    moves = 0;
    lock = false;
    movesEl.textContent = moves;
    pairsEl.textContent = `0 / ${ICONS.length}`;
    statusEl.textContent = 'Flip two tiles to find a pair';
    statusEl.style.color = '';

    boardEl.innerHTML = '';
    deck.forEach((card, i) => {
      const cardEl = document.createElement('div');
      cardEl.className = 'mm-card';
      cardEl.dataset.index = i;
      cardEl.innerHTML = `
        <div class="mm-face mm-front">?</div>
        <div class="mm-face mm-back">${card.icon}</div>
      `;
      cardEl.addEventListener('click', () => handleFlip(i));
      boardEl.appendChild(cardEl);
    });

    startTimer();
  }

  function handleFlip(i) {
    if (lock) return;
    const card = deck[i];
    if (card.matched) return;
    const cardEl = boardEl.children[i];
    if (cardEl.classList.contains('flipped')) return;
    if (flipped.length === 2) return;

    cardEl.classList.add('flipped');
    flipped.push(i);

    if (flipped.length === 2) {
      moves++;
      movesEl.textContent = moves;
      const [a, b] = flipped;
      if (deck[a].icon === deck[b].icon) {
        deck[a].matched = true;
        deck[b].matched = true;
        boardEl.children[a].classList.add('matched');
        boardEl.children[b].classList.add('matched');
        matchedCount++;
        pairsEl.textContent = `${matchedCount} / ${ICONS.length}`;
        flipped = [];
        if (matchedCount === ICONS.length) {
          stopTimer();
          statusEl.textContent = `Solved in ${moves} moves and ${formatTime(seconds)}! 🎉`;
          statusEl.style.color = 'var(--amber)';
        }
      } else {
        lock = true;
        setTimeout(() => {
          boardEl.children[a].classList.remove('flipped');
          boardEl.children[b].classList.remove('flipped');
          flipped = [];
          lock = false;
        }, 800);
      }
    }
  }

  resetBtn.addEventListener('click', buildBoard);
  buildBoard();
})();
