import { $, track } from "../lib/dom.js";

const form = $("contact-form");
if (form) {
  const status = $("contact-status");
  const button = form.querySelector("button[type=submit]");
  const opened = Date.now();
  const say = (text, kind) => { status.textContent = text; status.className = `form-status ${kind}`; };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    // People do not tick hidden boxes or finish the form within two seconds. Bots do.
    if (data.botcheck || Date.now() - opened < 2000) return say("Please wait a moment and press Send again.", "is-error");
    data.name = data.name.trim();
    data.message = data.message.trim();
    if (!data.name || !data.message) return say("Please fill in your name and message.", "is-error");
    data.subject = `[${data.topic}] ${data.name} via digitalclockapp.com`;
    delete data.botcheck;
    button.disabled = true;
    say("Sending...", "");
    try {
      const res = await fetch(form.action, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(data) });
      const out = await res.json().catch(() => ({}));
      if (!res.ok || !out.success) throw new Error("rejected");
      form.reset();
      say("Message sent. We will reply by email.", "is-ok");
      track("contact_sent");
    } catch {
      say("Your message did not go through. It is still here, so please try again in a minute.", "is-error");
    } finally {
      button.disabled = false;
    }
  });
}
