// ======================================
// RETRO PORTAL v1.0
// ======================================

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => document.querySelectorAll(selector);

const desktop = $("#desktop");
const taskbarWindows = $("#taskbar-windows");
const startMenu = $("#start-menu");

let topZ = 20;

// ======================================
// データ保存
// ======================================

function loadData(key, fallback) {
  try {
    const data = localStorage.getItem("retro_" + key);
    return data === null ? fallback : JSON.parse(data);
  } catch {
    return fallback;
  }
}

function saveData(key, value) {
  try {
    localStorage.setItem("retro_" + key, JSON.stringify(value));
  } catch {
    alert("保存できませんでした。ブラウザの保存設定を確認してください。");
  }
}

// ======================================
// ウィンドウ管理
// ======================================

function getWindow(name) {
  return $("#window-" + name);
}

function focusWindow(win) {
  $$(".window").forEach(w => w.classList.remove("focused"));

  win.classList.add("focused");
  win.style.zIndex = ++topZ;

  $$(".task-button").forEach(btn => {
    btn.classList.toggle(
      "selected",
      btn.dataset.task === win.id
    );
  });
}

function updateTaskbar() {
  taskbarWindows.innerHTML = "";

  $$(".window").forEach(win => {
    if (!win.classList.contains("active")) return;

    const button = document.createElement("button");
    button.className = "task-button";
    button.dataset.task = win.id;
    button.textContent = win.dataset.title;

    if (win.classList.contains("focused")) {
      button.classList.add("selected");
    }

    button.addEventListener("click", () => {
      if (win.classList.contains("minimized")) {
        win.classList.remove("minimized");
        win.classList.add("active");
        focusWindow(win);
      } else if (win.classList.contains("focused")) {
        minimizeWindow(win);
      } else {
        focusWindow(win);
      }
    });

    taskbarWindows.appendChild(button);
  });
}

function openWindow(name) {
  const win = getWindow(name);
  if (!win) return;

  win.classList.remove("minimized");
  win.classList.add("active");

  focusWindow(win);
  updateTaskbar();
  startMenu.classList.add("hidden");
}

function closeWindow(win) {
  win.classList.remove("active", "focused", "minimized", "maximized");
  updateTaskbar();
}

function minimizeWindow(win) {
  win.classList.remove("focused");
  win.classList.add("minimized");
  updateTaskbar();
}

function maximizeWindow(win) {
  win.classList.toggle("maximized");
  focusWindow(win);
}

$$("[data-open]").forEach(button => {
  button.addEventListener("click", () => {
    openWindow(button.dataset.open);
  });
});

$$(".window").forEach(win => {
  win.addEventListener("pointerdown", () => focusWindow(win));

  win.querySelectorAll("[data-action]").forEach(button => {
    button.addEventListener("click", (event) => {
      event.stopPropagation();

      const action = button.dataset.action;

      if (action === "close") closeWindow(win);
      if (action === "minimize") minimizeWindow(win);
      if (action === "maximize") maximizeWindow(win);
    });
  });
});

// ======================================
// ウィンドウのドラッグ移動
// ======================================

$$(".title-bar").forEach(bar => {
  let dragging = false;
  let startX = 0;
  let startY = 0;
  let originalX = 0;
  let originalY = 0;

  const win = bar.closest(".window");

  bar.addEventListener("pointerdown", event => {
    if (event.target.closest("button")) return;
    if (win.classList.contains("maximized")) return;

    dragging = true;
    focusWindow(win);

    startX = event.clientX;
    startY = event.clientY;

    originalX = win.offsetLeft;
    originalY = win.offsetTop;

    bar.setPointerCapture(event.pointerId);
  });

  bar.addEventListener("pointermove", event => {
    if (!dragging) return;

    const x = originalX + event.clientX - startX;
    const y = originalY + event.clientY - startY;

    win.style.left = Math.max(
      0,
      Math.min(x, desktop.clientWidth - 100)
    ) + "px";

    win.style.top = Math.max(
      0,
      Math.min(y, desktop.clientHeight - 70)
    ) + "px";
  });

  bar.addEventListener("pointerup", () => {
    dragging = false;
  });

  bar.addEventListener("pointercancel", () => {
    dragging = false;
  });
});

// ======================================
// スタートメニュー
// ======================================

$("#start-button").addEventListener("click", event => {
  event.stopPropagation();
  startMenu.classList.toggle("hidden");
});

startMenu.addEventListener("click", event => {
  event.stopPropagation();
});

document.addEventListener("click", () => {
  startMenu.classList.add("hidden");
});

// ======================================
// 時計
// ======================================

function updateClock() {
  const now = new Date();

  $("#taskbar-clock").textContent =
    now.toLocaleTimeString("ja-JP", {
      hour: "2-digit",
      minute: "2-digit"
    });
}

updateClock();
setInterval(updateClock, 1000);

// ======================================
// 電卓
// ======================================

let calcValue = "0";
let calcFinished = false;

const calcDisplay = $("#calc-display");

function showCalc() {
  calcDisplay.value = calcValue;
}

$$("[data-calc]").forEach(button => {
  button.addEventListener("click", () => {
    const key = button.dataset.calc;

    if (key === "clear") {
      calcValue = "0";
      calcFinished = false;
    } else if (key === "back") {
      calcValue = calcValue.length > 1
        ? calcValue.slice(0, -1)
        : "0";
      calcFinished = false;
    } else if (key === "=") {
      try {
        const match = calcValue.match(
          /^(-?\d+(?:\.\d+)?)([+\-*/])(-?\d+(?:\.\d+)?)$/
        );

        if (!match) return;

        const a = Number(match[1]);
        const operator = match[2];
        const b = Number(match[3]);

        let result;

        if (operator === "+") result = a + b;
        if (operator === "-") result = a - b;
        if (operator === "*") result = a * b;
        if (operator === "/") result = b === 0 ? NaN : a / b;

        if (!Number.isFinite(result)) {
          calcValue = "Error";
        } else {
          calcValue = String(
            Number(result.toPrecision(12))
          );
        }

        calcFinished = true;
      } catch {
        calcValue = "Error";
        calcFinished = true;
      }
    } else if (["+", "-", "*", "/"].includes(key)) {
      if (calcValue === "Error") calcValue = "0";

      const last = calcValue.slice(-1);

      if (["+", "-", "*", "/"].includes(last)) {
        calcValue = calcValue.slice(0, -1) + key;
      } else {
        calcValue += key;
      }

      calcFinished = false;
    } else if (key === ".") {
      if (calcFinished || calcValue === "Error") {
        calcValue = "0.";
        calcFinished = false;
      } else {
        const current = calcValue.split(/[+\-*/]/).pop();
        if (!current.includes(".")) calcValue += ".";
      }
    } else {
      if (calcFinished || calcValue === "Error") {
        calcValue = key;
        calcFinished = false;
      } else if (calcValue === "0") {
        calcValue = key;
      } else {
        calcValue += key;
      }
    }

    showCalc();
  });
});

// ======================================
// メモ帳
// ======================================

const notepad = $("#notepad");
const noteStatus = $("#note-status");

notepad.value = loadData("note", "");

let noteTimer;

notepad.addEventListener("input", () => {
  noteStatus.textContent = "保存中...";

  clearTimeout(noteTimer);

  noteTimer = setTimeout(() => {
    saveData("note", notepad.value);
    noteStatus.textContent = "保存しました";
  }, 300);
});

$("#clear-note").addEventListener("click", () => {
  if (!confirm("メモを全部消しますか？")) return;

  notepad.value = "";
  saveData("note", "");
  noteStatus.textContent = "保存しました";
});


// ======================================
// RETRO CLICKER
// ======================================

const clickerCoins = $("#clicker-coins");
const clickerPower = $("#clicker-power");
const clickerPerSecond = $("#clicker-per-second");
const clickerButton = $("#clicker-button");
const clickUpgradeLevel = $("#click-upgrade-level");
const autoUpgradeLevel = $("#auto-upgrade-level");
const clickUpgradeCost = $("#click-upgrade-cost");
const autoUpgradeCost = $("#auto-upgrade-cost");
const buyClickUpgrade = $("#buy-click-upgrade");
const buyAutoUpgrade = $("#buy-auto-upgrade");
const clickerTotal = $("#clicker-total");
const clickerMessage = $("#clicker-message");
const clickerSave = $("#clicker-save");
const clickerReset = $("#clicker-reset");

const defaultClickerData = {
  coins: 0,
  total: 0,
  clickLevel: 0,
  autoLevel: 0,
  lastSaved: Date.now()
};

let clickerData = {
  ...defaultClickerData,
  ...loadData("clicker", {})
};

clickerData.coins = Math.max(0, Number(clickerData.coins) || 0);
clickerData.total = Math.max(0, Number(clickerData.total) || 0);
clickerData.clickLevel = Math.max(0, Math.floor(Number(clickerData.clickLevel) || 0));
clickerData.autoLevel = Math.max(0, Math.floor(Number(clickerData.autoLevel) || 0));

function getClickPower() {
  return 1 + clickerData.clickLevel;
}

function getAutoPower() {
  return clickerData.autoLevel;
}

function getClickCost() {
  return Math.floor(10 * Math.pow(1.6, clickerData.clickLevel));
}

function getAutoCost() {
  return Math.floor(25 * Math.pow(1.7, clickerData.autoLevel));
}

function formatCoins(value) {
  return Math.floor(value).toLocaleString("ja-JP");
}

function updateClickerUI() {
  clickerCoins.textContent = formatCoins(clickerData.coins);
  clickerPower.textContent = formatCoins(getClickPower());
  clickerPerSecond.textContent = formatCoins(getAutoPower());
  clickUpgradeLevel.textContent = clickerData.clickLevel;
  autoUpgradeLevel.textContent = clickerData.autoLevel;
  clickUpgradeCost.textContent = formatCoins(getClickCost());
  autoUpgradeCost.textContent = formatCoins(getAutoCost());
  clickerTotal.textContent = formatCoins(clickerData.total);

  buyClickUpgrade.disabled = clickerData.coins < getClickCost();
  buyAutoUpgrade.disabled = clickerData.coins < getAutoCost();
}

function saveClicker(showMessage = false) {
  clickerData.lastSaved = Date.now();
  saveData("clicker", clickerData);
  if (showMessage) clickerMessage.textContent = "セーブしました！";
}

function addClickerCoins(amount) {
  clickerData.coins += amount;
  clickerData.total += amount;
  updateClickerUI();
}

clickerButton.addEventListener("click", () => {
  const power = getClickPower();
  addClickerCoins(power);
  clickerMessage.textContent = "+" + power + " コイン！";
  saveClicker();
});

