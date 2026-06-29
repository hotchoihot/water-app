// ===== 물어항 PWA =====

const DEFAULTS = { goal: 2000, notify: false, interval: 60 };
const PER_FISH = 200; // 200ml 마실 때마다 물고기 1마리

const praises = [
  "좋아요! 어항에 물이 차고 있어요 💧",
  "물고기가 한 마리 늘었어요! 🐟",
  "잘하고 있어요, 계속 채워요! 🫧",
  "어항이 점점 북적여요 🐠",
  "물 마시는 당신, 멋져요 😊",
  "조금만 더 하면 어항 완성! 🔥",
];
// 물고기 종류 (마릴수록 다양하게 등장)
const fishPool = ["🐟","🐠","🐡","🦐","🦑","🐙","🦀","🐢","🐬","🐳","🐋","🦞"];

// ----- 상태 -----
function todayKey() {
  const d = new Date();
  return `water-${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}
function loadSettings() {
  return { ...DEFAULTS, ...JSON.parse(localStorage.getItem("water-settings") || "{}") };
}
function saveSettingsData(s) { localStorage.setItem("water-settings", JSON.stringify(s)); }
function loadToday() { return JSON.parse(localStorage.getItem(todayKey()) || "[]"); }
function saveToday(arr) { localStorage.setItem(todayKey(), JSON.stringify(arr)); }

let settings = loadSettings();
let drinks = loadToday();

// ----- DOM -----
const $ = (id) => document.getElementById(id);
const waterEl = $("water");
const fishesEl = $("fishes");
const praiseEl = $("praise");
const currentEl = $("currentMl");
const goalEl = $("goalMl");
const fishCountEl = $("fishCount");

// 결정적 의사난수 (물고기 위치가 리렌더 때마다 안 튀게)
function rand(seed) {
  const x = Math.sin(seed * 999.13) * 10000;
  return x - Math.floor(x);
}

function total() { return drinks.reduce((a, b) => a + b, 0); }

function render() {
  const cur = total();
  const goal = settings.goal;
  const pct = Math.min(100, Math.round((cur / goal) * 100));

  currentEl.textContent = cur;
  goalEl.textContent = goal;
  // 수위 (바닥 자갈 위로 올라오게 최소 8%부터)
  waterEl.style.height = (cur > 0 ? Math.max(8, pct) : 0) + "%";

  // 물고기 수
  const fishCount = Math.floor(cur / PER_FISH);
  fishCountEl.textContent = `🐟 ${fishCount}마리`;

  // 물고기 렌더 (물 영역 안에 배치)
  fishesEl.innerHTML = "";
  for (let i = 0; i < fishCount; i++) {
    const fish = document.createElement("span");
    fish.className = "fish";
    fish.textContent = fishPool[i % fishPool.length];
    const top = 10 + rand(i + 1) * 65;        // 물 영역 상단~하단
    const left = 6 + rand(i + 50) * 70;       // 좌우
    const dur = 6 + rand(i + 99) * 6;         // 헤엄 속도
    fish.style.top = top + "%";
    fish.style.left = left + "%";
    fish.style.animationDuration = dur + "s";
    fish.style.animationDelay = (rand(i + 7) * -dur) + "s";
    fishesEl.appendChild(fish);
  }

  if (pct >= 100) praiseEl.textContent = "🎉 어항 완성! 오늘 목표 달성, 정말 잘했어요!";
}

function addWater(amount) {
  const before = Math.floor(total() / PER_FISH);
  drinks.push(amount);
  saveToday(drinks);
  render();
  const after = Math.floor(total() / PER_FISH);
  // 새 물고기 등장 시 마지막 물고기 팝
  if (after > before) {
    const last = fishesEl.lastChild;
    if (last) { last.style.transform = "scale(1.6)"; setTimeout(() => (last.style.transform = ""), 250); }
  }
  if (total() < settings.goal) {
    praiseEl.textContent = praises[Math.floor(Math.random() * praises.length)];
  }
}

function undo() {
  if (drinks.length === 0) return;
  drinks.pop();
  saveToday(drinks);
  praiseEl.textContent = "되돌렸어요. 다시 힘내요!";
  render();
}

// ----- 이벤트 -----
document.querySelectorAll(".drink-btn").forEach((btn) => {
  btn.addEventListener("click", () => addWater(Number(btn.dataset.amount)));
});
$("undoBtn").addEventListener("click", undo);

// 설정
const panel = $("settingsPanel");
$("settingsBtn").addEventListener("click", () => {
  $("goalInput").value = settings.goal;
  $("notifyToggle").checked = settings.notify;
  $("intervalInput").value = settings.interval;
  panel.classList.remove("hidden");
});
$("closeSettings").addEventListener("click", () => panel.classList.add("hidden"));
$("saveSettings").addEventListener("click", async () => {
  settings.goal = Math.max(500, Number($("goalInput").value) || DEFAULTS.goal);
  settings.interval = Math.max(15, Number($("intervalInput").value) || DEFAULTS.interval);
  const wantNotify = $("notifyToggle").checked;
  if (wantNotify && "Notification" in window && Notification.permission !== "granted") {
    const perm = await Notification.requestPermission();
    settings.notify = perm === "granted";
  } else {
    settings.notify = wantNotify;
  }
  saveSettingsData(settings);
  panel.classList.add("hidden");
  render();
  setupNotify();
});

// ----- 알림 (앱 열려있을 때 주기 알림) -----
let notifyTimer = null;
function setupNotify() {
  if (notifyTimer) clearInterval(notifyTimer);
  if (!settings.notify || !("Notification" in window) || Notification.permission !== "granted") return;
  notifyTimer = setInterval(() => {
    if (total() < settings.goal) {
      new Notification("🐟 물어항", { body: "물 마실 시간이에요! 물고기가 기다려요 💧" });
    }
  }, settings.interval * 60 * 1000);
}

// ----- 서비스워커 -----
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}

// ----- 시작 -----
render();
setupNotify();
