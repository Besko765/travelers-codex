/* ===== Prototype sample data (fictional player account) ===== */
const rng=(s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296})(20261215);
const pickR=a=>a[Math.floor(rng()*a.length)];

const EL={
  pyro:{n:'Pyro',pl:'fire'},hydro:{n:'Hydro',pl:'water'},anemo:{n:'Anemo',pl:'wind'},electro:{n:'Electro',pl:'electricity'},
  dendro:{n:'Dendro',pl:'nature'},cryo:{n:'Cryo',pl:'ice'},geo:{n:'Geo',pl:'earth'}};
const WT={sword:'Sword',claymore:'Claymore',polearm:'Polearm',bow:'Bow',catalyst:'Catalyst'};
const ROLE={dps:'Main DPS',sub:'Sub DPS',sup:'Support',heal:'Healer',shield:'Shielder'};

const CHARS=[
 ['hu-tao','Hu Tao','pyro','polearm',5,'dps','Liyue','Diligence'],
 ['diluc','Diluc','pyro','claymore',5,'dps','Mondstadt','Resistance'],
 ['arlecchino','Arlecchino','pyro','polearm',5,'dps','Fontaine','Order'],
 ['yoimiya','Yoimiya','pyro','bow',5,'dps','Inazuma','Transience'],
 ['bennett','Bennett','pyro','sword',4,'heal','Mondstadt','Resistance'],
 ['xiangling','Xiangling','pyro','polearm',4,'sub','Liyue','Diligence'],
 ['furina','Furina','hydro','sword',5,'sub','Fontaine','Justice'],
 ['neuvillette','Neuvillette','hydro','catalyst',5,'dps','Fontaine','Equity'],
 ['yelan','Yelan','hydro','bow',5,'sub','Liyue','Prosperity'],
 ['kokomi','Kokomi','hydro','catalyst',5,'heal','Inazuma','Transience'],
 ['xingqiu','Xingqiu','hydro','sword',4,'sub','Liyue','Gold'],
 ['kazuha','Kazuha','anemo','sword',5,'sup','Inazuma','Diligence'],
 ['venti','Venti','anemo','bow',5,'sup','Mondstadt','Ballad'],
 ['xiao','Xiao','anemo','polearm',5,'dps','Liyue','Prosperity'],
 ['sucrose','Sucrose','anemo','catalyst',4,'sup','Mondstadt','Freedom'],
 ['raiden','Raiden Shogun','electro','polearm',5,'dps','Inazuma','Light'],
 ['yae','Yae Miko','electro','catalyst',5,'sub','Inazuma','Light'],
 ['fischl','Fischl','electro','bow',4,'sub','Mondstadt','Ballad'],
 ['kuki','Kuki Shinobu','electro','sword',4,'heal','Inazuma','Elegance'],
 ['nahida','Nahida','dendro','catalyst',5,'sub','Sumeru','Ingenuity'],
 ['alhaitham','Alhaitham','dendro','sword',5,'dps','Sumeru','Ingenuity'],
 ['collei','Collei','dendro','bow',4,'sub','Sumeru','Praxis'],
 ['ganyu','Ganyu','cryo','bow',5,'dps','Liyue','Diligence'],
 ['ayaka','Kamisato Ayaka','cryo','sword',5,'dps','Inazuma','Elegance'],
 ['shenhe','Shenhe','cryo','polearm',5,'sup','Liyue','Prosperity'],
 ['layla','Layla','cryo','sword',4,'shield','Sumeru','Ingenuity'],
 ['zhongli','Zhongli','geo','polearm',5,'shield','Liyue','Gold'],
 ['navia','Navia','geo','claymore',5,'dps','Fontaine','Order'],
 ['noelle','Noelle','geo','claymore',4,'shield','Mondstadt','Resistance'],
].map(([id,name,el,w,r,role,region,book],i)=>({id,name,el,w,r,role,region,book,
  hp:Math.round((r==5?14500:11000)+((i*977)%2600)),atk:Math.round((r==5?300:230)+((i*53)%60)),def:Math.round((r==5?780:650)+((i*41)%160))}));
const CH=Object.fromEntries(CHARS.map(c=>[c.id,c]));

