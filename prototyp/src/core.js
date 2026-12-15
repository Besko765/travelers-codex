/* ===== Core: state, routing, actions ===== */
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nf=n=>Math.round(n).toLocaleString('en-GB');
const norm=s=>String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/ł/g,'l');

/* ---------- persistent state ---------- */
const KEY='tc-proto-v2',N0=Date.now();
const DEF=()=>({onboarded:false,theme:'dark',fs:'m',motion:'on',uid:'',server:'Europe',layout:'full',pin:true,auto:false,
  widgets:['resin','daily','exp','farm','banners','events','pity','realm'],hidden:[],
  dailies:[true,true,true,false],claimed:false,resin:{v:132,at:N0-123000},cond:3,
  exp:[['bennett',-.5],['xiangling',-1],['fischl',-2],['noelle',4.2],['sucrose',11.5]].map(([c,h])=>({c,end:N0+h*3600000})),
  read:{},nset:{resin:true,exp:true,event:true,banner:true,abyss:false,sync:true},resinTh:180,
  col:{},lock:{},trash:{},equip:{},saved:{},buildChar:'hu-tao',weap:{},team:['hu-tao','xingqiu','yelan','zhongli'],teams:[],
  stars:{},ateam:{},ach:{},goals:GOALS.map(g=>g.id),xgoals:[],remind:{}});
let S=DEF();try{const j=JSON.parse(localStorage.getItem(KEY)||'null');if(j)S=Object.assign(DEF(),j)}catch(e){}
let svT;const save=()=>{clearTimeout(svT);svT=setTimeout(()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}},150)};

/* ---------- UI state (transient) ---------- */
const UI={cf:{q:'',el:[],w:'',r:'',own:false,sort:'name'},ctab:'prz',tg:{},af:{set:'',slot:'',main:'',sort:'cv',lock:false},asel:null,edit:false,
  map:{cats:{chest:1,oc:1,spec:1,wp:1,boss:1},hide:false,reg:'all',sel:null,vb:[0,0,1000,640],drag:false},
  tel:'',afl:'12',acat:'cuda',afil:'all',aq:'',nfil:'all',wfil:'all',wt:1,cal:{banner:1,event:1,reset:1},
  ob:{step:1,uid:'',st:'idle',layout:'full',w:['resin','daily','exp','farm','banners','events','pity','realm'],notif:true},dd:false,last:'',pq:'',pi:0,pit:[]};

/* ---------- resin ---------- */
const RMAX=200,RMS=480000;
const resinNow=()=>Math.min(RMAX,S.resin.v+Math.floor((Date.now()-S.resin.at)/RMS));
const resinNext=()=>RMS-((Date.now()-S.resin.at)%RMS);
const resinFull=()=>{const c=resinNow();return c>=RMAX?0:(RMAX-c-1)*RMS+resinNext()};
const setResin=v=>{const part=resinNow()<RMAX?(Date.now()-S.resin.at)%RMS:0;S.resin={v:Math.max(0,Math.min(RMAX,v)),at:Date.now()-part};save()};

/* ---------- navigation ---------- */
const NAV=[
 ['General',[['panel','Dashboard','home'],['kalendarz','Calendar','calendar'],['powiadomienia','Notifications','bell']]],
 ['Characters & gear',[['postacie','Characters','users'],['kreator','Build editor','sword'],['artefakty','Artifacts','flower'],['planer','Ascension planner','list']]],
 ['Combat',[['druzyna','Team builder','swords'],['otchlan','Spiral Abyss','tower']]],
 ['Exploration & progress',[['mapa','Interactive map','map'],['wisze','Wish tracker','star'],['osiagniecia','Achievements','trophy']]]];
const NAVL=NAV.flatMap(g=>g[1]);
const FLAT=[...NAVL,['ustawienia','Settings','gear'],['mini','Mini mode','pip']];
const TITLE=Object.fromEntries(FLAT.map(x=>[x[0],x[1]]));TITLE.start='Welcome';TITLE.postac='Character';
const PARENT={postac:'postacie'};
function route(){let h=(location.hash||'').slice(1);try{h=decodeURIComponent(h)}catch(e){}
  if(!h)h=S.onboarded?'panel':'start';
  if(h.startsWith('postac-')){const id=h.slice(7);if(CH[id])return{v:'postac',p:id}}
  return VIEWS[h]&&h!=='postac'?{v:h}:{v:'panel'}}
const go=h=>{if(location.hash==='#'+h)render();else location.hash=h};

const app=$('#app');let shell='';
function side(r){const cur=PARENT[r.v]||r.v,un=unread().length;
  return `<a class="brand" href="#panel" aria-label="Traveler's Codex – dashboard">${LOGO}<div><b>Traveler's Codex</b><small>travel companion</small></div></a>`+
  NAV.map(([g,l])=>`<div class="ngroup">${g}</div>`+l.map(([id,t,i])=>`<a class="nav" href="#${id}" title="${t}" ${cur===id?'aria-current="page"':''}>${ic(i)}<span>${t}</span>${id==='powiadomienia'&&un?`<span class="cnt">${un}</span>`:''}</a>`).join('')).join('')+
  `<div class="foot"><a class="nav" href="#ustawienia" title="Settings" ${cur==='ustawienia'?'aria-current="page"':''}>${ic('gear')}<span>Settings</span></a><button class="nav" data-act="mini" title="Mini mode (M)">${ic('pip')}<span>Mini mode</span></button>
  <div class="uidcard"><span class="ava r5" style="--s:34px;--c:var(--gold)"><span>P</span></span><div class="t"><b>Traveler</b><small>UID ${esc(S.uid||'712345678')}</small></div></div></div>`}
