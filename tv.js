"use strict";
(function() {
  const $ = (id) => document.getElementById(id);
  const panel = $("panel"), app = $("app"), wait = $("loading");
  const tv = !!window.tizen || /smart[- ]?tv|tizen|hbbtv|netcast|webos|googletv|aft\w+/i.test(navigator.userAgent);
  let touch = !tv && (navigator.maxTouchPoints > 0 || matchMedia("(pointer:coarse)").matches || "ontouchstart" in window || /iPhone|iPad|Android.*Mobile/i.test(navigator.userAgent));
  window.addEventListener("pointerdown", (e) => {
    if (!tv && e.pointerType === "touch") {
      touch = true;
      hint();
    }
  }, true);
  window.addEventListener("touchstart", () => {
    if (!tv) {
      touch = true;
      hint();
    }
  }, { capture: true, passive: true });
  let state = "home", last = "play", focus = [], selected = 0, session = null, worlds = [], dbPromise, working = false, err = "", busy = false;
  const prefs = { quality: "fast", display: "auto", map: false, inspect: true, light: false, food: true };
  try {
    const p = JSON.parse(localStorage.getItem("sx-tv-settings") || "{}");
    if (["fast", "balanced", "high"].includes(p.quality)) prefs.quality = p.quality;
    if (["auto", "direct", "safe"].includes(p.display)) prefs.display = p.display;
    for (const k of ["map", "inspect", "light", "food"]) if (typeof p[k] === "boolean") prefs[k] = p[k];
  } catch (e) {
  }
  function store() {
    try {
      localStorage.setItem("sx-tv-settings", JSON.stringify(prefs));
    } catch (e) {
    }
  }
  function db() {
    if (!dbPromise) dbPromise = new Promise((ok, bad) => {
      const r = indexedDB.open("sx.webcraft.tv.v1", 1);
      r.onupgradeneeded = () => {
        r.result.createObjectStore("worlds", { keyPath: "id" });
        r.result.createObjectStore("chunks", { keyPath: ["world", "k"] }).createIndex("world", "world");
      };
      r.onerror = r.onblocked = () => bad(Error("Storage blocked"));
      r.onsuccess = () => {
        const c = r.result;
        c.onversionchange = () => {
          c.close();
          dbPromise = null;
        };
        ok(c);
      };
    }).catch((e) => {
      dbPromise = null;
      throw e;
    });
    return dbPromise;
  }
  async function read(id) {
    const c = await db();
    return new Promise((ok, bad) => {
      const s = c.transaction(id ? "chunks" : "worlds").objectStore(id ? "chunks" : "worlds");
      const r = id ? s.index("world").getAll(id) : s.getAll();
      r.onsuccess = () => ok(r.result);
      r.onerror = () => bad(r.error);
    });
  }
  async function write(id, meta, chunks) {
    if (!meta || meta.id !== id || meta.ver !== 2 || typeof meta.name !== "string" || !meta.player || !Array.isArray(chunks) || chunks.some((c2) => typeof c2.k !== "string" || c2.k.length > 96)) throw Error("World mismatch");
    const c = await db();
    return new Promise((ok, bad) => {
      const t = c.transaction(["worlds", "chunks"], "readwrite");
      t.oncomplete = () => ok();
      t.onabort = () => bad(t.error);
      try {
        t.objectStore("worlds").put(meta);
        const s = t.objectStore("chunks");
        for (const { k, b, m, bi } of chunks) s.put({ world: id, k, b, m, bi });
      } catch (e) {
        t.abort();
        bad(e);
      }
    });
  }
  const icon = {
    play: "M6 4v16l14-8z",
    new: "M12 4v16M4 12h16",
    worlds: "M12 2l10 5v10l-10 5-10-5V7zM2 7l10 5 10-5M12 12v10",
    controls: "M8 5h8q4 0 5 6l1 6q0 4-4 2l-3-3H9l-3 3q-4 2-4-2l1-6q1-6 5-6ZM8 9v5m-2.5-2.5h5M15 12h.2M18 10h.2",
    settings: "M3 6h6m4 0h8M3 18h10m4 0h4M9 4h4v4H9zM13 16h4v4h-4z",
    back: "M9 5l-7 7 7 7M2 12h20",
    info: "M12 11v6m0-10v.5M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0z",
    display: "M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"
  };
  const names = ["Meadow", "Cherry sunrise", "Sunset coast", "Wildlands"], vistas = ["meadow", "22", "876", ""];
  let biome = 0, mode = "creative";
  function el(tag, box, txt, id) {
    const n = document.createElement(tag);
    if (txt) n.textContent = txt;
    if (id) n.id = id;
    box.appendChild(n);
    return n;
  }
  function btn(box, id, label, action, glyph, value, cls) {
    const b = el("button", box, null, id);
    if (glyph) b.innerHTML = '<svg viewBox="0 0 24 24" fill="' + (glyph === "play" ? "currentColor" : "none") + '" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + icon[glyph] + '"/></svg>';
    el("span", b, label);
    if (value) el("i", b, value);
    if (cls) b.className = cls;
    const pos = focus.length;
    focus.push(b);
    b.onclick = () => {
      if (!working && !session) {
        if (state === "home") last = id;
        action();
      }
    };
    b.onfocus = () => set(pos, false);
    return b;
  }
  function set(n, dom = true) {
    if (!focus.length) return;
    if (focus[selected]) focus[selected].classList.remove("active");
    selected = (n + focus.length) % focus.length;
    const b = focus[selected];
    b.classList.add("active");
    if (dom) {
      try {
        b.focus({ preventScroll: true });
      } catch (e) {
        b.focus();
      }
    }
    const c = b.parentElement;
    if (c.className === "menu") {
      if (b.offsetTop - c.offsetTop < c.scrollTop + 5) c.scrollTop = b.offsetTop - c.offsetTop - 8;
      if (b.offsetTop + b.offsetHeight - c.offsetTop > c.scrollTop + c.clientHeight - 5) c.scrollTop = b.offsetTop + b.offsetHeight - c.offsetTop - c.clientHeight + 10;
    }
  }
  const javaEntry = location.protocol === "https:" || location.protocol === "http:";
  function goJava(check) {
    if (navigator.onLine === false) {
      const box = page("offline", "You’re offline", "Connect to the internet to open Java or run the device check.", "Singularity X");
      btn(box, "retryJava", "Try again", () => goJava(check), "play", "", "primary");
      backBtn(box, () => portal());
      pick();
      return;
    }
    location.assign(check ? "https://singularityx.pages.dev/#java-check" : "https://singularityx.pages.dev/#mobile");
  }
  function portal(f) {
    if (!javaEntry) {
      refresh();
      return;
    }
    const box = page("portal", "Singularity X", "Minecraft Java Edition · Browser preview", "");
    btn(box, "java", "Play Java", () => goJava(false), "play", "1.21.11", "primary");
    const links = el("div", box, null, "links");
    btn(links, "checkJava", "Check device", () => goJava(true), "display");
    btn(links, "javaHelp", "How to play", guide, "info");
    const sub = el("div", box, null, "minor");
    btn(sub, "webcraft", "WebCraft  ·  Separate game", () => refresh(), "worlds");
    el("div", box, "Unofficial launcher. Not approved by or associated with Mojang or Microsoft.", "legal");
    pick(f);
  }
  function guide() {
    const box = page("guide", "Play Java", "Use a Microsoft account that owns Minecraft Java Edition.", "Singularity X");
    for (const [k, v] of [
      ["1   Check device", "Run the test on this device. Java needs WebGL 2, storage and an internet connection."],
      ["2   Choose mods", "Select Vanilla · Choose mods. Save your Fabric profile before signing in. The browser has six mod choices. PC saves and mod lists stay separate."],
      ["3   Start Java", "Sign in through Microsoft and select Start Java 1.21.11. Use a gamepad or keyboard and mouse for play. TV compatibility varies."]
    ]) {
      const line = el("p", box);
      el("strong", line, k);
      el("span", line, v);
    }
    btn(box, "test", "Check device", () => goJava(true), "display", "", "primary");
    backBtn(box, () => portal("javaHelp"));
    pick();
  }
  function page(key, head, desc, eyebrow) {
    state = key;
    focus = [];
    selected = 0;
    panel.textContent = "";
    panel.className = key;
    const isJava = ["portal", "guide", "offline"].includes(state);
    document.body.classList.toggle("java", isJava);
    document.body.classList.toggle("sub", state !== "home" && state !== "portal");
    $("place").textContent = isJava ? "Eclipse" : "Cherry Highlands";
    $("device").textContent = tv ? "TV edition" : touch ? "Touch controls" : isJava ? "Browser edition" : "Local play";
    if (eyebrow) el("small", panel, eyebrow);
    el(key === "home" || key === "portal" ? "h1" : "h2", panel, head);
    if (desc) el("p", panel, desc);
    const box = el("div", panel);
    if (key === "home" || key === "portal") box.id = "home";
    else box.className = "menu";
    return box;
  }
  function pick(id) {
    set(Math.max(0, focus.findIndex((b) => b.id === id)));
  }
  function backBtn(box, fn = home) {
    btn(box, "back", "Back", () => fn(), "back", "", "back");
  }
  function title(w) {
    return String(w.name).slice(0, 26);
  }
  function home() {
    if (err) {
      const m = page("notice", "Can’t open WebCraft", err, "Device check");
      btn(m, "retry", "Check again", () => refresh(), "play", "", "primary");
      btn(m, "info", "How to play", controls, "controls");
      if (javaEntry) backBtn(m, () => portal());
      pick();
      return;
    }
    const first = worlds[0], box = page("home", "WebCraft", "Single player · Worlds stay on this device", "");
    btn(box, "play", first ? "Continue" : "Play now", () => first ? launch(first) : create(0, "creative"), "play", first ? title(first) : "Meadow", "primary");
    const links = el("div", box, null, "links");
    btn(links, "worlds", "Worlds", list, "worlds", worlds.length ? String(worlds.length) : "");
    btn(links, "new", "New world", newWorld, "new");
    const minor = el("div", box, null, "minor");
    btn(minor, "controls", "Controls", controls, "controls");
    btn(minor, "settings", "Settings", settings, "settings");
    if (javaEntry) btn(minor, "toLauncher", "Launcher", () => portal("webcraft"), "back");
    else if (!tv && (document.fullscreenEnabled || document.webkitFullscreenEnabled)) btn(minor, "display", "Full screen", fullscreen, "display");
    pick(last);
  }
  function fullscreen() {
    const root = document.documentElement;
    const p = document.fullscreenElement || document.webkitFullscreenElement ? (document.exitFullscreen || document.webkitExitFullscreen).call(document) : (root.requestFullscreen || root.webkitRequestFullscreen).call(root);
    if (p && p.catch) p.catch(() => {
    });
  }
  function list() {
    const b = page("worlds", "Your worlds", worlds.length ? "Clearing this browser’s site data removes these saves." : "Your first world will appear here after you play.", "WebCraft");
    for (const w of worlds) btn(b, "w" + w.id, title(w), () => launch(w), "worlds", new Date(w.lastPlayed).toLocaleDateString());
    btn(b, "newWorld", "New world", newWorld, "new", "", "primary");
    backBtn(b);
    pick();
  }
  function create(i, m) {
    const base = names[i], count = worlds.filter((w) => w.name === base || w.name.indexOf(base + " ") === 0).length;
    launch({ name: base + (count ? " " + (count + 1) : ""), id: "tv-" + Array.from(crypto.getRandomValues(new Uint32Array(4)), (x) => x.toString(16)).join(""), mode: m, vista: vistas[i], seed: i === 3 ? crypto.getRandomValues(new Int32Array(1))[0] : i === 2 ? 876 : 22 });
  }
  function newWorld(f) {
    const b = page("new", "New world", mode === "creative" ? "Unlimited blocks. Build and fly at your own pace." : "Gather supplies, craft tools and find shelter before dark.", "WebCraft");
    btn(b, "landscape", "Landscape", () => {
      biome = (biome + 1) % 4;
      newWorld("landscape");
    }, null, names[biome] + "  ›");
    btn(b, "mode", "Mode", () => {
      mode = mode === "creative" ? "survival" : "creative";
      newWorld("mode");
    }, null, mode === "creative" ? "Creative  ›" : "Survival  ›");
    btn(b, "create", "Create & play", () => create(biome, mode), "play", "", "primary");
    backBtn(b);
    pick(f);
  }
  function settings(f) {
    const b = page("settings", "Settings", "These features are built into WebCraft. Java mods and multiplayer servers need the Java app.", "WebCraft");
    const labels = { fast: tv ? "TV performance" : "Performance", balanced: "Balanced", high: "Sunlit" };
    btn(b, "quality", "Graphics", () => {
      prefs.quality = { fast: "balanced", balanced: "high", high: "fast" }[prefs.quality];
      store();
      settings("quality");
    }, null, labels[prefs.quality] + "  ›");
    for (const [k, l] of [["map", "Minimap"], ["inspect", "Block names"], ["light", "Torch lighting"], ["food", "Food details"]])
      btn(b, k, l, () => {
        prefs[k] = !prefs[k];
        store();
        settings(k);
      }, null, prefs[k] ? "On" : "Off");
    btn(b, "output", "Display", () => {
      prefs.display = { auto: "safe", safe: "direct", direct: "auto" }[prefs.display];
      store();
      settings("output");
    }, null, { auto: "Automatic", safe: "Compatibility", direct: "Direct" }[prefs.display] + "  ›");
    btn(b, "about", "About WebCraft", about, "info");
    backBtn(b);
    pick(f);
  }
  function about() {
    const b = page("help", "About WebCraft", "An independent, single-player sandbox by TomEageer, adapted for Singularity X. It uses Three.js and VoxeLibre artwork.", "Singularity X");
    el("p", b, "Your saves stay in this browser. You can play without a computer or a Microsoft account. This is separate from Minecraft Java Edition.");
    btn(b, "credits", "Credits & licenses", credits, "info");
    backBtn(b, () => settings("about"));
    pick();
  }
  function credits() {
    const b = page("credits", "Credits & licenses", "Use the arrows to read. Press Back to return.");
    backBtn(b, about);
    pick();
    for (const url of ["webcraft-licence.txt", "wc-artwork.txt"]) fetch(url).then((r) => r.text()).then((s) => {
      const t = el("p", b, s);
      t.style.whiteSpace = "pre-wrap";
      t.style.overflowWrap = "anywhere";
    }).catch(() => el("p", b, "See " + url + " in the app folder."));
  }
  function controls() {
    const b = page("help", "Controls", "", "WebCraft");
    for (const [k, v] of [
      ["TV remote", "Use ↑ ↓ to walk and ← → to turn. Press OK to switch between Walk, Look and Build. In Build, use ↑ to place, ↓ to mine and ← → to select blocks."],
      ["Menu", "Hold OK or press Back to pause, fly or save. If your TV uses a pointer, click the controls on screen."],
      ["Gamepad", "Left stick moves, right stick looks. A jumps, B descends, Y opens the bag and Menu pauses. Triggers build and mine. Bumpers change slots."],
      ["Touch & keyboard", "Turn your phone sideways. Use the left stick and drag to look. On a keyboard use WASD, Space, E and Esc."]
    ]) {
      const p = el("p", b);
      el("strong", p, k + "  ");
      p.appendChild(document.createTextNode(v));
    }
    backBtn(b);
    pick();
  }
  function back() {
    if (state === "portal") return false;
    if (state === "guide" || state === "offline") {
      portal("javaHelp");
      return true;
    }
    if ((state === "home" || state === "notice") && javaEntry) {
      portal("webcraft");
      return true;
    }
    if (state === "home" || state === "notice") {
      if (window.tizen) {
        try {
          tizen.application.getCurrentApplication().exit();
        } catch (e) {
        }
      }
      return false;
    }
    if (state === "credits") about();
    else if (state === "help" && $("credits")) settings("about");
    else home();
    return true;
  }
  function navigate(key) {
    if (session) {
      if (wait.hidden) {
        if (session.port) session.port.postMessage({ input: key, down: true });
        return true;
      }
      if (key === "Back" || key === "OK") $("cancel").click();
      return true;
    }
    if (working) return true;
    if (key === "Back") return back();
    if (state === "credits" && key !== "OK") {
      const m = panel.querySelector(".menu");
      m.scrollTop += m.clientHeight * 0.65 * (key === "Up" || key === "Left" ? -1 : 1);
      return true;
    }
    if (key === "OK") {
      if (focus[selected]) focus[selected].click();
      return true;
    }
    let n = selected;
    if (key === "Up" || key === "Down") {
      if (state === "portal") {
        const rows = [[0], [1, 2], [3]], r = n === 0 ? 0 : n <= 2 ? 1 : 2;
        n = rows[(r + (key === "Up" ? 2 : 1)) % 3][0];
      } else if (state === "home") {
        const rows = [[0], [1, 2], focus.length === 6 ? [3, 4, 5] : [3, 4]], r = n === 0 ? 0 : n <= 2 ? 1 : 2;
        const dest = rows[(r + (key === "Up" ? 2 : 1)) % 3];
        n = dest[Math.min(dest.length - 1, rows[r].indexOf(n))];
      } else n += key === "Up" ? -1 : 1;
    } else n += key === "Left" ? -1 : 1;
    set(n);
    return true;
  }
  const keys = { 37: "Left", 38: "Up", 39: "Right", 40: "Down", 13: "OK", 32: "OK", 8: "Back", 27: "Back", 10009: "Back", 461: "Back", 10252: "Back" };
  for (const type of ["keydown", "keyup"]) addEventListener(type, (e) => {
    const k = keys[e.keyCode] || { ArrowLeft: "Left", ArrowRight: "Right", ArrowDown: "Down", ArrowUp: "Up", Enter: "OK", Escape: "Back", BrowserBack: "Back", GoBack: "Back", Select: "OK" }[e.key];
    if (!k || e.altKey || e.ctrlKey || e.metaKey) return;
    if (type === "keyup") {
      if (session && session.port) session.port.postMessage({ input: k, down: false });
      return;
    }
    if (e.repeat && (k === "OK" || k === "Back") || navigate(k)) e.preventDefault();
  });
  try {
    if (window.tizen) tizen.tvinputdevice.registerKey("MediaPlayPause");
  } catch (e) {
  }
  let previous = [];
  function pads() {
    let pad;
    try {
      pad = Array.from(navigator.getGamepads() || []).find((p) => p && p.mapping === "standard");
    } catch (e) {
    }
    if (pad) {
      const k = [pad.buttons[0].pressed, pad.buttons[1].pressed, pad.buttons[12].pressed || pad.axes[1] < -0.6, pad.buttons[13].pressed || pad.axes[1] > 0.6, pad.buttons[14].pressed || pad.axes[0] < -0.6, pad.buttons[15].pressed || pad.axes[0] > 0.6];
      if (!session) k.forEach((v, i) => {
        if (v && !previous[i]) navigate(["OK", "Back", "Up", "Down", "Left", "Right"][i]);
      });
      previous = k;
    } else previous = [];
    setTimeout(pads, session ? 250 : 60);
  }
  function clock() {
    const t = /* @__PURE__ */ new Date();
    $("time").textContent = t.getHours() + ":" + ("0" + t.getMinutes()).slice(-2);
  }
  function hint() {
    $("device").textContent = tv ? "TV edition" : touch ? "Touch controls" : "Local play";
    $("hint").innerHTML = touch ? "Play in landscape for touch controls" : "<kbd>↑ ↓ ← →</kbd> Move <kbd>OK</kbd> Select <kbd>Back</kbd> Return";
  }
  async function refresh(reason) {
    if (busy) return;
    busy = true;
    working = true;
    err = reason || "";
    try {
      worlds = (await read()).filter((w) => w.ver === 2 && w.player).sort((a, b) => b.lastPlayed - a.lastPlayed);
    } catch (e) {
      err = "Worlds need local storage. Allow site data in your browser and open SX in a regular tab.";
    }
    working = false;
    busy = false;
    home();
  }
  async function launch(w) {
    if (working || session) return;
    working = true;
    try {
      const c = document.createElement("canvas"), gl = c.getContext("webgl2") || c.getContext("webgl");
      if (!gl) throw Error("WebGL");
      const ext = gl.getExtension("WEBGL_lose_context");
      if (ext) ext.loseContext();
    } catch (e) {
      working = false;
      err = "This browser cannot start WebGL. Try updating your TV software or use a device with WebGL enabled.";
      home();
      return;
    }
    const play = async (lock) => {
      if (lock === null) {
        working = false;
        err = "A world is open in another tab. Save and exit there before continuing.";
        home();
        return;
      }
      const safari = /AppleWebKit/i.test(navigator.userAgent) && !/Chrome|Chromium|Tizen|SamsungBrowser/i.test(navigator.userAgent);
      const compat = prefs.display === "safe" || prefs.display === "auto" && touch && safari;
      const cfg = {
        compat,
        id: w.id,
        name: w.name,
        vista: w.vista,
        mode: w.mode,
        seed: w.seed,
        graphics: prefs.quality,
        style: prefs.quality === "high" ? "sunlit" : "classic",
        tv,
        touch,
        modProfile: { ids: ["gvQqBUqZ", "uXXizFIs", "NNAgCjsB", "AANobbMI", "5ZwdcRci", "5CTSrY8X", "OsnvQwPM"].concat([prefs.map && "1bokaNcj", prefs.inspect && "nvQzSEkH", prefs.light && "yBW8D80W", prefs.food && "EsAfCjCV"].filter(Boolean)) }
      };
      if (w.player) {
        cfg.meta = w;
        cfg.resume = true;
        cfg.chunks = await read(w.id);
      }
      return start(cfg);
    };
    try {
      if (navigator.locks) await navigator.locks.request("sx.tv.session", { ifAvailable: true }, play);
      else await play(true);
    } catch (e) {
      working = false;
      err = "Could not read the world. Check the available storage and try again.";
      home();
    }
  }
  async function cachedGame() {
    if (!navigator.serviceWorker || !navigator.serviceWorker.controller || !("srcdoc" in HTMLIFrameElement.prototype)) return;
    const files = ["game.html", "wc-play.css", "game.css", "wc-three.js", "wc-textures.js", "game.js"];
    const parts = await Promise.all(files.map(async (file) => {
      const response = await fetch("./" + file, { credentials: "omit" });
      if (!response.ok) throw Error("Missing local game resource");
      return response.text();
    }));
    let src = parts[0];
    for (let i = 1; i < files.length; i++) {
      const css = i < 3, tag = css ? '<link rel="stylesheet" href="' + files[i] + (i === 1 ? "?v=sxwc6" : "") + '">' : '<script src="' + files[i] + '"><\/script>';
      if (src.indexOf(tag) < 0) throw Error("Game files changed");
      src = src.replace(tag, () => css ? "<style>" + parts[i] + "</style>" : "<script>" + parts[i] + "<\/script>");
    }
    return src;
  }
  function start(cfg) {
    return new Promise((resolve) => {
      const frame = document.createElement("iframe"), id = cfg.id, job = { frame };
      session = job;
      frame.setAttribute("sandbox", "allow-scripts allow-pointer-lock");
      frame.allow = "fullscreen; gamepad";
      frame.title = "WebCraft";
      $("land").textContent = cfg.name;
      $("stage").textContent = cfg.resume ? "Opening saved terrain…" : "Building your world…";
      app.hidden = true;
      wait.hidden = false;
      $("cancel").focus();
      let queue = Promise.resolve(), timer = setTimeout(() => {
        $("stage").textContent = "Still loading. If this continues, cancel and retry.";
      }, 25e3);
      function close(reason) {
        if (session !== job) return;
        clearTimeout(timer);
        removeEventListener("message", ready);
        if (job.port) job.port.close();
        frame.remove();
        session = null;
        wait.hidden = true;
        app.hidden = false;
        $("cancel").onclick = null;
        last = "play";
        queue.then(() => {
          resolve();
          refresh(reason);
        });
      }
      $("cancel").onclick = () => close();
      function ready(e) {
        if (session !== job || e.source !== frame.contentWindow || e.origin !== "null" || e.data !== "sx-wc-ready" || job.port) return;
        const ch = new MessageChannel(), port = job.port = ch.port1;
        port.onmessage = ({ data: d }) => {
          if (session !== job || !d) return;
          if (d.type === "started") {
            wait.hidden = true;
            clearTimeout(timer);
            frame.focus();
          }
          if (d.type === "error") close("WebCraft could not start. Check graphics support and free space, then try again.");
          if (d.type === "exit") close();
          if (d.type === "store" && Number.isSafeInteger(d.seq)) {
            queue = queue.then(() => write(id, d.meta, d.chunks)).then(() => port.postMessage({ seq: d.seq, ok: true }), () => port.postMessage({ seq: d.seq, ok: false }));
          }
        };
        $("stage").textContent = "Preparing terrain…";
        frame.contentWindow.postMessage({ kind: "sx-wc-init", pick: cfg }, "*", [ch.port2]);
        delete cfg.meta;
        delete cfg.chunks;
      }
      addEventListener("message", ready);
      frame.onerror = () => close("Game files could not load. Check your connection and try again.");
      (async () => {
        let local;
        try {
          local = await cachedGame();
        } catch (e) {
        }
        if (session !== job) return;
        if (local) frame.srcdoc = local;
        else frame.src = "game.html";
        document.body.appendChild(frame);
      })();
    });
  }
  hint();
  clock();
  setInterval(clock, 1e4);
  pads();
  portal();
  if (location.protocol === "https:" && "serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(() => {
  });
})();