/* owned characters: [level, constellation, [attack, skill, burst], friendship] */
const OWN={
 'hu-tao':[90,1,[10,10,10],10],furina:[80,0,[1,8,8],7],kazuha:[90,0,[1,6,6],10],nahida:[90,2,[6,8,8],10],raiden:[90,2,[6,9,10],10],
 bennett:[80,6,[1,9,10],10],xiangling:[80,6,[1,6,9],10],xingqiu:[80,6,[1,9,9],10],yelan:[90,0,[1,9,9],8],fischl:[80,6,[6,8,8],10],
 zhongli:[90,0,[1,8,6],10],ganyu:[90,0,[10,8,8],10],ayaka:[80,0,[8,6,8],6],sucrose:[70,6,[1,6,6],10],neuvillette:[90,1,[10,9,8],9],
 navia:[80,0,[9,9,6],5],kuki:[70,4,[1,6,6],6],collei:[60,3,[1,1,1],4],layla:[70,2,[1,6,6],5],noelle:[70,6,[6,6,6],10],
 diluc:[80,1,[6,6,6],10],venti:[80,0,[1,6,6],8],yoimiya:[80,0,[8,6,6],6],xiao:[80,0,[8,8,6],8]};

const BOOKS={
 Freedom:['Freedom',[1,4]],Resistance:['Resistance',[2,5]],Ballad:['Ballad',[3,6]],
 Prosperity:['Prosperity',[1,4]],Diligence:['Diligence',[2,5]],Gold:['Gold',[3,6]],
 Transience:['Transience',[1,4]],Elegance:['Elegance',[2,5]],Light:['Light',[3,6]],
 Admonition:['Admonition',[1,4]],Ingenuity:['Ingenuity',[2,5]],Praxis:['Praxis',[3,6]],
 Equity:['Equity',[1,4]],Justice:['Justice',[2,5]],Order:['Order',[3,6]]};
const BOOKREG={Freedom:'Mondstadt',Resistance:'Mondstadt',Ballad:'Mondstadt',Prosperity:'Liyue',Diligence:'Liyue',Gold:'Liyue',
 Transience:'Inazuma',Elegance:'Inazuma',Light:'Inazuma',Admonition:'Sumeru',Ingenuity:'Sumeru',Praxis:'Sumeru',Equity:'Fontaine',Justice:'Fontaine',Order:'Fontaine'};
const DAYS=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

const WEAP={
 sword:[['Mistsplitter Reforged',5,674,'cd',44.1],['Splendor of Tranquil Waters',5,542,'cd',88.2],['Freedom-Sworn',5,608,'em',198],['Favonius Sword',4,454,'er',61.3],['Sacrificial Sword',4,454,'er',61.3],['Iron Sting',4,510,'em',165]],
 claymore:[['Verdict',5,674,'cr',22.1],["Wolf's Gravestone",5,608,'atkP',49.6],['Serpent Spine',4,510,'cr',27.6],['Favonius Greatsword',4,454,'er',61.3]],
 polearm:[['Staff of Homa',5,608,'cd',66.2],['Engulfing Lightning',5,608,'er',55.1],["Crimson Moon's Semblance",5,674,'cr',22.1],['The Catch',4,510,'er',45.9],['Deathmatch',4,454,'cr',36.8]],
 bow:[['Aqua Simulacra',5,542,'cd',88.2],['Elegy for the End',5,608,'er',55.1],['Thundering Pulse',5,608,'cd',66.2],['Favonius Warbow',4,454,'er',61.3],['The Stringless',4,510,'em',165]],
 catalyst:[['A Thousand Floating Dreams',5,542,'em',265],['Tome of the Eternal Flow',5,542,'cd',88.2],["Kagura's Verity",5,608,'cd',66.2],['Sacrificial Fragments',4,454,'em',221],['Prototype Amber',4,510,'hpP',41.3]]};

const ST={hp:'HP',atk:'ATK',def:'DEF',hpP:'HP%',atkP:'ATK%',defP:'DEF%',er:'Energy Recharge',em:'Elemental Mastery',cr:'CRIT Rate',cd:'CRIT DMG',heal:'Healing Bonus',dmg:'DMG Bonus'};
const PCT=new Set(['hpP','atkP','defP','er','cr','cd','heal','dmg']);
const fmtSt=(k,v)=>PCT.has(k)?v.toFixed(1)+'%':Math.round(v).toLocaleString('en-GB');
const stName=(k,el)=>k==='dmg'?(EL[el]?EL[el].n+' ':'')+'DMG Bonus':({hpP:'HP',atkP:'ATK',defP:'DEF'}[k]||ST[k]);