buyClickUpgrade.addEventListener("click", () => {
  const cost = getClickCost();
  if (clickerData.coins < cost) return;

  clickerData.coins -= cost;
  clickerData.clickLevel++;
  clickerMessage.textContent = "クリック力がアップ！";
  updateClickerUI();
  saveClicker();
});

buyAutoUpgrade.addEventListener("click", () => {
  const cost = getAutoCost();
  if (clickerData.coins < cost) return;

  clickerData.coins -= cost;
  clickerData.autoLevel++;
  clickerMessage.textContent = "自動生産がアップ！";
  updateClickerUI();
  saveClicker();
});

clickerSave.addEventListener("click", () => {
  saveClicker(true);
});

clickerReset.addEventListener("click", () => {
  if (!confirm("クリッカーのデータをすべてリセットしますか？")) return;

  clickerData = { ...defaultClickerData, lastSaved: Date.now() };
  saveClicker();
  updateClickerUI();
  clickerMessage.textContent = "データをリセットしました。";
});

// 放置中のコイン獲得（最大24時間分）
const previousTime = Number(clickerData.lastSaved) || Date.now();
const awaySeconds = Math.min(
  24 * 60 * 60,
  Math.max(0, (Date.now() - previousTime) / 1000)
);
const offlineCoins = Math.floor(awaySeconds * getAutoPower());

if (offlineCoins > 0) {
  clickerData.coins += offlineCoins;
  clickerData.total += offlineCoins;
  clickerMessage.textContent =
    "おかえり！放置中に " + formatCoins(offlineCoins) + " コイン獲得！";
}

// 1秒ごとの自動生産
setInterval(() => {
  const production = getAutoPower();

  if (production > 0) {
    addClickerCoins(production);
    saveClicker();
  }
}, 1000);

updateClickerUI();
saveClicker();


// ======================================
// お気に入りリンク集
// ======================================

let links = loadData("links", [
  { name: "Google", url: "https://www.google.com/" },
  { name: "Wikipedia", url: "https://www.wikipedia.org/" }
]);

const linkList = $("#link-list");


// ブラウザウィンドウ
const browserWindow = document.getElementById("window-browser");
const browserTitle = document.getElementById("browser-window-title");
const browserAddress = document.getElementById("browser-address");
const browserFrame = document.getElementById("browser-frame");
const browserReload = document.getElementById("browser-reload");

// URLをブラウザウィンドウで開く
function openLinkInBrowser(link) {
  let url;

  try {
    const inputUrl = /^https?:\/\//i.test(link.url)
      ? link.url
      : "https://" + link.url;

    url = new URL(inputUrl);

    if (!["http:", "https:"].includes(url.protocol)) {
      throw new Error("Invalid URL");
    }
  } catch (error) {
    alert("URLが正しくありません。");
    return;
  }

  browserTitle.textContent = "🌐 " + link.name;
  browserWindow.dataset.title = link.name;
  browserAddress.value = url.href;
  browserFrame.src = url.href;

  openWindow("browser");
}

// ブラウザ更新ボタン
browserReload.addEventListener("click", () => {
  if (browserAddress.value) {
    browserFrame.src = browserAddress.value;
  }
});

// URL一覧表示
function renderLinks() {
  linkList.innerHTML = "";

  links.forEach((link, index) => {
    const item = document.createElement("div");
    item.className = "link-item";

    const anchor = document.createElement("a");
    anchor.textContent = link.name;
    anchor.href = link.url;

    anchor.addEventListener("click", (event) => {
      event.preventDefault();
      openLinkInBrowser(link);
    });

    const remove = document.createElement("button");
    remove.textContent = "DEL";

    remove.addEventListener("click", () => {
      links.splice(index, 1);
      saveData("links", links);
      renderLinks();
    });

    item.append(anchor, remove);
    linkList.appendChild(item);
  });
}


$("#link-form").addEventListener("submit", event => {
  event.preventDefault();

  const name = $("#link-name").value.trim();
  let url = $("#link-url").value.trim();

  if (!name || !url) return;

  try {
    if (!/^https?:\/\//i.test(url)) {
      url = "https://" + url;
    }

    const parsed = new URL(url);

    if (!["http:", "https:"].includes(parsed.protocol)) {
      throw new Error("Invalid URL");
    }

    links.push({
      name: name,
      url: parsed.href
    });

    saveData("links", links);
    renderLinks();

    $("#link-name").value = "";
    $("#link-url").value = "";
  } catch {
    alert("正しいURLを入力してください。");
  }
});

renderLinks();

// ======================================
// ランダムメッセージ
// ======================================

const messages = [
  "今日はいいことがあるかも！",
  "ゲームのハイスコアを更新しよう！",
  "昔のインターネットへようこそ。",
  "何か新しいことに挑戦してみよう！",
  "今日もRETRO PORTALへようこそ！",
  "休憩も大切だよ。",
  "あなたの今日のラッキーカラーは青！",
  "隠された機能を探してみよう！",
  "Let's have fun!",
  "次の冒険へ出発！"
];

$("#random-button").addEventListener("click", () => {
  const index = Math.floor(Math.random() * messages.length);
  $("#random-result").textContent = messages[index];
});

// ======================================
// 壁紙設定
// ======================================

function setWallpaper(color) {
  desktop.style.backgroundColor = color;
  saveData("wallpaper", color);
}

// Wallpaper Properties
const wallpaperPreview = document.getElementById("wallpaper-preview");
const wallpaperFile = document.getElementById("wallpaper-file");
const wallpaperStatus = document.getElementById("wallpaper-status");
const wallpaperApply = document.getElementById("wallpaper-apply");
const wallpaperOk = document.getElementById("wallpaper-ok");
const wallpaperCancel = document.getElementById("wallpaper-cancel");

let savedWallpaper = loadData("wallpaper", "#008080");
let savedWallpaperImage = loadData("wallpaperImage", "");

let pendingWallpaper = savedWallpaper;
let pendingWallpaperImage = savedWallpaperImage;

function showWallpaper(element, color, image) {
  element.style.backgroundColor = color;
  element.style.backgroundImage = image ? `url("${image}")` : "none";
  element.style.backgroundSize = "cover";
  element.style.backgroundPosition = "center";
  element.style.backgroundRepeat = "no-repeat";
}

function updateWallpaperPreview() {
  showWallpaper(
    wallpaperPreview,
    pendingWallpaper,
    pendingWallpaperImage
  );
}

function applyWallpaper() {
  savedWallpaper = pendingWallpaper;
  savedWallpaperImage = pendingWallpaperImage;

  saveData("wallpaper", savedWallpaper);
  saveData("wallpaperImage", savedWallpaperImage);

  showWallpaper(
    desktop,
    savedWallpaper,
    savedWallpaperImage
  );
}

function restoreWallpaperPreview() {
  pendingWallpaper = savedWallpaper;
  pendingWallpaperImage = savedWallpaperImage;
  updateWallpaperPreview();

  wallpaperStatus.textContent = "画像を選択してください。";
  wallpaperFile.value = "";
}

// 起動時に保存済みの壁紙を読み込む
showWallpaper(desktop, savedWallpaper, savedWallpaperImage);
updateWallpaperPreview();

// 色の壁紙を選択
$$("[data-wallpaper]").forEach(button => {
  button.addEventListener("click", () => {
    pendingWallpaper = button.dataset.wallpaper;
    pendingWallpaperImage = "";

    wallpaperFile.value = "";
    wallpaperStatus.textContent = "色の壁紙を選択中";

    updateWallpaperPreview();
  });
});


// 画像ファイルを選択
wallpaperFile.addEventListener("change", () => {
  const file = wallpaperFile.files[0];

  if (!file) return;

  if (!file.type.startsWith("image/")) {
    wallpaperStatus.textContent = "画像ファイルを選択してください。";
    wallpaperFile.value = "";
    return;
  }

  const reader = new FileReader();

  reader.onload = () => {
    // GIFは変換せず、そのまま保存する
    if (file.type === "image/gif") {
      pendingWallpaperImage = reader.result;

      wallpaperStatus.textContent = "GIF壁紙を選択しました！";
      updateWallpaperPreview();
      return;
    }

    // GIF以外は従来どおりJPEGに変換
    const img = new Image();

    img.onload = () => {
      const maxSize = 1200;
      const scale = Math.min(
        1,
        maxSize / Math.max(img.width, img.height)
      );

      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);

      const context = canvas.getContext("2d");
      context.drawImage(img, 0, 0, canvas.width, canvas.height);

      pendingWallpaperImage = canvas.toDataURL("image/jpeg", 0.8);

      wallpaperStatus.textContent = "画像を選択しました。";
      updateWallpaperPreview();
    };

    img.onerror = () => {
      wallpaperStatus.textContent = "画像を読み込めませんでした。";
    };

    img.src = reader.result;
  };

  reader.onerror = () => {
    wallpaperStatus.textContent = "ファイルを読み込めませんでした。";
  };

  reader.readAsDataURL(file);
});


// 適用ボタン
wallpaperApply.addEventListener("click", () => {
  applyWallpaper();
  wallpaperStatus.textContent = "壁紙を適用しました。";
});

// OKボタン
wallpaperOk.addEventListener("click", () => {
  applyWallpaper();
  closeWindow(getWindow("settings"));
});

// キャンセルボタン
wallpaperCancel.addEventListener("click", () => {
  restoreWallpaperPreview();
  closeWindow(getWindow("settings"));
});

// ======================================
// 起動完了
// ======================================

console.log("RETRO PORTAL v1.0 started!");



