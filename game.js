/* CURSUS 2D — Jeu : état, HUD, événements, quiz/examens, fin, entrées, démarrage
   Scripts classiques chargés dans l'ordre : data.js → engine.js → game.js.
   Ils partagent la portée globale (ne pas réordonner). */

/* =================================================================
   HUD
   ================================================================= */
function renderHUD(){
  $("#whoChip").innerHTML=`<b>${S.name}</b> · ${FILIERES[S.filiere].abbr}`;
  $("#dayChip").textContent=`S${S.semester} · JOUR ${S.day}`;
  const ap=$("#ap");ap.innerHTML="";for(let i=0;i<S.apMax;i++){const d=document.createElement("div");d.className="d"+(i<S.ap?" f":"");ap.appendChild(d);}
  $("#v-en").textContent=Math.round(S.energie);$("#i-en").style.right=(100-clamp(S.energie))+"%";
  $("#v-mo").textContent=Math.round(S.moral);$("#i-mo").style.right=(100-clamp(S.moral))+"%";
  $("#v-in").textContent=Math.round(S.integrite);$("#i-in").style.right=(100-clamp(S.integrite))+"%";
  const m=$("#money");m.firstChild.textContent=S.argent.toLocaleString('fr-FR')+" ";m.classList.toggle("neg",S.argent<0);
}
function renderSubjects(){
  const w=$("#subjects");w.innerHTML="";
  FILIERES[S.filiere].matieres.forEach(mt=>{const v=Math.round(S.mastery[mt.id]);const val=v>=PASS;
    const d=document.createElement("div");d.className="subj"+(val?" val":"");
    d.innerHTML=`<div class="sn"><span>${mt.name}</span><b>${v}/100</b></div><div class="sbar"><i style="width:${clamp(v)}%"></i><span class="thr"></span></div><div class="tg">${val?"✓ niveau validable":"seuil 50 requis"}</div>`;
    w.appendChild(d);});
}
function toast(key,val,label){const t=document.createElement("div");let cls=key==="argent"?"mn":(key==="nu"?"nu":(val>0?"up":"dn"));t.className="toast "+cls;const num=key==="argent"?(val>0?"+":"")+val.toLocaleString('fr-FR'):(val>0?"+":"")+val;t.textContent=`${num} ${label}`;$("#toasts").appendChild(t);setTimeout(()=>t.remove(),2300);}
function apply(fx){const L={energie:"ÉNERGIE",moral:"MORAL",integrite:"INTÉGRITÉ",argent:"FCFA"};Object.keys(fx).forEach(k=>{if(!fx[k])return;if(k==="argent")S.argent+=fx[k];else S[k]=clamp(S[k]+fx[k]);toast(k,fx[k],L[k]);});renderHUD();}
function bump(id,d){S.mastery[id]=clamp((S.mastery[id]||0)+d);toast("nu",d,FILIERES[S.filiere].matieres.find(m=>m.id===id).short.toUpperCase());}

/* =================================================================
   EVENTS
   ================================================================= */