const SETS={
 cw:['Crimson Witch of Flames','2-pc: +15% Pyro DMG. 4-pc: boosts Overloaded, Burning, Vaporize and Melt.'],
 esf:['Emblem of Severed Fate','2-pc: +20% Energy Recharge. 4-pc: increases Elemental Burst DMG by 25% of Energy Recharge.'],
 vv:['Viridescent Venerer','2-pc: +15% Anemo DMG. 4-pc: Swirl lowers enemy RES to that element by 40%.'],
 gt:['Golden Troupe','2-pc: +20% Elemental Skill DMG. 4-pc: an extra +25% while the character is off-field.'],
 mh:['Marechaussee Hunter','2-pc: +15% Normal and Charged Attack DMG. 4-pc: HP changes increase CRIT Rate.'],
 dm:['Deepwood Memories','2-pc: +15% Dendro DMG. 4-pc: lowers enemy Dendro RES by 30%.'],
 bs:['Blizzard Strayer','2-pc: +15% Cryo DMG. 4-pc: higher CRIT Rate against frozen enemies.'],
 no:['Noblesse Oblige','2-pc: +20% Elemental Burst DMG. 4-pc: the burst grants the party +20% ATK.'],
 gd:['Gilded Dreams','2-pc: +80 Elemental Mastery. 4-pc: bonus based on the elements of party members.'],
 hod:['Heart of Depth','2-pc: +15% Hydro DMG. 4-pc: +30% Normal Attack DMG after using a skill.'],
 tf:['Thundering Fury','2-pc: +15% Electro DMG. 4-pc: boosts Electro reactions and shortens skill cooldown.']};

const SLOTS=[['flower','Flower of Life'],['plume','Plume of Death'],['sands','Sands of Eon'],['goblet','Goblet of Eonothem'],['circlet','Circlet of Logos']];
const MAINV={hp:4780,atk:311,hpP:46.6,atkP:46.6,defP:58.3,er:51.8,em:187,dmg:46.6,cr:31.1,cd:62.2,heal:35.9};
const ROLL={cr:[2.7,3.9],cd:[5.4,7.8],atkP:[4.1,5.8],hpP:[4.1,5.8],defP:[5.1,7.3],er:[4.5,6.5],em:[16,23],atk:[14,19],hp:[209,299],def:[16,23]};
const ELS=Object.keys(EL);

const ARTS=(()=>{const out=[];const setk=Object.keys(SETS);
  for(let i=0;i<36;i++){
    const slot=SLOTS[i%5][0];
    const main=slot==='flower'?'hp':slot==='plume'?'atk':slot==='sands'?pickR(['atkP','atkP','hpP','er','em','defP']):slot==='goblet'?pickR(['dmg','dmg','dmg','atkP','hpP','em']):pickR(['cr','cd','cd','atkP','hpP','heal','em']);
    const del=main==='dmg'?pickR(ELS):null;
    const pool=Object.keys(ROLL).filter(k=>k!==main);
    const subs=[];while(subs.length<4){const k=pickR(pool);if(!subs.find(s=>s[0]===k))subs.push([k,0])}
    const rolls=4+5+(rng()<.3?0:-1)+1;
    for(let r=0;r<rolls;r++){const s=r<4?subs[r]:pickR(subs);const[a,b]=ROLL[s[0]];s[1]+=a+(b-a)*rng()}
    subs.forEach(s=>s[1]=PCT.has(s[0])?Math.round(s[1]*10)/10:Math.round(s[1]));
    out.push({id:'a'+i,set:pickR(setk),slot,main,del,subs,lvl:20,lock:rng()<.45,trash:false});
  }return out})();
const cvOf=a=>{let v=0;a.subs.forEach(([k,x])=>{if(k==='cr')v+=2*x;if(k==='cd')v+=x});if(a.main==='cr')v+=0;return Math.round(v*10)/10};
const gradeOf=cv=>cv>=38?['s','Excellent']:cv>=28?['a','Good']:cv>=18?['b','Average']:['c','Weak'];

const MATCOL={mora:'#c9a227',book:'#7a5fc8',boss:'#c0504d',gem:'#3a9fd8',spec:'#5aa469',enemy:'#8a7f6a',crown:'#d6b45a',wboss:'#b65fa8'};
const GOALS=[
 {id:'g1',char:'furina',what:'Level 80 → 90',mats:[['mora','Mora',420000],['gem','Hydro gemstone (large)',6],['spec','Lakelight Lily',60],['enemy','Fluid Ichor',36],['boss','Water That Failed to Transcend',20]]},
 {id:'g2',char:'kazuha',what:'Talents 6/6 → 9/9',mats:[['mora','Mora',1450000],['book','Philosophies of Diligence',36],['enemy','Famed Handguard',24],['wboss','Gilded Scale',4],['crown','Crown of Insight',0]]},
 {id:'g3',char:'nahida',what:'Talents 8/8 → 10/10',mats:[['mora','Mora',1400000],['book','Philosophies of Ingenuity',32],['enemy','Fungal Nucleus',24],['wboss','Puppet Strings',4],['crown','Crown of Insight',2]]}];
