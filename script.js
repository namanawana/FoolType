// FoolType

// ---------- Elements ----------
const modeButtons = document.querySelectorAll(".mode");
const timerEl = document.getElementById("timer");
const passageWrap = document.getElementById("passage-wrap");
const passage = document.getElementById("passage");
const resultsEl = document.getElementById("results");
const wpmEl = document.getElementById("wpm");
const accuracyEl = document.getElementById("accuracy");
const charsEl = document.getElementById("chars");
const timeEl = document.getElementById("time");
const missedEl = document.getElementById("missed");
const pbEl = document.getElementById("pb");
const historyEl = document.getElementById("history");
const progressEl = document.getElementById("progress");
const chartBox = document.getElementById("chart-box");
const chartNote = document.getElementById("chart-note");
const chartCanvas = document.getElementById("chart");
const filterButtons = document.querySelectorAll(".filter");
const themeBtn = document.getElementById("theme-toggle");

// ---------- State ----------
let passageText = "";

let charEls = [];       
let index = 0;          
let duration = 15;      
let startTime = 0;     
let endTime = 0;        
let totalKeys = 0;     
let correctKeys = 0;    
let missedKeys = {};    
let timerId = null;
let started = false;
let finished = false;
let chart = null;       
let chartMode = "all";  

// ---------- Passage ----------
function generatePassage() {
  const wordCount = duration * 3;
  const picked = [];
  let previous = "";
  while (picked.length < wordCount) {
    const word = WORDS[Math.floor(Math.random() * WORDS.length)];
    if (word === previous) continue;
    picked.push(word);
    previous = word;
  }
  return picked.join(" ");
}

function renderPassage() {
  passage.innerHTML = "";
  passage.scrollTop = 0;
  charEls = [];
  index = 0;

  for (const ch of passageText) {
    const span = document.createElement("span");
    span.className = "char" + (ch === " " ? " space" : "");
    span.textContent = ch;
    passage.appendChild(span);
    charEls.push(span);
  }
  charEls[0].classList.add("current");
}

function scrollToCursor() {
  const cursor = charEls[Math.min(index, charEls.length - 1)];
  const lineHeight = parseFloat(getComputedStyle(passage).lineHeight);
  passage.scrollTop = Math.max(0, cursor.offsetTop - lineHeight);
}

// ---------- Timer ----------

function startTest() {
  started = true;
  startTime = Date.now();
  endTime = startTime + duration * 1000;
  timerId = setInterval(tick, 100);
}

function tick() {
  const remaining = Math.max(0, Math.ceil((endTime - Date.now()) / 1000));
  timerEl.textContent = remaining;
  if (remaining === 0) endTest();
}

function endTest() {
  clearInterval(timerId);
  timerId = null;
  started = false;
  finished = true;
  passageWrap.classList.add("finished");
  showResults();
  resultsEl.classList.remove("hidden");
}

function renderMissedKeys() {
  const worst = Object.entries(missedKeys)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 5);

  missedEl.innerHTML = "";
  if (worst.length === 0) {
    missedEl.textContent = "no mistakes";
    return;
  }
  for (const [key, count] of worst) {
    const chip = document.createElement("span");
    chip.className = "key-chip";
    const label = document.createElement("kbd");
    label.textContent = key === " " ? "space" : key;
    chip.append(label, " " + count);
    missedEl.appendChild(chip);
  }
}

// ---------- Saved results ----------
const STORAGE_KEY = "fooltype:results";
const MAX_SAVED = 500;
const MODES = [15, 30, 60];

function loadResults() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function saveResult(result) {
  const results = loadResults();
  results.push(result);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(results.slice(-MAX_SAVED)));
  } catch {
  }
}

function bestFor(results, mode) {
  return results
    .filter((r) => r.mode === mode)
    .reduce((best, r) => Math.max(best, r.wpm), 0);
}

