import { $ } from "../lib/dom.js";

const buttons = [...document.querySelectorAll("[data-filter]")];
const cards = [...document.querySelectorAll("#blog-list [data-category]")];
buttons.forEach((b) => b.addEventListener("click", () => {
  buttons.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
  let shown = 0;
  cards.forEach((c) => {
    c.hidden = Boolean(b.dataset.filter) && c.dataset.category !== b.dataset.filter;
    if (!c.hidden) shown += 1;
  });
  $("blog-empty").hidden = shown > 0;
}));
