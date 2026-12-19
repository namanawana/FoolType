// FoolType

// ---------- Elements ----------
const modeButtons = document.querySelectorAll(".mode");
const timerEl = document.getElementById("timer");
const passageWrap = document.getElementById("passage-wrap");
const passage = document.getElementById("passage");
const themeBtn = document.getElementById("theme-toggle");

// ---------- State ----------
let passageText = "the quick brown fox jumps over the lazy dog and keeps running through the green field";
let charEls = [];   
let index = 0;     

// ---------- Build the passage ----------
function renderPassage() {
  passage.innerHTML = "";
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

// ---------- Handle one keystroke ----------
function handleKey(e) {

  if (e.ctrlKey || e.metaKey || e.altKey) return;

  if (e.key === "Backspace") {
    e.preventDefault();
    if (index === 0) return;
    charEls[index]?.classList.remove("current");   // optional chaining: safe at the end
    index--;
    charEls[index].className = "char current" + (passageText[index] === " " ? " space" : "");
    return;
  }

  
  if (e.key.length !== 1) return;

  e.preventDefault();                    
  if (index >= passageText.length) return; 

  const expected = passageText[index];
  const span = charEls[index];

  span.classList.remove("current");
  span.classList.add(e.key === expected ? "correct" : "wrong");

  index++;
  if (index < charEls.length) charEls[index].classList.add("current");
}

// ---------- Listeners ----------
passage.addEventListener("keydown", handleKey);

document.addEventListener("keydown", (e) => {
  if (document.activeElement === document.body && e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
    passage.focus();
    handleKey(e);
  }
});

passage.addEventListener("focus", () => passageWrap.classList.remove("unfocused"));
passage.addEventListener("blur", () => passageWrap.classList.add("unfocused"));
passageWrap.addEventListener("click", () => passage.focus());

// Restart button
document.getElementById("restart").addEventListener("click", () => {
  renderPassage();
  passage.focus();
});

// ---------- Mode buttons  ----------
modeButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    modeButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    timerEl.textContent = btn.dataset.time;
  });
});

// ---------- Theme toggle  ----------
const savedTheme = localStorage.getItem("theme");
if (savedTheme) document.documentElement.dataset.theme = savedTheme;

themeBtn.addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
  document.documentElement.dataset.theme = next;
  localStorage.setItem("theme", next);
});

renderPassage();