// ==============================
// RETRO MUSIC PLAYER
// ==============================
(() => {
  const fileInput = document.getElementById("music-files");
  const playlist = document.getElementById("music-playlist");
  const title = document.getElementById("music-title");
  const status = document.getElementById("music-status");
  const playButton = document.getElementById("music-play");
  const prevButton = document.getElementById("music-prev");
  const nextButton = document.getElementById("music-next");
  const progress = document.getElementById("music-progress");
  const currentTime = document.getElementById("music-current");
  const durationTime = document.getElementById("music-duration");
  const volume = document.getElementById("music-volume");

  // 再生モードボタン
  const repeatButton = document.getElementById("music-repeat");
  const oneRepeatButton = document.getElementById("music-one-repeat");
  const shuffleButton = document.getElementById("music-shuffle");

  if (!fileInput || !playlist || !playButton) return;

  const audio = new Audio();
  audio.volume = Number(volume.value);

  let db;
  let tracks = [];
  let currentIndex = -1;
  let currentUrl = null;

  // 再生モード
  let repeatMode = false;
  let oneRepeatMode = false;
  let shuffleMode = false;

  function updateModeButtons() {
    if (!repeatButton || !oneRepeatButton || !shuffleButton) return;

    repeatButton.textContent = repeatMode
      ? "🔁 リピート：ON"
      : "🔁 リピート：OFF";

    oneRepeatButton.textContent = oneRepeatMode
      ? "🔂 1曲：ON"
      : "🔂 1曲：OFF";

    shuffleButton.textContent = shuffleMode
      ? "🔀 シャッフル：ON"
      : "🔀 シャッフル：OFF";

    repeatButton.classList.toggle("active", repeatMode);
    oneRepeatButton.classList.toggle("active", oneRepeatMode);
    shuffleButton.classList.toggle("active", shuffleMode);
  }

  // IndexedDBを開く
  function openMusicDB() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open("retro_music_db", 1);

      request.onupgradeneeded = () => {
        const database = request.result;

        if (!database.objectStoreNames.contains("tracks")) {
          database.createObjectStore("tracks", { keyPath: "id" });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  function saveTrack(track) {
    return new Promise((resolve, reject) => {
      const transaction = db.transaction("tracks", "readwrite");
      transaction.objectStore("tracks").put(track);
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error);
    });
  }

  function loadTracks() {
    return new Promise((resolve, reject) => {
      const transaction = db.transaction("tracks", "readonly");
      const request = transaction.objectStore("tracks").getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  function formatTime(seconds) {
    if (!Number.isFinite(seconds)) return "00:00";

    const minutes = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);

    return String(minutes).padStart(2, "0") + ":" +
      String(secs).padStart(2, "0");
  }

  // プレイリスト表示
  function renderPlaylist() {
    playlist.replaceChildren();

    if (tracks.length === 0) {
      const message = document.createElement("p");
      message.textContent = "曲がまだ登録されていません。";
      playlist.appendChild(message);
      return;
    }

    tracks.forEach((track, index) => {
      const row = document.createElement("div");
      row.className = "music-track-row";

      const button = document.createElement("button");
      button.type = "button";
      button.className = "music-track";
      button.textContent = (index + 1) + ". " + track.name;

      if (index === currentIndex) {
        button.classList.add("active");
      }

      button.addEventListener("click", () => {
        selectTrack(index, true);
      });

      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.className = "music-delete";
      deleteButton.textContent = "削除";
      deleteButton.title = "この曲を削除";

      deleteButton.addEventListener("click", () => {
        deleteTrack(index);
      });

      row.appendChild(button);
      row.appendChild(deleteButton);
      playlist.appendChild(row);
    });
  }

  // 曲を削除
  async function deleteTrack(index) {
    const track = tracks[index];
    if (!track) return;

    if (!confirm("「" + track.name + "」を削除しますか？")) return;

    try {
      const wasCurrentTrack = index === currentIndex;

      if (wasCurrentTrack) {
        audio.pause();
        audio.removeAttribute("src");
        audio.load();

        if (currentUrl) {
          URL.revokeObjectURL(currentUrl);
          currentUrl = null;
        }

        currentIndex = -1;
        title.textContent = "No Track Playing";
        playButton.textContent = "▶";
        progress.value = 0;
        currentTime.textContent = "00:00";
        durationTime.textContent = "00:00";
      } else if (index < currentIndex) {
        currentIndex--;
      }

      await new Promise((resolve, reject) => {
        const transaction = db.transaction("tracks", "readwrite");
        transaction.objectStore("tracks").delete(track.id);
        transaction.oncomplete = resolve;
        transaction.onerror = () => reject(transaction.error);
      });

      tracks = await loadTracks();
      tracks.sort((a, b) => a.addedAt - b.addedAt);

      renderPlaylist();
      status.textContent = "曲を削除しました";
    } catch (error) {
      console.error("Music delete error:", error);
      status.textContent = "削除できませんでした";
    }
  }

  // 曲を選択
  function selectTrack(index, shouldPlay = false) {
    if (index < 0 || index >= tracks.length) return;

    currentIndex = index;
    const track = tracks[index];

    audio.pause();

    if (currentUrl) {
      URL.revokeObjectURL(currentUrl);
    }

    currentUrl = URL.createObjectURL(track.blob);
    audio.src = currentUrl;
    audio.load();

    title.textContent = track.name;
    status.textContent = "曲を選択しました";
    progress.value = 0;
    currentTime.textContent = "00:00";
    durationTime.textContent = "00:00";

    renderPlaylist();

    if (shouldPlay) playAudio();
  }

  // 再生
  async function playAudio() {
    if (tracks.length === 0) {
      status.textContent = "先に音楽ファイルを追加してください";
      return;
    }

    if (currentIndex === -1) {
      selectTrack(0);
    }

    try {
      await audio.play();
      playButton.textContent = "Ⅱ";
      status.textContent = "NOW PLAYING";
    } catch (error) {
      status.textContent = "再生ボタンをもう一度押してください";
    }
  }

  // 一時停止
  function pauseAudio() {
    audio.pause();
    playButton.textContent = "▶";
    status.textContent = "PAUSED";
  }

  // 次の曲
  function nextTrack(automatic = false) {
    if (tracks.length === 0) return;

    let nextIndex;

    if (shuffleMode && tracks.length > 1) {
      do {
        nextIndex = Math.floor(Math.random() * tracks.length);
      } while (nextIndex === currentIndex);
    } else if (currentIndex < tracks.length - 1) {
      nextIndex = currentIndex + 1;
    } else if (!automatic || repeatMode) {
      nextIndex = 0;
    } else {
      audio.pause();
      playButton.textContent = "▶";
      status.textContent = "PLAYLIST ENDED";
      return;
    }

    selectTrack(nextIndex, true);
  }

  // 前の曲
  function previousTrack() {
    if (tracks.length === 0) return;

    const previousIndex =
      (currentIndex - 1 + tracks.length) % tracks.length;

    selectTrack(previousIndex, true);
  }

  // 音楽ファイル追加
  fileInput.addEventListener("change", async () => {
    const files = Array.from(fileInput.files || [])
      .filter(file => file.type.startsWith("audio/"));

    if (files.length === 0) {
      status.textContent = "音楽ファイルを選択してください";
      return;
    }

    status.textContent = "音楽を保存しています...";

    try {
      for (const file of files) {
        const id = window.crypto?.randomUUID
          ? crypto.randomUUID()
          : Date.now() + "-" + Math.random();

        await saveTrack({
          id,
          name: file.name,
          type: file.type,
          blob: file,
          addedAt: Date.now()
        });
      }

      tracks = await loadTracks();
      tracks.sort((a, b) => a.addedAt - b.addedAt);

      renderPlaylist();
      status.textContent = files.length + "曲を追加しました";
    } catch (error) {
      console.error("Music save error:", error);
      status.textContent = "保存できませんでした。空き容量を確認してください";
    }

    fileInput.value = "";
  });

  // 再生ボタン
  playButton.addEventListener("click", () => {
    if (audio.paused) {
      playAudio();
    } else {
      pauseAudio();
    }
  });

  prevButton.addEventListener("click", previousTrack);
  nextButton.addEventListener("click", () => nextTrack(false));

  // リピートボタン
  if (repeatButton) {
    repeatButton.addEventListener("click", () => {
      repeatMode = !repeatMode;
      if (repeatMode) oneRepeatMode = false;
      updateModeButtons();
    });
  }

  // 1曲リピートボタン
  if (oneRepeatButton) {
    oneRepeatButton.addEventListener("click", () => {
      oneRepeatMode = !oneRepeatMode;
      if (oneRepeatMode) repeatMode = false;
      updateModeButtons();
    });
  }

  // シャッフルボタン
  if (shuffleButton) {
    shuffleButton.addEventListener("click", () => {
      shuffleMode = !shuffleMode;
      updateModeButtons();
    });
  }

  updateModeButtons();

  // 音量
  volume.addEventListener("input", () => {
    audio.volume = Number(volume.value);
  });

  // 再生位置
  progress.addEventListener("input", () => {
    if (Number.isFinite(audio.duration) && audio.duration > 0) {
      audio.currentTime =
        (Number(progress.value) / 100) * audio.duration;
    }
  });

  // 再生時間表示
  audio.addEventListener("timeupdate", () => {
    if (Number.isFinite(audio.duration) && audio.duration > 0) {
      progress.value = (audio.currentTime / audio.duration) * 100;
    }

    currentTime.textContent = formatTime(audio.currentTime);
  });

  audio.addEventListener("loadedmetadata", () => {
    durationTime.textContent = formatTime(audio.duration);
  });

  // 曲の終了時
  audio.addEventListener("ended", () => {
    if (oneRepeatMode) {
      audio.currentTime = 0;
      playAudio();
    } else {
      nextTrack(true);
    }
  });

  audio.addEventListener("error", () => {
    status.textContent = "この音楽ファイルを再生できません";
    playButton.textContent = "▶";
  });

  // 起動時に保存済みの曲を読み込む
  async function initializeMusic() {
    try {
      db = await openMusicDB();
      tracks = await loadTracks();
      tracks.sort((a, b) => a.addedAt - b.addedAt);

      renderPlaylist();

      if (tracks.length > 0) {
        selectTrack(0);
        status.textContent = tracks.length + "曲を読み込みました";
      }
    } catch (error) {
      console.error("Music database error:", error);
      status.textContent = "音楽データを読み込めませんでした";
    }
  }

  initializeMusic();

  window.addEventListener("beforeunload", () => {
    if (currentUrl) URL.revokeObjectURL(currentUrl);
  });
})();


// ======================================
// BAR-KEN VIRTUAL PET
// ======================================

(() => {
  const sprite = document.getElementById("pet-sprite");
  if (!sprite) return;

  const nameElement = document.getElementById("pet-name");
  const levelElement = document.getElementById("pet-level");
  const expElement = document.getElementById("pet-exp");

  const hungerElement = document.getElementById("pet-hunger");
  const happinessElement = document.getElementById("pet-happiness");
  const energyElement = document.getElementById("pet-energy");

  const hungerBar = document.getElementById("pet-hunger-bar");
  const happinessBar = document.getElementById("pet-happiness-bar");
  const energyBar = document.getElementById("pet-energy-bar");

  const message = document.getElementById("pet-message");
  const status = document.getElementById("pet-status");

  const STORAGE_KEY = "retroPortalBarKen";

  const defaultPet = {
    name: "バー犬",
    level: 1,
    exp: 0,
    hunger: 100,
    happiness: 100,
    energy: 100,
    lastUpdate: Date.now()
  };

  let pet;

  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    pet = saved && typeof saved === "object"
      ? { ...defaultPet, ...saved }
      : { ...defaultPet };

    ["level", "exp", "hunger", "happiness", "energy", "lastUpdate"]
      .forEach(key => {
        if (!Number.isFinite(pet[key])) {
          pet[key] = defaultPet[key];
        }
      });

    pet.level = Math.max(1, Math.floor(pet.level));
    pet.exp = Math.max(0, pet.exp);
    ["hunger", "happiness", "energy"].forEach(key => {
      pet[key] = Math.max(0, Math.min(100, pet[key]));
    });
  } catch (error) {
    pet = { ...defaultPet };
  }

  function savePet() {
    pet.lastUpdate = Date.now();

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(pet));
    } catch (error) {
      console.error("バー犬の保存に失敗:", error);
      status.textContent = "保存できませんでした";
    }
  }

  function renderPet() {
    nameElement.textContent = pet.name;
    levelElement.textContent = pet.level;
    expElement.textContent = pet.exp;

    hungerElement.textContent = Math.round(pet.hunger);
    happinessElement.textContent = Math.round(pet.happiness);
    energyElement.textContent = Math.round(pet.energy);

    hungerBar.value = pet.hunger;
    happinessBar.value = pet.happiness;
    energyBar.value = pet.energy;

    if (pet.energy <= 10) {
      sprite.textContent = "😴";
    } else if (pet.hunger <= 10) {
      sprite.textContent = "🐕";
    } else if (pet.happiness <= 10) {
      sprite.textContent = "🐶";
    } else {
      sprite.textContent = "🐕";
    }
  }

  function addExp(amount) {
    pet.exp += amount;

    while (pet.exp >= pet.level * 20) {
      pet.exp -= pet.level * 20;
      pet.level++;
      message.textContent = "レベルアップ！ バー犬が成長したよ！";
    }
  }

  function updateOffline() {
    const now = Date.now();
    const elapsed = Math.max(0, (now - pet.lastUpdate) / 60000);

    // 1分ごとに少しずつ状態が変化
    pet.hunger = Math.max(0, pet.hunger - elapsed * 0.5);
    pet.happiness = Math.max(0, pet.happiness - elapsed * 0.25);
    pet.energy = Math.max(0, pet.energy - elapsed * 0.2);

    pet.lastUpdate = now;
  }

  function act(action) {
    if (action === "feed") {
      pet.hunger = Math.min(100, pet.hunger + 25);
      addExp(3);
      message.textContent = "もぐもぐ！おいしい！";
      status.textContent = "バー犬にごはんをあげた！";
    }

    if (action === "play") {
      if (pet.energy < 15) {
        status.textContent = "バー犬は疲れているみたい。休ませてあげよう。";
        return;
      }

      pet.happiness = Math.min(100, pet.happiness + 20);
      pet.energy = Math.max(0, pet.energy - 15);
      addExp(5);
      message.textContent = "わーい！遊ぼう！";
      status.textContent = "バー犬と遊んだ！";
    }

    if (action === "pat") {
      pet.happiness = Math.min(100, pet.happiness + 10);
      addExp(1);
      message.textContent = "えへへ！なでなでうれしい！";
      status.textContent = "バー犬をなでた！";
    }

    if (action === "sleep") {
      pet.energy = Math.min(100, pet.energy + 35);
      message.textContent = "すやすや……";
      status.textContent = "バー犬は少し休んだ！";
    }

    renderPet();
    savePet();
  }

  document.getElementById("pet-feed").addEventListener("click", () => act("feed"));
  document.getElementById("pet-play").addEventListener("click", () => act("play"));
  document.getElementById("pet-pat").addEventListener("click", () => act("pat"));
  document.getElementById("pet-sleep").addEventListener("click", () => act("sleep"));

  // 起動時にオフライン中の時間経過を反映
  updateOffline();
  renderPet();
  savePet();

  // 1分ごとに状態を更新
  setInterval(() => {
    updateOffline();
    renderPet();
    savePet();
  }, 60000);

})();


