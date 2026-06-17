/* CURSUS 2D — Moteur : canvas, rendu du monde, personnages, caméra, déplacement
   Scripts classiques chargés dans l'ordre : data.js → engine.js → game.js.
   Ils partagent la portée globale (ne pas réordonner). */

/* ---------- portrait (head & shoulders) on small canvas ---------- */
function drawPortrait(canvas,col,expr){
  const g=canvas.getContext("2d");const W=canvas.width,H=canvas.height;g.clearRect(0,0,W,H);
  g.save();g.translate(W/2,H*0.92);const s=W/100;g.scale(s,s);
  g.fillStyle=col.shirt;g.beginPath();g.moveTo(-36,0);g.quadraticCurveTo(-36,-30,0,-32);g.quadraticCurveTo(36,-30,36,0);g.closePath();g.fill();
  g.fillStyle=col.skin;g.beginPath();g.ellipse(0,-50,26,28,0,0,7);g.fill();
  // hair
  g.fillStyle=col.hair;
  if(col.hairStyle==="afro"){g.beginPath();g.arc(0,-58,30,0,7);g.fill();g.fillStyle=col.skin;g.beginPath();g.ellipse(0,-46,26,27,0,0,7);g.fill();}
  else if(col.hairStyle==="bun"){g.beginPath();g.arc(0,-80,9,0,7);g.fill();hairCap(g,col.hair);}
  else if(col.hairStyle==="long"){g.beginPath();g.moveTo(-28,-50);g.quadraticCurveTo(-30,-82,0,-82);g.quadraticCurveTo(30,-82,28,-50);g.lineTo(28,-18);g.quadraticCurveTo(22,-40,0,-40);g.quadraticCurveTo(-22,-40,-28,-18);g.closePath();g.fill();}
  else hairCap(g,col.hair);
  g.fillStyle="#1c1c1c";g.beginPath();g.arc(-8,-50,2.4,0,7);g.fill();g.beginPath();g.arc(8,-50,2.4,0,7);g.fill();
  if(col.glasses){g.strokeStyle="#1c1c1c";g.lineWidth=1.6;g.beginPath();g.arc(-8,-50,7,0,7);g.stroke();g.beginPath();g.arc(8,-50,7,0,7);g.stroke();}
  g.strokeStyle="#7a3b32";g.lineWidth=2.2;g.lineCap="round";g.beginPath();
  if(expr==="happy"){g.moveTo(-9,-36);g.quadraticCurveTo(0,-30,9,-36);}else if(expr==="stressed"){g.moveTo(-7,-34);g.quadraticCurveTo(0,-38,7,-34);}else{g.moveTo(-8,-35);g.lineTo(8,-35);}g.stroke();
  g.restore();
  function hairCap(g,c){g.fillStyle=c;g.beginPath();g.moveTo(-27,-52);g.quadraticCurveTo(-28,-80,0,-80);g.quadraticCurveTo(28,-80,27,-52);g.quadraticCurveTo(20,-66,0,-66);g.quadraticCurveTo(-20,-66,-27,-52);g.closePath();g.fill();}
}

/* =================================================================
   GAME STATE
   ================================================================= */
let S={},keys={},paused=true,touchDir=0,running=false;
const cv=$("#game"),g=cv.getContext("2d");
let CW=0,CH=0,DPR=Math.min(2,window.devicePixelRatio||1);
function resize(){CW=innerWidth;CH=innerHeight;cv.width=CW*DPR;cv.height=CH*DPR;cv.style.width=CW+"px";cv.style.height=CH+"px";g.setTransform(DPR,0,0,DPR,0,0);}
addEventListener("resize",resize);resize();

