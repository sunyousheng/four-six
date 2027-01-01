/* 存进手机、装到桌面。首页只在没装好之前多一行提示；从桌面图标打开、也存好了，这行就没了，跟原来的页面一样 */
{
  const line = document.createElement("p");
  line.id = "install"; line.className = "wrap"; line.setAttribute("role", "status");
  line.style.cssText = "font-size:14px;padding-top:12px;color:var(--water);font-weight:600";
  document.getElementById("credit").after(line);
  const tell = text => { line.textContent = text; line.hidden = !text; };
  const onDesk = navigator.standalone || matchMedia("(display-mode:standalone)").matches;
  const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  let ask;

  const guide = () => {
    if (onDesk) return tell("");
    if (ask) {
      tell("已存进手机。");
      const b = document.createElement("button");
      b.type = "button"; b.id = "desk"; b.textContent = "放到手机桌面";
      b.style.cssText = "min-height:44px;padding:0 8px;text-decoration:underline;font-weight:700";
      b.onclick = async () => { const e = ask; ask = null; e.prompt(); await e.userChoice; guide(); };
      line.append(b);
    } else if (apple) tell("想没网也能用：点浏览器的分享按钮，选「添加到主屏幕」，再连着网从桌面图标打开一次。");
    else tell("已存进手机，没网也能打开。在浏览器菜单里选「添加到主屏幕」，以后点图标就开。");
  };
  addEventListener("beforeinstallprompt", e => { e.preventDefault(); ask = e; if (saved) guide(); });
  addEventListener("appinstalled", () => tell("已放到手机桌面，以后点图标就开，没网也行。"));

  /* 自动换新版：打开时、从后台回来时都查一次（刚回来网可能还没连上，没查成过 4 秒再查一次）。
     新版存好后，人在首页或看笔记、没在填东西，就换上；正在冲煮就等回到首页 */
  const keepFresh = reg => {
    const check = again => { reg.update().catch(() => { if (again) setTimeout(check, 4000, false); }); };
    const idle = () => document.getElementById("app").classList.contains("home") && !document.querySelector("dialog[open]") && !document.hidden
      && !document.activeElement?.matches("input:not([type=radio]),textarea") && !document.getElementById("find").value;
    let stale = false, had = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener("controllerchange", () => { stale = had; had = true; });
    document.addEventListener("visibilitychange", () => { if (!document.hidden) check(true); });
    setInterval(() => { if (!idle()) return; if (stale) { stale = false; location.reload(); } else reg.waiting?.postMessage("swap"); }, 500);
    check(true);
  };

  let saved = false;
  (async () => {
    if (!("serviceWorker" in navigator)) return tell("这个浏览器存不下离线版，请复制网址，用手机自带的浏览器打开。");
    try {
      if (!navigator.serviceWorker.controller) tell("正在存进手机，先别断网…");
      const reg = await navigator.serviceWorker.register("sw.js");
      await new Promise((done, fail) => {
        if (reg.active) return done();
        const sw = reg.installing || reg.waiting;
        const look = () => { if (sw.state === "activated") done(); if (sw.state === "redundant") fail(); };
        sw.addEventListener("statechange", look); look();
      });
      saved = true;
      keepFresh(reg);
      try { navigator.storage?.persist?.(); } catch {}
      guide();
    } catch { if (!navigator.serviceWorker.controller) tell("没存成。请连着网，再打开一次这个页面。"); else { saved = true; guide(); } }
  })();

  /* 手机最上面那条的颜色跟着页面走 */
  const app = document.getElementById("app"), theme = document.querySelector("meta[name=theme-color]");
  const paint = () => {
    const bar = getComputedStyle(document.getElementById("bar")).backgroundColor;
    theme.content = /, 0\)$/.test(bar) ? getComputedStyle(document.body).backgroundColor : bar;
  };
  new MutationObserver(paint).observe(app, {attributes: true, attributeFilter: ["class"]});
  matchMedia("(prefers-color-scheme:dark)").addEventListener("change", paint);
  paint();
}
