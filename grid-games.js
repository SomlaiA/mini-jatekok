'use strict';
// Amőba (10x10, 5 egymás mellett) és Négy a sorban (7x6)
function gridGame({ title, cls, cols, rows, need, gravity, mark }) {
  return {
    title,
    create(root, api) {
      const cells = Array(cols * rows).fill(null);
      const wins = [0, 0];
      let turn = 0, over = false;

      const grid = document.createElement('div');
      grid.className = `cells ${cls}`;
      const buttons = cells.map((_, i) => {
        const b = document.createElement('button');
        b.setAttribute('aria-label', `${Math.floor(i / cols) + 1}. sor, ${i % cols + 1}. oszlop`);
        b.onclick = () => { if (!over && api.canPlay(turn) && target(i) !== null) api.send({ i }); };
        grid.appendChild(b);
        return b;
      });
      root.appendChild(grid);

      // Hová kerül a jel, ha az i. mezőre bökünk (null: nem lehet)
      function target(i) {
        if (!gravity) return cells[i] === null ? i : null;
        for (let r = rows - 1; r >= 0; r--) {
          const j = r * cols + (i % cols);
          if (cells[j] === null) return j;
        }
        return null;
      }

      function winningLine(i) {
        const r0 = Math.floor(i / cols), c0 = i % cols;
        for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
          const line = [i];
          for (const s of [1, -1]) {
            let r = r0 + dr * s, c = c0 + dc * s;
            while (r >= 0 && r < rows && c >= 0 && c < cols && cells[r * cols + c] === cells[i]) {
              line.push(r * cols + c);
              r += dr * s; c += dc * s;
            }
          }
          if (line.length >= need) return line;
        }
        return null;
      }

      function apply(move) {
        const i = target(move.i);
        if (over || i === null) return;
        const p = turn;
        cells[i] = p;
        buttons.forEach((b) => b.classList.remove('last'));
        buttons[i].classList.add(`v${p}`, 'last');
        if (mark) buttons[i].textContent = mark[p];
        const line = winningLine(i);
        if (line) {
          over = true;
          wins[p]++;
          line.forEach((j) => buttons[j].classList.add('win'));
          api.message(api.winText(p));
        } else if (cells.every((c) => c !== null)) {
          over = true;
          api.message('Döntetlen!');
        } else {
          turn = 1 - turn;
          api.message(api.turnText(turn));
        }
        api.scores(wins[0] || '', wins[1] || '');
        api.turn(turn);
      }

      api.scores('', '');
      api.turn(turn);
      api.message(`${api.turnText(turn)} · ${need} egymás mellett nyer`);
      return { apply };
    },
  };
}

Games.amoba = gridGame({ title: 'Amőba', cls: 'amoba', cols: 10, rows: 10, need: 5, mark: ['✕', '◯'] });
Games.connect4 = gridGame({ title: 'Négy a sorban', cls: 'connect4', cols: 7, rows: 6, need: 4, gravity: true });