const WORLD_W=2740, GROUND_FRAC=0.82;
function groundY(){return CH*GROUND_FRAC;}
const BUILDINGS=[
  {id:"residence",name:"Résidence",x:120,w:240,wall:"#b89a6e",roof:"#5a4632",accent:"#caa776"},
  {id:"amphi",name:"Amphithéâtre",x:520,w:300,wall:"#b87a5a",roof:"#4a3326",accent:"#cf9272"},
  {id:"biblio",name:"Bibliothèque",x:960,w:280,wall:"#9aa0a6",roof:"#3c4248",accent:"#b6bdc4"},
  {id:"labo",name:"Laboratoire",x:1360,w:300,wall:"#8d9b94",roof:"#33403a",accent:"#a8b8b0"},
  {id:"foyer",name:"Foyer",x:1800,w:300,wall:"#c08a4e",roof:"#5a4023",accent:"#d8a564"},
  {id:"examens",name:"Salle d'examen",x:2240,w:300,wall:"#8a8fb0",roof:"#34384e",accent:"#a6abd0"}
];

function freshState(name,fil,av){
  const mastery={};FILIERES[fil].matieres.forEach(m=>mastery[m.id]=8+Math.floor(Math.random()*5));
  return{name:name||"L'étudiant",filiere:fil,avatar:Object.assign({},av),
    day:1,semester:1,apMax:3,ap:3,timeSlot:0,
    energie:85,moral:70,integrite:100,argent:50000,
    mastery,validated:{},flags:{cheated:false,helpedFamily:false},usedEvents:{},examMode:null,ended:false,
    px:240,vx:0,facing:1,phase:0,moving:false};
}
function avgMastery(){const ms=FILIERES[S.filiere].matieres;return ms.reduce((s,m)=>s+S.mastery[m.id],0)/ms.length;}
function setAccent(f){document.documentElement.style.setProperty('--acc',FILIERES[f].acc);document.documentElement.style.setProperty('--acc-soft',FILIERES[f].accSoft);}

/* ---------- time-of-day palettes ---------- */
const SKY=[ /* matin, midi, soir, nuit */
  {top:"#5b86b5",bot:"#e7c9a0",sun:"#fff3d0",sunY:.34,amb:.0},
  {top:"#4a86c8",bot:"#bcd9ec",sun:"#fffef0",sunY:.18,amb:0},
  {top:"#3a3766",bot:"#e08a4a",sun:"#ffcf8a",sunY:.42,amb:.12},
  {top:"#0f1530",bot:"#27314f",sun:"#cfd8ff",sunY:.22,amb:.42}
];
let skyCur={top:[91,134,181],bot:[231,201,160],amb:0,sunY:.34};
function hexRGB(h){h=h.replace('#','');return[parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)];}
function targetSky(){const idx=S.examMode?2:[0,1,2,3][Math.min(3,S.timeSlot)];return SKY[idx];}

/* =================================================================
   RENDER WORLD
   ================================================================= */
let cam=0,t0=performance.now(),clouds=[],motes=[];
for(let i=0;i<6;i++)clouds.push({x:Math.random()*WORLD_W,y:40+Math.random()*120,s:.5+Math.random()*.8,sp:.06+Math.random()*.1});
for(let i=0;i<40;i++)motes.push({x:Math.random()*WORLD_W,y:Math.random()*1,r:Math.random()*1.6+.4});