function top(r){const un=unread().length;let cr=`<a href="#panel" aria-label="Dashboard">${ic('home')}</a>`;
  if(r.v==='postac')cr+=`${ic('chev')}<a href="#postacie">Characters</a>${ic('chev')}<b>${CH[r.p].name}</b>`;else if(r.v!=='panel')cr+=`${ic('chev')}<b>${TITLE[r.v]}</b>`;else cr+=`${ic('chev')}<b>Dashboard</b>`;
  return `<nav class="crumbs" aria-label="Breadcrumb">${cr}</nav><button class="search" data-act="palette" aria-label="Search (Ctrl+K)">${ic('search')}<span>Search characters, views…</span><kbd>Ctrl K</kbd></button>
  <a class="resinpill" href="#panel" title="Resin – click to open the dashboard">${ic('moon')}<span data-tk="resin">${resinNow()}</span><small>/ 200</small></a>
  <button class="ibtn" data-act="notifdd" aria-label="Notifications: ${un} unread" aria-expanded="${UI.dd}">${ic('bell')}${un?`<span class="dot">${un}</span>`:''}</button>
  <button class="ibtn hide-n" data-act="keys" aria-label="Keyboard shortcuts (?)" title="Keyboard shortcuts (?)">${ic('keyboard')}</button>
  <button class="ibtn hide-n" data-act="mini" aria-label="Mini mode (M)" title="Mini mode (M)">${ic('pip')}</button>`}
function bnav(r){const cur=PARENT[r.v]||r.v,main=['panel','postacie','mapa','wisze'];
  return [['panel','Home','home'],['postacie','Characters','users'],['mapa','Map','map'],['wisze','Wishes','star']].map(([id,t,i])=>`<button data-go="${id}" ${cur===id?'aria-current="page"':''}>${ic(i)}<span>${t}</span></button>`).join('')+
  `<button data-act="more" ${!main.includes(cur)?'aria-current="page"':''}>${ic('grid')}<span>More</span></button>`}

function render(){const r=route(),mode=r.v==='start'?'ob':'main';
  app.dataset.theme=S.theme==='system'?(matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'):S.theme;app.dataset.fs=S.fs;app.dataset.motion=S.motion;
  const ae=document.activeElement,fid=ae&&app.contains(ae)&&ae.id?ae.id:null;let fs=null;try{fs=fid?ae.selectionStart:null}catch(e){}
  if(mode!==shell){shell=mode;app.innerHTML=(mode==='ob'?'<main class="ob" id="content"></main>':'<aside class="side" id="side" aria-label="Main menu"></aside><div class="main"><header class="top" id="top"></header><main class="content" id="content"></main><nav class="bnav" id="bnav" aria-label="Bottom navigation"></nav></div>')+'<div id="dd"></div><div id="ovl"></div><div class="toasts" id="toasts" role="status" aria-live="polite"></div>'}
  const c=$('#content'),key=r.v+(r.p||''),st=key===UI.last?c.scrollTop:0;
  if(mode==='main'){$('#side').innerHTML=side(r);$('#top').innerHTML=top(r);$('#bnav').innerHTML=bnav(r)}
  c.innerHTML=mode==='ob'?VIEWS.start():`<div class="wrap">${VIEWS[r.v](r.p)}</div>`;c.scrollTop=st;
  if(key!==UI.last){UI.dd=false;ddRender()}UI.last=key;
  if(fid){const el=document.getElementById(fid);if(el&&!el.disabled){el.focus({preventScroll:true});try{if(fs!=null)el.setSelectionRange(fs,fs)}catch(e){}}}
  tick();if(r.v==='mapa')initMap()}

/* ---------- ticker ---------- */
function tick(){const n=Date.now();
  $$('[data-tk]',app).forEach(el=>{const k=el.dataset.tk;
    if(k==='resin')el.textContent=resinNow();
    else if(k==='rfull'){const f=resinFull();el.textContent=f?dur(f,1):'Full!'}
    else if(k==='rat'){const f=resinFull();el.textContent=f?new Date(n+f).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}):'now'}
    else if(k==='rnext')el.textContent=resinNow()>=RMAX?'—':dur(resinNext(),1).replace(/^0:/,'')
    else if(k==='rring')el.setAttribute('stroke-dashoffset',(RC*(1-resinNow()/RMAX)).toFixed(2))});
  $$('[data-cd]',app).forEach(el=>el.textContent=dur(+el.dataset.cd-n))}
setInterval(tick,1000);

/* ---------- overlays ---------- */
function modal(title,body,foot='',o={}){$('#ovl').innerHTML=`<div class="ovl ${o.sheet?'sheet':''}" data-act="ovlbg"><div class="modal" role="dialog" aria-modal="true" aria-label="${esc(title)}" ${o.w?`style="width:min(${o.w}px,100%)"`:''}><div class="mh"><h2 class="h2">${title}</h2><span class="sp"></span><button class="ibtn" data-act="close" aria-label="Close">${ic('x')}</button></div><div class="mb">${body}</div>${foot?`<div class="mf">${foot}</div>`:''}</div></div>`;
  setTimeout(()=>{const f=$('#ovl [autofocus]')||$('#ovl .mb button, #ovl .mb input, #ovl .mb select')||$('#ovl .mh button');f&&f.focus()},20)}