/* ======================================
   RETRO MINI GAMES - SNAKE
====================================== */

(() => {
  const canvas = document.getElementById("snake-canvas");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");

  const scoreElement = document.getElementById("snake-score");
  const bestElement = document.getElementById("snake-best");
  const messageElement = document.getElementById("snake-message");

  const startButton = document.getElementById("snake-start");
  const pauseButton = document.getElementById("snake-pause");

  const SIZE = 20;
  const CELLS = canvas.width / SIZE;
  const STORAGE_KEY = "retroSnakeBest";

  let snake = [];
  let food = {};
  let direction = "right";
  let nextDirection = "right";
  let score = 0;
  let best = Number(localStorage.getItem(STORAGE_KEY)) || 0;
  let timer = null;
  let running = false;
  let gameOver = false;

  bestElement.textContent = best;

  function randomFood() {
    let position;

    do {
      position = {
        x: Math.floor(Math.random() * CELLS),
        y: Math.floor(Math.random() * CELLS)
      };
    } while (snake.some(part =>
      part.x === position.x && part.y === position.y
    ));

    return position;
  }

  function draw() {
    ctx.fillStyle = "#101810";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 背景グリッド
    ctx.strokeStyle = "#1c2b1c";

    for (let i = 0; i <= CELLS; i++) {
      ctx.beginPath();
      ctx.moveTo(i * SIZE, 0);
      ctx.lineTo(i * SIZE, canvas.height);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, i * SIZE);
      ctx.lineTo(canvas.width, i * SIZE);
      ctx.stroke();
    }

    // エサ
    ctx.fillStyle = "#ff5555";
    ctx.fillRect(
      food.x * SIZE + 3,
      food.y * SIZE + 3,
      SIZE - 6,
      SIZE - 6
    );

    // ヘビ
    snake.forEach((part, index) => {
      ctx.fillStyle = index === 0 ? "#a7ff65" : "#42bd55";

      ctx.fillRect(
        part.x * SIZE + 1,
        part.y * SIZE + 1,
        SIZE - 2,
        SIZE - 2
      );
    });

    // 頭の目
    if (snake.length > 0) {
      const head = snake[0];

      ctx.fillStyle = "#101810";

      if (direction === "right" || direction === "left") {
        const eyeX = direction === "right" ? 14 : 4;
        ctx.fillRect(head.x * SIZE + eyeX, head.y * SIZE + 5, 3, 3);
        ctx.fillRect(head.x * SIZE + eyeX, head.y * SIZE + 12, 3, 3);
      } else {
        const eyeY = direction === "down" ? 14 : 4;
        ctx.fillRect(head.x * SIZE + 5, head.y * SIZE + eyeY, 3, 3);
        ctx.fillRect(head.x * SIZE + 12, head.y * SIZE + eyeY, 3, 3);
      }
    }
  }

  function updateScore() {
    scoreElement.textContent = score;
  }

  function stopTimer() {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
  }

  function endGame() {
    running = false;
    gameOver = true;
    stopTimer();

    if (score > best) {
      best = score;
      localStorage.setItem(STORAGE_KEY, best);
      bestElement.textContent = best;
      messageElement.textContent = "NEW RECORD! 新記録！";
    } else {
      messageElement.textContent = "GAME OVER! STARTで再挑戦！";
    }
  }

  function tick() {
    direction = nextDirection;

    const head = { ...snake[0] };

    if (direction === "up") head.y--;
    if (direction === "down") head.y++;
    if (direction === "left") head.x--;
    if (direction === "right") head.x++;

    // 壁にぶつかった
    if (
      head.x < 0 ||
      head.y < 0 ||
      head.x >= CELLS ||
      head.y >= CELLS
    ) {
      endGame();
      return;
    }

    const eating = head.x === food.x && head.y === food.y;

    // エサを食べない場合は尻尾が移動するので、
    // 現在の尻尾のマスは衝突判定から除外
    const body = eating ? snake : snake.slice(0, -1);

    if (body.some(part =>
      part.x === head.x && part.y === head.y
    )) {
      endGame();
      return;
    }

    snake.unshift(head);

    if (eating) {
      score += 10;
      updateScore();
      food = randomFood();
    } else {
      snake.pop();
    }

    draw();
  }

  function startGame() {
    stopTimer();

    snake = [
      { x: 8, y: 10 },
      { x: 7, y: 10 },
      { x: 6, y: 10 }
    ];

    direction = "right";
    nextDirection = "right";
    score = 0;
    gameOver = false;
    running = true;

    food = randomFood();

    updateScore();
    draw();

    messageElement.textContent = "ゲームスタート！";
    timer = setInterval(tick, 120);
  }

  function pauseGame() {
    if (gameOver) return;

    if (running) {
      running = false;
      stopTimer();
      messageElement.textContent = "PAUSED";
    } else if (snake.length > 0) {
      running = true;
      messageElement.textContent = "ゲーム再開！";
      timer = setInterval(tick, 120);
    }
  }

  function changeDirection(newDirection) {
    if (!running) return;

    const opposite = {
      up: "down",
      down: "up",
      left: "right",
      right: "left"
    };

    if (opposite[newDirection] === direction) return;
    if (opposite[newDirection] === nextDirection) return;

    nextDirection = newDirection;
  }

  document.addEventListener("keydown", event => {
    const directions = {
      ArrowUp: "up",
      ArrowDown: "down",
      ArrowLeft: "left",
      ArrowRight: "right"
    };

    const newDirection = directions[event.key];

    if (!newDirection) return;

    // ゲーム画面を開いている場合だけ操作
    const gameWindow = document.getElementById("window-snake");

    if (gameWindow && gameWindow.offsetParent !== null) {
      event.preventDefault();
      changeDirection(newDirection);
    }
  });

  document.querySelectorAll("#window-snake [data-direction]")
    .forEach(button => {
      button.addEventListener("click", () => {
        changeDirection(button.dataset.direction);
      });
    });

  startButton.addEventListener("click", startGame);
  pauseButton.addEventListener("click", pauseGame);

  // ゲーム一覧からスネークを開く
  document.querySelectorAll('[data-game="snake"]')
    .forEach(button => {
      button.addEventListener("click", () => {
        openWindow("snake");
      });
    });

  draw();
})();


/* ======================================
   RETRO MINI GAMES - BREAKOUT
====================================== */