function draw(now){
  const dt=Math.min(40,now-t0);t0=now;
  if(!running||!S.filiere){requestAnimationFrame(draw);return;}
  if(!paused) updatePlayer(dt);
  // smooth sky
  const tg=targetSky(),tt=hexRGB(tg.top),tb=hexRGB(tg.bot);
  for(let i=0;i<3;i++){skyCur.top[i]=lerp(skyCur.top[i],tt[i],.04);skyCur.bot[i]=lerp(skyCur.bot[i],tb[i],.04);}
  skyCur.amb=lerp(skyCur.amb,tg.amb,.04);skyCur.sunY=lerp(skyCur.sunY,tg.sunY,.04);
  const gy=groundY();
  // sky
  const sg=g.createLinearGradient(0,0,0,gy);sg.addColorStop(0,`rgb(${skyCur.top.map(Math.round).join(',')})`);sg.addColorStop(1,`rgb(${skyCur.bot.map(Math.round).join(',')})`);
  g.fillStyle=sg;g.fillRect(0,0,CW,gy+2);
  cam=clamp(S.px-CW/2,0,Math.max(0,WORLD_W-CW));
  // sun / moon
  const night=skyCur.amb>.3;
  const sx=CW*0.5 - (S.timeSlot*0.0); const sunX=(0.2+0.6*((S.timeSlot)/3))*CW;
  g.save();g.globalAlpha=.9;g.fillStyle=night?"#cfd8ff":"#fff4d2";g.beginPath();g.arc(sunX,gy*skyCur.sunY,night?20:30,0,7);g.fill();
  g.globalAlpha=.18;g.beginPath();g.arc(sunX,gy*skyCur.sunY,night?40:64,0,7);g.fill();g.restore();
  // clouds (parallax slow)
  g.save();g.globalAlpha=night?.18:.55;g.fillStyle="#fff";
  clouds.forEach(c=>{if(!paused&&running)c.x+=c.sp;if(c.x>WORLD_W+200)c.x=-200;const x=c.x-cam*.4;cloud(x,c.y,c.s);});g.restore();
  // distant skyline parallax
  drawSkyline(gy,night);
  // ground
  const gg=g.createLinearGradient(0,gy,0,CH);gg.addColorStop(0,"#6f7d63");gg.addColorStop(1,"#3c4636");g.fillStyle=gg;g.fillRect(0,gy,CW,CH-gy);
  // sidewalk band
  g.fillStyle="#7d756a";g.fillRect(0,gy,CW,26);g.fillStyle="rgba(0,0,0,.12)";for(let x=-(cam%70);x<CW;x+=70){g.fillRect(x,gy,2,26);}
  // buildings + props (world space)
  g.save();g.translate(-cam,0);
  // trees between
  [360,860,1280,1700,2140].forEach(tx=>drawTree(tx,gy));
  BUILDINGS.forEach(b=>drawBuilding(b,gy,night));
  // lamp posts
  [300,740,1180,1620,2060,2500].forEach(lx=>drawLamp(lx,gy,night));
  // player
  drawPerson(S.px,gy, S.avatar, S.phase, S.moving, S.facing, 1, exprFromMoral());
  g.restore();
  // ambient night overlay
  if(skyCur.amb>0.02){g.fillStyle=`rgba(8,12,30,${skyCur.amb*0.5})`;g.fillRect(0,0,CW,CH);}
  // vignette
  const vg=g.createRadialGradient(CW/2,CH*.42,CH*.3,CW/2,CH*.5,CH*.85);vg.addColorStop(0,"rgba(0,0,0,0)");vg.addColorStop(1,"rgba(0,0,0,.5)");g.fillStyle=vg;g.fillRect(0,0,CW,CH);
  updatePrompt();
  requestAnimationFrame(draw);
}
function cloud(x,y,s){g.beginPath();g.ellipse(x,y,40*s,16*s,0,0,7);g.ellipse(x+28*s,y+6*s,30*s,13*s,0,0,7);g.ellipse(x-26*s,y+6*s,26*s,12*s,0,0,7);g.fill();}
function drawSkyline(gy,night){g.save();g.translate(-cam*.55,0);g.fillStyle=night?"#1b2236":"#7e93a6";g.globalAlpha=.6;
  let x=0;for(let i=0;i<40;i++){const h=40+((i*73)%120);const w=46+((i*37)%30);g.fillRect(x,gy-h,w,h);if(night&&(i%2)){g.fillStyle="rgba(255,220,140,.5)";g.fillRect(x+6,gy-h+10,5,6);g.fillStyle="#1b2236";}x+=w+10;}g.restore();}