const closeOvl=()=>{$('#ovl').innerHTML=''};
function toast(m,i='check'){const t=document.createElement('div');t.className='toast';t.innerHTML=ic(i)+'<span></span>';t.lastChild.textContent=m;$('#toasts').append(t);setTimeout(()=>t.remove(),2800)}
function ddRender(){const el=$('#dd');if(!el)return;if(!UI.dd){el.innerHTML='';return}
  el.innerHTML=`<div class="dd" role="dialog" aria-label="Notifications"><div class="ddh"><b>Notifications</b><span class="sp"></span><button class="btn ghost sm" data-act="readall" ${unread().length?'':'disabled'}>Mark as read</button></div><div style="max-height:min(420px,60cqh);overflow:auto">${NOTIFS.slice(0,4).map(notifRow).join('')}</div><div style="padding:10px;border-top:1px solid var(--line)"><a class="btn" style="width:100%" href="#powiadomienia">View all</a></div></div>`}

/* ---------- search palette ---------- */
function palette(){UI.pq='';UI.pi=0;UI.dd=false;ddRender();
  $('#ovl').innerHTML=`<div class="ovl top" data-act="ovlbg"><div class="pal" role="dialog" aria-modal="true" aria-label="Quick search"><div class="pin">${ic('search')}<input id="palq" data-inp="palq" placeholder="Search views, characters, materials…" autocomplete="off" aria-label="Search" aria-controls="palres"><kbd>Esc</kbd></div><div class="res" id="palres" role="listbox"></div><div class="ft"><span><kbd>↑</kbd> <kbd>↓</kbd> select</span><span><kbd>Enter</kbd> open</span><span><kbd>Esc</kbd> close</span></div></div></div>`;
  palRender();$('#palq').focus()}
function palItems(){const q=norm(UI.pq);
  const all=[...FLAT.map(([id,l,i])=>({g:'Views',l,i,go:id})),...CHARS.map(c=>({g:'Characters',l:c.name,c,go:'postac-'+c.id,s:EL[c.el].n+' · '+WT[c.w]})),
   ...Object.entries(BOOKS).map(([k,[n,d]])=>({g:'Materials',l:'Teachings of '+n,i:'book',go:'planer',s:d.map(x=>DAYS[x].slice(0,3)).join(', ')+', Sun'})),
   {g:'Actions',l:'Toggle light / dark theme',i:'sun',act:'theme'},{g:'Actions',l:'Switch to mini mode',i:'pip',act:'mini'},{g:'Actions',l:'Show keyboard shortcuts',i:'keyboard',act:'keys'}];
  return (q?all.filter(x=>norm(x.l+' '+(x.s||'')).includes(q)):all.filter(x=>x.g==='Views'||x.g==='Actions')).slice(0,40)}
function palRender(){const it=palItems();UI.pit=it;UI.pi=Math.max(0,Math.min(UI.pi,it.length-1));let g='';
  $('#palres').innerHTML=it.length?it.map((x,i)=>{const h=x.g!==g?`<div class="gl">${x.g}</div>`:'';g=x.g;return h+`<button class="it" role="option" data-act="palgo" data-i="${i}" aria-selected="${i===UI.pi}">${x.c?avatar(x.c,28):ic(x.i)}<span>${esc(x.l)}</span>${x.s?`<span class="faint" style="margin-left:auto">${x.s}</span>`:''}</button>`}).join(''):`<div class="empty">${ic('search')}<div>No results for “${esc(UI.pq)}”</div></div>`;
  const s=$('#palres [aria-selected=true]');s&&s.scrollIntoView({block:'nearest'})}
function palGo(i){const x=UI.pit[i];if(!x)return;closeOvl();if(x.go)go(x.go);else ACT[x.act]()}