(() => {
  const canvas = document.getElementById("breakout-canvas");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");

  const scoreEl = document.getElementById("breakout-score");
  const livesEl = document.getElementById("breakout-lives");
  const messageEl = document.getElementById("breakout-message");

  const startBtn = document.getElementById("breakout-start");
  const pauseBtn = document.getElementById("breakout-pause");
  const leftBtn = document.getElementById("breakout-left");
  const rightBtn = document.getElementById("breakout-right");

  const W = canvas.width;
  const H = canvas.height;

  const paddle = {
    width: 85,
    height: 12,
    x: (W - 85) / 2,
    y: H - 30,
    speed: 7
  };

  const ball = {
    x: W / 2,
    y: H - 50,
    radius: 7,
    dx: 3,
    dy: -4
  };

  const BRICK_ROWS = 5;
  const BRICK_COLS = 8;
  const BRICK_WIDTH = 52;
  const BRICK_HEIGHT = 17;
  const BRICK_GAP = 6;
  const BRICK_TOP = 45;
  const BRICK_LEFT = 15;

  const colors = [
    "#ff5555",
    "#ff9955",
    "#ffee55",
    "#55dd77",
    "#55aaff"
  ];

  let bricks = [];
  let score = 0;
  let lives = 3;
  let running = false;
  let paused = false;
  let gameOver = false;
  let animationId = null;
  let movingLeft = false;
  let movingRight = false;
  let lastTime = 0;

  function createBricks() {
    bricks = [];

    for (let row = 0; row < BRICK_ROWS; row++) {
      for (let col = 0; col < BRICK_COLS; col++) {
        bricks.push({
          x: BRICK_LEFT + col * (BRICK_WIDTH + BRICK_GAP),
          y: BRICK_TOP + row * (BRICK_HEIGHT + BRICK_GAP),
          alive: true,
          color: colors[row]
        });
      }
    }
  }

  function updateInfo() {
    scoreEl.textContent = score;
    livesEl.textContent = lives;
  }

  function draw() {
    ctx.fillStyle = "#101020";
    ctx.fillRect(0, 0, W, H);

    // ブロック
    bricks.forEach(brick => {
      if (!brick.alive) return;

      ctx.fillStyle = brick.color;
      ctx.fillRect(
        brick.x,
        brick.y,
        BRICK_WIDTH,
        BRICK_HEIGHT
      );

      ctx.strokeStyle = "#ffffff";
      ctx.strokeRect(
        brick.x,
        brick.y,
        BRICK_WIDTH,
        BRICK_HEIGHT
      );
    });

    // パドル
    ctx.fillStyle = "#70ffcc";
    ctx.fillRect(
      paddle.x,
      paddle.y,
      paddle.width,
      paddle.height
    );

    // ボール
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  function stopGame() {
    running = false;
    paused = false;

    if (animationId !== null) {
      cancelAnimationFrame(animationId);
      animationId = null;
    }
  }

  function resetBall() {
    ball.x = W / 2;
    ball.y = H - 50;
    ball.dx = 3;
    ball.dy = -4;

    paddle.x = (W - paddle.width) / 2;
  }

  function finishGame(won) {
    stopGame();
    gameOver = true;

    messageEl.textContent = won
      ? "🎉 STAGE CLEAR! 全ブロック破壊！"
      : "GAME OVER! STARTで再挑戦！";
  }

  function update(delta) {
    const factor = Math.min(delta / 16.67, 2);

    if (movingLeft) {
      paddle.x -= paddle.speed * factor;
    }

    if (movingRight) {
      paddle.x += paddle.speed * factor;
    }

    paddle.x = Math.max(
      0,
      Math.min(W - paddle.width, paddle.x)
    );

    ball.x += ball.dx * factor;
    ball.y += ball.dy * factor;

    // 左右の壁
    if (
      ball.x - ball.radius < 0 ||
      ball.x + ball.radius > W
    ) {
      ball.dx *= -1;
      ball.x = Math.max(
        ball.radius,
        Math.min(W - ball.radius, ball.x)
      );
    }

    // 上の壁
    if (ball.y - ball.radius < 0) {
      ball.dy = Math.abs(ball.dy);
      ball.y = ball.radius;
    }

    // パドルとの衝突
    if (
      ball.dy > 0 &&
      ball.y + ball.radius >= paddle.y &&
      ball.y - ball.radius <= paddle.y + paddle.height &&
      ball.x >= paddle.x &&
      ball.x <= paddle.x + paddle.width
    ) {
      const hit =
        (ball.x - (paddle.x + paddle.width / 2)) /
        (paddle.width / 2);

      ball.dx = hit * 5;
      ball.dy = -Math.max(3.5, Math.abs(ball.dy));
      ball.y = paddle.y - ball.radius;
    }

    // ブロックとの衝突
    for (const brick of bricks) {
      if (!brick.alive) continue;

      if (
        ball.x + ball.radius > brick.x &&
        ball.x - ball.radius < brick.x + BRICK_WIDTH &&
        ball.y + ball.radius > brick.y &&
        ball.y - ball.radius < brick.y + BRICK_HEIGHT
      ) {
        brick.alive = false;
        ball.dy *= -1;
        score += 10;
        updateInfo();
        break;
      }
    }

    // 全ブロック破壊
    if (bricks.every(brick => !brick.alive)) {
      finishGame(true);
      return;
    }

    // ボールを落とした
    if (ball.y - ball.radius > H) {
      lives--;
      updateInfo();

      if (lives <= 0) {
        finishGame(false);
        return;
      }

      resetBall();
      messageEl.textContent = "残機が減った！続けよう！";
    }
  }

  function loop(timestamp) {
    if (!running) return;

    const delta = lastTime
      ? Math.min(timestamp - lastTime, 40)
      : 16.67;

    lastTime = timestamp;

    update(delta);
    draw();

    if (running) {
      animationId = requestAnimationFrame(loop);
    }
  }

  function startGame() {
    stopGame();

    score = 0;
    lives = 3;
    gameOver = false;
    paused = false;
    lastTime = 0;

    createBricks();
    resetBall();
    updateInfo();
    draw();

    running = true;
    messageEl.textContent = "ブロックを全部壊そう！";

    animationId = requestAnimationFrame(loop);
  }

  function pauseGame() {
    if (gameOver) return;

    if (running) {
      stopGame();
      paused = true;
      messageEl.textContent = "PAUSED";
    } else if (paused) {
      paused = false;
      running = true;
      lastTime = 0;
      messageEl.textContent = "ゲーム再開！";
      animationId = requestAnimationFrame(loop);
    }
  }

  function moveLeft() {
    movingLeft = true;
    movingRight = false;
  }

  function moveRight() {
    movingRight = true;
    movingLeft = false;
  }

  function stopMoving() {
    movingLeft = false;
    movingRight = false;
  }

  document.addEventListener("keydown", event => {
    const gameWindow = document.getElementById("window-breakout");

    if (!gameWindow || gameWindow.offsetParent === null) return;

    if (event.key === "ArrowLeft") {
      event.preventDefault();
      moveLeft();
    }

    if (event.key === "ArrowRight") {
      event.preventDefault();
      moveRight();
    }
  });

  document.addEventListener("keyup", event => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      stopMoving();
    }
  });

  leftBtn.addEventListener("pointerdown", event => {
    event.preventDefault();
    moveLeft();
  });

  rightBtn.addEventListener("pointerdown", event => {
    event.preventDefault();
    moveRight();
  });

  [leftBtn, rightBtn].forEach(button => {
    button.addEventListener("pointerup", stopMoving);
    button.addEventListener("pointerleave", stopMoving);
    button.addEventListener("pointercancel", stopMoving);
  });

  canvas.addEventListener("pointermove", event => {
    if (!running) return;

    const rect = canvas.getBoundingClientRect();
    const scale = W / rect.width;
    const pointerX = (event.clientX - rect.left) * scale;

    paddle.x = Math.max(
      0,
      Math.min(W - paddle.width, pointerX - paddle.width / 2)
    );
  });

  startBtn.addEventListener("click", startGame);
  pauseBtn.addEventListener("click", pauseGame);

  document.querySelectorAll('[data-game="breakout"]')
    .forEach(button => {
      button.addEventListener("click", () => {
        openWindow("breakout");
      });
    });

  createBricks();
  updateInfo();
  draw();
})();


/* ======================================
   RETRO MINI GAMES - SPACE SHOOTER
====================================== */

