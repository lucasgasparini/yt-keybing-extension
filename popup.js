const keyCapture = document.getElementById("key-capture");
const timeInput  = document.getElementById("time-input");
const labelInput = document.getElementById("label-input");
const addBtn     = document.getElementById("add-btn");
const cancelBtn  = document.getElementById("cancel-btn");
const errorMsg   = document.getElementById("error-msg");
const list       = document.getElementById("bindings-list");
const listToolbar = document.getElementById("list-toolbar");
const clearAllBtn = document.getElementById("clear-all-btn");

let bindings = [];
let capturedKey = null;
let listening = false;
let videoId = null;
let editingIndex = null;

function getVideoIdFromUrl(url) {
  try {
    return new URL(url).searchParams.get("v");
  } catch {
    return null;
  }
}

function save() {
  chrome.storage.sync.get({ bindingsByVideo: {} }, (r) => {
    const bindingsByVideo = r.bindingsByVideo;
    bindingsByVideo[videoId] = bindings;
    chrome.storage.sync.set({ bindingsByVideo });
  });
}

function load(cb) {
  chrome.storage.sync.get({ bindingsByVideo: {}, bindings: [] }, (r) => {
    const perVideo = videoId && r.bindingsByVideo[videoId];
    bindings = perVideo || r.bindings || [];
    cb();
  });
}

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
  if (["Control", "Alt", "Shift", "Meta"].includes(k)) return;

  parts.push(k === " " ? "Space" : k);
  capturedKey = parts.join("+");
  keyCapture.value = capturedKey;
  stopListening();
});

keyCapture.addEventListener("blur", stopListening);

function formatTime(s) {
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, "0")}`;
}

function parseTime(raw) {
  const str = raw.trim();
  if (str === "") return NaN;

  if (str.includes(":")) {
    const parts = str.split(":");
    if (parts.length !== 2) return NaN;
    const [mStr, sStr] = parts;
    if (!/^\d+$/.test(mStr) || !/^\d{1,2}$/.test(sStr) || Number(sStr) >= 60) return NaN;
    return Number(mStr) * 60 + Number(sStr);
  }

  if (!/^\d+$/.test(str)) return NaN;
  return Number(str);
}

function resetForm() {
  capturedKey = null;
  keyCapture.value = "";
  timeInput.value = "";
  labelInput.value = "";
}

function exitEditMode() {
  editingIndex = null;
  resetForm();
  addBtn.textContent = "Add Keybind";
  cancelBtn.style.display = "none";
}

function enterEditMode(i) {
  const b = bindings[i];
  editingIndex = i;
  capturedKey = b.key;
  keyCapture.value = b.key;
  timeInput.value = formatTime(b.time);
  labelInput.value = b.label || "";
  errorMsg.textContent = "";
  addBtn.textContent = "Save Changes";
  cancelBtn.style.display = "block";
}

cancelBtn.addEventListener("click", () => {
  errorMsg.textContent = "";
  exitEditMode();
});

clearAllBtn.addEventListener("click", () => {
  if (!videoId || bindings.length === 0) return;
  if (!confirm("Clear all keybinds for this video? This can't be undone.")) return;

  bindings = [];
  save();
  exitEditMode();
  render();
});

function render() {
  list.innerHTML = "";

  if (!videoId) {
    listToolbar.style.display = "none";
    list.textContent = "Open a YouTube video to see and add keybinds for it.";
    return;
  }

  listToolbar.style.display = "flex";
  clearAllBtn.disabled = bindings.length === 0;

  if (bindings.length === 0) return;

  bindings.forEach((b, i) => {
    const row = document.createElement("div");
    row.className = "binding-row" +
      (b.enabled === false ? " disabled" : "") +
      (i === editingIndex ? " editing" : "");

    row.innerHTML = `
      <div class="key-time-group">
        <span class="binding-key">${escHtml(b.key)}</span>
        ${b.label ? `<span class="binding-label">${escHtml(b.label)}</span>` : ""}
      </div>
      <span class="binding-time">${formatTime(b.time)}</span>
      <div class="row-actions">
        <button class="icon-btn edit" title="Edit" data-i="${i}">✎</button>
        <button class="icon-btn toggle" title="${b.enabled === false ? "Enable" : "Disable"}" data-i="${i}">
          ${b.enabled === false ? "○" : "●"}
        </button>
        <button class="icon-btn delete" title="Remove" data-i="${i}">✕</button>
      </div>
    `;

    list.appendChild(row);
  });

  list.querySelectorAll(".edit").forEach((btn) => {
    btn.addEventListener("click", () => {
      enterEditMode(+btn.dataset.i);
      render();
    });
  });

  list.querySelectorAll(".toggle").forEach((btn) => {
    btn.addEventListener("click", () => {
      const i = +btn.dataset.i;
      bindings[i].enabled = bindings[i].enabled === false ? true : false;
      save();
      render();
    });
  });

  list.querySelectorAll(".delete").forEach((btn) => {
    btn.addEventListener("click", () => {
      const i = +btn.dataset.i;
      bindings.splice(i, 1);
      if (editingIndex === i) {
        exitEditMode();
      } else if (editingIndex !== null && i < editingIndex) {
        editingIndex -= 1;
      }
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

addBtn.addEventListener("click", () => {
  errorMsg.textContent = "";

  if (!videoId) {
    errorMsg.textContent = "Open a YouTube video to add a keybind.";
    return;
  }

  if (!capturedKey) {
    errorMsg.textContent = "Please capture a key first.";
    return;
  }

  const time = parseTime(timeInput.value);
  if (isNaN(time) || time < 0) {
    errorMsg.textContent = "Enter a valid time as MM:SS or seconds.";
    return;
  }

  const label = labelInput.value.trim();

  if (editingIndex !== null) {
    const dupe = bindings.find((b, i) => b.key === capturedKey && i !== editingIndex);
    if (dupe) {
      errorMsg.textContent = `"${capturedKey}" is already bound. Saved anyway.`;
    }

    bindings[editingIndex] = { ...bindings[editingIndex], key: capturedKey, time, label };
    save();
    render();
    exitEditMode();
    return;
  }

  const dupe = bindings.find((b) => b.key === capturedKey);
  if (dupe) {
    errorMsg.textContent = `"${capturedKey}" is already bound. Added anyway.`;
  }

  bindings.push({ key: capturedKey, time, label, enabled: true });
  save();
  render();
  resetForm();
});

chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => {
  videoId = tab?.url ? getVideoIdFromUrl(tab.url) : null;
  load(render);
});