/* ---------- actions ---------- */
Object.assign(ACT,{
 close:closeOvl,ovlbg:(a,e)=>{if(e.target===a)closeOvl()},
 palette,palgo:a=>palGo(+a.dataset.i),
 keys:()=>modal('Keyboard shortcuts',keysTable()+`<p class="faint" style="margin:14px 0 0">Shortcuts work when the cursor is not in a text field.</p>`,'',{w:520}),
 theme:()=>{S.theme=app.dataset.theme==='dark'?'light':'dark';save();render();toast(S.theme==='dark'?'Dark theme':'Light theme',S.theme==='dark'?'moon':'sun')},
 mini:()=>{if(route().v==='mini'){setPreset(DEMO.prev==='mini'?'auto':DEMO.prev);go('panel')}else{DEMO.prev=DEMO.p;setPreset('mini');go('mini')}},
 notifdd:()=>{UI.dd=!UI.dd;ddRender();$('#top [data-act=notifdd]')?.setAttribute('aria-expanded',UI.dd)},
 readall:()=>{NOTIFS.forEach(n=>S.read[n.id]=true);save();render();ddRender();toast('Marked all as read')},
 nopen:a=>{const n=NOTIFS.find(x=>x.id===a.dataset.id);S.read[n.id]=true;save();UI.dd=false;ddRender();go(NGO[n.t][0])},
 more:()=>modal('All views',`<div class="list">${[...NAVL,['ustawienia','Settings','gear']].map(([id,t,i])=>`<a class="li" href="#${id}" data-act="close" style="text-decoration:none">${ic(i).replace('<svg','<svg style="width:20px;height:20px;color:var(--gold)"')}<span style="flex:1">${t}</span>${ic('chev').replace('<svg','<svg style="width:16px;height:16px;color:var(--ink3)"')}</a>`).join('')}</div>`,'',{sheet:1}),
 sw:a=>{const g=a.dataset.g,k=a.dataset.k;if(g==='ob'){UI.ob[k]=!UI.ob[k]}else if(g){S[g][k]=!S[g][k]}else if(k==='motion'){S.motion=S.motion==='off'?'on':'off'}else S[k]=!S[k];save();render()},
 set:a=>{S[a.dataset.k]=a.dataset.v;save();if(a.dataset.k==='layout')setPreset({full:'full',half:'half',mini:'mini'}[a.dataset.v]);render();toast('Setting saved')},
 /* onboarding */
 ob:a=>{UI.ob.step=+a.dataset.s;render()},
 obconnect:()=>{UI.ob.st='load';render();setTimeout(()=>{UI.ob.st='found';render()},1100)},
 oblay:a=>{UI.ob.layout=a.dataset.v;render()},
 obw:a=>{const k=a.dataset.k,w=UI.ob.w;UI.ob.w=w.includes(k)?w.filter(x=>x!==k):[...w,k];render()},
 obdone:a=>{const o=UI.ob,skip=a.dataset.skip;S.onboarded=true;S.uid=(!skip&&o.uid.length===9)?o.uid:'712345678';S.server=SRV[S.uid[0]]||'Europe';
   if(!skip){S.layout=o.layout;S.hidden=S.widgets.filter(w=>!o.w.includes(w));Object.keys(S.nset).forEach(k=>S.nset[k]=o.notif&&k!=='abyss')}
   save();if(!skip&&o.layout!=='full'){setPreset(o.layout)}go(!skip&&o.layout==='mini'?'mini':'panel');setTimeout(()=>toast('Profile connected – 24 characters imported'),60)},
 /* panel */
 edit:()=>{UI.edit=!UI.edit;render()},
 wmove:a=>{const l=S.widgets,i=l.indexOf(a.dataset.id),j=i+ +a.dataset.d;if(j<0||j>=l.length)return;[l[i],l[j]]=[l[j],l[i]];save();render()},
 whide:a=>{const id=a.dataset.id;S.hidden=S.hidden.includes(id)?S.hidden.filter(x=>x!==id):[...S.hidden,id];save();render()},
 ruse:a=>{const n=+a.dataset.n,c=resinNow();if(c<n){toast('Not enough resin','alert');return}setResin(c-n);render();toast(`Used ${n} resin`)},
 redit:()=>modal('Adjust resin',`<div class="field"><label for="rval">Current resin (0–200)</label><input class="inp" id="rval" type="number" min="0" max="200" value="${resinNow()}" autofocus></div><p class="faint">Enter the value shown in the game – the counter will adjust the time until full.</p>`,`<button class="btn ghost" data-act="close">Cancel</button><button class="btn pri" data-act="rsave">Save</button>`,{w:420}),
 rsave:()=>{const v=+$('#rval').value;if(isNaN(v)||v<0||v>200){$('#rval').classList.add('err');return}setResin(Math.round(v));closeOvl();render();toast('Resin updated')},
 daily:a=>{const i=+a.dataset.i;S.dailies[i]=!S.dailies[i];if(!S.dailies.every(Boolean))S.claimed=false;save();render()},
 claim:()=>{S.claimed=true;save();render();toast('Daily reward claimed: 60 Primogems','primo')},
 expclaim:()=>{const n=Date.now();S.exp.forEach(e=>{if(e.end<=n)e.end=n+20*3600000});save();render();toast('Characters sent on expeditions')},
 calx:a=>{const x=CALX[a.dataset.id],live=x.sd<=new Date();modal(x.n,`<div class="row wrapr" style="margin-bottom:12px"><span class="tag el" style="--c:var(--${x.c})">${x.t==='banner'?'Banner':'Event'}</span>${live?'<span class="tag ok">Live</span>':'<span class="tag">Upcoming</span>'}${x.p?`<span class="tag gold">Progress: ${x.p}</span>`:''}</div><p class="muted" style="margin-top:0">${x.d}</p><dl class="kv"><dt>Start</dt><dd>${fdl(x.sd)}</dd><dt>End</dt><dd>${fdl(x.ed)}</dd><dt>${live?'Time left':'Starts in'}</dt><dd>${dur((live?x.ed:x.sd)-Date.now())}</dd></dl>`,
   `<button class="btn ghost" data-act="close">Close</button><button class="btn pri" data-act="remind" data-id="${x.id}" data-close="1">${ic('bell')}${S.remind[x.id]?'Turn off reminder':'Remind me'}</button>`,{w:520})},
 remind:a=>{const id=a.dataset.id;S.remind[id]=!S.remind[id];save();if(a.dataset.close)closeOvl();render();toast(S.remind[id]?'Reminder set for the day before it ends':'Reminder turned off','bell')},
 calf:a=>{UI.cal[a.dataset.k]=!UI.cal[a.dataset.k];render()},
 /* characters */
 cfel:a=>{const e=a.dataset.e,l=UI.cf.el;UI.cf.el=l.includes(e)?l.filter(x=>x!==e):[...l,e];render()},
 cfown:()=>{UI.cf.own=!UI.cf.own;render()},
 cfclear:()=>{UI.cf={q:'',el:[],w:'',r:'',own:false,sort:UI.cf.sort};render()},
 sync:a=>{a.disabled=true;a.innerHTML='<span class="spin"></span>Syncing…';setTimeout(()=>{render();toast('Data is up to date – no changes since the last sync','refresh')},900)},
 ctab:a=>{UI.ctab=a.dataset.t;render()},
 tstep:a=>{const id=a.dataset.id,o=OWN[id],i=+a.dataset.i;const t=UI.tg[id]||[...(o?o[2]:[1,1,1])];t[i]=Math.max(o?o[2][i]:1,Math.min(10,t[i]+ +a.dataset.d));UI.tg[id]=t;render()},
 tgoal:a=>{const id=a.dataset.id,o=OWN[id],t=UI.tg[id];let mora=0,bk=0;t.forEach((v,i)=>{for(let l=o[2][i];l<v;l++){mora+=TCOST[l-1][0];bk+=TCOST[l-1][1]}});
   addGoal({char:id,what:`Talents ${o[2].join('/')} → ${t.join('/')}`,mats:[['mora','Mora',mora],['book','Philosophies of '+BOOKS[CH[id].book][0],bk],['enemy','Enemy drops',bk*2],['wboss','Weekly boss material',Math.ceil(bk/6)]]});delete UI.tg[id]},
 tobuild:a=>{S.buildChar=a.dataset.id;save();go('kreator')},
 toteam:a=>{const id=a.dataset.id;if(!S.team.includes(id)){if(S.team.length>=4)S.team[3]=id;else S.team.push(id)}save();go('druzyna');setTimeout(()=>toast(`${CH[id].name} added to team`),50)},
 /* build editor */
 slot:a=>{const s=a.dataset.s,id=S.buildChar,eq=equipOf(id),l=ARTS.filter(x=>x.slot===s).sort((x,y)=>cvOf(y)-cvOf(x));
   modal(`Choose: ${SLOTS.find(x=>x[0]===s)[1]}`,`<div class="list">${l.map(x=>`<div class="li"><span class="aico" style="width:36px;height:36px;border-radius:9px;display:grid;place-items:center;background:linear-gradient(160deg,#6d5a2c,#2e2614);color:#f2d48e;flex:none">${ic(s).replace('<svg','<svg style="width:20px;height:20px"')}</span><div style="flex:1"><b style="font-size:14px">${stName(x.main,x.del)} ${fmtSt(x.main,MAINV[x.main])}</b><div class="faint">${SETS[x.set][0]} · ${x.subs.map(([k,v])=>stName(k)+' +'+fmtSt(k,v)).join(', ')}</div></div>${cvTag(cvOf(x))}${eq[s]===x.id?'<span class="tag ok">Equipped</span>':`<button class="btn sm" data-act="equip" data-s="${s}" data-id="${x.id}">Equip</button>`}</div>`).join('')}</div>`,'',{w:720})},
 equip:a=>{equipOf(S.buildChar)[a.dataset.s]=a.dataset.id;save();closeOvl();render();toast('Artifact equipped – stats recalculated')},
 bsave:()=>{const id=S.buildChar;S.saved[id]={eq:{...equipOf(id)},w:S.weap[id]??0};save();render();toast('Build saved – later changes will be compared with it','save')},
 brestore:()=>{const id=S.buildChar,sv=S.saved[id];S.equip[id]={...sv.eq};S.weap[id]=sv.w;save();render();toast('Saved build restored','undo')},
 bauto:()=>{S.equip[S.buildChar]=bestFor(S.buildChar);save();render();toast('Best-rated artifacts selected','wand')},
 /* artifacts */
 asel:a=>{UI.asel=a.dataset.id;render()},
 afslot:a=>{UI.af.slot=a.dataset.v;render()},aflock:()=>{UI.af.lock=!UI.af.lock;render()},
 alock:a=>{const x=artById[a.dataset.id];S.lock[x.id]=!isLock(x);if(S.lock[x.id])delete S.trash[x.id];save();render();toast(S.lock[x.id]?'Artifact locked':'Artifact unlocked',S.lock[x.id]?'lock':'unlock')},
 atrash:a=>{const id=a.dataset.id;S.trash[id]=!S.trash[id];save();render();toast(S.trash[id]?'Marked to discard':'Mark removed')},
 /* planner */
 addgoal:a=>{const own=CHARS.filter(c=>OWN[c.id]),pre=a.dataset.id||own[0].id;
   modal('New progression goal',`<div class="col" style="gap:14px"><div class="field"><label for="gchar">Character</label><select class="sel" id="gchar">${own.map(c=>`<option value="${c.id}" ${c.id===pre?'selected':''}>${c.name}</option>`).join('')}</select></div>
   <div class="field"><label for="gtype">What do you want to upgrade?</label><select class="sel" id="gtype"><option value="lvl">Character level</option><option value="tal">Talents</option><option value="wpn">Weapon level</option></select></div>
   <div class="grid g2"><div class="field"><label for="gfrom">From level</label><input class="inp" id="gfrom" type="number" min="1" max="90" value="70"></div><div class="field"><label for="gto">To level</label><input class="inp" id="gto" type="number" min="1" max="90" value="90"></div></div><span class="hint" id="gerr" aria-live="polite"></span></div>`,
   `<button class="btn ghost" data-act="close">Cancel</button><button class="btn pri" data-act="gsave">${ic('plus')}Add goal</button>`,{w:480})},
 gsave:()=>{const id=$('#gchar').value,t=$('#gtype').value,f=+$('#gfrom').value,to=+$('#gto').value,mx=t==='tal'?10:90;
   if(!(f>=1&&to<=mx&&to>f)){const e=$('#gerr');e.className='hint err';e.textContent=`The target level must be higher than the current one (max ${mx}).`;return}
   const c=CH[id],k=(to-f)/(t==='tal'?3:20),b=BOOKS[c.book][0];
   const mats=t==='lvl'?[['mora','Mora',Math.round(420000*k)],['gem',`${EL[c.el].n} gemstone (large)`,Math.ceil(6*k)],['spec',`${c.region} specialty`,Math.ceil(60*k)],['enemy','Enemy drops',Math.ceil(36*k)],['boss','World boss material',Math.ceil(20*k)]]
    :t==='tal'?[['mora','Mora',Math.round(1400000*k)],['book','Philosophies of '+b,Math.ceil(34*k)],['enemy','Enemy drops',Math.ceil(24*k)],['wboss','Weekly boss material',Math.ceil(4*k)]]
    :[['mora','Mora',Math.round(500000*k)],['book','Weapon ascension material',Math.ceil(20*k)],['enemy','Enemy drops',Math.ceil(30*k)]];
   closeOvl();addGoal({char:id,what:`${{lvl:'Level',tal:'Talents',wpn:'Weapon'}[t]} ${f} → ${to}`,mats})},
 rmgoal:a=>{S.goals=S.goals.filter(x=>x!==a.dataset.id);save();render();toast('Goal removed','trash')},
 /* map */
 mreg:a=>{const r=a.dataset.r,M=UI.map;M.reg=r;M.sel=null;if(r==='all')M.vb=[0,0,1000,640];else{const g=MAPR.find(x=>x.id===r),w=Math.max(g.rx*2.9,g.ry*2.9/.64);M.vb=[g.cx-w/2,g.cy-w*.32,w,w*.64]}render()},
 mcat:a=>{UI.map.cats[a.dataset.k]=!UI.map.cats[a.dataset.k];render()},
 mhide:()=>{UI.map.hide=!UI.map.hide;render()},
 mzoom:a=>zoomMap(+a.dataset.z),
 mk:a=>{if(UI.map.drag)return;UI.map.sel=UI.map.sel===a.dataset.id?null:a.dataset.id;render()},
 msel:()=>{UI.map.sel=null;render()},
 mtoggle:()=>{const m=MKS.find(x=>x.id===UI.map.sel);S.col[m.id]=!isDone(m);save();render();toast(S.col[m.id]?'Marked as collected':'Mark removed')},
 /* wishes */
 wfil:a=>{UI.wfil=a.dataset.v;render()},
 wimport:()=>modal('Import wish history',`<ol style="margin:0 0 16px;padding-left:20px;line-height:1.8"><li>In the game, open the Wish menu and select <b>History</b>.</li><li>Copy the history page address (it contains the <code>authkey</code> parameter).</li><li>Paste the address below and click “Import”.</li></ol><div class="field"><label for="wurl">Wish history URL</label><input class="inp" id="wurl" placeholder="https://…" autocomplete="off"><span class="hint" id="werr" aria-live="polite">The link is valid for 24 hours and gives no access to your account.</span></div>`,
   `<button class="btn ghost" data-act="close">Cancel</button><button class="btn pri" data-act="wdo">${ic('upload')}Import</button>`,{w:540}),
 wdo:()=>{const v=$('#wurl').value.trim(),e=$('#werr');if(!/^https?:\/\/\S+authkey=/.test(v)){$('#wurl').classList.add('err');e.className='hint err';e.textContent='This does not look like a wish history link – the authkey parameter is missing.';return}closeOvl();toast('History imported – 0 new wishes since the last import','upload')},
 /* team */
 tel:a=>{UI.tel=a.dataset.e;render()},
 tadd:a=>{const id=a.dataset.id,t=S.team;if(t.includes(id)){S.team=t.filter(x=>x!==id)}else if(t.length>=4){toast('The team is full – remove a character to add a new one','alert');return}else t.push(id);save();render()},
 trm:a=>{S.team.splice(+a.dataset.i,1);save();render()},
 tclear:()=>{S.team=[];save();render()},
 tsave:()=>{S.teams.push({n:'My team '+(S.teams.length+1),m:[...S.team]});save();render();toast('Team saved','save')},
 tload:a=>{const p=[...TEAM_PRESETS,...S.teams][+a.dataset.i];S.team=[...p.m];save();render();toast(`Loaded: ${p.n}`)},
 /* abyss */
 afl:a=>{UI.afl=a.dataset.v;render()},
 astar:a=>{S.stars[a.dataset.k]=+a.dataset.n;save();render()},
 ateam:a=>{const k=a.dataset.k;modal('Choose a team',`<div class="list">${TEAM_PRESETS.map((p,i)=>`<div class="li"><div class="avastack">${p.m.map(id=>avatar(CH[id],34)).join('')}</div><span style="flex:1;font-size:14px">${p.n}</span><button class="btn sm ${ateamOf(...k.split('-').map(Number))===i?'pri':''}" data-act="ateamset" data-k="${k}" data-i="${i}">Choose</button></div>`).join('')}</div>`,'',{w:560})},
 ateamset:a=>{S.ateam[a.dataset.k]=+a.dataset.i;save();closeOvl();render();toast('Team assigned')},
 /* achievements */
 acat:a=>{UI.acat=a.dataset.c;render()},afil:a=>{UI.afil=a.dataset.v;render()},
 ach:a=>{const c=a.dataset.c,i=+a.dataset.i,it=ACH_CATS.find(x=>x[0]===c)[3][i];S.ach[c+'-'+i]=!achDone(c,i,it);save();render();if(S.ach[c+'-'+i])toast(`Earned: ${it[0]} (+${it[2]} Primogems)`,'trophy')},
 /* notifications */
 nfil:a=>{UI.nfil=a.dataset.v;render()},
 /* settings */
 export:async()=>{try{await navigator.clipboard.writeText(JSON.stringify(S,null,1));toast('Data copied to clipboard','copy')}catch(e){toast('The browser blocked the clipboard','alert')}},
 logout:()=>modal('Sign out?','<p class="muted" style="margin:0">The player profile connection will be removed from this device. Your settings and progress stay saved.</p>',`<button class="btn ghost" data-act="close">Cancel</button><button class="btn pri" data-act="dologout">${ic('logout')}Sign out</button>`,{w:440}),
 dologout:()=>{S.onboarded=false;save();closeOvl();UI.ob={...UI.ob,step:1,uid:'',st:'idle'};go('start')},
 wipe:()=>modal('Clear local data?','<p class="muted" style="margin:0">This deletes settings, goals, map marks and saved builds. It cannot be undone.</p>',`<button class="btn ghost" data-act="close">Cancel</button><button class="btn pri" style="background:var(--bad);border-color:var(--bad);color:#fff" data-act="dowipe">${ic('trash')}Clear data</button>`,{w:460}),
 dowipe:()=>{try{localStorage.removeItem(KEY)}catch(e){}S=DEF();closeOvl();UI.ob={...UI.ob,step:1,uid:'',st:'idle'};go('start')}
});
function addGoal(g){g.id='x'+Date.now();S.xgoals.push(g);S.goals.push(g.id);save();if(route().v==='planer')render();toast(`Goal added: ${CH[g.char].name} – ${g.what}`,'list')}

