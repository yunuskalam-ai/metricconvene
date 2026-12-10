// The first paint already has the right theme (public/theme-init.js); this keeps the toggle in step.
const KEY = "mc-theme";

type Theme = "light" | "dark";

function current(): Theme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

function label(button: HTMLButtonElement) {
  const next = current() === "dark" ? "light" : "dark";
  button.setAttribute("aria-label", `Switch to ${next} theme`);
  button.dataset.mode = current();
}

/** Wires every `[data-theme-toggle]` button on the page. */
export function initThemeToggle(onChange?: (theme: Theme) => void) {
  const buttons = document.querySelectorAll<HTMLButtonElement>("[data-theme-toggle]");
  for (const button of buttons) {
    label(button);
    button.addEventListener("click", () => {
      const next: Theme = current() === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      try {
        localStorage.setItem(KEY, next);
      } catch {
        // Storage blocked (private mode): the choice lasts for this page only.
      }
      buttons.forEach(label);
      onChange?.(next);
    });
  }
}
