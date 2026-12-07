(() => {
  const el = id => document.getElementById(id);
  const songs = window.SONGS;
  const picker = el("makerSong");
  const canvas = el("preview");
  const selected = new Set();
  let song, cover, coverVersion = 0, lyricsRequest;
  songs.forEach((item, index) => picker.add(new Option(item.title, index)));

  function draw() {
    if (!song) return;
    drawSongCard(canvas, song, cover, posterLines(song, selected));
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
      box.checked = selected.has(line);
      box.disabled = !box.checked && posterLines(song, [...selected, line]).length > 2;
    }
    el("addLine").disabled = posterLines(song, selected).length >= 2;
    draw();
  }
  function offer(line) {
    if (!line || choices.has(line)) return;
    const box = document.createElement("input");
    box.type = "checkbox";
    choices.set(line, box);
    const label = document.createElement("label");
    label.append(box, " " + line);
    el("choices").append(label);
    box.onchange = () => {
      if (box.checked && posterLines(song, [...selected, line]).length <= 2) selected.add(line);
      else selected.delete(line);
      refresh();
    };
  }
  async function changeSong() {
    lyricsRequest?.abort();
    lyricsRequest = new AbortController();
    const signal = lyricsRequest.signal;
    song = songs[picker.value];
    selected.clear();
    choices.clear();
    el("choices").replaceChildren();
    el("photo").value = el("extraLine").value = "";
    loadCover();
    song.lucky?.lyric.split("\n").forEach(offer);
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
      el("lyricsStatus").textContent = "원하는 줄을 순서대로 선택하세요. 가사 제공 LRCLIB";
      refresh();
    } catch {
      if (!signal.aborted) el("lyricsStatus").textContent = "전체 가사를 불러오지 못했어요. 원하는 구절을 직접 추가할 수 있어요.";
    }
  }
  el("maker").ontoggle = () => { if (el("maker").open && !song) changeSong(); };
  picker.onchange = changeSong;
  el("nickname").addEventListener("input", draw);
  el("photo").onchange = () => loadCover(el("photo").files[0]);
  el("resetCover").onclick = () => { el("photo").value = ""; loadCover(); };
  el("addLine").onclick = () => {
    const line = el("extraLine").value.trim();
    if (!line || posterLines(song, [...selected, line]).length > 2) return;
    offer(line);
    selected.add(line);
    el("extraLine").value = "";
    refresh();
  };
  el("exportCard").onclick = async () => {
    await document.fonts.ready;
    if (!cover) return;
    draw();
    const link = document.createElement("a");
    link.download = "RIIZE-" + song.title + ".png";
    link.href = canvas.toDataURL("image/png");
    link.click();
  };
})();