Object.assign(INP,{
 cfq:el=>{UI.cf.q=el.value;render()},
 palq:el=>{UI.pq=el.value;UI.pi=0;palRender()},
 obuid:el=>{const v=el.value.replace(/\s/g,'');UI.ob.uid=v;render()},
 aq:el=>{UI.aq=el.value;render()},
 rth:el=>{S.resinTh=+el.value;$('#rthv').textContent=el.value;save()},
 wt:el=>{UI.wt=+el.value;render()}});
Object.assign(CHG,{
 cfw:el=>{UI.cf.w=el.value;render()},cfr:el=>{UI.cf.r=el.value;render()},cfs:el=>{UI.cf.sort=el.value;render()},
 bchar:el=>{S.buildChar=el.value;save();render()},bweap:el=>{S.weap[S.buildChar]=+el.value;save();render()},
 afset:el=>{UI.af.set=el.value;render()},afmain:el=>{UI.af.main=el.value;render()},afsort:el=>{UI.af.sort=el.value;render()}});

/* ---------- map: pan and zoom ---------- */
function zoomMap(z,cx,cy){const v=UI.map.vb,w=Math.max(220,Math.min(1600,v[2]*z)),h=w*.64;cx=cx??v[0]+v[2]/2;cy=cy??v[1]+v[3]/2;
  const fx=(cx-v[0])/v[2],fy=(cy-v[1])/v[3];UI.map.vb=[cx-fx*w,cy-fy*h,w,h];render()}
