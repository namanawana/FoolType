

const modeButtons = document.querySelectorAll(".mode");
const timerEl = document.getElementById("timer");

modeButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    modeButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    timerEl.textContent = btn.dataset.time;
  });
});

const themeBtn = document.getElementById("theme-toggle");
const savedTheme = localStorage.getItem("theme");
if (savedTheme) document.documentElement.dataset.theme = savedTheme;

themeBtn.addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
  document.documentElement.dataset.theme = next;
  localStorage.setItem("theme", next);
});

const passageWrap = document.getElementById("passage-wrap");
const passage = document.getElementById("passage");

function focusPassage() {
  passage.focus();
}

passage.addEventListener("focus", () => passageWrap.classList.remove("unfocused"));
passage.addEventListener("blur", () => passageWrap.classList.add("unfocused"));
passageWrap.addEventListener("click", focusPassage);

document.getElementById("restart").addEventListener("click", focusPassage);
