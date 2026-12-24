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

// ---------- Theme ----------
const savedTheme = localStorage.getItem("theme");
if (savedTheme) document.documentElement.dataset.theme = savedTheme;

themeBtn.addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
  document.documentElement.dataset.theme = next;
  localStorage.setItem("theme", next);
});

// ---------- Start ----------
resetTest();