function initMap(){const svg=$('#map');if(!svg)return;let st=null;
  const mv=e=>{if(!st)return;const r=svg.getBoundingClientRect(),v=st.vb,s=Math.max(v[2]/r.width,v[3]/r.height),dx=(e.clientX-st.x)*s,dy=(e.clientY-st.y)*s;
    if(Math.abs(e.clientX-st.x)+Math.abs(e.clientY-st.y)>4){st.m=true;svg.classList.add('drag')}if(!st.m)return;UI.map.vb=[v[0]-dx,v[1]-dy,v[2],v[3]];svg.setAttribute('viewBox',UI.map.vb.map(x=>x.toFixed(1)).join(' '))};
  const up=()=>{window.removeEventListener('pointermove',mv);svg.classList.remove('drag');if(st&&st.m){UI.map.drag=true;setTimeout(()=>UI.map.drag=false,0)}st=null};
  svg.addEventListener('pointerdown',e=>{if(e.button)return;st={x:e.clientX,y:e.clientY,vb:[...UI.map.vb],m:false};window.addEventListener('pointermove',mv);window.addEventListener('pointerup',up,{once:true})});
  svg.addEventListener('wheel',e=>{e.preventDefault();const r=svg.getBoundingClientRect(),v=UI.map.vb,s=Math.max(v[2]/r.width,v[3]/r.height),ox=(r.width-v[2]/s)/2,oy=(r.height-v[3]/s)/2;
    zoomMap(e.deltaY>0?1.2:1/1.2,v[0]+(e.clientX-r.left-ox)*s,v[1]+(e.clientY-r.top-oy)*s)},{passive:false})}