(() => {
  const canvas = document.getElementById("shooter-canvas");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");

  const scoreEl = document.getElementById("shooter-score");
  const livesEl = document.getElementById("shooter-lives");
  const messageEl = document.getElementById("shooter-message");

  const startBtn = document.getElementById("shooter-start");
  const pauseBtn = document.getElementById("shooter-pause");
  const leftBtn = document.getElementById("shooter-left");
  const rightBtn = document.getElementById("shooter-right");
  const fireBtn = document.getElementById("shooter-fire");

  const W = canvas.width;
  const H = canvas.height;

  let player;
  let bullets = [];
  let enemies = [];
  let stars = [];

  let score = 0;
  let lives = 3;
  let running = false;
  let paused = false;
  let gameOver = false;
  let animationId = null;
  let lastTime = 0;
  let enemyTimer = 0;
  let shotTimer = 0;

  let movingLeft = false;
  let movingRight = false;
  let firing = false;

  // 星空を作る
  function createStars() {
    stars = [];

    for (let i = 0; i < 65; i++) {
      stars.push({
        x: Math.random() * W,
        y: Math.random() * H,
        size: Math.random() * 2 + 1,
        speed: Math.random() * 1.5 + 0.5
      });
    }
  }

  function createPlayer() {
    player = {
      x: W / 2,
      y: H - 55,
      width: 32,
      height: 34,
      speed: 5
    };
  }

  function updateInfo() {
    scoreEl.textContent = score;
    livesEl.textContent = lives;
  }

  // プレイヤーを描く
  function drawPlayer() {
    ctx.save();
    ctx.translate(player.x, player.y);

    // エンジンの炎
    ctx.fillStyle = "#ff9933";
    ctx.beginPath();
    ctx.moveTo(-7, 12);
    ctx.lineTo(0, 27 + Math.random() * 7);
    ctx.lineTo(7, 12);
    ctx.fill();

    // 機体
    ctx.fillStyle = "#70ffcc";
    ctx.beginPath();
    ctx.moveTo(0, -19);
    ctx.lineTo(16, 15);
    ctx.lineTo(0, 8);
    ctx.lineTo(-16, 15);
    ctx.closePath();
    ctx.fill();

    // コックピット
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-4, -5, 8, 12);

    ctx.restore();
  }

  // 敵を描く
  function drawEnemy(enemy) {
    ctx.save();
    ctx.translate(enemy.x, enemy.y);

    ctx.fillStyle = "#ff5555";
    ctx.beginPath();
    ctx.moveTo(-15, -9);
    ctx.lineTo(-22, 8);
    ctx.lineTo(-7, 5);
    ctx.lineTo(0, 13);
    ctx.lineTo(7, 5);
    ctx.lineTo(22, 8);
    ctx.lineTo(15, -9);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-9, -3, 5, 5);
    ctx.fillRect(4, -3, 5, 5);

    ctx.restore();
  }

  function draw() {
    ctx.fillStyle = "#050514";
    ctx.fillRect(0, 0, W, H);

    // 星空
    stars.forEach(star => {
      ctx.fillStyle = "#ffffff";
      ctx.globalAlpha = 0.4 + Math.random() * 0.6;
      ctx.fillRect(star.x, star.y, star.size, star.size);
    });
    ctx.globalAlpha = 1;

    // プレイヤー
    if (player) drawPlayer();

    // 弾
    bullets.forEach(bullet => {
      ctx.fillStyle = "#70ffff";
      ctx.fillRect(bullet.x - 3, bullet.y - 9, 6, 18);
    });

    // 敵
    enemies.forEach(drawEnemy);
  }

  function spawnEnemy() {
    enemies.push({
      x: 25 + Math.random() * (W - 50),
      y: -25,
      speed: 1.5 + Math.random() * 1.5
    });
  }

  function shoot() {
    bullets.push({
      x: player.x,
      y: player.y - 20,
      speed: 7
    });
  }

  function stopGame() {
    running = false;

    if (animationId !== null) {
      cancelAnimationFrame(animationId);
      animationId = null;
    }
  }

  function finishGame() {
    stopGame();
    gameOver = true;
    messageEl.textContent = "GAME OVER! STARTで再挑戦！";
  }

  function update(delta) {
    const factor = Math.min(delta / 16.67, 2);

    // 星空を流す
    stars.forEach(star => {
      star.y += star.speed * factor;

      if (star.y > H) {
        star.y = 0;
        star.x = Math.random() * W;
      }
    });

    // 自機移動
    if (movingLeft) {
      player.x -= player.speed * factor;
    }

    if (movingRight) {
      player.x += player.speed * factor;
    }

    player.x = Math.max(
      18,
      Math.min(W - 18, player.x)
    );

    // 弾を発射
    shotTimer += delta;

    if (firing && shotTimer >= 230) {
      shoot();
      shotTimer = 0;
    }

    // 弾の移動
    bullets.forEach(bullet => {
      bullet.y -= bullet.speed * factor;
    });

    bullets = bullets.filter(bullet => bullet.y > -20);

    // 敵の出現
    enemyTimer += delta;

    if (enemyTimer >= 850) {
      spawnEnemy();
      enemyTimer = 0;
    }

    // 敵の移動
    enemies.forEach(enemy => {
      enemy.y += enemy.speed * factor;
    });

    // 弾と敵の衝突
    bullets.forEach(bullet => {
      enemies.forEach(enemy => {
        if (
          !bullet.hit &&
          !enemy.hit &&
          Math.abs(bullet.x - enemy.x) < 20 &&
          Math.abs(bullet.y - enemy.y) < 17
        ) {
          bullet.hit = true;
          enemy.hit = true;
          score += 10;
          updateInfo();
        }
      });
    });

    bullets = bullets.filter(bullet => !bullet.hit);
    enemies = enemies.filter(enemy => !enemy.hit);

    // 敵と自機の衝突・敵の通過
    enemies.forEach(enemy => {
      const hitPlayer =
        Math.abs(enemy.x - player.x) < 25 &&
        Math.abs(enemy.y - player.y) < 25;

      if (hitPlayer || enemy.y > H + 20) {
        enemy.hit = true;
        lives--;
        updateInfo();

        if (lives <= 0) {
          finishGame();
        }
      }
    });

    enemies = enemies.filter(enemy => !enemy.hit);
  }

  function loop(timestamp) {
    if (!running) return;

    const delta = lastTime
      ? Math.min(timestamp - lastTime, 40)
      : 16.67;

    lastTime = timestamp;

    update(delta);
    draw();

    if (running) {
      animationId = requestAnimationFrame(loop);
    }
  }

  function startGame() {
    stopGame();

    score = 0;
    lives = 3;
    bullets = [];
    enemies = [];
    enemyTimer = 0;
    shotTimer = 0;
    lastTime = 0;
    gameOver = false;
    paused = false;

    movingLeft = false;
    movingRight = false;
    firing = false;

    createPlayer();
    createStars();
    updateInfo();
    draw();

    running = true;
    messageEl.textContent = "敵機を撃ち落とせ！";

    animationId = requestAnimationFrame(loop);
  }

  function pauseGame() {
    if (gameOver) return;

    if (running) {
      stopGame();
      paused = true;
      messageEl.textContent = "PAUSED";
    } else if (paused) {
      paused = false;
      running = true;
      lastTime = 0;
      messageEl.textContent = "出撃再開！";
      animationId = requestAnimationFrame(loop);
    }
  }

  function stopMoving() {
    movingLeft = false;
    movingRight = false;
    firing = false;
  }

  // キーボード操作
  document.addEventListener("keydown", event => {
    const gameWindow = document.getElementById("window-shooter");

    if (!gameWindow || gameWindow.offsetParent === null) return;

    if (event.key === "ArrowLeft") {
      event.preventDefault();
      movingLeft = true;
    }

    if (event.key === "ArrowRight") {
      event.preventDefault();
      movingRight = true;
    }

    if (event.code === "Space") {
      event.preventDefault();
      firing = true;
    }
  });

  document.addEventListener("keyup", event => {
    if (event.key === "ArrowLeft") movingLeft = false;
    if (event.key === "ArrowRight") movingRight = false;
    if (event.code === "Space") firing = false;
  });

  // iPad・スマホ操作
  leftBtn.addEventListener("pointerdown", event => {
    event.preventDefault();
    movingLeft = true;
    movingRight = false;
  });

  rightBtn.addEventListener("pointerdown", event => {
    event.preventDefault();
    movingRight = true;
    movingLeft = false;
  });

  fireBtn.addEventListener("pointerdown", event => {
    event.preventDefault();
    firing = true;
  });

  [leftBtn, rightBtn, fireBtn].forEach(button => {
    button.addEventListener("pointerup", stopMoving);
    button.addEventListener("pointerleave", stopMoving);
    button.addEventListener("pointercancel", stopMoving);
  });

  startBtn.addEventListener("click", startGame);
  pauseBtn.addEventListener("click", pauseGame);

  // ゲーム一覧から開く
  document.querySelectorAll('[data-game="shooter"]')
    .forEach(button => {
      button.addEventListener("click", () => {
        openWindow("shooter");
      });
    });

  createPlayer();
  createStars();
  updateInfo();
  draw();
})();



/* ======================================
   RETRO MINI GAMES - WHACK A MOLE
====================================== */

(() => {
  const holes = document.querySelectorAll("#window-mole .mole-hole");
  if (!holes.length) return;

  const scoreEl = document.getElementById("mole-score");
  const timeEl = document.getElementById("mole-time");
  const bestEl = document.getElementById("mole-best");
  const messageEl = document.getElementById("mole-message");
  const startBtn = document.getElementById("mole-start");

  const BEST_KEY = "retroMoleBest";

  let score = 0;
  let timeLeft = 30;
  let best = Number(localStorage.getItem(BEST_KEY)) || 0;

  let activeHole = -1;
  let running = false;
  let gameTimer = null;
  let moleTimer = null;
  let moleDuration = 850;

  bestEl.textContent = best;

  function updateInfo() {
    scoreEl.textContent = score;
    timeEl.textContent = timeLeft;
    bestEl.textContent = best;
  }

  function hideMole() {
    activeHole = -1;

    holes.forEach(hole => {
      hole.textContent = "🕳️";
      hole.classList.remove("is-mole");
    });
  }

  function showMole() {
    if (!running) return;

    hideMole();

    const nextHole = Math.floor(Math.random() * holes.length);

    activeHole = nextHole;

    holes[nextHole].textContent = "🐹";
    holes[nextHole].classList.add("is-mole");

    // 一定時間で隠れる
    moleTimer = setTimeout(() => {
      if (!running) return;

      hideMole();
      showMole();
    }, moleDuration);
  }

  function stopGame() {
    running = false;

    clearInterval(gameTimer);
    clearTimeout(moleTimer);

    gameTimer = null;
    moleTimer = null;

    hideMole();
  }

  function finishGame() {
    stopGame();

    if (score > best) {
      best = score;
      localStorage.setItem(BEST_KEY, best);
      messageEl.textContent = "🏆 NEW RECORD! 新記録！";
    } else {
      messageEl.textContent = "TIME UP! スコア：" + score;
    }

    updateInfo();
  }

  function startGame() {
    stopGame();

    score = 0;
    timeLeft = 30;
    moleDuration = 850;

    running = true;

    updateInfo();
    messageEl.textContent = "モグラをたくさん叩こう！";

    showMole();

    gameTimer = setInterval(() => {
      timeLeft--;
      updateInfo();

      // スコアに応じて少しずつ難しくする
      if (score >= 100) {
        moleDuration = 550;
      } else if (score >= 50) {
        moleDuration = 700;
      }

      if (timeLeft <= 0) {
        finishGame();
      }
    }, 1000);
  }

  function hitMole(index) {
    if (!running) return;

    if (index === activeHole) {
      score += 10;

      updateInfo();

      clearTimeout(moleTimer);
      hideMole();

      messageEl.textContent = "HIT! +10点";

      // 連続で同じ場所に出ないようにする
      showMole();
    } else {
      messageEl.textContent = "おしい！";
    }
  }

  holes.forEach((hole, index) => {
    hole.addEventListener("click", () => {
      hitMole(index);
    });
  });

  startBtn.addEventListener("click", startGame);

  document.querySelectorAll('[data-game="mole"]')
    .forEach(button => {
      button.addEventListener("click", () => {
        openWindow("mole");
      });
    });

  updateInfo();
  hideMole();
})();


/* ======================================
   RETRO MINI GAMES - 2048
====================================== */

