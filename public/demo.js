/**
 * demo.js: the Sella web demo.
 *
 * Renders the chat, sends the full conversation to the agent backend and
 * streams its reply into the page. The sales logic lives in the backend
 * (the sella-agent repository); this file only handles the interface.
 */

const AGENT_BASE = "https://sella-agent.onrender.com";
const AGENT_URL = AGENT_BASE + "/chat";
const WAKE_NOTE_DELAY_MS = 5000;

// ─── Language ─────────────────────────────────────────────────────────────────
// Follows the landing page EN/ES toggle. Rioplatense Spanish (voseo).
const DEMO_I18N = {
  en: {
    subtitle: "Demo clothing store",
    emptyTitle: "How can I help?",
    emptyText: "Ask like a shopper would. Sella recommends a product from a demo store and hands you a checkout link.",
    chips: ["I want a winter jacket", "A hoodie under $50"],
    placeholder: "Type a message",
    send: "Send",
    error: "Couldn't reach the demo server. Please try again.",
    wake: "Waking up the demo server. The first reply can take up to a minute.",
  },
  es: {
    subtitle: "Tienda de ropa demo",
    emptyTitle: "¿En qué te ayudo?",
    emptyText: "Preguntá como lo haría un cliente. Sella te recomienda un producto de una tienda demo y te pasa el link al checkout.",
    chips: ["Quiero una campera de invierno", "Un buzo de menos de $50"],
    placeholder: "Escribí un mensaje",
    send: "Enviar",
    error: "No se pudo conectar con el servidor de la demo. Probá de nuevo.",
    wake: "Despertando el servidor de la demo. La primera respuesta puede tardar hasta un minuto.",
  },
};

let demoLang = "en";
const t = () => DEMO_I18N[demoLang];

// ─── DOM helpers ──────────────────────────────────────────────────────────────
const $ = (id) => document.getElementById(id);

function getTime() {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function scrollToBottom() {
  const el = $("messages");
  if (el) el.scrollTop = el.scrollHeight;
}

function clearEmptyState() {
  const el = $("emptyState");
  if (el) el.remove();
}

function appendMessage(text, type) {
  clearEmptyState();
  const row = document.createElement("div");
  row.className = `message-row ${type === "user" ? "user-row" : "bot-row"}`;

  const bubble = document.createElement("div");
  bubble.className = `msg ${type}`;
  bubble.textContent = text;

  const time = document.createElement("div");
  time.className = "time";
  time.textContent = getTime();

  row.appendChild(bubble);
  row.appendChild(time);
  $("messages").appendChild(row);
  scrollToBottom();
  return row;
}

// Animated "typing" bubble shown until the first token arrives. If the reply
// is slow (the free server sleeps when idle), a short note explains the wait.
function appendTyping() {
  clearEmptyState();
  const row = document.createElement("div");
  row.className = "message-row bot-row";
  const bubble = document.createElement("div");
  bubble.className = "msg bot typing";
  bubble.innerHTML =
    '<span class="typing-dots" aria-hidden="true"><span></span><span></span><span></span></span>';
  row.appendChild(bubble);
  $("messages").appendChild(row);
  scrollToBottom();

  const timer = setTimeout(() => {
    const note = document.createElement("div");
    note.className = "wake-note";
    note.textContent = t().wake;
    row.appendChild(note);
    scrollToBottom();
  }, WAKE_NOTE_DELAY_MS);

  return {
    remove() {
      clearTimeout(timer);
      row.remove();
    },
  };
}

// Show links as host and path only, so long checkout URLs stay readable.
function shortUrl(url) {
  try {
    const u = new URL(url.replace(/&amp;/g, "&"));
    return u.host.replace(/^www\./, "") + (u.pathname === "/" ? "" : u.pathname) + (u.search ? " →" : "");
  } catch (e) {
    return url;
  }
}

// Escape the text, then turn URLs into links. Trailing punctuation stays text.
function linkify(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML.replace(/https?:\/\/[^\s<]+/g, (url) => {
    const trail = url.match(/[.,;:!?)]+$/);
    const clean = trail ? url.slice(0, -trail[0].length) : url;
    return `<a href="${clean}" target="_blank" rel="noopener" class="chat-link">${shortUrl(clean)}</a>${trail ? trail[0] : ""}`;
  });
}

// ─── Server communication ─────────────────────────────────────────────────────
// The full conversation is sent with every request so the agent keeps context.
const chatHistory = [];
let busy = false;

function setBusy(value) {
  busy = value;
  const btn = document.querySelector(".send-btn");
  if (btn) btn.disabled = value;
}