const HAVE={'Mora':2186400,'Hydro gemstone (large)':3,'Lakelight Lily':41,'Fluid Ichor':52,'Water That Failed to Transcend':11,'Philosophies of Diligence':14,'Famed Handguard':30,'Gilded Scale':2,'Crown of Insight':1,'Philosophies of Ingenuity':9,'Fungal Nucleus':12,'Puppet Strings':1};
const SRC={mora:'Ley lines, 20 resin / 60,000 Mora',book:'Talent domain, 20 resin',boss:'World boss, 40 resin',gem:'World boss, 40 resin',spec:'Gathering on the map (no resin)',enemy:'Defeating enemies',wboss:'Weekly boss, 60 resin',crown:'Events and reputation'};

const WISH_HIST=[
 ['2026-12-11','Furina','char',5,74,'Character',true],['2026-12-11','Xingqiu','char',4,10,'Character'],['2026-12-02','The Catch','weapon',4,8,'Character'],
 ['2026-11-20','Kuki Shinobu','char',4,9,'Character'],['2026-11-04','Qiqi','char',5,81,'Character',false],['2026-10-21','Navia','char',5,62,'Character',true],
 ['2026-09-30','Neuvillette','char',5,77,'Character',true],['2026-09-02','Diluc','char',5,85,'Character',false],['2026-08-14','Yelan','char',5,48,'Character',true],
 ['2026-07-25','Staff of Homa','weapon',5,63,'Weapon'],['2026-07-09','Ganyu','char',5,79,'Character',true]];
const PITY={char:{now:27,max:90,soft:74,guar:false,label:'Character event'},weap:{now:12,max:80,soft:63,path:'Splendor of Tranquil Waters',pts:1,label:'Weapon event'},std:{now:41,max:90,soft:74,label:'Standard'}};

const NOTIFS=[
 {id:'n1',t:'resin',c:'hydro',i:'moon',h:'Resin almost full',p:'You have 180 / 200 resin. About 2 h 40 min until full.',w:'10 min ago',u:true},
 {id:'n2',t:'exp',c:'anemo',i:'compass',h:'Expeditions finished',p:'3 of 5 characters have returned from expeditions. Claim the rewards in the game.',w:'35 min ago',u:true},
 {id:'n3',t:'event',c:'pyro',i:'flag',h:'Event ends tomorrow',p:'“Winter Archery Tournament” – claim the rewards before it ends.',w:'2 h ago',u:true},
 {id:'n4',t:'abyss',c:'electro',i:'tower',h:'Spiral Abyss resets in 2 days',p:'You are 6 stars short of full rewards this cycle.',w:'5 h ago',u:false},
 {id:'n5',t:'tool',c:'geo',i:'zap',h:'Parametric Transformer ready',p:'You can use the gadget again to transmute materials.',w:'yesterday',u:false},
 {id:'n6',t:'banner',c:'dendro',i:'star',h:'New banner in 15 days',p:'Nahida and Raiden Shogun – plan your wishes now.',w:'yesterday',u:false},
 {id:'n7',t:'sync',c:'gold',i:'refresh',h:'Data synced',p:'Imported 24 characters and 36 artifacts from the UID profile.',w:'2 days ago',u:false}];

