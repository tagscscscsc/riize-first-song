(() => {
  "use strict";

  const ALL = window.SONGS || [];
  const MODES = {
    lucky: { pool: ALL.filter((s) => s.luckyVerses?.length), button: "drawLucky" },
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
      img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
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
    const [paper, ink, accent] = posterEditions[song.palette || song.album] || posterEditions.Memories;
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
    els.meta.textContent = [song.album, song.year].filter(Boolean).join(" · ");

    // 행운의 가사는 행운곡 뽑기에서만 보여 줌
    const lucky = mode === "lucky" ? song.selectedVerse : null;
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
    $("homeButton").disabled = on;
    $("resultActions").hidden = on;
    els.drawLucky.disabled = on;
    els.drawAll.disabled = on;
  }

  async function draw(mode) {
    if (busy) return;
    const pool = MODES[mode].pool;
    if (!pool.length) return toast("곡 데이터를 불러오지 못했어요");
    if (document.body.classList.contains("has-result")) {
      document.body.style.setProperty("--album-paper", "#fff2e6");
      document.body.style.setProperty("--album-ink", "var(--draw-ink)");
      document.querySelector('meta[name="theme-color"]').content = "#fff2e6";
    }
    resetPhoto();
    setBusy(true);
    const track = pick(pool);
    last = track;
    const editions = window.RELEASES.filter(release => release.tracks.includes(track.title));
    const edition = mode === "all" ? pick(editions) : editions.find(item => item.art === track.artwork) || editions[0];
    const song = releaseSong(track, edition);
    if (mode === "lucky") song.selectedVerse = pick(track.luckyVerses);
    current = song;
    currentMode = mode;
    const [, coverOk] = await Promise.all([
      reduceMotion ? Promise.resolve() : runShuffle(song),
      preload(song.artwork),
    ]);
    await document.fonts.ready;
    preparePoster(song,coverOk,mode);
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

  function preparePoster(song, image, mode) {
    const poster = document.createElement("canvas");
    drawSongCard(poster, song, image, mode === "lucky" ? song.selectedVerse.lyric.split("\n").slice(0,2) : []);
    resultImage = poster.toDataURL("image/png");
  }
  let resultImage = "";
  let photoUrl = "";
  let photoVersion = 0;
  function resetPhoto() {
    photoVersion++;
    if (photoUrl) URL.revokeObjectURL(photoUrl);
    photoUrl = "";
    $("resultPhoto").value = "";
    $("save").disabled = false;
  }
  $("changeCover").onclick = () => $("resultPhoto").click();
  $("resultPhoto").onchange = async event => {
    const file = event.target.files[0];
    if (!file || !current || busy) return;
    const version = ++photoVersion;
    const url = URL.createObjectURL(file);
    $("save").disabled = true;
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      if (version !== photoVersion) return;
      preparePoster(current, image, currentMode);
      els.cover.src = url;
      els.cover.alt = "직접 선택한 앨범 표지";
      els.cover.hidden = false;
      els.coverFallback.hidden = true;
      if (photoUrl) URL.revokeObjectURL(photoUrl);
      photoUrl = url;
    } catch {
      if (version === photoVersion) toast("이 사진을 열 수 없어요. 다른 이미지를 선택해 주세요.");
    } finally {
      if (photoUrl !== url) URL.revokeObjectURL(url);
      if (version === photoVersion) {
        event.target.value = "";
        $("save").disabled = false;
      }
    }
  };
  function saveCard() {
    if (!busy && resultImage) showPoster(resultImage);
  }
  $("redraw").onclick = () => { if (currentMode) draw(currentMode); };
  const landingTitle = els.heading.textContent;
  $("homeButton").onclick = () => {
    resetPhoto();
    current = currentMode = null;
    resultImage = "";
    document.body.classList.remove("has-result");
    for (const key of ["paper", "ink", "accent"]) document.body.style.removeProperty("--album-" + key);
    document.querySelector('meta[name="theme-color"]').content = "#fff2e6";
    els.heading.textContent = landingTitle;
    els.card.hidden = true;
    els.idle.hidden = false;
    $("clover").hidden = false;
    $("shufflePreview").hidden = true;
    $("resultActions").hidden = true;
    $("drawControls").hidden = false;
    $("maker").open = false;
    els.toast.hidden = true;
    els.drawLucky.classList.remove("is-active");
    els.drawAll.classList.remove("is-active");
    els.drawLucky.focus({preventScroll:true});
    window.scrollTo(0,0);
  };
  $("save").addEventListener("click", saveCard);

  function shareContent() {
    let text = `🌅 ${newYear} ${cardHeading()}은 RIIZE '${current.title}'`;
    if (currentMode === "lucky" && current.selectedVerse) {
      text += `\n🍀 "${current.selectedVerse.lyric.replace(/\n/g, " ")}"`;
    }
    const url = location.protocol.startsWith("http") ? "https://riize-first-song.pages.dev/?card=track-team" : undefined;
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