/* ---------- global events ---------- */
app.addEventListener('click',e=>{const a=e.target.closest('[data-act]');
  if(UI.dd&&!e.target.closest('.dd')&&!(a&&a.dataset.act==='notifdd')){UI.dd=false;ddRender()}
  if(a&&app.contains(a)){const f=ACT[a.dataset.act];if(f){if(a.tagName!=='A')e.preventDefault();f(a,e)}return}
  const g=e.target.closest('[data-go]');if(g)go(g.dataset.go)});
app.addEventListener('input',e=>{const f=INP[e.target.dataset.inp];f&&f(e.target)});
app.addEventListener('change',e=>{const f=CHG[e.target.dataset.chg];f&&f(e.target)});
document.addEventListener('keydown',e=>{const t=e.target,typing=/INPUT|TEXTAREA|SELECT/.test(t.tagName);
  if(t.id==='palq'){if(e.key==='ArrowDown'){UI.pi=Math.min(UI.pi+1,UI.pit.length-1);palRender();e.preventDefault()}else if(e.key==='ArrowUp'){UI.pi=Math.max(UI.pi-1,0);palRender();e.preventDefault()}else if(e.key==='Enter'){palGo(UI.pi);e.preventDefault()}else if(e.key==='Escape')closeOvl();return}
  if(t.id==='rval'&&e.key==='Enter'){ACT.rsave();return}
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();if(route().v!=='start')palette();return}
  if(e.key==='Escape'){if($('#ovl').innerHTML){closeOvl();return}if(UI.dd){UI.dd=false;ddRender();return}if(UI.map.sel){UI.map.sel=null;render()}return}
  if(typing||e.ctrlKey||e.metaKey||route().v==='start')return;
  if(e.altKey&&/^Digit[1-9]$/.test(e.code)){const x=NAVL[+e.code.slice(5)-1];if(x){e.preventDefault();go(x[0])}return}
  if(e.altKey||$('#ovl').innerHTML)return;
  if(e.key==='/'){e.preventDefault();palette()}else if(e.key==='?')ACT.keys();else if(e.key==='m'||e.key==='M')ACT.mini();else if(e.key==='t'||e.key==='T')ACT.theme()});