const ACH_CATS=[
 ['cuda','Wonders of the World',112,[
   ['On Top of the World','Climb to the highest point in Mondstadt.',10,1],['Voice from the Deep','Discover the sunken temple in Fontaine.',10,1],['Cartographer','Unlock all Teleport Waypoints in Liyue.',20,1],
   ['Shadow Thief','Open 50 chests in a single day.',5,0],['Eternal Wanderer','Walk 1,000 km in total.',20,0],['Night Owl','Collect 30 flowers that only grow at night.',5,1],
   ['Dragon Echo','Find all fragments of the dragon scale.',10,0],['No Map Needed','Discover the hidden island without using markers.',10,0]]],
 ['wsp','Memories of the Heart',52,[['First Cup of Tea','Complete a Hangout with any character.',5,1],['Old Friends','Reach Friendship level 10 with 10 characters.',20,1],['Letters from Afar','Read all the letters in the Fontaine quest.',10,0],['Shared Meal','Cook the favourite dish of 5 characters.',5,0]]],
 ['trud','Mortal Travails',37,[['Last Bastion','Survive a wave of enemies without healing.',10,0],['Fall of a Giant','Defeat a weekly boss in under 60 s.',20,1],['Untouchable','Clear a domain without taking damage.',10,0]]],
 ['zyw','Elemental Specialist',39,[['Steam Power','Trigger 100 Vaporize reactions.',5,1],['Thunderstorm','Trigger 5 Electro-Charged reactions in 2 s.',10,1],['Full Bloom','Create 30 Dendro Cores in one fight.',10,0],['Crystal Wall','Pick up 20 crystals in one fight.',5,0]]],
 ['otch','Spiral Abyss',24,[['Full Stars','Earn 36 stars in one cycle.',20,0],['Swift as the Wind','Clear Floor 12 in under 6 minutes.',20,0],['Persistent','Complete 10 cycles in a row.',10,1]]],
 ['kuch','Chef of Teyvat',30,[['Master of the Pan','Cook 100 dishes.',5,1],['Taste of Childhood','Recreate a recipe from a character’s childhood.',5,0]]]];
const ACH_DONE_BASE={cuda:85,wsp:40,trud:23,zyw:30,otch:18,kuch:26};

const ABYSS=[
 {f:11,ch:[{e1:['Abyssal Lector x2','Pyro Slime x4'],e2:['Ruin Drake','Ruin Grader'],rec1:['hydro','cryo'],rec2:['electro','dendro'],s:3},
          {e1:['Fatui Skirmishers x6'],e2:['Primo Geovishap'],rec1:['anemo','pyro'],rec2:['hydro','electro'],s:3},
          {e1:['Shadowy Husk x3','Hilichurl Rogue'],e2:['Aeonblight Drake'],rec1:['pyro','anemo'],rec2:['cryo','hydro'],s:3}]},
 {f:12,ch:[{e1:['Wayward Hermetic Spiritspeaker'],e2:['Ruin Serpent'],rec1:['pyro','electro'],rec2:['hydro','anemo'],s:3},
          {e1:['Tenebrous Mimesis x2'],e2:['Frost Operative','Thunderhelm Lawachurl'],rec1:['dendro','hydro'],rec2:['pyro','cryo'],s:2},
          {e1:['Experimental Field Generator'],e2:['Secret Source Automaton'],rec1:['pyro','hydro'],rec2:['electro','geo'],s:1}]}];
const ABYSS_HIST=[33,36,34,36,30,0];

const TEAM_PRESETS=[
 {n:'Hu Tao Vaporize',m:['hu-tao','xingqiu','yelan','zhongli']},
 {n:'Nahida Hyperbloom',m:['nahida','furina','kuki','xingqiu']},
 {n:'National Team',m:['raiden','xiangling','xingqiu','bennett']},
 {n:'Ayaka Freeze',m:['ayaka','kazuha','furina','layla']},
 {n:'Neuvillette + Furina',m:['neuvillette','furina','kazuha','zhongli']}];
const RESON={pyro:['Fervent Flames','+25% ATK for the whole party'],hydro:['Soothing Water','+25% Max HP'],cryo:['Shattering Ice','+15% CRIT Rate against frozen enemies'],
 electro:['High Voltage','Electro reactions generate energy particles'],geo:['Enduring Rock','+15% shield strength, +15% DMG while shielded'],
 dendro:['Sprawling Greenery','+50 Elemental Mastery'],anemo:['Impetuous Winds','−5% cooldown, +10% movement speed']};
const REACT=[
 [['pyro','hydro'],'Vaporize','×1.5 – ×2 DMG'],[['pyro','cryo'],'Melt','×1.5 – ×2 DMG'],[['electro','hydro'],'Electro-Charged','damage over time'],
 [['electro','pyro'],'Overloaded','area explosion'],[['electro','cryo'],'Superconduct','−40% Physical RES'],[['dendro','hydro'],'Bloom','Dendro Cores'],
 [['dendro','electro'],'Quicken','Electro and Dendro boost'],[['dendro','pyro'],'Burning','damage over time'],[['cryo','hydro'],'Frozen','immobilises enemies'],
 [['anemo','*'],'Swirl','spreads the element'],[['geo','*'],'Crystallize','crystal shield']];
