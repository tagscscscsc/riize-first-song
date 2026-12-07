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

  const favorite = $("favorite");
  const luckySongs = MODES.lucky.pool;
  function memberSection(lucky, member) {
    return [lucky, ...(lucky.repeats || [])].find(section =>
      section.parts?.some(part => part.split("·").includes(member))
    );
  }
  function favoritePool() {
    return favorite.value ? luckySongs.filter(song =>
      memberSection(song.lucky, favorite.value)
    ) : luckySongs;
  }
  for (const member of ["쇼타로", "은석", "성찬", "원빈", "소희", "앤톤"]) {
    favorite.add(new Option(member, member));
  }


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

  const albums = [...new Map(ALL.map(song => [song.album, song])).values()];
  const track = $("reelTrack");
  function fillReel(items) {
    track.replaceChildren(...items.map(song => {
      const img = new Image();
      img.alt = "";
      img.src = song.artwork.replace("600x600bb", "240x240bb");
      return img;
    }));
  }
  fillReel(albums);
  async function runShuffle(winner) {
    els.card.hidden = true;
    els.idle.hidden = false;
    const items = albums.filter(album => album.album !== winner.album);
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    items.push(winner);
    fillReel(items);
    const step = track.children[0].offsetWidth + parseFloat(getComputedStyle(track).gap);
    const center = -track.children[0].offsetWidth / 2;
    const animation = track.animate([
      { transform: "translateX(" + center + "px)" },
      { transform: "translateX(" + (center - step * (items.length - 1)) + "px)" }
    ], { duration: 1750, easing: "cubic-bezier(.16,.65,.22,1)", fill: "forwards" });
    await animation.finished;
    // Keep the winning cover centered while the full-resolution image loads.
    track.style.transform = animation.effect.getKeyframes()[1].transform;
    animation.cancel();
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
    favorite.disabled = on;
    els.drawLucky.disabled = on;
    els.drawAll.disabled = on;
  }

  async function draw(mode) {
    if (busy) return;
    const pool = mode === "lucky" ? favoritePool() : MODES[mode].pool;
    if (!pool.length) return toast("곡 데이터를 불러오지 못했어요");
    setBusy(true);
    const song = pick(pool);
    last = song;
    const section = mode === "lucky" && favorite.value ? memberSection(song.lucky, favorite.value) : null;
    current = section && section !== song.lucky ? { ...song, lucky: { ...song.lucky, ...section } } : song;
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
    try {
      await document.fonts.ready;
      const wrap = document.querySelector(".wrap");
      const canvas = await html2canvas(wrap, {
        backgroundColor: getComputedStyle(document.body).backgroundColor,
        scale: Math.max(2, 1080 / wrap.clientWidth),
        useCORS: true,
        logging: false,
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
          copy.querySelector(".card").style.animation = "none";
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
      if (current === song && !busy) showPoster(canvas);
    } catch {
      toast("이미지를 만들지 못했어요. 다시 시도해 주세요.");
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
