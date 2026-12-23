// Small page helpers. Text always goes in as text, never as HTML.
export const $ = (id) => document.getElementById(id);

export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (key === "class") el.className = value;
    else if (key === "data") Object.assign(el.dataset, value);
    else if (key.startsWith("on")) el.addEventListener(key.slice(2), value);
    else if (key in el && typeof value !== "string") el[key] = value;
    else el.setAttribute(key, value === true ? "" : value);
  }
  el.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== false));
  return el;
}

/** Going into a text box selects what is in it, so typing replaces it. A mouse click would undo that, so it selects again after the click. */
export function selectOnFocus(root) {
  let pressed = null;
  root.addEventListener("focusin", (e) => { if (e.target.matches('input[type="text"]')) e.target.select(); });
  root.addEventListener("pointerdown", (e) => { pressed = e.target.matches('input[type="text"]') && e.target !== document.activeElement ? e.target : null; });
  root.addEventListener("click", (e) => { if (pressed && e.target === pressed) pressed.select(); });
}

let toastTimer = 0;
export function toast(message, action) {
  const el = $("toast");
  const btn = $("toast-action");
  $("toast-text").textContent = message;
  btn.hidden = !action;
  btn.textContent = action ? action.label : "";
  btn.onclick = action ? () => { el.classList.remove("is-visible"); action.run(); } : null;
  el.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("is-visible"), action ? 8000 : 3500);
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = h("textarea", { class: "offscreen", readonly: true });
    ta.value = text;
    document.body.append(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch { ok = false; }
    ta.remove();
    return ok;
  }
}

export function download(filename, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = h("a", { href: url, download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Records an anonymous action in Google Analytics. Never pass anything the visitor typed. */
export function track(event, params = {}) {
  if (typeof window.gtag === "function") window.gtag("event", event, params);
}