function anyMat(){return pick(FILIERES[S.filiere].matieres);}
const EVENTS=[
  {id:"cheat",npc:"louche",once:true,kicker:"TENTATION",title:"L'épreuve d'avance",body:()=>`Un étudiant glisse à <em>${S.name}</em> : « J'ai les sujets de l'an dernier… 5 000 FCFA et c'est à toi. »`,
   choices:[{t:"Refuser, valider honnêtement.",run:()=>{apply({moral:6,integrite:4});}},{t:"Acheter. (−5 000 FCFA)",run:()=>{S.flags.cheated=true;apply({argent:-5000,integrite:-30,moral:-4});bump(anyMat().id,5);}}]},
  {id:"device",npc:"ami",kicker:"IMPRÉVU",title:"L'écran noir",body:()=>`Le téléphone de ${S.name} rend l'âme. Réparation : 15 000 FCFA.`,
   choices:[{t:"Réparer. (−15 000 FCFA)",run:()=>apply({argent:-15000,moral:-2})},{t:"Faire sans.",run:()=>{bump(anyMat().id,-4);apply({moral:-6,energie:-5});}}]},
  {id:"family",npc:"ami",kicker:"FAMILLE",title:"L'appel du pays",body:()=>`La famille demande 20 000 FCFA pour un imprévu.`,
   choices:[{t:"Envoyer. (−20 000 FCFA)",run:()=>{S.flags.helpedFamily=true;apply({argent:-20000,moral:8,integrite:3});}},{t:"Décliner ce mois-ci.",run:()=>apply({moral:-10})}]},
  {id:"doubt",npc:"ami",kicker:"DOUTE",title:"À deux doigts de lâcher",body:()=>`3h du matin, ${S.name} doute : « Et si je n'étais pas fait pour ça ? »`,
   choices:[{t:"Sortir respirer.",run:()=>apply({moral:14,energie:8})},{t:"Se forcer.",run:()=>{bump(anyMat().id,5);apply({energie:-12,moral:-8});}},{t:"Appeler un proche.",run:()=>apply({moral:12})}]},
  {id:"partner",npc:"cam",kicker:"COLLECTIF",title:"Le binôme défaillant",body:()=>`Le binôme de ${S.name} a tout lâché avant le rendu.`,
   choices:[{t:"Tout reprendre seul.",run:()=>{bump(anyMat().id,7);apply({energie:-16,moral:-4});}},{t:"Poser un cadre, partager.",run:()=>{apply({moral:6,integrite:4});bump(anyMat().id,3);}}]},
  {id:"illness",npc:"ami",kicker:"SANTÉ",title:"Coup de fatigue",body:()=>`${S.name} se réveille fiévreux.`,
   choices:[{t:"Se soigner. (−3 000 FCFA)",run:()=>apply({energie:18,moral:4,argent:-3000})},{t:"Serrer les dents.",run:()=>apply({energie:-14,moral:-6})}]},
  {id:"bourse",npc:"prof",kicker:"OPPORTUNITÉ",title:"Bourse de mérite",body:()=>`Une bourse récompense les assidus, mais le dossier prend du temps.`,
   choices:[{t:"Monter le dossier.",run:()=>{if(avgMastery()>=35)apply({argent:25000,moral:8});else apply({moral:-4,energie:-6});}},{t:"Laisser, réviser.",run:()=>bump(anyMat().id,4)}]},
  {id:"tutorat",npc:"cam",kicker:"PETIT BOULOT",title:"Donner des cours",body:()=>`Des plus jeunes demandent du soutien, rémunéré.`,
   choices:[{t:"Accepter.",run:()=>{apply({argent:10000,energie:-10});bump(anyMat().id,5);}},{t:"Refuser.",run:()=>apply({energie:6})}]},
  {id:"greve",npc:"cam",kicker:"CAMPUS",title:"Grève & coupures",body:()=>`Coupures d'électricité sur le campus.`,
   choices:[{t:"S'organiser en groupe.",run:()=>{bump(anyMat().id,4);apply({moral:3,energie:-6});}},{t:"Subir.",run:()=>apply({moral:-6})}]},
  {id:"concours",npc:"prof",kicker:"DÉFI",title:"Concours étudiant",body:()=>`Un concours est lancé en <em>${FILIERES[S.filiere].name}</em>.`,
   choices:[{t:"Participer à fond.",run:()=>{bump(anyMat().id,10);apply({energie:-16,moral:6});}},{t:"Laisser passer.",run:()=>apply({energie:5})}]}
];
function maybeMorningEvent(){
  if(S.examMode)return;
  if(Math.random()<0.4){const pool=EVENTS.filter(e=>!(e.once&&S.usedEvents[e.id]));if(!pool.length)return;const ev=pick(pool);if(ev.once)S.usedEvents[ev.id]=true;
    paused=true;showModal({portrait:NPCS[ev.npc],kicker:ev.kicker,title:ev.title,body:ev.body,choices:ev.choices.map(c=>({t:c.t,run:()=>{c.run();renderHUD();}}))});}
}

/* =================================================================
   BUILDING INTERACTION
   ================================================================= */
