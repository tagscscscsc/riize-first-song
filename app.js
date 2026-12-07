(() => {
  "use strict";

  const ALL = window.SONGS || [];
  const MODES = {
    lucky: { pool: ALL.filter((s) => s.lucky), button: "drawLucky" },
    all: { pool: ALL, button: "drawAll" },
  };

  const $ = (id) => document.getElementById(id);
  const els = {
    year: $("year"), idle: $("idle"), shuffle: $("shuffle"), shuffleTitle: $("shuffleTitle"),
    card: $("card"), cover: $("cover"), coverFallback: $("coverFallback"), badge: $("badge"),
    title: $("title"), meta: $("meta"), lyricBox: $("lyricBox"), lyricTime: $("lyricTime"),
    lyric: $("lyric"), lyricKo: $("lyricKo"), listen: $("listen"),
    drawLucky: $("drawLucky"), drawAll: $("drawAll"), share: $("share"), toast: $("toast"),
  };
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // 12월이면 다가오는 새해를, 1~11월이면 올해를 표시
  const now = new Date();
  const newYear = now.getMonth() === 11 ? now.getFullYear() + 1 : now.getFullYear();
  els.year.textContent = newYear;
  $("luckyCount").textContent = `${MODES.lucky.pool.length}곡 · 행운의 가사`;
  $("allCount").textContent = `${MODES.all.pool.length}곡 전체`;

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
  favorite.addEventListener("change", () => {
    $("luckyCount").textContent = favoritePool().length + "곡 · 행운의 가사";
  });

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

  // 초 → "1분 34초" / "38초"
  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return m ? `${m}분 ${s}초` : `${s}초`;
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

  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  async function runShuffle(pool, durationMs) {
    els.idle.hidden = true;
    els.card.hidden = true;
    els.shuffle.hidden = false;
    const end = performance.now() + durationMs;
    let delay = 60;
    while (performance.now() < end) {
      els.shuffleTitle.textContent = pool[Math.floor(Math.random() * pool.length)].title;
      await wait(delay);
      delay = Math.min(delay * 1.12, 220);
    }
  }

  function listenLinks(song) {
    const q = encodeURIComponent(`RIIZE ${song.title}`);
    return [
      ["멜론", `https://www.melon.com/search/total/index.htm?q=${q}`],
      ["Spotify", `https://open.spotify.com/search/${q}`],
      ["YouTube", `https://www.youtube.com/results?search_query=${q}`],
    ];
  }

  function render(song, mode, coverOk) {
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
    els.badge.textContent = cardHeading();
    els.title.textContent = song.title;
    els.meta.textContent = [song.album, song.albumType, song.year].filter(Boolean).join(" · ");

    // 행운의 가사는 행운곡 뽑기에서만 보여 줌
    const lucky = mode === "lucky" ? song.lucky : null;
    els.lyricBox.hidden = !lucky;
    if (lucky) {
      els.lyricTime.textContent = `⏱ ${formatTime(lucky.time)}부터`;
      els.lyricTime.setAttribute("aria-label", `이 가사는 ${formatTime(lucky.time)}부터 나와요`);
      const info = $("partInfo");
      info.hidden = !lucky.parts?.length;
      if (!info.hidden) {
        const source = document.createElement("a");
        source.href = lucky.partSource;
        source.textContent = "팬 파트표";
        source.target = "_blank";
        source.rel = "noopener noreferrer";
        info.replaceChildren(lucky.parts.join(" → ") + " 파트 · ", source);
      }
      els.lyric.textContent = lucky.lyric;
      els.lyricKo.textContent = lucky.lyricKo || "";
    }

    els.listen.replaceChildren(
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
    els.shuffle.hidden = true;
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
      reduceMotion ? Promise.resolve() : runShuffle(pool, 1500),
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
    return (nickname ? nickname + "님의" : "나의") + " 새해 첫 곡";
  }

  async function saveCard() {
    await document.fonts.ready;
    if (!current || busy) return;
    const canvas = document.createElement("canvas");
    canvas.width = 1000;
    const song = current;
    const cover = new Image();
    cover.crossOrigin = "anonymous";
    cover.src = song.artwork;
    try {
      await cover.decode();
    } catch {
      toast("앨범 표지를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.");
      return;
    }
    if (song !== current || busy) return;
    const lucky = currentMode === "lucky" ? song.lucky : null;
    const lyrics = lucky ? posterLines(song, lucky.lyric.split("\n")).slice(0, 2) : [];
    drawSongCard(canvas, song, cover, lyrics);
    const link = document.createElement("a");
    link.href = canvas.toDataURL("image/png");
    link.download = "RIIZE-" + current.title + ".png";
    link.click();
  }

  $("nickname").addEventListener("input", () => { els.badge.textContent = cardHeading(); if (current) updateXLink(); });
  $("save").addEventListener("click", saveCard);

  function shareContent() {
    let text = `🌅 ${newYear} ${cardHeading()}은 RIIZE '${current.title}'`;
    if (currentMode === "lucky" && current.lucky) {
      text += `\n🍀 "${current.lucky.lyric.replace(/\n/g, " ")}" (${formatTime(current.lucky.time)})`;
    }
    if (currentMode === "lucky" && current.lucky.lyricKo) text += "\n" + current.lucky.lyricKo;
    const url = location.protocol.startsWith("http") ? location.origin + location.pathname : undefined;
    return { text, url };
  }

  function updateXLink() {
    const { text, url } = shareContent();
    const params = new URLSearchParams({ text });
    if (url) params.set("url", url);
    $("shareX").href = "https://twitter.com/intent/tweet?" + params;
  }

  async function share() {
    if (!current) return;
    const { text, url } = shareContent();
    try {
      if (navigator.share) {
        await navigator.share({ title: "라이즈 새해 첫 곡 뽑기", text, url });
        return;
      }
      await navigator.clipboard.writeText(url ? `${text}\n${url}` : text);
      toast("복사했어요! 친구에게 붙여넣어 보세요");
    } catch (e) {
      if (e && e.name === "AbortError") return;
      toast("공유하지 못했어요");
    }
  }

  els.drawLucky.addEventListener("click", () => draw("lucky"));
  els.drawAll.addEventListener("click", () => draw("all"));
  els.share.addEventListener("click", share);
})();
