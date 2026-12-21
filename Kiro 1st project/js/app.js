/* =========================================================
   app.js — Tic-Tac-Toe Arena controller
   Handles: screens, profiles, uploads, gameplay, scores,
   winner overlay, sound + confetti wiring, backend sync.
   ========================================================= */

(() => {
  "use strict";

  /* ------------------------- helpers ------------------------- */

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  const svgAvatar = (emoji, bg) =>
    "data:image/svg+xml;charset=utf-8," +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160">' +
      '<rect width="160" height="160" rx="80" fill="' + bg + '"/>' +
      '<text x="50%" y="54%" font-size="84" text-anchor="middle" dominant-baseline="middle">' +
      emoji + "</text></svg>"
    );
  const ROBOT_AVATAR = svgAvatar("\uD83E\uDD16", "#2563eb");
  const PERSON_AVATAR = svgAvatar("\uD83D\uDC64", "#7c3aed");

  const state = {
    players: [null, null],   // { id, name, photo } — index 0 = P1, 1 = P2 / Computer
    files: [null, null],      // File objects chosen for each player
    board: Array(9).fill(0),  // 0 empty, 1 player one, 2 player two / computer
    turn: 1,
    moves: 0,
    locked: false,
    wins: [0, 0],
    draws: 0,
    online: false,
    mode: "pvp",             // "pvp" | "cpu"
    difficulty: "medium",    // easy | medium | hard
    cpuBusy: false
  };

  const LINES = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6]
  ];

  function showScreen(id) {
    $$(".screen").forEach((s) => s.classList.toggle("active", s.id === id));
    window.scrollTo({ top: 0 });
  }

  let toastTimer = null;
  function toast(message) {
    const el = $("#toast");
    el.textContent = message;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
  }

  async function api(path, options) {
    const res = await fetch(path, options);
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || "Request failed");
    return data;
  }

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  function photoUrl(p) {
    if (!p || !p.photo) return null;
    // Server paths come back like "uploads/xyz.png", already relative to the
    // site root (index.html level); offline data URLs pass through unchanged.
    return p.photo;
  }

  /* --------------------- backend detection --------------------- */

  async function detectBackend() {
    try {
      const ctrl = new AbortController();
      setTimeout(() => ctrl.abort(), 2500);
      const res = await fetch("api/leaderboard.php", { signal: ctrl.signal });
      const data = await res.json();
      state.online = !!data.ok;
    } catch (_) {
      state.online = false;
    }
    const note = $("#backendNote");
    if (note) {
      note.innerHTML = state.online
        ? "&#9989; Server connected — results and leaderboard are live."
        : "&#9888;&#65039; Offline mode — open this project through your PHP server (XAMPP) for photo saving and the leaderboard.";
    }
  }

  /* ------------------------- theme cycling ------------------------- */

  const THEME_KEY = "tictactoe-theme";
  const THEME_COUNT = 5;

  function applyTheme(index) {
    for (let i = 0; i < THEME_COUNT; i++) document.body.classList.toggle("theme-" + i, i === index);
  }
  applyTheme(Math.min(THEME_COUNT - 1, Math.max(0, Number(localStorage.getItem(THEME_KEY)) || 0)));

  $("#themeToggle").addEventListener("click", () => {
    const next = ((Number(localStorage.getItem(THEME_KEY)) || 0) + 1) % THEME_COUNT;
    localStorage.setItem(THEME_KEY, String(next));
    applyTheme(next);
    SoundFX.play("hover");
    toast("Background colour changed \uD83C\uDFA8");
  });

  /* ------------------------- mode switch ------------------------- */

  const p2Name = $("#p2Name");
  const p2Photo = $("#p2Photo");
  const p2Preview = $("#p2Preview");
  const p2Hint = $("#p2Hint");
  const p2Badge = $("#p2Badge");
  const defaultP2Avatar = p2Preview.src;

  function applyModeUI() {
    const cpu = state.mode === "cpu";
    $("#modePvpBtn").classList.toggle("active", !cpu);
    $("#modeCpuBtn").classList.toggle("active", cpu);
    $("#difficultyRow").hidden = !cpu;
    $("#formP2").classList.toggle("is-cpu", cpu);
    $("#formP2").querySelector(".avatar-picker").classList.toggle("cpu-fixed", cpu);

    p2Badge.textContent = cpu ? "Computer" : "Player 2";
    p2Name.disabled = cpu;
    p2Photo.disabled = cpu;
    p2Hint.innerHTML = cpu ? "&#129302; Computer player" : "&#128247; Add photo";

    if (cpu) {
      p2Name.value = "Computer";
      p2Preview.src = ROBOT_AVATAR;
      state.files[1] = null;
    } else if (p2Preview.src === ROBOT_AVATAR) {
      p2Name.value = "";
      p2Preview.src = defaultP2Avatar;
    }
  }

  $("#modePvpBtn").addEventListener("click", () => { state.mode = "pvp"; applyModeUI(); SoundFX.play("hover"); });
  $("#modeCpuBtn").addEventListener("click", () => { state.mode = "cpu"; applyModeUI(); SoundFX.play("hover"); });

  $$(".diff-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.difficulty = btn.dataset.diff;
      $$(".diff-btn").forEach((b) => b.classList.toggle("active", b === btn));
      SoundFX.play("hover");
    });
  });

  /* ------------------------- sound toggle ------------------------- */

  const soundBtn = $("#soundToggle");
  soundBtn.classList.toggle("muted", !SoundFX.enabled);
  soundBtn.addEventListener("click", () => {
    const on = SoundFX.toggle();
    soundBtn.classList.toggle("muted", !on);
    toast(on ? "Sound effects on" : "Sound effects muted");
  });

  /* ------------------------- welcome screen ------------------------- */

  $("#startNowBtn").addEventListener("click", () => {
    SoundFX.play("start");
    showScreen("screen-setup");
  });

  $("#backWelcomeBtn").addEventListener("click", () => {
    SoundFX.play("whoosh");
    showScreen("screen-welcome");
  });

  /* ------------------------- profile forms ------------------------- */

  const forms = [$("#formP1"), $("#formP2")];

  forms.forEach((form, idx) => {
    const input = form.querySelector(".photo-input");
    const preview = form.querySelector(".avatar-preview");
    const hint = form.querySelector(".avatar-hint");
    const nameInput = form.querySelector(".name-input");

    input.addEventListener("change", () => {
      const file = input.files && input.files[0];
      if (!file) return;
      if (!file.type.startsWith("image/") || file.size > 2 * 1024 * 1024) {
        SoundFX.play("error");
        toast(file.type.startsWith("image/")
          ? "Photo must be 2 MB or smaller."
          : "Please choose an image file.");
        input.value = "";
        state.files[idx] = null;
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        preview.src = reader.result;
        hint.innerHTML = "&#9989; Photo ready";
        SoundFX.play("hover");
      };
      reader.readAsDataURL(file);
      state.files[idx] = file;
    });

    // Enter key inside a name field jumps to the other field or starts play.
    nameInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        const other = forms[1 - idx].querySelector(".name-input");
        if (other && !other.value) other.focus();
        else $("#letsPlayBtn").click();
      }
    });
  });

  /* ------------------------- let's play ------------------------- */

  $("#letsPlayBtn").addEventListener("click", async () => {
    const cpu = state.mode === "cpu";
    const name1 = forms[0].querySelector(".name-input").value.trim();
    const name2 = cpu ? "Computer" : forms[1].querySelector(".name-input").value.trim();

    if (!name1 || !name2) {
      SoundFX.play("error");
      toast(cpu ? "Please type your name." : "Both players need a name.");
      return;
    }
    if (cpu && name1.toLowerCase() === "computer") {
      SoundFX.play("error");
      toast("Pick a different name from the computer.");
      return;
    }
    if (!cpu && name1.toLowerCase() === name2.toLowerCase()) {
      SoundFX.play("error");
      toast("Please use two different names.");
      return;
    }

    const button = $("#letsPlayBtn");
    button.disabled = true;
    button.textContent = "Loading profiles\u2026";

    try {
      const p1 = await registerPlayer(name1, 0);
      const p2 = await registerPlayer(name2, 1, cpu ? { photo: ROBOT_AVATAR, noFile: true } : undefined);
      state.players = [p1, p2];
      sessionStorage.setItem("tictactoe-players", JSON.stringify({
        players: [p1, p2],
        online: state.online,
        mode: state.mode,
        difficulty: state.difficulty
      }));

      SoundFX.play("start");
      enterGameScreen();
    } catch (err) {
      SoundFX.play("error");
      toast(err.message || "Could not start the game.");
    } finally {
      button.disabled = false;
      button.innerHTML = "&#127918; Let's Play";
    }
  });

  /**
   * Online: POST name + photo to api/upload.php.
   * Offline: keep the FileReader preview already shown in the form.
   * overrides: { photo } forces an avatar (computer), { noFile } skips upload.
   */
  async function registerPlayer(name, idx, overrides = {}) {
    const previewSrc = overrides.photo || forms[idx].querySelector(".avatar-preview").src;
    if (!state.online) {
      return { id: null, name, photo: previewSrc };
    }
    const fd = new FormData();
    fd.append("name", name);
    if (!overrides.noFile && state.files[idx]) fd.append("photo", state.files[idx]);
    const data = await api("api/upload.php", { method: "POST", body: fd });
    return { id: data.player.id, name: data.player.name, photo: photoUrl(data.player) || previewSrc };
  }

  function enterGameScreen() {
    renderScoreboard();
    updateTurnUI(true);
    resetBoard(false);
    showScreen("screen-game");
    if (state.online) loadLeaderboard();
  }

  /* ------------------------- scoreboard ------------------------- */

  function renderScoreboard() {
    const [p1, p2] = state.players;
    const a1 = $("#scoreAvatarP1");
    const a2 = $("#scoreAvatarP2");
    if (photoUrl(p1)) a1.src = photoUrl(p1);
    if (photoUrl(p2)) a2.src = photoUrl(p2);
    $("#scoreNameP1").textContent = p1.name;
    $("#scoreNameP2").textContent = p2.name;
    $("#scoreWinsP1").textContent = state.wins[0];
    $("#scoreWinsP2").textContent = state.wins[1];
    $("#scoreDraws").textContent = state.draws;
  }

  function updateTurnUI(silent) {
    const p = state.players[state.turn - 1];
    const pill = $("#turnPill");
    $("#turnAvatar").src = photoUrl(p) || "";
    $("#turnText").textContent = p.name + "'s turn";
    pill.classList.toggle("turn-x", state.turn === 1);
    pill.classList.toggle("turn-o", state.turn === 2);
    if (!silent) {
      pill.classList.remove("pop");
      void pill.offsetWidth;           // restart the pop animation
      pill.classList.add("pop");
    }
    $("#scoreP1").classList.toggle("active", state.turn === 1);
    $("#scoreP2").classList.toggle("active", state.turn === 2);
  }

  /* ------------------------- gameplay ------------------------- */

  const cells = $$("#board .cell");

  cells.forEach((cell) => {
    cell.addEventListener("click", () => placeMark(Number(cell.dataset.index), cell));
    cell.addEventListener("pointerenter", () => {
      if (!state.locked && !state.board[Number(cell.dataset.index)]) SoundFX.play("hover");
    });
  });

  function placeMark(index, cell, byCpu) {
    const humanBlocked = state.cpuBusy || (state.mode === "cpu" && state.turn === 2);
    if (!byCpu && (state.locked || state.board[index] !== 0 || humanBlocked)) {
      SoundFX.play("error");
      return;
    }

    const player = state.turn;
    state.board[index] = player;
    state.moves += 1;

    cell.classList.add(player === 1 ? "cell-x" : "cell-o");
    cell.disabled = true;

    const glyph = document.createElement("span");
    glyph.className = "glyph";
    glyph.textContent = player === 1 ? "\u2715" : "\u25CB";

    const img = document.createElement("img");
    img.className = "mark";
    img.alt = state.players[player - 1].name + "'s move";
    const url = photoUrl(state.players[player - 1]);
    if (url) img.src = url;
    else img.style.display = "none";

    cell.append(glyph, img);

    const rect = cell.getBoundingClientRect();
    Confetti.burst(rect.left + rect.width / 2, rect.top + rect.height / 2);
    SoundFX.play("place", player);

    const winLine = winningLine(player);
    if (winLine) {
      finishWin(player, winLine);
      return;
    }
    if (state.moves === 9) {
      finishDraw();
      return;
    }

    state.turn = player === 1 ? 2 : 1;
    updateTurnUI(false);

    if (state.mode === "cpu" && state.turn === 2) scheduleCpuMove();
  }

  /* ------------------------- computer opponent ------------------------- */

  function winningLineFor(board, player) {
    return LINES.some((line) => line.every((i) => board[i] === player));
  }

  /** Classic minimax over a 9-cell board. CPU is player 2. */
  function minimax(board, mover, depth) {
    if (winningLineFor(board, 2)) return 10 - depth;
    if (winningLineFor(board, 1)) return depth - 10;
    if (board.every((v) => v !== 0)) return 0;

    let best = mover === 2 ? -Infinity : Infinity;
    for (let i = 0; i < 9; i++) {
      if (board[i] !== 0) continue;
      board[i] = mover;
      const score = minimax(board, mover === 1 ? 2 : 1, depth + 1);
      board[i] = 0;
      best = mover === 2 ? Math.max(best, score) : Math.min(best, score);
    }
    return best;
  }

  function aiPick() {
    const empties = [];
    state.board.forEach((v, i) => { if (!v) empties.push(i); });
    if (!empties.length) return -1;

    const rollRandom =
      state.difficulty === "easy" ||
      (state.difficulty === "medium" && Math.random() < 0.3);
    if (rollRandom) return empties[(Math.random() * empties.length) | 0];

    let best = empties[0];
    let bestScore = -Infinity;
    for (const i of empties) {
      state.board[i] = 2;
      const score = minimax(state.board, 1, 1);
      state.board[i] = 0;
      if (score > bestScore) { bestScore = score; best = i; }
    }
    return best;
  }

  function scheduleCpuMove() {
    state.cpuBusy = true;
    $("#turnText").textContent = "Computer is thinking\u2026";
    setTimeout(() => {
      state.cpuBusy = false;
      const idx = aiPick();
      if (idx >= 0) placeMark(idx, cells[idx], true);
    }, 550 + Math.random() * 450);
  }

  function winningLine(player) {
    return LINES.find((line) => line.every((i) => state.board[i] === player)) || null;
  }

  function finishWin(player, line) {
    state.locked = true;
    const winner = state.players[player - 1];
    const loserIdx = player === 1 ? 1 : 0;

    state.wins[player - 1] += 1;
    renderScoreboard();
    const card = $(player === 1 ? "#scoreP1" : "#scoreP2");
    card.classList.add("win-bump");
    setTimeout(() => card.classList.remove("win-bump"), 600);

    line.forEach((i) => cells[i].classList.add("cell-win"));

    $("#winnerAvatar").src = photoUrl(winner) || "";
    $("#winnerName").textContent = winner.name;
    $("#winnerSub").textContent = player === 2 && state.mode === "cpu"
      ? "The computer conquered the grid! Rematch and take back the crown. \uD83E\uDD16"
      : "You conquered the grid in " + state.moves + " moves! Take the crown, champion! \uD83D\uDC51";

    $("#turnText").textContent = winner.name + " won!";
    $("#turnPill").classList.remove("turn-x", "turn-o");

    SoundFX.play("win");
    $("#winnerOverlay").hidden = false;
    Confetti.rain(4500);

    reportResult(state.players[player - 1], state.players[loserIdx], state.moves);
  }

  function finishDraw() {
    state.locked = true;
    state.draws += 1;
    renderScoreboard();
    $("#turnText").textContent = "It's a draw!";
    SoundFX.play("draw");
    toast("It's a draw! No winner this round.");
    reportResult(state.players[0], state.players[1], null);
    setTimeout(() => resetBoard(true), 1400);
  }

  /** Persist the match when the PHP backend is reachable. */
  function reportResult(winner, _loser, moves) {
    if (!state.online || !state.players[0].id || !state.players[1].id) return;
    const body = JSON.stringify({
      player1_id: state.players[0].id,
      player2_id: state.players[1].id,
      winner_id: winner && winner.id ? winner.id : null,
      moves: moves ?? state.moves
    });
    api("api/game_result.php", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body
    })
      .then(() => loadLeaderboard())
      .catch(() => { /* leaderboard refresh happens on next screen */ });
  }

  function resetBoard(withSound) {
    state.board = Array(9).fill(0);
    state.turn = 1;
    state.moves = 0;
    state.locked = false;
    state.cpuBusy = false;
    cells.forEach((c) => {
      c.disabled = false;
      c.classList.remove("cell-x", "cell-o", "cell-win");
      c.innerHTML = "";
    });
    updateTurnUI(true);
    if (withSound) SoundFX.play("whoosh");
  }

  /* ------------------------- game actions ------------------------- */

  $("#restartBtn").addEventListener("click", () => {
    resetBoard(true);
    toast("Board restarted.");
  });

  $("#newGameBtn").addEventListener("click", () => {
    SoundFX.play("whoosh");
    resetBoard(false);
    showScreen("screen-setup");
    toast("Change players, then start a fresh match.");
  });

  $("#quitToSetupBtn").addEventListener("click", () => {
    SoundFX.play("whoosh");
    showScreen("screen-setup");
  });

  $("#resetScoreBtn").addEventListener("click", () => {
    state.wins = [0, 0];
    state.draws = 0;
    renderScoreboard();
    resetBoard(true);
    SoundFX.play("whoosh");
    toast("Scoreboard reset to zero.");
  });

  $("#playAgainBtn").addEventListener("click", () => {
    $("#winnerOverlay").hidden = true;
    Confetti.stop();
    resetBoard(true);
  });

  $("#winnerCloseBtn").addEventListener("click", () => {
    $("#winnerOverlay").hidden = true;
    Confetti.stop();
  });

  /* ------------------------- leaderboard ------------------------- */

  async function loadLeaderboard() {
    const wrap = $("#leaderboard");
    try {
      const data = await api("api/leaderboard.php");
      const list = $("#lbList");
      list.innerHTML = "";
      data.players.forEach((p, i) => {
        const li = document.createElement("li");
        const pos = document.createElement("span");
        pos.className = "lb-pos";
        pos.textContent = (i + 1) + ".";
        const img = document.createElement("img");
        const fallback = p.name === "Computer" ? ROBOT_AVATAR : PERSON_AVATAR;
        img.src = photoUrl({ photo: p.photo }) || fallback;
        img.alt = p.name;
        img.onerror = () => { img.onerror = null; img.src = fallback; };
        const nm = document.createElement("span");
        nm.className = "lb-name";
        nm.textContent = p.name;
        const sc = document.createElement("span");
        sc.className = "lb-score";
        sc.textContent = p.wins + "W / " + p.draws + "D";
        li.append(pos, img, nm, sc);
        list.append(li);
      });
      wrap.hidden = !(data.players || []).length;
    } catch (_) {
      wrap.hidden = true;
    }
  }

  /* ------------------------- keyboard shortcuts ------------------------- */

  document.addEventListener("keydown", (e) => {
    const overlayOpen = !$("#winnerOverlay").hidden;
    const humanTurn = !(state.mode === "cpu" && state.turn === 2) && !state.cpuBusy;
    if ($("#screen-game").classList.contains("active") && !state.locked && !overlayOpen && humanTurn) {
      const n = Number(e.key);
      if (n >= 1 && n <= 9) {
        const cell = cells[n - 1];
        if (!state.board[n - 1]) placeMark(n - 1, cell);
      }
    }
  });

  /* ------------------------- boot ------------------------- */

  (function restoreSession() {
    try {
      const saved = JSON.parse(sessionStorage.getItem("tictactoe-players") || "null");
      if (saved && saved.players) {
        state.players = saved.players;
        state.online = saved.online && (location.protocol === "http:" || location.protocol === "https:");
        state.mode = saved.mode === "cpu" ? "cpu" : "pvp";
        state.difficulty = saved.difficulty || "medium";
        forms[0].querySelector(".name-input").value = saved.players[0].name;
        forms[1].querySelector(".name-input").value = saved.players[1].name;
        forms[0].querySelector(".avatar-preview").src = photoUrl(saved.players[0]) || forms[0].querySelector(".avatar-preview").src;
        forms[1].querySelector(".avatar-preview").src = photoUrl(saved.players[1]) || forms[1].querySelector(".avatar-preview").src;
        $$(".diff-btn").forEach((b) => b.classList.toggle("active", b.dataset.diff === state.difficulty));
        applyModeUI();
      }
    } catch (_) { /* fresh visit */ }
  })();

  detectBackend();
})();