function tryEnter(){
  if(paused||!running||!nearDoor)return;
  const b=nearDoor;
  if(S.examMode){if(b.id==="examens")startExam();return;}
  if(b.id==="residence")openResidence();
  else if(b.id==="amphi")openAcademic("cours");
  else if(b.id==="biblio")openAcademic("revision");
  else if(b.id==="labo")openAcademic("tp");
  else if(b.id==="foyer")openFoyer();
}
function needSlot(){if(S.ap<=0){flashBanner("Plus de créneau — rentre dormir à la Résidence");return false;}return true;}
function openResidence(){
  paused=true;
  showModal({portrait:Object.assign({},S.avatar,{}),isAvatar:true,kicker:"RÉSIDENCE",title:"Ta chambre",body:"Te reposer un moment, ou dormir pour passer au lendemain ?",
   choices:[
    {t:"😴 Dormir — passer au jour suivant",run:()=>nextDay()},
    {t:S.ap>0?"☕ Sieste (1 créneau) — +énergie, +moral":"☕ Sieste indisponible (plus de créneau)",run:()=>{if(S.ap>0){S.ap--;apply({energie:18,moral:6});}renderHUD();}},
    {t:"↩ Ressortir",run:()=>{}}
   ]});
}
function openFoyer(){
  paused=true;
  showModal({portrait:NPCS.cam,kicker:"FOYER",title:"Foyer étudiant",body:"Réviser en groupe, ou prendre un petit boulot pour gagner sa vie ?",
   choices:[
    {t:"👥 Groupe d'étude (1 créneau)",run:()=>{if(needSlot())pickSubject("groupe");}},
    {t:"💼 Petit boulot — +18 000 FCFA (1 créneau)",run:()=>{if(needSlot()){S.ap--;apply({argent:18000,energie:-19,moral:-3});renderHUD();}}},
    {t:"↩ Ressortir",run:()=>{}}
   ]});
}
const ACT={cours:{gain:6,fx:{energie:-9,moral:-2},lbl:"Cours magistral"},revision:{gain:10,fx:{energie:-14,moral:-5},lbl:"Révision"},groupe:{gain:6,fx:{energie:-11,moral:8},lbl:"Groupe d'étude"},tp:{gain:0,fx:{energie:-16},quiz:true,lbl:"TP / Atelier"}};
function openAcademic(type){ paused=true; if(!needSlot()){return resume();} pickSubject(type); }
function pickSubject(type){
  paused=true;const a=ACT[type];const ms=FILIERES[S.filiere].matieres;
  if(S.ap<=0){flashBanner("Plus de créneau");return resume();}
  showModal({portrait:type==="tp"?NPCS.prof:Object.assign({},S.avatar,{}),isAvatar:type!=="tp",kicker:a.lbl.toUpperCase(),title:a.quiz?"Quelle matière ? (quiz)":"Quelle matière travailler ?",
   body:a.quiz?"Un essai sera validé selon ta réponse.":"Renforce une matière de ta filière.",
   choices:[...ms.map(m=>({t:`${m.name} · ${Math.round(S.mastery[m.id])}/100`,run:()=>doAcademic(type,m.id)})),{t:"↩ Annuler",run:()=>{}}]});
}
function doAcademic(type,matId){
  const a=ACT[type];S.ap--;S.timeSlot=Math.min(3,S.timeSlot+1);
  if(a.quiz){
    askQuiz(matId,good=>{apply(a.fx);if(good)bump(matId,15);else{bump(matId,3);apply({moral:-5});}renderHUD();resume();});
  }else{
    apply(a.fx);bump(matId,a.gain);renderHUD();resume();
  }
}

/* ---------- day cycle ---------- */
function nextDay(){
  S.day++;
  S.semester=S.day<=5?1:2;
  if(S.day===5){S.examMode="s1";}
  else if(S.day===10){S.examMode="s2";}
  else S.examMode=null;
  // morning upkeep
  const cost=8000;if(S.argent>=cost)apply({argent:-cost});else apply({argent:-cost,moral:-10});
  S.energie=clamp(S.energie+55);S.moral=clamp(S.moral+4);S.ap=S.apMax;S.timeSlot=0;
  renderHUD();
  if(S.examMode){flashBanner(S.examMode==="s1"?"JOUR DES PARTIELS — rends-toi à la Salle d'examen":"EXAMENS FINAUX — rends-toi à la Salle d'examen",true);resume();}
  else{flashBanner("Jour "+S.day,false,1400);resume();setTimeout(maybeMorningEvent,500);}
}
function flashBanner(text,sticky,ms){const b=$("#banner");b.textContent=text;b.classList.add("on");if(!sticky)setTimeout(()=>b.classList.remove("on"),ms||1800);}
function hideBanner(){$("#banner").classList.remove("on");}

/* =================================================================
   QUIZ / EXAM
   ================================================================= */