function drawTree(x,gy){g.fillStyle="#4a3a26";g.fillRect(x-5,gy-46,10,46);g.fillStyle="#3f5e3a";g.beginPath();g.arc(x,gy-58,26,0,7);g.arc(x-18,gy-46,18,0,7);g.arc(x+18,gy-46,18,0,7);g.fill();g.fillStyle="rgba(0,0,0,.12)";g.beginPath();g.ellipse(x,gy+2,28,7,0,0,7);g.fill();}
function drawLamp(x,gy,night){g.strokeStyle="#2b2b2b";g.lineWidth=4;g.beginPath();g.moveTo(x,gy);g.lineTo(x,gy-90);g.lineTo(x+18,gy-90);g.stroke();g.fillStyle=night?"#ffe7a0":"#cfc7ad";g.beginPath();g.arc(x+18,gy-86,5,0,7);g.fill();if(night){g.save();g.globalAlpha=.3;g.fillStyle="#ffe7a0";g.beginPath();g.arc(x+18,gy-86,30,0,7);g.fill();g.restore();}}
function drawBuilding(b,gy,night){
  const x=b.x,w=b.w,h=210, y=gy-h;
  // body shading
  const bg=g.createLinearGradient(0,y,0,gy);bg.addColorStop(0,b.wall);bg.addColorStop(1,shade(b.wall,-26));g.fillStyle=bg;g.fillRect(x,y,w,h);
  // roof
  g.fillStyle=b.roof;g.beginPath();g.moveTo(x-12,y);g.lineTo(x+w+12,y);g.lineTo(x+w-8,y-26);g.lineTo(x+8,y-26);g.closePath();g.fill();
  // windows
  const cols=Math.floor(w/70),rows=2;const ww=40,wh=46,gx=(w-cols*ww)/(cols+1);
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const wx=x+gx+(ww+gx)*c,wy=y+24+r*70;const lit=night&&((c+r)%2===0);g.fillStyle=lit?"#ffe0a0":shade(b.wall,-46);g.fillRect(wx,wy,ww,wh);g.strokeStyle="rgba(0,0,0,.3)";g.lineWidth=2;g.strokeRect(wx,wy,ww,wh);g.beginPath();g.moveTo(wx+ww/2,wy);g.lineTo(wx+ww/2,wy+wh);g.moveTo(wx,wy+wh/2);g.lineTo(wx+ww,wy+wh/2);g.stroke();}
  // door
  const dw=46,dh=66,dx=x+w/2-dw/2,dy=gy-dh;
  const active = isBuildingActive(b);
  g.fillStyle=active?b.accent:shade(b.wall,-38);g.fillRect(dx,dy,dw,dh);
  g.strokeStyle=active?"#fff":"rgba(0,0,0,.4)";g.lineWidth=2;g.strokeRect(dx,dy,dw,dh);
  if(active){g.save();g.globalAlpha=.25+.15*Math.sin(t0/300);g.fillStyle=getComputedStyle(document.documentElement).getPropertyValue('--acc');g.fillRect(dx-4,dy-4,dw+8,dh+8);g.restore();}
  // sign
  g.fillStyle="rgba(13,19,23,.85)";g.fillRect(x+w/2-90,y+4,180,24);g.fillStyle="#ece6d6";g.font="600 14px Oswald, sans-serif";g.textAlign="center";g.textBaseline="middle";g.fillText(b.name.toUpperCase(),x+w/2,y+17);g.textAlign="left";
}
function isBuildingActive(b){ if(S.examMode) return b.id==="examens"; return b.id!=="examens"; }
function shade(hex,d){const c=hexRGB(hex);return`rgb(${clamp(c[0]+d,0,255)},${clamp(c[1]+d,0,255)},${clamp(c[2]+d,0,255)})`;}

