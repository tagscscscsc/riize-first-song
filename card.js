// Each release has its own print palette and composition.
const posterEditions = {
  "Memories": ["#71b0f6", "#041e3d", "#d3eefe"],
  "Get A Guitar": ["#e2e0e0", "#10556e", "#10556e"],
  "Talk Saxy": ["#eeeeec", "#333538", "#85898c"],
  "씰룩 (SEALOOK) OST": ["#58bdf2", "#082c41", "#d1c8b5"],
  "Love 119": ["#e2dde0", "#693753", "#b1b2c6"],
  "Siren": ["#ff6863", "#43121b", "#932836"],
  "Impossible": ["#5ee5fe", "#3a295c", "#fbb28b"],
  "RIIZING": ["#e0cedf", "#342e66", "#5393e8"],
  "Same Key": ["#f9f8f8", "#604262", "#312f2f"],
  "Lucky": ["#f963b2", "#2a0929", "#8de9ba"],
  "RIIZING : Epilogue": ["#f8f3d4", "#51472b", "#bdab70"],
  "Hug": ["#71b0f6", "#041e3d", "#d3eefe"],
  "ODYSSEY": ["#e5f3ff", "#173e61", "#659fce"],
  "Fame": ["#e4e7eb", "#292e37", "#737e8d"],
  "All of You": ["#e8ede4", "#26332a", "#8da189"],
  "Perfect Crown OST Part 4": ["#f2edfc", "#49325f", "#ab96b8"],
  "KILL SHOT": ["#fbeedf", "#7f3130", "#191412"],
  "Ⅱ": ["#dff4ff", "#214e77", "#7ab6dc"],
  "Sunburst": ["#fdf6b4", "#782851", "#ac3168"],
  "Insomnia": ["#e8f0fa", "#283d61", "#88a5c7"]
};

function showPoster(url) {
  const image = document.getElementById("posterImage");
  image.src = url;
  image.hidden = false;
  const dialog = document.getElementById("posterDialog");
  if (!dialog.open) dialog.showModal();
}
document.getElementById("closePoster").onclick = () => document.getElementById("posterDialog").close();

function drawSongCard(canvas, song, cover, lyrics) {
  const [paper, ink, accent] = posterEditions[song.palette || song.album] || posterEditions.Memories;
  const ctx = canvas.getContext("2d");
  const heading = (document.getElementById("nickname").value.trim() || "나") + "의 새해 첫 곡";
  const year = document.getElementById("year").textContent;
  const meta = [song.album, song.albumType, song.year].filter(Boolean).join(" · ");
  const display = 'italic 700 46px "RIIZE Display", system-ui';
  const titleFont = 'italic 700 78px "RIIZE Display", system-ui';
  function wrap(value, font, width) {
    ctx.font = font;
    const rows = [];
    let line = "";
    for (const ch of value) {
      if (line && ctx.measureText(line + ch).width > width) { rows.push(line); line = ""; }
      line += ch;
    }
    if (line) rows.push(line);
    return rows;
  }
  const titles = wrap(song.title, titleFont, 870);
  const headings = wrap(heading, "750 76px system-ui", 960);
  const metadata = wrap(meta, "500 36px system-ui", 870);
  const verse = lyrics.flatMap(line => wrap(line, "650 46px system-ui", 800));
  const artTop = 215 + headings.length * 92;
  const titleTop = artTop + 882 + 110;
  const metaTop = titleTop + (titles.length-1)*88 + 66;
  const lyricTop = metaTop + (metadata.length-1)*48 + 115;
  canvas.width = 1080;
  canvas.height = verse.length ? lyricTop + (verse.length-1)*68 + 106 : lyricTop - 35;
  function text(value,x,y,font) {
    ctx.font = font;
    ctx.fillStyle = ink;
    ctx.fillText(value,x,y);
  }
  ctx.fillStyle=paper;
  ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle=ink;
  ctx.fillRect(54,48,972,6);
  text("RIIZE · NEW YEAR",54,126,display);
  ctx.textAlign="right";
  text(year,1026,126,display);
  ctx.textAlign="left";
  headings.forEach((line,i)=>text(line,54,229+i*92,"750 76px system-ui"));
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(99,artTop,882,882,52);
  ctx.shadowColor=ink+"65";
  ctx.shadowBlur=40;
  ctx.shadowOffsetY=22;
  ctx.fillStyle=paper;
  ctx.fill();
  ctx.shadowColor="transparent";
  ctx.clip();
  if (cover) {
    const side=Math.min(cover.naturalWidth,cover.naturalHeight);
    ctx.drawImage(cover,(cover.naturalWidth-side)/2,(cover.naturalHeight-side)/2,side,side,99,artTop,882,882);
  } else {
    ctx.fillStyle=accent; ctx.fillRect(99,artTop,882,882);
    ctx.textAlign="center";ctx.font=display;ctx.fillStyle=ink;ctx.fillText(song.album,540,artTop+460,800);
  }
  ctx.restore();
  titles.forEach((line,i)=>text(line,99,titleTop+i*88,titleFont));
  metadata.forEach((line,i)=>text(line,99,metaTop+i*48,"500 36px system-ui"));
  if (verse.length) {
    ctx.fillStyle=accent;
    ctx.fillRect(99,lyricTop-54,8,verse.length*68+12);
    verse.forEach((line,i)=>text(line,145,lyricTop+i*68,"650 46px system-ui"));
  }
}