function askQuiz(matId,cb){
  const Q=pick(QB[matId]);const order=shuffle(Q.o.map((t,i)=>({t,i})));
  showModal({portrait:NPCS.prof,kicker:"ESSAI À VALIDER",title:"Question",body:Q.q,choices:order.map(o=>({raw:o,t:o.t})),quiz:{Q,order,cb,single:true}});
}
function startExam(){
  const mode=S.examMode,per=mode==="s1"?1:2,label=mode==="s1"?"PARTIELS":"EXAMENS FINAUX";
  paused=true;hideBanner();
  const mats=FILIERES[S.filiere].matieres;let mi=0;const results={};
  function nextMat(){if(mi>=mats.length){finishExam(mode,results);return;}const m=mats[mi];mi++;const qs=shuffle(QB[m.id]).slice(0,per);let qi=0,correct=0;
    (function nextQ(){if(qi>=qs.length){results[m.id]=correct;nextMat();return;}const Q=qs[qi];qi++;const order=shuffle(Q.o.map((t,i)=>({t,i})));
      showModal({portrait:NPCS.prof,kicker:`${label} — ${m.short}`,title:m.name,body:Q.q,prog:`QUESTION ${qi}/${qs.length}`,choices:order.map(o=>({raw:o,t:o.t})),quiz:{Q,order,cb:gg=>{if(gg)correct++;nextQ();}}});
    })();
  }
  nextMat();
}
function finishExam(mode,res){
  if(mode==="s1"){
    FILIERES[S.filiere].matieres.forEach(m=>bump(m.id,(res[m.id]||0)*6));
    S.examMode=null;S.day=6;S.semester=2;S.energie=clamp(S.energie+30);S.ap=S.apMax;S.timeSlot=0;
    renderHUD();closeModal();paused=false;
    flashBanner("Semestre 2 — Jour 6",false,2200);
    setTimeout(maybeMorningEvent,600);
  }else{
    closeModal();computeEnding(res);
  }
}

/* =================================================================
   MODAL
   ================================================================= */
function showModal(o){
  $("#mProg").textContent=o.prog||"";
  const pc=$("#mPortrait");
  if(o.portrait){pc.style.display="block";pc.innerHTML='<canvas width="120" height="120"></canvas>';drawPortrait(pc.firstChild,o.isAvatar?Object.assign({},o.portrait):o.portrait,o.isAvatar?exprFromMoral():"neutral");}
  else pc.style.display="none";
  $("#mKicker").textContent=o.kicker||"";$("#mTitle").textContent=o.title||"";
  $("#mBody").innerHTML=typeof o.body==="function"?o.body():(o.body||"");
  const fb=$("#mFb");fb.className="qfb";fb.textContent="";
  const c=$("#mChoices");c.innerHTML="";
  o.choices.forEach((ch,i)=>{const b=document.createElement("button");b.className="choice";b.innerHTML=`<span class="ck">${o.quiz?String.fromCharCode(65+i):"›"}</span>${ch.t}`;
    if(o.quiz){b.onclick=()=>{if(b.dataset.d)return;Array.from(c.children).forEach(x=>{x.disabled=true;x.dataset.d="1";});const good=ch.raw.i===o.quiz.Q.a;b.classList.add(good?"correct":"wrong");if(!good){const ci=o.quiz.order.findIndex(x=>x.i===o.quiz.Q.a);c.children[ci].classList.add("correct");}fb.className="qfb show "+(good?"good":"bad");fb.textContent=good?"Juste. Essai validé.":"Faux — bonne réponse surlignée.";setTimeout(()=>{closeModal();o.quiz.cb(good);},o.quiz.single?1250:950);};}
    else{b.onclick=()=>{closeModal();ch.run&&ch.run();resume();};}
    c.appendChild(b);});
  $("#modal").classList.add("on");
}
function closeModal(){$("#modal").classList.remove("on");}
function resume(){if(!$("#modal").classList.contains("on")&&!$("#releve").classList.contains("on")&&!S.ended)paused=false;}

/* =================================================================
   ENDING
   ================================================================= */
