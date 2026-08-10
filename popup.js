// popup 面板脚本
// 开关 + 滑块 + 方法选择，存到 storage，支持热刷新

const enabledBox = document.getElementById("enabled");
const slider = document.getElementById("alpha");
const hint = document.getElementById("hint");
const methodSel = document.getElementById("method");
const methodHint = document.getElementById("methodHint");

// 根据当前设置更新界面文本（防社死开/关切换显示）
function render(data) {
  enabledBox.checked = data.enabled;
  const pct = Math.round(data.bgAlpha * 100);
  slider.value = pct;
  methodSel.value = data.method || "css";
  if (data.enabled) {
    // 防社死：低调文本
    document.querySelector(".popup-title").textContent = "BG_C设置";
    document.querySelector(".setting-label").textContent = "是否启用BG_C";
    hint.textContent = "背景透明度" + pct + "%";
    methodHint.textContent = "pass";
  } else {
    // 正常：露骨文本
    const newpct = 100 - pct;
    document.querySelector(".popup-title").textContent = "承认吧，你就是萝莉控";
    document.querySelector(".setting-label").textContent = "开启防社死模式";
    hint.textContent = "你只能看到 " + newpct + "% 的萝莉哦";
    methodHint.textContent = "透明化方法";
  }
}

// 首次读取并渲染
chrome.storage.sync.get({ enabled: false, bgAlpha: 0.5, method: "css" }, function (data) {
  render(data);
});

// 监听 storage 变化，实现热刷新（开关切换时实时更新文本）
chrome.storage.onChanged.addListener(function (changes, area) {
  if (area === "sync") {
    chrome.storage.sync.get({ enabled: false, bgAlpha: 0.5, method: "css" }, function (data) {
      render(data);
    });
  }
});

// 开关变化时保存
enabledBox.addEventListener("change", function () {
  chrome.storage.sync.set({ enabled: enabledBox.checked });
});

// 滑块变化时保存 + 更新提示文字（按防社死状态显示对应文本）
slider.addEventListener("input", function () {
  const alpha = slider.value / 100;
  chrome.storage.sync.set({ bgAlpha: alpha });
  // 读取当前防社死状态，走统一渲染
  chrome.storage.sync.get({ enabled: false, bgAlpha: 0.5, method: "css" }, function (data) {
    render(data);
  });
});

// 方法选择变化时保存
methodSel.addEventListener("change", function () {
  chrome.storage.sync.set({ method: methodSel.value });
});
