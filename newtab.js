// 新标签页背景脚本 - 视差效果版 + 防社死切换

const BG_URL = "images/bg1.png";

// 正常模式文本
const NORMAL_TITLE = "Ciallo～(∠・ω<)⌒☆";
const NORMAL_PLACEHOLDER = "搜吧，她们会盯着你的";
const NORMAL_BTN = "欢迎回来，主人";
// 防社死模式文本
const PASS_TITLE = "newtab";
const PASS_PLACEHOLDER = "let's goooo…………";
const PASS_BTN = "Gooogle";
// 快捷链接文本
const NORMAL_LINK_BILI = "粉色天国";
const NORMAL_LINK_LUOGU = "白色地狱";
const PASS_LINK_BILI = "哔哩哔哩";
const PASS_LINL_LUOGO = "洛谷";

// 应用背景 + 文本（enabled=true 为防社死）
function render(data) {
  if (data.enabled) {
    // 防社死：深色渐变背景，隐藏壁纸
    document.body.style.backgroundImage =
      "linear-gradient(160deg, #1a1a1a 0%, #2b2b2b 50%, #1a1a1a 100%)";
    document.documentElement.style.backgroundColor = "#1a1a1a";
    document.title = PASS_TITLE;
    document.getElementById("q").placeholder = PASS_PLACEHOLDER;
    document.getElementById("voiceBtn").textContent = PASS_BTN;
    document.getElementById("linkBili").textContent = PASS_LINK_BILI;
    document.getElementById("linkLuogu").textContent = PASS_LINK_LUOGU;
    // 停止视差
    if (typeof stopParallax === "function") stopParallax();
  } else {
    // 正常：壁纸 + 视差
    document.body.style.backgroundImage = `url(${chrome.runtime.getURL(BG_URL)})`;
    document.body.style.backgroundSize = "120%";
    document.body.style.backgroundPosition = "center";
    document.body.style.backgroundAttachment = "fixed";
    document.body.style.backgroundColor = "transparent";
    document.documentElement.style.backgroundColor = "transparent";
    document.title = NORMAL_TITLE;
    document.getElementById("q").placeholder = NORMAL_PLACEHOLDER;
    document.getElementById("voiceBtn").textContent = NORMAL_BTN;
    document.getElementById("linkBili").textContent = NORMAL_LINK_BILI;
    document.getElementById("linkLuogu").textContent = NORMAL_LINK_LUOGU;
    initParallax();
  }
}

// 鼠标视差
let targetX = 50, targetY = 50;
let curX = 50, curY = 50;
let rafId = null;

function initParallax() {
  if (rafId) return; // 已在运行
  document.addEventListener("mousemove", function (e) {
    targetX = (e.clientX / window.innerWidth) * 100;
    targetY = (e.clientY / window.innerHeight) * 100;
  });

  function animate() {
    curX += (targetX - curX) * 0.08;
    curY += (targetY - curY) * 0.08;
    document.body.style.backgroundPosition = curX + "% " + curY + "%";
    rafId = requestAnimationFrame(animate);
  }
  animate();
}

function stopParallax() {
  if (rafId) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
}

// 页面可见才跑视差，隐藏时停掉省资源
document.addEventListener("visibilitychange", function () {
  if (document.hidden) {
    stopParallax();
  } else {
    initParallax();
  }
});

// 首次渲染
chrome.storage.sync.get({ enabled: false }, function (data) {
  render(data);
});

// 监听 storage 变化，热刷新切换背景/文本
chrome.storage.onChanged.addListener(function (changes, area) {
  if (area === "sync" && changes.enabled) {
    chrome.storage.sync.get({ enabled: false }, function (data) {
      render(data);
    });
  }
});

// 搜索框功能
const input = document.getElementById("q");
input.addEventListener("keydown", function (e) {
  if (e.key === "Enter") {
    const val = input.value.trim();
    if (!val) return;
    if (/^https?:\/\//i.test(val) || /^[\w-]+\.\w+/.test(val)) {
      window.location.href = val.includes("://") ? val : "https://" + val;
    } else {
      window.location.href = "https://www.google.com/search?q=" + encodeURIComponent(val);
    }
  }
});

// 语音按钮：点击播放（防社死时不生效）
const voiceBtn = document.getElementById("voiceBtn");
const voice = document.getElementById("voice");

voiceBtn.addEventListener("click", function () {
  // 每次点击时实时读取防社死状态，防社死开启不播放
  chrome.storage.sync.get({ enabled: false }, function (data) {
    if (data.enabled) return; // 防社死开启，不播放
    voice.currentTime = 0; // 从头播放
    voice.play();
  });
});
