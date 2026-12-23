// Full screen for a clock, with the screen kept awake where the device allows it.
export function setupFullScreen(stage, openButton, closeButton) {
  let wakeLock = null;
  const isFull = () => document.fullscreenElement || stage.classList.contains("is-full");
  async function keepAwake(on) {
    try {
      if (on && "wakeLock" in navigator) wakeLock = await navigator.wakeLock.request("screen");
      else if (wakeLock) { await wakeLock.release(); wakeLock = null; }
    } catch { /* the device may refuse, for example on low battery */ }
  }
  function enter() {
    const fallback = () => stage.classList.add("is-full"); // iPhones cannot full-screen a page element
    if (stage.requestFullscreen) stage.requestFullscreen().catch(fallback);
    else fallback();
    keepAwake(true);
  }
  function exit() {
    stage.classList.remove("is-full");
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    keepAwake(false);
  }
  openButton.addEventListener("click", enter);
  closeButton.addEventListener("click", exit);
  document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement) keepAwake(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && stage.classList.contains("is-full")) exit(); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden && isFull()) keepAwake(true); });
}
