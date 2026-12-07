// Each release has its own print palette and composition.
const posterEditions = {
  "Memories": ["sleeve", "#2887f2", "#041e3d", "#d3eefe"],
  "Get A Guitar": ["burst", "#d3d0d0", "#10556e", "#10556e"],
  "Talk Saxy": ["ribbon", "#ffddd1", "#582e36", "#bc878d"],
  "씰룩 (SEALOOK) OST": ["fade", "#029beb", "#082c41", "#d1c8b5"],
  "Love 119": ["sleeve", "#d3cbd0", "#693753", "#b1b2c6"],
  "Impossible": ["ribbon", "#0bd7fd", "#3a295c", "#fbb28b"],
  "RIIZING": ["fade", "#d0b4cf", "#342e66", "#5393e8"],
  "Same Key": ["orbit", "#f6f5f5", "#604262", "#312f2f"],
  "Lucky": ["burst", "#f6138a", "#2a0929", "#8de9ba"],
  "RIIZING : Epilogue": ["sleeve", "#f5edbe", "#51472b", "#bdab70"],
  "Hug": ["orbit", "#fd88ab", "#672343", "#fffefe"],
  "ODYSSEY": ["orbit", "#d8edff", "#173e61", "#659fce"],
  "Fame": ["fade", "#fff1c4", "#55411c", "#ac895a"],
  "All of You": ["sleeve", "#dce3d6", "#26332a", "#8da189"],
  "Perfect Crown OST Part 4": ["orbit", "#ece3fb", "#49325f", "#ab96b8"],
  "KILL SHOT": ["burst", "#f9e6cf", "#7f3130", "#191412"],
  "Ⅱ": ["fade", "#cfeeff", "#214e77", "#7ab6dc"],
  "Sunburst": ["ribbon", "#fcf28d", "#782851", "#ac3168"],
  "Insomnia": ["ribbon", "#dce8f7", "#283d61", "#88a5c7"]
};

function showPoster(canvas) {
  const dialog = document.getElementById("posterDialog");
  document.getElementById("posterImage").src = canvas.toDataURL("image/png");
  document.getElementById("posterImage").hidden = false;
  document.getElementById("posterStatus").textContent = "이미지를 길게 눌러 사진에 저장하세요.";
  if (!dialog.open) dialog.showModal();
}
document.getElementById("closePoster").onclick = () => document.getElementById("posterDialog").close();

function drawSongCard(canvas, song, cover, lyrics) {
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext("2d");
  const [layout, paper, ink, accent] = posterEditions[song.album] || posterEditions.Memories;
  function rect(x,y,w,h,color) {
    ctx.fillStyle = color;
    ctx.fillRect(x,y,w,h);
  }
  function label(value,x,y,font,color=ink,width=932) {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.fillText(value,x,y,width);
  }
  function art(x,y,size,angle=0) {
    if (!cover) return;
    ctx.save();
    ctx.translate(x+size/2,y+size/2);
    ctx.rotate(angle);
    ctx.shadowColor="#0005";
    ctx.shadowBlur=18;
    ctx.shadowOffsetY=10;
    rect(-size/2-5,-size/2-5,size+10,size+10,ink);
    ctx.shadowColor="transparent";
    const side=Math.min(cover.width,cover.height);
    ctx.drawImage(cover,(cover.width-side)/2,(cover.height-side)/2,side,side,-size/2,-size/2,size,size);
    ctx.restore();
  }
  rect(0,0,1080,1920,paper);
  if (layout==="fade" && cover) {
    ctx.save();
    const side=Math.min(cover.width,cover.height);
    ctx.globalAlpha=.32;
    ctx.drawImage(cover,(cover.width-side)/2,(cover.height-side)/2,side,side,0,0,1080,1080);
    ctx.restore();
    const fade=ctx.createLinearGradient(0,300,0,1080);
    fade.addColorStop(0,paper+"00");
    fade.addColorStop(1,paper);
    rect(0,300,1080,780,fade);
  }
  ctx.save();
  ctx.translate(0,lyrics.length ? -64 : 145);
  let titleY=375;
  if (layout==="burst") {
    ctx.beginPath();
    for (let i = 0; i < 32; i++) {
      const angle = i * Math.PI / 16;
      const radius = i % 2 ? 340 : 665;
      ctx.lineTo(570 + radius * Math.cos(angle), 930 + radius * Math.sin(angle));
    }
    ctx.closePath();
    ctx.fillStyle = accent;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = paper;
    for (let y = 320; y < 1510; y += 26) {
      for (let x = 0; x < 1080; x += 26) {
        ctx.beginPath();
        ctx.arc(x, y, Math.max(1, 6-y/400), 0, 2*Math.PI);
        ctx.fill();
      }
    }
    ctx.restore();
    art(185,582,715,-.095);
  } else if(layout==="fade") {
    art(174,458,732);
    titleY=1340;
  } else if(layout==="orbit") {
    ctx.strokeStyle=accent;
    for(let i=0;i<9;i++){
      ctx.beginPath();ctx.ellipse(510,910,575+i*16,310+i*15,-.68,0,2*Math.PI);ctx.lineWidth=i===0?6:2;ctx.stroke();
    }
    art(206,555,670);
  } else if(layout==="ribbon") {
    for(let i=0;i<135;i++){
      const a=i/134;
      ctx.strokeStyle=i%7===0?ink:accent;
      ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(-160,410+i*3);
      ctx.bezierCurveTo(400+a*180,1560,580-a*180,370,1240,1060+i*3);ctx.stroke();
    }
    art(226,570,650,.065);
  } else {
    rect(148,495,815,820,accent);
    art(104,447,806,-.028);
    titleY=1410;
  }

  const title=song.title.split(" (")[0];
  const display='italic 700 164px "RIIZE Display", system-ui';
  label(title,62,titleY,display);
  const subtitle=song.title.slice(title.length).replace(/^ \(|\)$/g,"");
  const metadata=[subtitle,song.album,song.albumType,song.year].filter(Boolean).join("  /  ");
  label(metadata,72,titleY+61,"600 34px system-ui");
  ctx.restore();
  const nickname=document.getElementById("nickname").value.trim();
  const year=document.getElementById("year").textContent;
  label((nickname?nickname+"의":"나의")+" "+year+" 새해 첫 곡 🍀",70,110,"650 42px system-ui");
  rect(70,155,940,3,ink);
  ctx.save();
  ctx.textAlign="center";
  const lines=lyrics.slice(0,2);
  lines.forEach((line,i)=>label(line,540,1610+(i-(lines.length-1)/2)*76,"650 52px system-ui"));
  ctx.restore();
  rect(70,1830,940,3,ink);
  label("RIIZE",68,1891,'italic 700 58px "RIIZE Display", system-ui');
  ctx.textAlign="right";
  label(year,1010,1890,"650 42px system-ui");
}