/* ---------- character (full body, walk cycle) ---------- */
function exprFromMoral(){if(S.moral>=70)return"happy";if(S.moral<=35)return"stressed";return"neutral";}
function limb(x,y,len,ang,color,wid){g.save();g.translate(x,y);g.rotate(ang);g.strokeStyle=color;g.lineWidth=wid;g.lineCap="round";g.beginPath();g.moveTo(0,0);g.lineTo(0,len);g.stroke();g.restore();}
function drawPerson(cx,feetY,col,phase,moving,facing,scale,expr){
  scale=scale||1;g.save();g.translate(cx,feetY);g.scale(facing*scale,scale);
  g.save();g.globalAlpha=.26;g.fillStyle="#000";g.beginPath();g.ellipse(0,2,24,6,0,0,7);g.fill();g.restore();
  const sw=moving?Math.sin(phase*Math.PI*2)*0.5:0;
  const bob=moving?Math.abs(Math.sin(phase*Math.PI*2))*2:Math.sin(t0/700)*1.2;
  g.translate(0,-bob);
  limb(-6,-44,20,sw,"#2c3440",8);                 // back leg
  limb(6,-44,20,-sw,"#384352",8);                 // front leg
  limb(-13,-82,17,-sw*0.8,shade(col.shirt,-20),6);// back arm
  // torso
  roundRect(-15,-86,30,46,9,col.shirt);
  limb(13,-82,17,sw*0.8,col.shirt,6);             // front arm (over)
  // neck + head
  g.fillStyle=col.skin;roundRect(-5,-92,10,8,3,col.skin);
  g.fillStyle=col.skin;g.beginPath();g.ellipse(0,-104,12,14,0,0,7);g.fill();
  // hair
  g.fillStyle=col.hair;
  if(col.hairStyle==="afro"){g.beginPath();g.arc(0,-110,16,0,7);g.fill();g.fillStyle=col.skin;g.beginPath();g.ellipse(0,-102,12,13,0,0,7);g.fill();}
  else if(col.hairStyle==="bun"){g.beginPath();g.arc(0,-122,5,0,7);g.fill();hcap(col.hair);}
  else if(col.hairStyle==="long"){g.beginPath();g.moveTo(-13,-104);g.quadraticCurveTo(-14,-122,0,-122);g.quadraticCurveTo(14,-122,13,-104);g.lineTo(13,-86);g.quadraticCurveTo(8,-100,0,-100);g.quadraticCurveTo(-8,-100,-13,-86);g.closePath();g.fill();}
  else hcap(col.hair);
  // face (toward facing dir = +x)
  g.fillStyle="#1b1b1b";g.beginPath();g.arc(4,-105,1.5,0,7);g.fill();g.beginPath();g.arc(9,-105,1.5,0,7);g.fill();
  g.strokeStyle="#7a3b32";g.lineWidth=1.6;g.lineCap="round";g.beginPath();
  if(expr==="happy"){g.moveTo(3,-98);g.quadraticCurveTo(7,-95,11,-98);}else if(expr==="stressed"){g.moveTo(4,-97);g.quadraticCurveTo(7,-100,10,-97);}else{g.moveTo(4,-98);g.lineTo(10,-98);}g.stroke();
  g.restore();
  function hcap(c){g.fillStyle=c;g.beginPath();g.moveTo(-12,-106);g.quadraticCurveTo(-13,-120,0,-120);g.quadraticCurveTo(13,-120,12,-106);g.quadraticCurveTo(7,-114,0,-114);g.quadraticCurveTo(-7,-114,-12,-106);g.closePath();g.fill();}
}
function roundRect(x,y,w,h,r,fill){g.fillStyle=fill;g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();g.fill();}

/* ---------- player update ---------- */
function updatePlayer(dt){
  const dir=(keys.left?-1:0)+(keys.right?1:0)+touchDir;
  const sp=0.20*dt;
  if(dir!==0){S.px=clamp(S.px+dir*sp,40,WORLD_W-40);S.facing=dir<0?-1:1;S.moving=true;S.phase=(S.phase+dt*0.006)%1;}
  else S.moving=false;
}
let nearDoor=null;
function updatePrompt(){
  if(paused||!running){$("#prompt").classList.remove("on");return;}
  nearDoor=null;let best=70;
  BUILDINGS.forEach(b=>{const dx=Math.abs(S.px-(b.x+b.w/2));if(dx<best){best=dx;nearDoor=b;}});
  const p=$("#prompt");
  if(nearDoor){p.classList.add("on");p.innerHTML=`<span class="k">↑</span>${isBuildingActive(nearDoor)?"Entrer · "+nearDoor.name:"Fermé"}`;}
  else p.classList.remove("on");
}
