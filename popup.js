// popup.js — manages the extension's settings UI

const keyCapture = document.getElementById("key-capture");
const timeInput  = document.getElementById("time-input");
const labelInput = document.getElementById("label-input");
const addBtn     = document.getElementById("add-btn");
const errorMsg   = document.getElementById("error-msg");
const list       = document.getElementById("bindings-list");

let bindings = [];
let capturedKey = null;
let listening = false;

// ─── Storage helpers ─────────────────────────────────────────────────────────

function save() {
  chrome.storage.sync.set({ bindings });
}

function load(cb) {
  chrome.storage.sync.get({ bindings: [] }, (r) => {
    bindings = r.bindings || [];
    cb();
  });
}

// ─── Key capture ─────────────────────────────────────────────────────────────

function startListening() {
  listening = true;
  capturedKey = null;
  keyCapture.value = "Press any key…";
  keyCapture.classList.add("listening");
}

function stopListening() {
  listening = false;
  keyCapture.classList.remove("listening");
}

keyCapture.addEventListener("click", startListening);

keyCapture.addEventListener("keydown", (e) => {
  if (!listening) return;
  e.preventDefault();
  e.stopPropagation();

  const parts = [];
  if (e.ctrlKey)  parts.push("Ctrl");
  if (e.altKey)   parts.push("Alt");
  if (e.shiftKey) parts.push("Shift");
  if (e.metaKey)  parts.push("Meta");

  const k = e.key;
  if (["Control", "Alt", "Shift", "Meta"].includes(k)) return; // wait for real key

  parts.push(k === " " ? "Space" : k);
  capturedKey = parts.join("+");
  keyCapture.value = capturedKey;
  stopListening();
});

keyCapture.addEventListener("blur", stopListening);

// ─── Render ──────────────────────────────────────────────────────────────────

function formatTime(s) {
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, "0")}`;
}

function render() {
  list.innerHTML = "";

  if (bindings.length === 0) return; // empty state handled by CSS

  bindings.forEach((b, i) => {
    const row = document.createElement("div");
    row.className = "binding-row" + (b.enabled === false ? " disabled" : "");

    row.innerHTML = `
      <div class="key-time-group">
        <span class="binding-key">${escHtml(b.key)}</span>
        ${b.label ? `<span class="binding-label">${escHtml(b.label)}</span>` : ""}
      </div>
      <span class="binding-time">${formatTime(b.time)}</span>
      <div class="row-actions">
        <button class="icon-btn toggle" title="${b.enabled === false ? "Enable" : "Disable"}" data-i="${i}">
          ${b.enabled === false ? "○" : "●"}
        </button>
        <button class="icon-btn delete" title="Remove" data-i="${i}">✕</button>
      </div>
    `;

    list.appendChild(row);
  });

  // Toggle enabled
  list.querySelectorAll(".toggle").forEach((btn) => {
    btn.addEventListener("click", () => {
      const i = +btn.dataset.i;
      bindings[i].enabled = bindings[i].enabled === false ? true : false;
      save();
      render();
    });
  });

  // Delete
  list.querySelectorAll(".delete").forEach((btn) => {
    btn.addEventListener("click", () => {
      const i = +btn.dataset.i;
      bindings.splice(i, 1);
      save();
      render();
    });
  });
}

function escHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// ─── Add binding ─────────────────────────────────────────────────────────────

addBtn.addEventListener("click", () => {
  errorMsg.textContent = "";

  if (!capturedKey) {
    errorMsg.textContent = "Please capture a key first.";
    return;
  }

  const rawTime = timeInput.value.trim();
  if (rawTime === "" || isNaN(Number(rawTime)) || Number(rawTime) < 0) {
    errorMsg.textContent = "Enter a valid time in seconds (≥ 0).";
    return;
  }

  const time = Math.round(Number(rawTime));
  const label = labelInput.value.trim();

  // Warn if key is already bound (but still allow it — user can disable the old one)
  const dupe = bindings.find((b) => b.key === capturedKey);
  if (dupe) {
    errorMsg.textContent = `"${capturedKey}" is already bound. Added anyway.`;
  }

  bindings.push({ key: capturedKey, time, label, enabled: true });
  save();
  render();

  // Reset form
  capturedKey = null;
  keyCapture.value = "";
  timeInput.value = "";
  labelInput.value = "";
});

// ─── Init ────────────────────────────────────────────────────────────────────

load(render);