function computeEnding(finalRes){
  S.ended=true;paused=true;
  const mats=FILIERES[S.filiere].matieres;let val=0;
  mats.forEach(m=>{const eff=S.mastery[m.id]+(finalRes[m.id]||0)*8;const ok=eff>=PASS;S.validated[m.id]=ok;if(ok)val++;});
  const tot=mats.length,ch=S.flags.cheated;let grade,cls,body;
  if(val===tot&&avgMastery()>=65&&!ch){grade="ANNÉE VALIDÉE — MENTION";cls="a";body=`<p><em>${S.name}</em> valide les ${tot} matières avec une rigueur remarquable.</p><p>L'avenir s'ouvre, construit jour après jour.</p><p><em>La discipline a payé.</em></p>`;}
  else if(val===tot){grade="ANNÉE VALIDÉE";cls="b";body=`<p>C'est fait : ${S.name} valide les ${tot} matières et passe en année supérieure.</p>`;}
  else if(val>0){grade="RATTRAPAGE";cls="c";body=`<p>${S.name} valide ${val}/${tot} matières. Le reste au rattrapage : frustrant mais réparable.</p><p><em>Beaucoup de réussites commencent par un rattrapage.</em></p>`;}
  else{grade="ANNÉE NON VALIDÉE";cls="d";body=`<p>Aucune matière validée cette fois. La déception est réelle, mais le chemin parcouru ne s'efface pas.</p><p><em>On recommence, mieux armé.</em></p>`;}
  if(ch)body+=`<p style="color:var(--warn)">Les sujets achetés laissent un goût amer : une part de ce résultat n'appartient pas vraiment à ${S.name}.</p>`;
  if(S.flags.helpedFamily)body+=`<p>Et malgré tout, il n'a jamais lâché les siens.</p>`;
  $("#eGrade").textContent=grade;$("#eGrade").className="grade center "+cls;$("#eBody").innerHTML=body;
  let rc=mats.map(m=>`<div class="rc ${S.validated[m.id]?'val':'fail'}">${m.short}<b>${S.validated[m.id]?'VALIDÉ':'ÉCHEC'}</b></div>`).join("");
  rc+=`<div class="rc">MORAL<b>${Math.round(S.moral)}</b></div><div class="rc">INTÉGRITÉ<b>${Math.round(S.integrite)}</b></div><div class="rc">SOLDE<b>${S.argent.toLocaleString('fr-FR')}F</b></div>`;
  $("#eRecap").innerHTML=rc;$("#end").classList.add("on");
}

/* =================================================================
   INPUT
   ================================================================= */
addEventListener("keydown",e=>{
  if(e.target&&e.target.tagName==="INPUT")return;
  if(!running||paused)return;
  const k=e.key.toLowerCase();
  if(k==="arrowleft"||k==="a")keys.left=true;
  if(k==="arrowright"||k==="d")keys.right=true;
  if(k===" "||k==="arrowup"||k==="w"||k==="e"||k==="enter"){tryEnter();e.preventDefault();}
});
addEventListener("keyup",e=>{const k=e.key.toLowerCase();if(k==="arrowleft"||k==="a")keys.left=false;if(k==="arrowright"||k==="d")keys.right=false;});
function bindTouch(el,on,off){el.addEventListener("touchstart",e=>{e.preventDefault();on();},{passive:false});el.addEventListener("touchend",e=>{e.preventDefault();off();},{passive:false});el.addEventListener("mousedown",on);addEventListener("mouseup",off);}
bindTouch($("#tL"),()=>touchDir=-1,()=>{if(touchDir<0)touchDir=0;});
bindTouch($("#tR"),()=>touchDir=1,()=>{if(touchDir>0)touchDir=0;});
$("#tA").addEventListener("touchstart",e=>{e.preventDefault();if(!paused)tryEnter();},{passive:false});
$("#tA").addEventListener("click",()=>{if(!paused)tryEnter();});

/* =================================================================
   SETUP
   ================================================================= */
