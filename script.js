// FoolType

// ---------- Elements ----------
const modeButtons = document.querySelectorAll(".mode");
const timerEl = document.getElementById("timer");
const passageWrap = document.getElementById("passage-wrap");
const passage = document.getElementById("passage");
const resultsEl = document.getElementById("results");
const themeBtn = document.getElementById("theme-toggle");

// ---------- State ----------
const passageText =
  "the quick brown fox jumps over the lazy dog and keeps running through the green field " +
  "while the sun sets slowly behind the hills and a cool wind moves across the quiet river " +
  "so every careful word you type brings you one step closer to a faster and calmer rhythm";

let charEls = [];       
let index = 0;          
let duration = 15;     
let endTime = 0;       
let timerId = null;
let started = false;
let finished = false;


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
  endTime = Date.now() + duration * 1000;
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
  resultsEl.classList.remove("hidden");
}

function resetTest() {
  clearInterval(timerId);
  timerId = null;
  started = false;
  finished = false;
  timerEl.textContent = duration;
  passageWrap.classList.remove("finished");
  resultsEl.classList.add("hidden");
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
  span.classList.remove("current");
  span.classList.add(e.key === passageText[index] ? "correct" : "wrong");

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
  if (e.key === "Tab") {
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
