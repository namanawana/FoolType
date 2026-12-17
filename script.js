// FoolType: starter script
// Plan:
//   Dec 19: build passage spans, handle keydown, correct/wrong, backspace, cursor
//   Dec 20: mode buttons + countdown
//   Dec 21: WPM + accuracy using Date.now()

const modeButtons = document.querySelectorAll(".mode");
const timerEl = document.getElementById("timer");

// For now: clicking a mode just highlights it and updates the timer display.
modeButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    modeButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    timerEl.textContent = btn.dataset.time;
  });
});

// Theme toggle (saved to localStorage so it survives a refresh)
const themeBtn = document.getElementById("theme-toggle");
const savedTheme = localStorage.getItem("theme");
if (savedTheme) document.documentElement.dataset.theme = savedTheme;

themeBtn.addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
  document.documentElement.dataset.theme = next;
  localStorage.setItem("theme", next);
});