(() => {
  const boardElement = document.getElementById("game2048-board");
  if (!boardElement) return;

  const scoreElement = document.getElementById("game2048-score");
  const bestElement = document.getElementById("game2048-best");
  const messageElement = document.getElementById("game2048-message");
  const startButton = document.getElementById("game2048-start");

  const BEST_KEY = "retro2048Best";

  let board = [];
  let score = 0;
  let best = Number(localStorage.getItem(BEST_KEY)) || 0;
  let won = false;
  let gameEnded = false;

  bestElement.textContent = best;

  function updateInfo() {
    scoreElement.textContent = score;
    bestElement.textContent = best;
  }

  function createBoard() {
    board = Array.from({ length: 4 }, () => [0, 0, 0, 0]);
    score = 0;
    won = false;
    gameEnded = false;

    addRandomTile();
    addRandomTile();

    messageElement.textContent =
      "同じ数字を合体させて2048を目指そう！";

    updateInfo();
    render();
  }

  function addRandomTile() {
    const empty = [];

    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        if (board[y][x] === 0) {
          empty.push({ x, y });
        }
      }
    }

    if (empty.length === 0) return;

    const position = empty[Math.floor(Math.random() * empty.length)];

    board[position.y][position.x] =
      Math.random() < 0.9 ? 2 : 4;
  }

  function render() {
    boardElement.innerHTML = "";

    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        const value = board[y][x];

        const tile = document.createElement("div");
        tile.className = "game2048-tile";
        tile.dataset.value = value || "0";
        tile.textContent = value || "";

        boardElement.appendChild(tile);
      }
    }

    updateInfo();
  }

  function slideLine(line) {
    let values = line.filter(value => value !== 0);
    let result = [];
    let gained = 0;

    for (let i = 0; i < values.length; i++) {
      if (values[i] === values[i + 1]) {
        const merged = values[i] * 2;

        result.push(merged);
        gained += merged;
        i++;
      } else {
        result.push(values[i]);
      }
    }

    while (result.length < 4) {
      result.push(0);
    }

    return { result, gained };
  }

  function move(direction) {
    if (gameEnded) return;

    const previous = JSON.stringify(board);
    let gainedTotal = 0;

    if (direction === "left" || direction === "right") {
      for (let y = 0; y < 4; y++) {
        let line = [...board[y]];

        if (direction === "right") {
          line.reverse();
        }

        const moved = slideLine(line);

        if (direction === "right") {
          moved.result.reverse();
        }

        board[y] = moved.result;
        gainedTotal += moved.gained;
      }
    }

    if (direction === "up" || direction === "down") {
      for (let x = 0; x < 4; x++) {
        let line = [];

        for (let y = 0; y < 4; y++) {
          line.push(board[y][x]);
        }

        if (direction === "down") {
          line.reverse();
        }

        const moved = slideLine(line);

        if (direction === "down") {
          moved.result.reverse();
        }

        for (let y = 0; y < 4; y++) {
          board[y][x] = moved.result[y];
        }

        gainedTotal += moved.gained;
      }
    }

    // 動かなかった場合は何もしない
    if (previous === JSON.stringify(board)) return;

    score += gainedTotal;

    if (score > best) {
      best = score;
      localStorage.setItem(BEST_KEY, best);
    }

    addRandomTile();
    render();

    // 2048達成
    if (!won && board.some(row => row.includes(2048))) {
      won = true;
      messageElement.textContent =
        "🎉 2048達成！おめでとう！まだ続けられるよ！";
    }

    if (!hasMoves()) {
      gameEnded = true;
      messageElement.textContent =
        "GAME OVER！NEW GAMEで再挑戦！";
    }
  }

  function hasMoves() {
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        if (board[y][x] === 0) return true;

        if (x < 3 && board[y][x] === board[y][x + 1]) {
          return true;
        }

        if (y < 3 && board[y][x] === board[y + 1][x]) {
          return true;
        }
      }
    }

    return false;
  }

  // PCの矢印キー
  document.addEventListener("keydown", event => {
    const gameWindow = document.getElementById("window-2048");

    if (!gameWindow || gameWindow.offsetParent === null) return;

    const keys = {
      ArrowUp: "up",
      ArrowDown: "down",
      ArrowLeft: "left",
      ArrowRight: "right"
    };

    if (keys[event.key]) {
      event.preventDefault();
      move(keys[event.key]);
    }
  });

  // iPad・スマホのスワイプ操作
  let touchStartX = 0;
  let touchStartY = 0;

  boardElement.addEventListener("pointerdown", event => {
    touchStartX = event.clientX;
    touchStartY = event.clientY;
  });

  boardElement.addEventListener("pointerup", event => {
    const dx = event.clientX - touchStartX;
    const dy = event.clientY - touchStartY;

    if (Math.max(Math.abs(dx), Math.abs(dy)) < 25) return;

    if (Math.abs(dx) > Math.abs(dy)) {
      move(dx > 0 ? "right" : "left");
    } else {
      move(dy > 0 ? "down" : "up");
    }
  });

  startButton.addEventListener("click", createBoard);

  // ゲーム一覧から開く
  document.querySelectorAll('[data-game="2048"]')
    .forEach(button => {
      button.addEventListener("click", () => {
        openWindow("2048");
      });
    });

  createBoard();
})();


/* ======================================
   MINESWEEPER GAME
====================================== */

(() => {
  const boardElement = document.getElementById("mines-board");
  if (!boardElement) return;

  const message = document.getElementById("mines-message");
  const countDisplay = document.getElementById("mines-count");
  const timeDisplay = document.getElementById("mines-time");
  const bestDisplay = document.getElementById("mines-best");
  const startButton = document.getElementById("mines-start");
  const flagButton = document.getElementById("mines-flag");

  const SIZE = 9;
  const MINE_COUNT = 10;

  let cells = [];
  let started = false;
  let gameOver = false;
  let flagMode = false;
  let flags = 0;
  let revealedCount = 0;
  let seconds = 0;
  let timer = null;
  let best = Number(localStorage.getItem("retroMinesBest")) || 0;

  bestDisplay.textContent = best ? best + "s" : "---";

  function createBoard() {
    cells = Array.from({ length: SIZE * SIZE }, () => ({
      mine: false,
      revealed: false,
      flagged: false,
      number: 0
    }));

    started = false;
    gameOver = false;
    flags = 0;
    revealedCount = 0;
    seconds = 0;

    clearInterval(timer);
    timer = null;

    flagMode = false;
    flagButton.textContent = "🚩 旗モード：OFF";

    countDisplay.textContent = MINE_COUNT;
    timeDisplay.textContent = "0";
    message.textContent = "地雷を避けてすべての安全なマスを開こう！";

    renderBoard();
  }

  function neighbors(index) {
    const x = index % SIZE;
    const y = Math.floor(index / SIZE);
    const result = [];

    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;

        const nx = x + dx;
        const ny = y + dy;

        if (nx >= 0 && nx < SIZE && ny >= 0 && ny < SIZE) {
          result.push(ny * SIZE + nx);
        }
      }
    }

    return result;
  }

  function placeMines(safeIndex) {
    const available = cells
      .map((cell, index) => index)
      .filter(index =>
        index !== safeIndex &&
        !neighbors(safeIndex).includes(index)
      );

    for (let i = 0; i < MINE_COUNT; i++) {
      const random = Math.floor(Math.random() * available.length);
      const index = available.splice(random, 1)[0];
      cells[index].mine = true;
    }

    cells.forEach((cell, index) => {
      if (!cell.mine) {
        cell.number = neighbors(index)
          .filter(n => cells[n].mine).length;
      }
    });
  }

  function startTimer() {
    if (timer) return;

    timer = setInterval(() => {
      seconds++;
      timeDisplay.textContent = seconds;
    }, 1000);
  }

  function reveal(index) {
    if (gameOver) return;

    const cell = cells[index];
    if (!cell || cell.revealed || cell.flagged) return;

    if (!started) {
      placeMines(index);
      started = true;
      startTimer();
    }

    cell.revealed = true;

    if (cell.mine) {
      loseGame(index);
      return;
    }

    revealedCount++;

    if (cell.number === 0) {
      neighbors(index).forEach(n => {
        if (!cells[n].revealed && !cells[n].mine) {
          reveal(n);
        }
      });
    }

    if (revealedCount === SIZE * SIZE - MINE_COUNT) {
      winGame();
    }

    renderBoard();
  }

  function toggleFlag(index) {
    if (gameOver || cells[index].revealed) return;

    const cell = cells[index];

    if (!cell.flagged && flags >= MINE_COUNT) return;

    cell.flagged = !cell.flagged;
    flags += cell.flagged ? 1 : -1;

    countDisplay.textContent = MINE_COUNT - flags;
    renderBoard();
  }

  function loseGame(triggeredIndex) {
    gameOver = true;
    clearInterval(timer);

    cells.forEach(cell => {
      if (cell.mine) cell.revealed = true;
    });

    message.textContent = "💥 GAME OVER！もう一度挑戦しよう！";
    renderBoard(triggeredIndex);
  }

  function winGame() {
    gameOver = true;
    clearInterval(timer);

    if (!best || seconds < best) {
      best = seconds;
      localStorage.setItem("retroMinesBest", best);
      bestDisplay.textContent = best + "s";
    }

    message.textContent = "🎉 CLEAR！！おめでとう！";
  }

  function renderBoard(triggeredIndex = -1) {
    boardElement.innerHTML = "";

    cells.forEach((cell, index) => {
      const button = document.createElement("button");
      button.className = "minesweeper-cell";
      button.type = "button";

      if (cell.revealed) {
        button.classList.add("revealed");

        if (cell.mine) {
          button.classList.add("mine");
          button.textContent = index === triggeredIndex ? "💥" : "💣";
        } else if (cell.number > 0) {
          button.textContent = cell.number;
          button.dataset.number = cell.number;
        }
      } else if (cell.flagged) {
        button.classList.add("flagged");
        button.textContent = "🚩";
      }

      button.addEventListener("click", () => {
        if (flagMode) {
          toggleFlag(index);
        } else {
          reveal(index);
        }
      });

      button.addEventListener("contextmenu", event => {
        event.preventDefault();
        toggleFlag(index);
      });

      boardElement.appendChild(button);
    });
  }

  startButton.addEventListener("click", createBoard);

  flagButton.addEventListener("click", () => {
    flagMode = !flagMode;
    flagButton.textContent = flagMode
      ? "🚩 旗モード：ON"
      : "🚩 旗モード：OFF";
  });

  document.querySelectorAll('[data-game="minesweeper"]').forEach(button => {
    button.addEventListener("click", () => {
      openWindow("minesweeper");
    });
  });

  createBoard();
})();


