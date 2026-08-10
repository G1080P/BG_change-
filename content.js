// ============================================
// 视差换背景脚本
// 功能：图片放大铺满，随鼠标移动晃动
// 支持 CSS 注入 / JS 扫描两种透明化方法（popup 里切换）
// ============================================

// 背景图片列表（相对扩展文件夹）
const BG_LIST = [
  "images/bg3.png",
];

// 设置背景
function setBg() {
  // 强制覆盖 body 背景
  document.body.style.backgroundImage =
    `url(${chrome.runtime.getURL(BG_LIST[0])})`;
  // document.body.style.backgroundSize = "120%"; // 放大到120%
  document.body.style.backgroundPosition = "center";
  document.body.style.backgroundAttachment = "fixed";
  // 清掉 body 和 html 的底色，让视差图透出来
  document.body.style.backgroundColor = "transparent";
  document.documentElement.style.backgroundColor = "transparent";
  document.body.style.setProperty("background-image",
    `url(${chrome.runtime.getURL(BG_LIST[0])})`, "important");
  document.body.style.setProperty("background-size", "120%", "important");
}

// 鼠标移动视差
let targetX = 50, targetY = 50; // 目标位置(%)
let curX = 50, curY = 50;       // 当前位置(%)
let rafId = null;               // 动画帧 id

document.addEventListener("mousemove", function (e) {
  // 鼠标位置映射到 0~100%
  targetX = (e.clientX / window.innerWidth) * 100;
  targetY = (e.clientY / window.innerHeight) * 100;
});

// 平滑跟随动画
function animate() {
  // 每次向目标靠近一点，形成平滑晃动
  // curX += (targetX - curX) * 0.08;
  curY += (targetY - curY) * 0.08;
  document.body.style.backgroundPosition = curX + "% " + curY + "%";
  rafId = requestAnimationFrame(animate);
}

function stopAnimate() {
  if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
}

// 页面可见才跑动画，隐藏时停掉省资源
document.addEventListener("visibilitychange", function () {
  if (document.hidden) {
    stopAnimate();
  } else {
    if (!rafId) animate();
  }
});

// 清除注入的 CSS 样式
function removeInjectedCss() {
  const old = document.getElementById("bgchanger-style");
  if (old) old.remove();
}

// 清除 JS 扫描设置的背景色
function removeJsBg() {
  const old = document.getElementById("bgchanger-jsdata");
  if (old) {
    document.querySelectorAll("[data-bgchanger]").forEach(function (el) {
      if (el._bgchangerOriginal) {
        el.style.backgroundColor = el._bgchangerOriginal;
        delete el._bgchangerOriginal;
      }
      el.removeAttribute("data-bgchanger");
    });
    old.remove();
  }
}

// 方法一：CSS 注入（快，浏览器原生处理）
function clearBgByCss(alpha) {
  removeInjectedCss();
  const style = document.createElement("style");
  style.id = "bgchanger-style";
  style.textContent =
    "* { background-color: rgba(0, 0, 0, " + alpha + ") !important; }";
  document.head.appendChild(style);
}

// 方法二：JS 扫描（精准，只改透明度高于 alpha 的元素）
function clearBgByJs(alpha) {
  removeJsBg();
  // 扫所有常见容器标签的内联背景
  const sel = "div, header, footer, main, section, article, aside, nav";
  const divs = document.querySelectorAll(sel);
  divs.forEach(function (div) {
    const bg = getComputedStyle(div).backgroundColor;
    const m = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
    if (m) {
      const curAlpha = m[4] !== undefined ? parseFloat(m[4]) : 1;
      if (curAlpha >= alpha) {
        const r = m[1], g = m[2], b = m[3];
        div._bgchangerOriginal = div.style.backgroundColor;
        div.setAttribute("data-bgchanger", "1");
        div.style.backgroundColor = `rgba(${r}, ${g}, ${b}, ${alpha})`;
        div.style.setProperty("background-color",
          `rgba(${r}, ${g}, ${b}, ${alpha})`, "important");
      }
    }
  });

  // 扫 style 标签里的 CSS 规则
  const styles = document.querySelectorAll("style");
  styles.forEach(function (style) {
    try {
      const sheet = style.sheet;
      if (!sheet || !sheet.cssRules) return;
      for (let i = 0; i < sheet.cssRules.length; i++) {
        const rule = sheet.cssRules[i];
        if (rule.style && rule.style.backgroundColor) {
          const bg = rule.style.backgroundColor;
          const m = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
          if (m) {
            const curAlpha = m[4] !== undefined ? parseFloat(m[4]) : 1;
            if (curAlpha >= alpha) {
              const r = m[1], g = m[2], b = m[3];
              rule.style.setProperty("background-color",
                `rgba(${r}, ${g}, ${b}, ${alpha})`, "important");
            }
          }
        }
      }
    } catch (e) { /* 跨域样式表跳过 */ }
  });

  // 记录已用 JS 方法，便于清理
  const marker = document.createElement("div");
  marker.id = "bgchanger-jsdata";
  marker.style.display = "none";
  document.body.appendChild(marker);
}

// 按配置的方法透明化背景
function clearBg(method, alpha) {
  if (method === "js") {
    clearBgByJs(alpha);
  } else {
    clearBgByCss(alpha);
  }
}

// 正常背景
function renderNormal() {
  setBg();
  // 读取透明化方法和透明度
  chrome.storage.sync.get({ method: "css", bgAlpha: 0.5 }, function (data) {
    clearBg(data.method, data.bgAlpha);
  });
  animate();
}

// 防社死：关闭背景替换，恢复网页原背景
function renderPass() {
  stopAnimate();
  // 移除两种方法注入的内容
  removeInjectedCss();
  removeJsBg();
  document.body.style.backgroundImage = "none";
  document.body.style.removeProperty("background-image");
  document.body.style.removeProperty("background-size");
  document.body.style.removeProperty("background-position");
  document.body.style.removeProperty("background-attachment");
  document.body.style.removeProperty("background-color");
  document.documentElement.style.removeProperty("background-color");
}

// 启动 - 根据防社死开关渲染
chrome.storage.sync.get({ enabled: false }, function (data) {
  if (data.enabled) {
    renderPass();
  } else {
    renderNormal();
  }
});