let sel={fil:null,av:0};
function buildSetup(){
  const fg=$("#fgrid");Object.keys(FILIERES).forEach(k=>{const f=FILIERES[k];const d=document.createElement("div");d.className="fc";d.style.setProperty('--fa',f.acc);
    d.innerHTML=`<div class="ab">${f.abbr}</div><div class="nm">${f.name}</div><div class="mt">${f.matieres.map(m=>m.short).join(" · ")}</div>`;
    d.onclick=()=>{sel.fil=k;setAccent(k);document.querySelectorAll('.fc').forEach(x=>x.classList.remove('sel'));d.classList.add('sel');$("#startBtn").disabled=false;};fg.appendChild(d);});
  const ag=$("#agrid");AVATARS.forEach((av,i)=>{const d=document.createElement("div");d.className="ac"+(i===0?" sel":"");const c=document.createElement("canvas");c.width=120;c.height=150;d.appendChild(c);drawBodyPreview(c,av);
    d.onclick=()=>{sel.av=i;document.querySelectorAll('.ac').forEach(x=>x.classList.remove('sel'));d.classList.add('sel');};ag.appendChild(d);});
}
function drawBodyPreview(canvas,av){const ctx=canvas.getContext("2d");ctx.clearRect(0,0,canvas.width,canvas.height);miniPerson(ctx,canvas.width/2,canvas.height-12,av);}
function miniPerson(ctx,cx,feetY,col){ctx.save();ctx.translate(cx,feetY);ctx.scale(1,1);
  ctx.globalAlpha=.25;ctx.fillStyle="#000";ctx.beginPath();ctx.ellipse(0,2,22,5,0,0,7);ctx.fill();ctx.globalAlpha=1;
  ctx.strokeStyle="#2c3440";ctx.lineWidth=8;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(-6,-44);ctx.lineTo(-6,-24);ctx.moveTo(6,-44);ctx.lineTo(6,-24);ctx.stroke();
  rr(ctx,-15,-86,30,46,9,col.shirt);
  ctx.strokeStyle=col.shirt;ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(-14,-82);ctx.lineTo(-14,-66);ctx.moveTo(14,-82);ctx.lineTo(14,-66);ctx.stroke();
  ctx.fillStyle=col.skin;rr(ctx,-5,-92,10,8,3,col.skin);ctx.beginPath();ctx.ellipse(0,-104,12,14,0,0,7);ctx.fill();
  ctx.fillStyle=col.hair;
  if(col.hairStyle==="afro"){ctx.beginPath();ctx.arc(0,-110,16,0,7);ctx.fill();ctx.fillStyle=col.skin;ctx.beginPath();ctx.ellipse(0,-102,12,13,0,0,7);ctx.fill();}
  else if(col.hairStyle==="bun"){ctx.beginPath();ctx.arc(0,-122,5,0,7);ctx.fill();hc(ctx,col.hair);}
  else if(col.hairStyle==="long"){ctx.beginPath();ctx.moveTo(-13,-104);ctx.quadraticCurveTo(-14,-122,0,-122);ctx.quadraticCurveTo(14,-122,13,-104);ctx.lineTo(13,-86);ctx.quadraticCurveTo(8,-100,0,-100);ctx.quadraticCurveTo(-8,-100,-13,-86);ctx.closePath();ctx.fill();}
  else hc(ctx,col.hair);
  ctx.fillStyle="#1b1b1b";ctx.beginPath();ctx.arc(-4,-105,1.5,0,7);ctx.fill();ctx.beginPath();ctx.arc(4,-105,1.5,0,7);ctx.fill();
  ctx.strokeStyle="#7a3b32";ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(-4,-97);ctx.quadraticCurveTo(0,-94,4,-97);ctx.stroke();
  ctx.restore();
  function hc(c,col2){c.fillStyle=col2;c.beginPath();c.moveTo(-12,-106);c.quadraticCurveTo(-13,-120,0,-120);c.quadraticCurveTo(13,-120,12,-106);c.quadraticCurveTo(7,-114,0,-114);c.quadraticCurveTo(-7,-114,-12,-106);c.closePath();c.fill();}
}
function rr(c,x,y,w,h,r,fill){c.fillStyle=fill;c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();c.fill();}

$("#startBtn").onclick=start;
$("#name").addEventListener("keydown",e=>{if(e.key==="Enter"&&sel.fil)start();});
$("#replayBtn").onclick=()=>{$("#end").classList.remove("on");$("#setup").classList.add("on");};
$("#releveBtn").onclick=()=>{if(!running)return;renderSubjects();$("#releve").classList.add("on");paused=true;};
$("#releveClose").onclick=()=>{$("#releve").classList.remove("on");resume();};

function start(){
  if(!sel.fil)return;setAccent(sel.fil);
  S=freshState($("#name").value.trim(),sel.fil,AVATARS[sel.av]);
  $("#setup").classList.remove("on");
  renderHUD();renderSubjects();
  running=true;paused=false;
  flashBanner("Semestre 1 — Jour 1",false,2200);
  setTimeout(maybeMorningEvent,800);
}
buildSetup();
requestAnimationFrame(draw);