// RETRO MEDIA PLAYER
(() => {
  const fileInput = document.getElementById("media-files");
  const video = document.getElementById("media-video");
  const playlist = document.getElementById("media-playlist");
  const status = document.getElementById("media-status");

  if (!fileInput || !video || !playlist || !status) return;

  let tracks = [];
  let currentIndex = -1;

  function loadVideo(index) {
    if (index < 0 || index >= tracks.length) return;

    currentIndex = index;
    const track = tracks[index];

    video.pause();
    video.src = track.url;
    video.load();

    status.textContent = "再生準備中：" + track.name;
    renderPlaylist();
  }

  function renderPlaylist() {
    playlist.innerHTML = "";

    tracks.forEach((track, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent =
        (index === currentIndex ? "▶ " : "") + track.name;

      button.style.display = "block";
      button.style.width = "100%";
      button.style.margin = "4px 0";
      button.style.padding = "8px";
      button.style.textAlign = "left";
      button.style.cursor = "pointer";

      button.addEventListener("click", () => {
        loadVideo(index);
      });

      playlist.appendChild(button);
    });
  }

  fileInput.addEventListener("change", () => {
    video.pause();
    video.removeAttribute("src");
    video.load();

    tracks.forEach(track => URL.revokeObjectURL(track.url));

    tracks = Array.from(fileInput.files)
      .filter(file => file.type.startsWith("video/"))
      .map(file => ({
        name: file.name,
        url: URL.createObjectURL(file)
      }));

    currentIndex = -1;
    renderPlaylist();

    if (tracks.length > 0) {
      loadVideo(0);
      status.textContent =
        tracks.length + "本の動画を読み込みました";
    } else {
      status.textContent = "動画ファイルを選択してください";
    }
  });

  video.addEventListener("loadedmetadata", () => {
    if (currentIndex >= 0) {
      status.textContent = tracks[currentIndex].name;
    }
  });

  video.addEventListener("error", () => {
    status.textContent =
      "動画を再生できません。MP4の形式や動画ファイルを確認してください。";
  });

  window.addEventListener("beforeunload", () => {
    tracks.forEach(track => URL.revokeObjectURL(track.url));
  });
})();


// RETRO SCREENSAVER ENGINE
(() => {
  const overlay = document.getElementById("screensaver-overlay");
  const canvas = document.getElementById("screensaver-canvas");
  const exitButton = document.getElementById("screensaver-exit");
  const typeSelect = document.getElementById("screensaver-type");
  const delaySelect = document.getElementById("screensaver-delay");
  const previewButton = document.getElementById("screensaver-preview");
  const saveButton = document.getElementById("screensaver-save");
  const status = document.getElementById("screensaver-status");

  if (!overlay || !canvas || !exitButton || !typeSelect || !delaySelect) return;

  const ctx = canvas.getContext("2d");

  let animationId = null;
  let idleTimer = null;
  let running = false;
  let lastTime = 0;
  let dvd = { x: 100, y: 100, dx: 3, dy: 2, hue: 0 };
  let stars = [];
  let pipes = [];
  let width = 0;
  let height = 0;

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function makeStars() {
    stars = Array.from({ length: 180 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      z: Math.random() * 3 + 0.5
    }));
  }

  function makePipes() {
    pipes = [];
    const colors = ["#ff4040", "#40ff80", "#40aaff", "#ffff40", "#d040ff"];

    for (let i = 0; i < 5; i++) {
      pipes.push({
        x: Math.random() * width,
        y: Math.random() * height,
        angle: Math.floor(Math.random() * 4) * Math.PI / 2,
        color: colors[i],
        points: []
      });
    }
  }

  function startSaver(type) {
    stopSaver();

    resizeCanvas();
    overlay.classList.add("active");
    running = true;
    lastTime = 0;

    dvd = {
      x: width / 2,
      y: height / 2,
      dx: 3,
      dy: 2,
      hue: 0
    };

    makeStars();
    makePipes();

    if (type === "dvd") drawDVD();
    else if (type === "stars") drawStars();
    else drawPipes();

    animationId = requestAnimationFrame(animate);
  }

  function stopSaver() {
    running = false;

    if (animationId !== null) {
      cancelAnimationFrame(animationId);
      animationId = null;
    }

    overlay.classList.remove("active");
    scheduleIdle();
  }

  function drawDVD() {
    const text = "DVD";
    ctx.font = "bold 64px Arial";
    const textWidth = ctx.measureText(text).width;
    const logoWidth = textWidth + 30;
    const logoHeight = 85;

    dvd.x += dvd.dx;
    dvd.y += dvd.dy;

    if (dvd.x < 0 || dvd.x + logoWidth > width) {
      dvd.dx *= -1;
      dvd.hue = (dvd.hue + 65) % 360;
      dvd.x = Math.max(0, Math.min(dvd.x, width - logoWidth));
    }

    if (dvd.y < 0 || dvd.y + logoHeight > height) {
      dvd.dy *= -1;
      dvd.hue = (dvd.hue + 65) % 360;
      dvd.y = Math.max(0, Math.min(dvd.y, height - logoHeight));
    }

    ctx.fillStyle = `hsl(${dvd.hue}, 100%, 60%)`;
    ctx.font = "bold 64px Arial";
    ctx.textAlign = "center";
    ctx.fillText(text, dvd.x + logoWidth / 2, dvd.y + 60);

    ctx.beginPath();
    ctx.ellipse(
      dvd.x + logoWidth / 2,
      dvd.y + 70,
      42,
      7,
      0,
      0,
      Math.PI * 2
    );
    ctx.strokeStyle = `hsl(${dvd.hue}, 100%, 60%)`;
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  function drawStars() {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, width, height);

    for (const star of stars) {
      star.y += star.z * 1.5;

      if (star.y > height) {
        star.y = 0;
        star.x = Math.random() * width;
      }

      ctx.fillStyle = "#fff";
      ctx.globalAlpha = Math.min(1, star.z / 2);
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.z, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;
  }

  function drawPipes() {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, width, height);

    for (const pipe of pipes) {
      if (Math.random() < 0.06) {
        pipe.angle = Math.floor(Math.random() * 4) * Math.PI / 2;
      }

      pipe.x += Math.cos(pipe.angle) * 3;
      pipe.y += Math.sin(pipe.angle) * 3;

      if (pipe.x < 0 || pipe.x > width || pipe.y < 0 || pipe.y > height) {
        pipe.x = Math.random() * width;
        pipe.y = Math.random() * height;
        pipe.points = [];
      }

      pipe.points.push({ x: pipe.x, y: pipe.y });

      if (pipe.points.length > 45) pipe.points.shift();

      ctx.beginPath();
      pipe.points.forEach((point, index) => {
        if (index === 0) ctx.moveTo(point.x, point.y);
        else ctx.lineTo(point.x, point.y);
      });

      ctx.strokeStyle = pipe.color;
      ctx.lineWidth = 12;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.stroke();

      ctx.strokeStyle = "rgba(255,255,255,0.5)";
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }

  function animate(time) {
    if (!running) return;

    const type = typeSelect.value;

    if (type === "dvd") {
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, width, height);
      drawDVD();
    } else if (type === "stars") {
      drawStars();
    } else {
      drawPipes();
    }

    animationId = requestAnimationFrame(animate);
  }

  function scheduleIdle() {
    clearTimeout(idleTimer);

    if (running) return;

    const delay = Number(delaySelect.value) * 1000;

    idleTimer = setTimeout(() => {
      startSaver(typeSelect.value);
    }, delay);
  }

  function activity() {
  if (running) {
    stopSaver();
  } else {
    scheduleIdle();
  }
}

  previewButton?.addEventListener("click", () => {
    startSaver(typeSelect.value);
  });

  saveButton?.addEventListener("click", () => {
    localStorage.setItem("retro_saver_type", typeSelect.value);
    localStorage.setItem("retro_saver_delay", delaySelect.value);

    if (status) status.textContent = "設定を保存しました！";
    scheduleIdle();
  });

  exitButton.addEventListener("click", stopSaver);

  overlay.addEventListener("click", stopSaver);

  document.addEventListener("keydown", () => {
  if (running) {
    stopSaver();
  } else {
    activity();
  }
});

  ["mousemove", "mousedown", "touchstart", "wheel"].forEach(eventName => {
    document.addEventListener(eventName, activity, { passive: true });
  });

  window.addEventListener("resize", () => {
    if (running) {
      resizeCanvas();
      makeStars();
      makePipes();
    }
  });

  const savedType = localStorage.getItem("retro_saver_type");
  const savedDelay = localStorage.getItem("retro_saver_delay");

  if (savedType && ["dvd", "stars", "pipes"].includes(savedType)) {
    typeSelect.value = savedType;
  }

  if (savedDelay && ["30", "60", "120", "300"].includes(savedDelay)) {
    delaySelect.value = savedDelay;
  }

  scheduleIdle();
})();

// RETRO PORTAL BOOT SEQUENCE
(() => {
  const screen = document.getElementById("retro-boot-screen");
  const progress = document.getElementById("boot-progress");
  const status = document.getElementById("boot-status");

  if (!screen || !progress || !status) return;

  const messages = [
    "システムを確認しています...",
    "デスクトップを準備しています...",
    "アプリケーションを読み込んでいます...",
    "起動しています..."
  ];

  let value = 0;
  let messageIndex = 0;

  const timer = setInterval(() => {
    value += Math.random() * 9 + 4;
    if (value > 100) value = 100;

    progress.style.width = value + "%";

    const nextIndex = Math.min(
      messages.length - 1,
      Math.floor(value / 26)
    );

    if (nextIndex !== messageIndex) {
      messageIndex = nextIndex;
      status.textContent = messages[messageIndex];
    }

    if (value >= 100) {
      clearInterval(timer);
      status.textContent = "起動完了！";

      setTimeout(() => {
        screen.classList.add("boot-hidden");
      }, 450);
    }
  }, 180);
})();

// RETRO PORTAL SHUTDOWN SYSTEM
(() => {
  const yesButton = document.getElementById("shutdown-yes");
  const noButton = document.getElementById("shutdown-no");

  if (!yesButton || !noButton) return;

  const shutdownWindow = document.getElementById("window-shutdown");

  // いいえ：確認画面を閉じる
  noButton.addEventListener("click", () => {
    if (shutdownWindow && typeof closeWindow === "function") {
      closeWindow(shutdownWindow);
    }
  });

  // はい：シャットダウン画面を表示
  yesButton.addEventListener("click", () => {
    if (shutdownWindow && typeof closeWindow === "function") {
      closeWindow(shutdownWindow);
    }

    const overlay = document.createElement("div");
    overlay.id = "retro-shutdown-screen";

    overlay.innerHTML = `
      <div class="shutdown-message">
        <div class="shutdown-logo">RETRO PORTAL</div>
        <p>システムを終了しました。</p>
        <button id="shutdown-restart">再起動</button>
      </div>
    `;

    document.body.appendChild(overlay);

    document.getElementById("shutdown-restart")
      .addEventListener("click", () => {
        const bootScreen = document.getElementById("retro-boot-screen");

        overlay.remove();

        if (bootScreen) {
          const progress = document.getElementById("boot-progress");
          const status = document.getElementById("boot-status");

          bootScreen.classList.remove("boot-hidden");
          progress.style.width = "0%";
          status.textContent = "システムを確認しています...";

          let value = 0;
          const timer = setInterval(() => {
            value += 5;
            progress.style.width = value + "%";

            if (value >= 100) {
              clearInterval(timer);
              status.textContent = "起動完了！";

              setTimeout(() => {
                bootScreen.classList.add("boot-hidden");
              }, 450);
            }
          }, 100);
        }
      });
  });
})();
