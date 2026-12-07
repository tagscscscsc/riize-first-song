(() => {
  const el = id => document.getElementById(id);
  const songs = window.SONGS;

  const canvas = el("preview");
  const selected = new Set();
  let previewUrl = "";
  let song, cover, coverVersion = 0, lyricsRequest;
  const albums = window.RELEASES;
  const albumButtons = new Map();
  function selectAlbum(album) {
    for (const [name, button] of albumButtons) button.setAttribute("aria-pressed", name === album);
    albumButtons.get(album).scrollIntoView({block:"nearest", inline:"nearest"});
    el("albumName").textContent = album.label || album.name;
    const tracks = album.tracks.map(title=>releaseSong(songs.find(s=>s.title===title),album));
    el("tracks").replaceChildren(...tracks.map((item, index) => {
      const button = document.createElement("button");
      button.textContent = (index + 1) + "　" + item.title;
      button.onclick = () => {
        for (const row of el("tracks").children) row.setAttribute("aria-pressed", row === button);
        changeSong(item);
      };
      return button;
    }));
    el("tracks").firstElementChild.click();
  }
  for (const album of albums) {

    const button = document.createElement("button");
    const image = new Image();
    image.src = album.art;
    image.alt = album.label || album.name;
    image.loading = "lazy";
    button.title = image.alt;
    button.append(image);
    button.onclick = () => selectAlbum(album);
    albumButtons.set(album, button);
    el("albums").append(button);
  }

  function draw() {
    if (!song) return;
    drawSongCard(canvas, song, cover, [...selected]);
    previewUrl = cover ? canvas.toDataURL("image/png") : "";
  }

  document.fonts.ready.then(draw);

  async function loadCover(file) {
    const version = ++coverVersion;
    const url = file ? URL.createObjectURL(file) : song.artwork;
    cover = null;
    el("exportCard").disabled = true;
    el("coverStatus").textContent = "커버를 불러오는 중…";
    el("resetCover").hidden = !file;
    draw();
    try {
      const img = new Image();
      if (!file) img.crossOrigin = "anonymous";
      img.src = url;
      await img.decode();
      if (version !== coverVersion) return;
      cover = img;
      draw();
      el("coverStatus").textContent = "";
      el("exportCard").disabled = false;
    } catch {
      if (version === coverVersion) el("coverStatus").textContent = "커버를 읽지 못했어요. 다른 이미지를 선택해 주세요.";
    } finally {
      if (file) URL.revokeObjectURL(url);
    }
  }

  const choices = new Map();
  function refresh() {
    for (const [line, box] of choices) {
      box.setAttribute("aria-pressed", selected.has(line));
      box.disabled = !selected.has(line) && selected.size >= 2;
    }
    draw();
  }
  function offer(line) {
    if (!line || choices.has(line)) return;
    const box = document.createElement("button");
    box.type = "button";
    box.textContent = line;
    choices.set(line, box);
    el("choices").append(box);
    box.onclick = () => {
      if (selected.has(line)) selected.delete(line);
      else if (selected.size < 2) selected.add(line);
      refresh();
    };
  }
  async function changeSong(item) {
    lyricsRequest?.abort();
    lyricsRequest = new AbortController();
    const signal = lyricsRequest.signal;
    song = item;
    selected.clear();
    choices.clear();
    el("choices").replaceChildren();
    el("photo").value = "";
    loadCover();
    for (const verse of song.luckyVerses || []) verse.lyric.split("\n").forEach(offer);
    refresh();
    el("lyricsStatus").textContent = "곡 가사를 불러오는 중…";
    try {
      const query = new URLSearchParams({artist_name:"RIIZE",track_name:song.title.replace(/^.*?\((.+)\)$/, "$1")});
      const response = await fetch("https://lrclib.net/api/search?" + query, {signal});
      if (!response.ok) throw Error();
      const tracks = await response.json();
      if (signal.aborted) return;
      const names = [song.title, query.get("track_name"), song.title.split(" (")[0]].map(x => x.toLowerCase());
      const track = tracks.find(t => t.artistName.toLowerCase() === "riize" && names.includes(t.trackName.toLowerCase()) && t.plainLyrics);
      if (!track) throw Error();
      track.plainLyrics.split("\n").map(line => line.trim()).forEach(offer);
      el("lyricsStatus").textContent = "";
      refresh();
    } catch {
      if (!signal.aborted) el("lyricsStatus").textContent = "전체 가사를 불러오지 못했어요. 가사 없이도 카드를 만들 수 있어요.";
    }
  }
  el("maker").ontoggle = () => { if (el("maker").open && !song) selectAlbum(albums[0]); };

  el("nickname").addEventListener("input", draw);
  el("changeMakerCover").onclick = () => el("photo").click();
  el("photo").onchange = () => loadCover(el("photo").files[0]);
  el("resetCover").onclick = () => { el("photo").value = ""; loadCover(); };

  el("exportCard").onclick = () => { if (previewUrl) showPoster(previewUrl); };
})();
