const themeSelect = document.getElementById("themeSelect");
const focusToggle = document.querySelector(".switch input");
const storedFocus = localStorage.getItem("hostomock-focus");

const applyTheme = (theme) => {
  document.body.setAttribute("data-theme", theme);
  localStorage.setItem("hostomock-theme", theme);
};

const storedTheme = localStorage.getItem("hostomock-theme");
if (storedTheme) {
  themeSelect.value = storedTheme;
  applyTheme(storedTheme);
}

if (focusToggle) {
  if (storedFocus === "enabled") {
    focusToggle.checked = true;
    document.body.classList.add("focus-mode");
  }

  focusToggle.addEventListener("change", (event) => {
    if (event.target.checked) {
      document.body.classList.add("focus-mode");
      localStorage.setItem("hostomock-focus", "enabled");
    } else {
      document.body.classList.remove("focus-mode");
      localStorage.setItem("hostomock-focus", "disabled");
    }
  });
}

themeSelect.addEventListener("change", (event) => {
  applyTheme(event.target.value);
});
