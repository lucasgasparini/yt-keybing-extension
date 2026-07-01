let bindings = [];

function getVideoId() {
  try {
    return new URL(location.href).searchParams.get("v");
  } catch {
    return null;
  }
}

let currentVideoId = getVideoId();

function loadBindings() {
  chrome.storage.sync.get({ bindingsByVideo: {}, bindings: [] }, (result) => {
    const perVideo = currentVideoId && result.bindingsByVideo[currentVideoId];
    bindings = perVideo || result.bindings || [];
  });
}

loadBindings();

chrome.storage.onChanged.addListener((changes) => {
  if (changes.bindingsByVideo || changes.bindings) {
    loadBindings();
  }
});

function handleNavigation() {
  const videoId = getVideoId();
  if (videoId !== currentVideoId) {
    currentVideoId = videoId;
    loadBindings();
  }
}

window.addEventListener("yt-navigate-finish", handleNavigation);
window.addEventListener("popstate", handleNavigation);

function normaliseKey(event) {
  const parts = [];
  if (event.ctrlKey) parts.push("Ctrl");
  if (event.altKey) parts.push("Alt");
  if (event.shiftKey) parts.push("Shift");
  if (event.metaKey) parts.push("Meta");

  const key = event.key;
  if (["Control", "Alt", "Shift", "Meta"].includes(key)) return null;

  parts.push(key === " " ? "Space" : key);
  return parts.join("+");
}

document.addEventListener(
  "keydown",
  (event) => {
    const tag = document.activeElement?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || document.activeElement?.isContentEditable) {
      return;
    }

    const pressed = normaliseKey(event);
    if (!pressed) return;

    const match = bindings.find((b) => b.key === pressed && b.enabled !== false);
    if (!match) return;

    const video = document.querySelector("video");
    if (!video) return;

    event.preventDefault();
    event.stopImmediatePropagation();

    video.currentTime = match.time;

    showToast(`⏩ Jumped to ${formatTime(match.time)}${match.label ? ` — ${match.label}` : ""}`);
  },
  true
);

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function showToast(message) {
  document.getElementById("ytk-toast")?.remove();

  const toast = document.createElement("div");
  toast.id = "ytk-toast";
  toast.textContent = message;

  Object.assign(toast.style, {
    position: "fixed",
    bottom: "80px",
    left: "50%",
    transform: "translateX(-50%)",
    background: "rgba(15, 15, 15, 0.92)",
    color: "#fff",
    padding: "10px 20px",
    borderRadius: "8px",
    fontSize: "14px",
    fontFamily: "system-ui, sans-serif",
    fontWeight: "500",
    letterSpacing: "0.01em",
    boxShadow: "0 4px 24px rgba(0,0,0,0.4)",
    zIndex: "999999",
    pointerEvents: "none",
    transition: "opacity 0.3s ease",
    opacity: "1",
    border: "1px solid rgba(255,255,255,0.1)",
  });

  document.body.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = "0";
    setTimeout(() => toast.remove(), 350);
  }, 1800);
}