window.addEventListener('hashchange',()=>{closeOvl();render()});
matchMedia('(prefers-color-scheme: light)').addEventListener?.('change',()=>{if(S.theme==='system')render()});

/* ---------- demo toolbar: resolutions ---------- */
const PRE={auto:null,full:[1920,1080],half:[960,1080],mini:[360,640],phone:[390,844]};
const DEMO={p:'auto',prev:'auto'};const stage=$('#stage'),holder=$('#holder'),frame=$('#frame');
function fit(){const fx=new URLSearchParams(location.search).get('fw');if(fx){const fh=+new URLSearchParams(location.search).get('fh');stage.classList.remove('auto');frame.style.cssText=`width:${fx}px;height:${fh}px;border-radius:0;box-shadow:none`;holder.style.cssText=`position:absolute;left:0;top:0;width:${fx}px;height:${fh}px`;return}
  const p=PRE[DEMO.p];stage.classList.toggle('auto',!p);
  if(!p){holder.removeAttribute('style');frame.removeAttribute('style');$('#dsize').textContent=`${frame.clientWidth} × ${frame.clientHeight} px`;return}
  const[w,h]=p,sw=stage.clientWidth-32,sh=stage.clientHeight-32,s=Math.min(1,sw/w,sh/h);
  frame.style.cssText=`width:${w}px;height:${h}px;transform:scale(${s})`;
  holder.style.cssText=`width:${w*s}px;height:${h*s}px;left:${(stage.clientWidth-w*s)/2}px;top:${(stage.clientHeight-h*s)/2}px`;
  $('#dsize').textContent=`${w} × ${h} px · scale ${Math.round(s*100)}%`}
function setPreset(p){DEMO.p=p;$$('#dseg button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.p===p));fit()}
$('#dseg').addEventListener('click',e=>{const b=e.target.closest('button');if(b)setPreset(b.dataset.p)});
$('#dviews').addEventListener('click',()=>{const V=[['start','W01','Onboarding (3 steps)'],['panel','W02','Dashboard with widgets'],['postacie','W03','Character list'],['postac-furina','W04','Character details'],['kreator','W05','Build editor'],['artefakty','W06','Artifact manager'],['planer','W07','Ascension planner'],['mapa','W08','Interactive map'],['wisze','W09','Wish tracker'],['kalendarz','W10','Event calendar'],['druzyna','W11','Team builder'],['otchlan','W12','Spiral Abyss'],['osiagniecia','W13','Achievements'],['powiadomienia','W14','Notifications'],['mini','W15','Mini mode'],['ustawienia','W16','Settings']];
  modal('Prototype view map',`<p class="muted" style="margin-top:0">Click to jump straight to a view. Also available: search palette (Ctrl+K), notification list (bell) and dialogs.</p><div class="grid g2">${V.map(([h,n,t])=>`<a class="li" href="#${h}" data-act="close" style="text-decoration:none;border:1px solid var(--line);border-radius:10px;padding:10px 12px"><span class="tag gold">${n}</span><span style="font-size:14px">${t}</span></a>`).join('')}</div>`,'',{w:680})});
$('#dreset').addEventListener('click',()=>{S.onboarded=false;save();UI.ob={...UI.ob,step:1,uid:'',st:'idle'};setPreset('auto');go('start')});
const ro=new ResizeObserver(fit);ro.observe(stage);

/* ---------- documentation modes: ?shot (no demo bar), ?wire (wireframe), ?theme=, ?act= ---------- */
const QP=new URLSearchParams(location.search);
if(QP.has('shot'))document.body.classList.add('shot');
if(QP.has('wire'))app.classList.add('wf');
if(QP.get('theme'))S.theme=QP.get('theme');
if(QP.has('onb')){S.onboarded=false;UI.ob.step=+QP.get('onb')||1;if(UI.ob.step>1)UI.ob.uid=QP.get('uid')||'712345678'}
render();fit();
if(QP.get('act'))setTimeout(()=>{QP.get('act').split(',').forEach((x,i)=>setTimeout(()=>{const a=document.querySelector(`[data-act="${x}"]`)||document.querySelector(x);a&&a.dispatchEvent(new MouseEvent('click',{bubbles:true}))},i*250))},300);