async function sendToServer(message) {
  setBusy(true);
  const typing = appendTyping();
  const outgoing = chatHistory.concat([{ role: "user", content: message }]);

  try {
    const response = await fetch(AGENT_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: outgoing, lang: demoLang }),
    });

    // Limits and errors come back as JSON with a visitor-facing message.
    if (!response.ok || !response.body) {
      let reply = null;
      try {
        const data = await response.json();
        if (data && typeof data.reply === "string") reply = data.reply;
      } catch (e) {}
      typing.remove();
      appendMessage(reply || t().error, "bot");
      return;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let full = "";
    let bubble = null;

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      const chunk = decoder.decode(value, { stream: true });
      if (!chunk) continue;
      full += chunk;
      if (!bubble) {
        typing.remove();
        bubble = appendMessage("", "bot").querySelector(".msg");
      }
      bubble.textContent = full;
      scrollToBottom();
    }
    full += decoder.decode();

    if (!bubble || !full.trim()) {
      typing.remove();
      if (bubble) bubble.closest(".message-row").remove();
      appendMessage(t().error, "bot");
      return;
    }

    bubble.innerHTML = linkify(full);
    scrollToBottom();
    // Record both turns only once a real reply has arrived.
    chatHistory.push({ role: "user", content: message });
    chatHistory.push({ role: "assistant", content: full });
  } catch (err) {
    console.error("[demo] Server error:", err);
    typing.remove();
    appendMessage(t().error, "bot");
  } finally {
    setBusy(false);
  }
}

// ─── Input handling ───────────────────────────────────────────────────────────
function send(text) {
  if (busy) return;
  const input = $("input");
  const userText = (text != null ? text : input.value).trim();
  if (!userText) return;
  appendMessage(userText, "user");
  input.value = "";
  sendToServer(userText);
}

$("input").addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.isComposing) {
    e.preventDefault();
    send();
  }
});
document.querySelector(".send-btn").addEventListener("click", () => send());
document.querySelectorAll("#emptyState .chip").forEach((chip, i) => {
  chip.addEventListener("click", () => send(t().chips[i]));
});

// ─── Language switching ───────────────────────────────────────────────────────
function applyDemoLang(lang) {
  if (lang !== "en" && lang !== "es") lang = "en";
  demoLang = lang;
  const s = t();
  document.documentElement.lang = lang;

  const subtitle = $("subtitleText");
  if (subtitle) subtitle.textContent = s.subtitle;

  const h2 = document.querySelector("#emptyState h2");
  if (h2) h2.textContent = s.emptyTitle;
  const p = document.querySelector("#emptyState p");
  if (p) p.textContent = s.emptyText;
  document.querySelectorAll("#emptyState .chip").forEach((chip, i) => {
    chip.textContent = s.chips[i];
  });

  $("input").placeholder = s.placeholder;
  document.querySelector(".send-btn").textContent = s.send;

  document.querySelectorAll("#langToggle .lang-opt").forEach((b) => {
    const active = b.getAttribute("data-lang") === lang;
    b.classList.toggle("active", active);
    b.setAttribute("aria-pressed", active ? "true" : "false");
  });
}

// Precedence: ?lang query param, then the choice shared with the landing page,
// then English.
function getInitialDemoLang() {
  try {
    const q = new URLSearchParams(window.location.search).get("lang");
    if (q === "en" || q === "es") return q;
    const saved = localStorage.getItem("sella_lang");
    if (saved === "en" || saved === "es") return saved;
  } catch (e) {}
  return "en";
}

// The landing page (a separate document) sends its language via postMessage.
window.addEventListener("message", (e) => {
  if (e.origin !== window.location.origin) return;
  const data = e.data;
  if (data && data.type === "sella-lang") applyDemoLang(data.lang);
});

// When opened on its own (not inside the landing page), show the EN | ES
// toggle inside the chat header.
if (window.self === window.top) {
  const toggle = $("langToggle");
  const header = document.querySelector(".header");
  if (toggle && header) {
    header.appendChild(toggle);
    toggle.classList.add("standalone");
    toggle.querySelectorAll(".lang-opt").forEach((b) => {
      b.addEventListener("click", () => {
        const lang = b.getAttribute("data-lang");
        applyDemoLang(lang);
        try { localStorage.setItem("sella_lang", lang); } catch (e) {}
      });
    });
  }
}

applyDemoLang(getInitialDemoLang());

// Wake the backend early so the first reply is quicker. Costs no AI usage.
fetch(AGENT_BASE + "/health", { method: "GET" }).catch(() => {});