function makeEl(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

function renderHistory() {
  const results = loadResults();
  historyEl.innerHTML = "";
  if (results.length === 0) return;

  historyEl.appendChild(makeEl("h2", "panel-title", "personal bests"));
  const bests = makeEl("div", "bests");
  for (const mode of MODES) {
    const best = bestFor(results, mode);
    const item = makeEl("div", "best");
    item.append(makeEl("span", "best-value", best > 0 ? best : "–"), makeEl("span", "best-label", mode + "s"));
    bests.appendChild(item);
  }
  historyEl.appendChild(bests);

  historyEl.appendChild(makeEl("h2", "panel-title", "recent tests"));
  const table = makeEl("table", "recent");
  const head = table.createTHead().insertRow();
  for (const label of ["date", "mode", "wpm", "accuracy"]) {
    head.appendChild(makeEl("th", "", label));
  }
  const body = table.createTBody();
  for (const r of results.slice(-5).reverse()) {
    const row = body.insertRow();
    const when = new Date(r.date).toLocaleString(undefined, {
      month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
    });
    row.insertCell().textContent = when;
    row.insertCell().textContent = r.mode + "s";
    row.insertCell().textContent = r.wpm;
    row.insertCell().textContent = r.accuracy + "%";
  }
  historyEl.appendChild(table);

  const clearBtn = makeEl("button", "btn clear-btn", "clear history");
  clearBtn.type = "button";
  clearBtn.addEventListener("click", () => {
    if (confirm("Delete all saved results?")) {
      localStorage.removeItem(STORAGE_KEY);
      renderHistory();
      renderChart();
    }
  });
  historyEl.appendChild(clearBtn);
}

// ---------- Progress chart ----------
function cssVar(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function renderChart() {
  if (chart) {
    chart.destroy();
    chart = null;
  }

  const all = loadResults();
  if (typeof Chart === "undefined" || all.length < 2) {
    progressEl.classList.add("hidden");
    return;
  }
  progressEl.classList.remove("hidden");

  const shown = all
    .filter((r) => chartMode === "all" || r.mode === Number(chartMode))
    .slice(-50);

  const notEnough = shown.length < 2;
  chartBox.classList.toggle("hidden", notEnough);
  chartNote.classList.toggle("hidden", !notEnough);
  if (notEnough) return;

  const labels = shown.map((_, i) => i + 1);
  const dates = shown.map((r) =>
    new Date(r.date).toLocaleString(undefined, {
      month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
    }) + " (" + r.mode + "s)"
  );
  const wpms = shown.map((r) => r.wpm);
  const accuracies = shown.map((r) => r.accuracy);

  const accent = cssVar("--accent");
  const good = cssVar("--correct");
  const text = cssVar("--text");
  const border = cssVar("--border");
  const accuracyMin = Math.max(0, Math.floor((Math.min(...accuracies) - 5) / 10) * 10);

  chart = new Chart(chartCanvas, {
    type: "line",
    data: {
      labels,
      datasets: [
        {
          label: "wpm",
          data: wpms,
          borderColor: accent,
          backgroundColor: accent,
          yAxisID: "y",
          tension: 0.3,
          pointRadius: 3,
        },
        {
          label: "accuracy %",
          data: accuracies,
          borderColor: good,
          backgroundColor: good,
          borderDash: [4, 4],
          yAxisID: "y1",
          tension: 0.3,
          pointRadius: 3,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: { labels: { color: text } },
        tooltip: { callbacks: { title: (items) => dates[items[0].dataIndex] } },
      },
      scales: {
        x: {
          title: { display: true, text: "test", color: text },
          ticks: { color: text, maxTicksLimit: 10 },
          grid: { color: border },
        },
        y: {
          beginAtZero: true,
          position: "left",
          title: { display: true, text: "wpm", color: text },
          ticks: { color: text },
          grid: { color: border },
        },
        y1: {
          min: accuracyMin,
          max: 100,
          position: "right",
          title: { display: true, text: "accuracy %", color: text },
          ticks: { color: text },
          grid: { drawOnChartArea: false },
        },
      },
    },
  });
}

function showResults() {
  const elapsedMs = Math.min(Date.now(), endTime) - startTime;
  const minutes = elapsedMs / 60000;

  const correctChars = passage.querySelectorAll(".char.correct").length;
  const wrongChars = passage.querySelectorAll(".char.wrong").length;

  const wpm = minutes > 0 ? Math.round(correctChars / 5 / minutes) : 0;
  const accuracy = totalKeys > 0 ? Math.round((correctKeys / totalKeys) * 100) : 0;

  wpmEl.textContent = wpm;
  accuracyEl.textContent = accuracy + "%";
  charsEl.textContent = correctChars + " / " + wrongChars;
  timeEl.textContent = Math.round(elapsedMs / 1000) + "s";
  renderMissedKeys();

  const previousBest = bestFor(loadResults(), duration);
  pbEl.classList.toggle("hidden", !(previousBest > 0 && wpm > previousBest));

  if (wpm > 0) {
    saveResult({
      date: new Date().toISOString(),
      mode: duration,
      wpm,
      accuracy,
      correctChars,
      wrongChars,
      missedKeys,
    });
  }
  renderHistory();
  renderChart();
}

function resetTest() {
  clearInterval(timerId);
  timerId = null;
  started = false;
  finished = false;
  totalKeys = 0;
  correctKeys = 0;
  missedKeys = {};
  timerEl.textContent = duration;
  passageWrap.classList.remove("finished");
  resultsEl.classList.add("hidden");
  passageText = generatePassage();
  renderPassage();
}

// ---------- Typing ----------
function handleKey(e) {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (finished) {
    if (e.key.length === 1 || e.key === "Backspace") e.preventDefault();
    return;
  }

  if (e.key === "Backspace") {
    e.preventDefault();
    if (index === 0) return;
    charEls[index]?.classList.remove("current");
    index--;
    charEls[index].className = "char current" + (passageText[index] === " " ? " space" : "");
    scrollToCursor();
    return;
  }

  if (e.key.length !== 1) return;   
  e.preventDefault();               

  if (!started) startTest();

  const span = charEls[index];
  const isCorrect = e.key === passageText[index];
  totalKeys++;
  if (isCorrect) {
    correctKeys++;
  } else {
    const expectedKey = passageText[index];
    missedKeys[expectedKey] = (missedKeys[expectedKey] || 0) + 1;
  }

  span.classList.remove("current");
  span.classList.add(isCorrect ? "correct" : "wrong");

  index++;
  if (index < charEls.length) {
    charEls[index].classList.add("current");
    scrollToCursor();
  } else {
    endTest();                   
  }
}

// ---------- Listeners ----------
passage.addEventListener("keydown", handleKey);

document.addEventListener("keydown", (e) => {
  if (e.key === "Tab" || e.key === "Escape") {
    e.preventDefault();
    resetTest();
    passage.focus();
    return;
  }

  if (document.activeElement === document.body && e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
    passage.focus();
    handleKey(e);
  }
});

passage.addEventListener("focus", () => passageWrap.classList.remove("unfocused"));
passage.addEventListener("blur", () => passageWrap.classList.add("unfocused"));
passageWrap.addEventListener("click", () => passage.focus());

document.getElementById("restart").addEventListener("click", () => {
  resetTest();
  passage.focus();
});

modeButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    modeButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    duration = Number(btn.dataset.time);
    resetTest();
    passage.focus();
  });
});

filterButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    filterButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    chartMode = btn.dataset.mode;
    renderChart();
  });
});

// ---------- Theme ----------
const savedTheme = localStorage.getItem("theme");
if (savedTheme) document.documentElement.dataset.theme = savedTheme;

themeBtn.addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
  document.documentElement.dataset.theme = next;
  localStorage.setItem("theme", next);
  renderChart();
});

// ---------- Start ----------
renderHistory();
renderChart();
resetTest();
