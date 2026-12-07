(() => {
  "use strict";

  const ALL = window.SONGS || [];
  const MODES = {
    lucky: { pool: ALL.filter((s) => s.lucky), button: "drawLucky" },
    all: { pool: ALL, button: "drawAll" },
  };

  const $ = (id) => document.getElementById(id);
  const els = {
    year: $("year"), idle: $("idle"),
    card: $("card"), cover: $("cover"), coverFallback: $("coverFallback"), heading: $("pageHeading"),
    title: $("title"), meta: $("meta"), lyricBox: $("lyricBox"),
    lyric: $("lyric"),
    drawLucky: $("drawLucky"), drawAll: $("drawAll"), toast: $("toast"),
  };

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // 12월이면 다가오는 새해를, 1~11월이면 올해를 표시
  const now = new Date();
  const newYear = now.getMonth() === 11 ? now.getFullYear() + 1 : now.getFullYear();
  els.year.textContent = newYear;

  let current = null;
  let currentMode = null;
  let last = null;
  let busy = false;

  function pick(pool) {
    const buf = new Uint32Array(1);
    let s;
    do {
      crypto.getRandomValues(buf);
      s = pool[buf[0] % pool.length];
    } while (pool.length > 1 && s === last);
    return s;
  }

  function preload(url) {
    return new Promise((resolve) => {
      if (!url) return resolve(false);
      const img = new Image();
      img.onload = () => resolve(true);
      img.onerror = () => resolve(false);
      img.src = url;
    });
  }

  const thumbnails = new Map();
  const thumbnail = song => song.artwork.replace("600x600bb", "240x240bb");
  if (!reduceMotion) {
    for (const song of ALL) {
      if (thumbnails.has(song.artwork)) continue;
      const img = new Image();
      img.src = thumbnail(song);
      thumbnails.set(song.artwork, img);
    }
  }
  async function runShuffle(winner) {
    els.card.hidden = true;
    els.idle.hidden = false;
    $("clover").hidden = true;
    $("shufflePreview").hidden = false;
    let previous = null;
    function display(item) {
      $("shuffleCover").src = thumbnail(item);
      $("shuffleSong").textContent = item.title;
      previous = item;
    }
    for (let i = 0; i < 14; i++) {
      const loaded = ALL.filter(s => s.album !== previous?.album && thumbnails.get(s.artwork)?.naturalWidth);
      const candidates = loaded.length ? loaded : ALL.filter(s => s !== previous);
      display(candidates[Math.floor(Math.random() * candidates.length)]);
      await new Promise(resolve => setTimeout(resolve, 75 + i * 7));
    }
    display(winner);
    await new Promise(resolve => setTimeout(resolve, 180));
  }

  function listenLinks(song) {
    const q = encodeURIComponent(`RIIZE ${song.title}`);
    return [
      ["멜론", `https://www.melon.com/song/detail.htm?songId=${song.melonId}`],
      ["Spotify", `https://open.spotify.com/track/${song.spotifyId}`],
      ["YouTube", `https://www.youtube.com/results?search_query=${q}`],
    ];
  }

  function render(song, mode, coverOk) {
    const [, paper, ink, accent] = posterEditions[song.album] || posterEditions.Memories;
    const body = document.body;
    body.style.setProperty("--album-paper", paper);
    body.style.setProperty("--album-ink", ink);
    body.style.setProperty("--album-accent", accent);
    body.classList.add("has-result");
    document.querySelector('meta[name="theme-color"]').content = paper;
    $("drawControls").hidden = true;
    $("maker").open = false;
    if (coverOk) {
      els.cover.src = song.artwork;
      els.cover.alt = `${song.album} 앨범 표지`;
      els.cover.hidden = false;
      els.coverFallback.hidden = true;
    } else {
      els.cover.hidden = true;
      els.coverFallback.textContent = song.album;
      els.coverFallback.hidden = false;
    }
    els.heading.textContent = cardHeading();
    els.title.textContent = song.title;
    els.meta.textContent = [song.album, song.albumType, song.year].filter(Boolean).join(" · ");

    // 행운의 가사는 행운곡 뽑기에서만 보여 줌
    const lucky = mode === "lucky" ? song.lucky : null;
    els.lyricBox.hidden = !lucky;
    if (lucky) {
      els.lyric.textContent = lucky.lyric;
    }



    $("listen").replaceChildren(
      ...listenLinks(song).map(([label, href]) => {
        const a = document.createElement("a");
        a.href = href;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.textContent = `${label}에서 듣기`;
        return a;
      })
    );

    els.idle.hidden = true;

    els.card.hidden = false;
    // 애니메이션 재시작
    els.card.style.animation = "none";
    void els.card.offsetWidth;
    els.card.style.animation = "";
  }

  function confetti() {
    if (reduceMotion) return;
    const colors = ["#ffb35c", "#ff8a3d", "#ff6b8b", "#7fd1ae", "#8fb8ff", "#ffd23f"];
    for (let i = 0; i < 60; i++) {
      const c = document.createElement("i");
      c.className = "confetti";
      c.style.left = `${Math.random() * 100}vw`;
      c.style.background = colors[i % colors.length];
      c.style.setProperty("--dx", `${(Math.random() - 0.5) * 160}px`);
      c.style.setProperty("--rot", `${Math.random() * 720}deg`);
      c.style.animationDuration = `${1.6 + Math.random() * 1.4}s`;
      c.style.animationDelay = `${Math.random() * 0.25}s`;
      document.body.appendChild(c);
      c.addEventListener("animationend", () => c.remove());
    }
  }

  function toast(text) {
    els.toast.textContent = text;
    els.toast.hidden = false;
    clearTimeout(toast.t);
    toast.t = setTimeout(() => (els.toast.hidden = true), 2200);
  }

  function setBusy(on) {
    busy = on;
    $("resultActions").hidden = on;
    els.drawLucky.disabled = on;
    els.drawAll.disabled = on;
  }

  async function draw(mode) {
    if (busy) return;
    const pool = MODES[mode].pool;
    if (!pool.length) return toast("곡 데이터를 불러오지 못했어요");
    setBusy(true);
    const song = pick(pool);
    last = song;
    current = song;
    currentMode = mode;
    const [, coverOk] = await Promise.all([
      reduceMotion ? Promise.resolve() : runShuffle(song),
      preload(song.artwork),
    ]);
    render(current, mode, coverOk);
    confetti();
    for (const m of Object.keys(MODES)) els[MODES[m].button].classList.toggle("is-active", m === mode);
    setBusy(false);
    updateXLink();
    $("resultActions").hidden = false;
  }

  function cardHeading() {
    const nickname = $("nickname").value.trim();
    return (nickname ? nickname + "의" : "나의") + " 새해 첫 곡";
  }

  async function saveCard() {
    if (!current || busy) return;
    const song = current;
    const button = $("save");
    button.disabled = true;
    const dialog = $("posterDialog");
    $("posterImage").hidden = true;
    $("posterStatus").textContent = "포스터 이미지를 만드는 중이에요…";
    dialog.showModal();
    try {
      await document.fonts.ready;
      const wrap = document.querySelector(".wrap");
      const canvas = await html2canvas(wrap, {
        backgroundColor: getComputedStyle(document.body).backgroundColor,
        scale: Math.max(2, 1080 / wrap.clientWidth),
        useCORS: true,
        logging: false,
        imageTimeout: 7000,
        ignoreElements: element => element.id === "posterDialog",
        onclone(doc, copy) {
          // Resolve modern color-mix tokens to the poster inks supported by the PNG renderer.
          copy.style.setProperty("--card-line", "var(--album-ink)");
          copy.style.setProperty("--panel", "var(--album-paper)");
          for (const child of [...copy.children]) {
            if (!child.matches(".hero, .stage")) child.remove();
          }
          copy.querySelector(".listen").remove();
          for (const panel of copy.querySelectorAll(".stage, .card")) {
            Object.assign(panel.style, { border: "none", boxShadow: "none", background: "transparent", borderRadius: "0" });
          }
          const card = copy.querySelector(".card");
          card.style.animation = "none";
          // Bake the shadow into a transparent underlay for renderers that omit CSS box-shadow.
          const art = card.querySelector(".cover-wrap");
          const shadow = doc.createElement("canvas");
          const pad = 30;
          shadow.width = art.offsetWidth + pad * 2;
          shadow.height = art.offsetHeight + pad * 2;
          const brush = shadow.getContext("2d");
          brush.shadowColor = "rgba(20,25,24,.42)";
          brush.shadowBlur = 18;
          brush.shadowOffsetY = 9;
          brush.fillStyle = getComputedStyle(document.body).backgroundColor;
          brush.beginPath();
          brush.roundRect(pad, pad, art.offsetWidth, art.offsetHeight, parseFloat(doc.defaultView.getComputedStyle(art).borderRadius));
          brush.fill();
          card.style.position = "relative";
          Object.assign(shadow.style, {position:"absolute", left:(art.offsetLeft-pad)+"px", top:(art.offsetTop-pad)+"px"});
          card.insertBefore(shadow, art);
          copy.style.paddingTop = "20px";
          copy.style.paddingBottom = "24px";
          copy.style.minHeight = "0";
          copy.style.height = "auto";
          if (doc.defaultView.innerWidth >= 800) {
            copy.style.gridTemplateRows = "auto";
            copy.querySelector(".stage").style.gridArea = "1 / 2";
          }
        }
      });
      if (current === song && !busy && dialog.open) showPoster(canvas);
    } catch {
      if (dialog.open) $("posterStatus").textContent = "이미지를 만들지 못했어요. 창을 닫고 다시 시도해 주세요.";
    } finally {
      button.disabled = false;
    }
  }
  $("redraw").onclick = () => { if (currentMode) draw(currentMode); };
  $("save").addEventListener("click", saveCard);

  function shareContent() {
    let text = `🌅 ${newYear} ${cardHeading()}은 RIIZE '${current.title}'`;
    if (currentMode === "lucky" && current.lucky) {
      text += `\n🍀 "${current.lucky.lyric.replace(/\n/g, " ")}"`;
    }
    const url = location.protocol.startsWith("http") ? location.origin + location.pathname : undefined;
    return { text, url };
  }

  function updateXLink() {
    const { text, url } = shareContent();
    const params = new URLSearchParams({ text });
    if (url) params.set("url", url);
    $("shareX").href = "https://twitter.com/intent/tweet?" + params;
  }

  els.drawLucky.addEventListener("click", () => draw("lucky"));
  els.drawAll.addEventListener("click", () => draw("all"));
})();
