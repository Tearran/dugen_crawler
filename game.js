(() => {
"use strict";
const $ = s => document.querySelector(s);
const canvas = $("#game"), ctx = canvas.getContext("2d");
const ui = {status:$("#status"),panel:$("#panel"),title:$("#panel-title"),content:$("#panel-content"),toast:$("#toast"),combat:$("#combat-hud"),combatName:$("#combat-name"),combatHp:$("#combat-hp"),combatFill:$("#combat-fill")};
const SAVE_KEY = "dugen-crawler-save-v2";
const ECONOMY = {merchantMarkup:1.3,resaleRate:0.75};
const THEME = {
 name:"Ashen Keep",
 ground:["#343b32","#3d4438","#484638","#292f2b"],
 path:"#62513d",pathEdge:"#8b7250",
 stone:"#514b43",stoneLight:"#74695a",stoneDark:"#292a27",
 wood:"#493324",woodLight:"#805536",woodDark:"#241b17",
 roof:"#49302b",roofLight:"#75453a",roofDark:"#2b2020",
 grass:"#68734a",grassLight:"#a0a66a",
 player:"#8b633e",skin:"#c99b72",metal:"#aeb8b4",
 fog:"rgba(9,13,15,.22)",glow:"rgba(207,151,83,.13)",
 ui:"#202923",uiBorder:"#a58a61",accent:"#d4b77f",health:"#c92e2e"
};
const SPRITES = {
 ground:[0,0],path:[128,0],player:[256,0],dummy:[384,0],
 inn:[0,128],smith:[128,128],store:[256,128],board:[384,128],
 herb:[0,256],ore:[128,256],torch:[256,256],barrel:[384,256],
 rock:[0,384],well:[128,384],sign:[256,384],stones:[384,384]
};
const spriteSheet = new Image();
let spritesReady = false;
spriteSheet.onload = () => { spritesReady = true; };
spriteSheet.src = "sprites.svg";
const paladinSprite = new Image();
let paladinSpriteReady = false;
paladinSprite.onload = () => { paladinSpriteReady = true; };
paladinSprite.src = "assets/paladin-down.svg";
const DEFINITIONS = {
 tunic:{name:"Cloth tunic",type:"armor",slot:"body",value:80,desc:"Basic travel clothing."},
 leather:{name:"Leather armour",type:"armor",slot:"body",defence:2,value:300,desc:"A simple leather vest."},
 hammer:{name:"Starter hammer",type:"weapon",slot:"weapon",damage:5,value:200,desc:"A dependable work hammer."},
 ring:{name:"Copper ring",type:"trinket",slot:"trinket",value:350,desc:"A small keepsake."},
 heal:{name:"Healing potion",type:"consumable",effect:"heal",value:80,desc:"Restores up to 30 health."},
 focus:{name:"Ability potion",type:"consumable",effect:"energy",value:120,desc:"Restores up to 30 energy."},
 herb:{name:"Wild herb",type:"material",value:30,desc:"A useful gathering material."},
 ore:{name:"Iron ore",type:"material",value:50,desc:"A lump of iron ore."},
 pick:{name:"Mining pick",type:"tool",value:250,desc:"A sturdy tool for gathering ore."},
delivery:{name:"Inn delivery parcel",type:"quest",value:0,desc:"A sealed parcel for the innkeeper."},
 helm:{name:"Steel circlet",type:"armor",slot:"head",value:180,desc:"A light steel headpiece."},
 gloves:{name:"Leather gloves",type:"armor",slot:"hands",value:120,desc:"Reinforced leather gloves."},
 greaves:{name:"Iron greaves",type:"armor",slot:"legs",value:220,desc:"Armoured leg guards."},
 boots:{name:"Ranger boots",type:"armor",slot:"feet",value:150,desc:"Sturdy travel boots."},
 cloak:{name:"Blue travel cloak",type:"armor",slot:"back",value:200,desc:"A blue cloth cloak."},
 shield:{name:"Blue kite shield",type:"armor",slot:"shield",value:250,desc:"A small defensive shield."}
};
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : "item-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2));
const makeItem = (def,owner="player") => ({id:uid(),def,owner});
const freshState = () => ({
 player:{x:0,y:0,hp:100,maxHp:100,energy:60,maxEnergy:60,copper:400},
 inventory:[makeItem("tunic"),makeItem("leather"),makeItem("hammer"),makeItem("helm"),makeItem("gloves"),makeItem("greaves"),makeItem("boots"),makeItem("cloak"),makeItem("shield"),makeItem("ring"),makeItem("heal"),makeItem("heal"),makeItem("heal"),makeItem("focus")],
 equipment:{head:null,body:null,hands:null,legs:null,feet:null,back:null,weapon:null,shield:null,trinket:null},
 merchants:{smith:{gold:5000,stock:[makeItem("leather","smith"),makeItem("hammer","smith")]},store:{gold:3000,stock:[makeItem("heal","store"),makeItem("focus","store"),makeItem("herb","store"),makeItem("ore","store"),makeItem("ring","store"),makeItem("pick","store")]}},
 quests:{intro:false,gear:false,trade:false,dummy:false,ability:false,collect:false,delivery:false,deliveryAccepted:false,usedItem:false,explore:false},
 town:{herbReady:true,oreReady:true,herbReadyAt:0,oreReadyAt:0,dummyHp:100,deliveryCount:0},ledger:[]
});
let state=freshState(),keys={},stick={x:0,y:0,active:false},camera={x:0,y:0},toastTimer=0,selectedTarget=null,lastAttack=0,lastRegenSave=0;
const objects=[
 {x:-4,y:-3,name:"Wayfarer Inn",kind:"inn",building:true,color:"#805b40",w:1.8,h:1.5},
 {x:0,y:-3,name:"Blacksmith",kind:"smith",building:true,color:"#536a78",w:1.8,h:1.5},
 {x:4,y:-3,name:"General Store",kind:"store",building:true,color:"#927448",w:1.8,h:1.5},
 {x:-4,y:2,name:"Task Board",kind:"board"},
 {x:0,y:3,name:"Training Dummy",kind:"dummy"},
 {x:3,y:2,name:"Herb Patch",kind:"herb"},
 {x:5,y:3,name:"Ore Vein",kind:"ore"},
 {x:0,y:7,name:"Dungeon Road",kind:"road"}
];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const RESOURCE_RESPAWN_MS=15000,HP_REGEN_PER_SECOND=1,ENERGY_REGEN_PER_SECOND=2;
function resourceReady(kind){const timeKey=kind+"ReadyAt",readyAt=Number(state.town[timeKey]||0);return readyAt?Date.now()>=readyAt:state.town[kind+"Ready"]!==false}
function money(n){const g=Math.floor(n/10000),s=Math.floor(n%10000/100),c=n%100;return [g?g+"g":"",s?s+"s":"",c?c+"c":""] .filter(Boolean).join(" ")||"0c"}
function toast(msg){ui.toast.textContent=msg;ui.toast.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>ui.toast.classList.remove("show"),2200)}
function save(showMessage=true){try{localStorage.setItem(SAVE_KEY,JSON.stringify({version:2,state}));if(showMessage)toast("Progress saved.");return true}catch(e){toast("Save failed: browser storage is unavailable.");return false}}
function validItem(it){return !!it&&typeof it.id==="string"&&!!DEFINITIONS[it.def]&&typeof it.owner==="string"}
function validateSave(d){
 if(!d||d.version!==2||!d.state) return false;
 const s=d.state,p=s.player;
 if(!p||![p.x,p.y,p.hp,p.maxHp,p.energy,p.maxEnergy,p.copper].every(Number.isFinite)||!Array.isArray(s.inventory)||!s.equipment||!s.merchants||!s.quests||!s.town||!Array.isArray(s.ledger))return false;
 if(!s.inventory.every(validItem))return false;
 for(const slot of ["head","body","hands","legs","feet","back","weapon","shield","trinket"]){if(!(slot in s.equipment)||s.equipment[slot]!==null&&(!validItem(s.equipment[slot])||s.equipment[slot].owner!=="player"||DEFINITIONS[s.equipment[slot].def].slot!==slot))return false}
 for(const shop of ["smith","store"])if(!s.merchants[shop]||!Array.isArray(s.merchants[shop].stock)||!s.merchants[shop].stock.every(validItem)||!Number.isFinite(s.merchants[shop].gold))return false;
 const groups=[s.inventory,...Object.values(s.equipment).filter(Boolean),...s.merchants.smith.stock,...s.merchants.store.stock],ids=new Set();
 for(const it of groups){if(ids.has(it.id))return false;ids.add(it.id)}
 if(s.inventory.some(it=>it.owner!=="player")||Object.values(s.equipment).some(it=>it&&it.owner!=="player")||s.merchants.smith.stock.some(it=>it.owner!=="smith")||s.merchants.store.stock.some(it=>it.owner!=="store"))return false;
 return true;
}
function load(){try{const raw=localStorage.getItem(SAVE_KEY);if(!raw)return;const d=JSON.parse(raw);if(!validateSave(d))throw Error("Invalid save data");state=d.state;for(const slot of ["head","hands","legs","feet","back","shield"])if(!(slot in state.equipment))state.equipment[slot]=null;for(const kind of ["herb","ore"]){const timeKey=kind+"ReadyAt",readyKey=kind+"Ready";if(!Number.isFinite(state.town[timeKey]))state.town[timeKey]=state.town[readyKey]===false?Date.now()+RESOURCE_RESPAWN_MS:0;}toast("Saved progress loaded.");}catch(e){localStorage.removeItem(SAVE_KEY);state=freshState();toast("Save was invalid; started a new game.");}}
function show(title,html){ui.title.textContent=title;ui.content.innerHTML=html;ui.panel.hidden=false}
function close(){ui.panel.hidden=true}
$("#close").addEventListener("click",close);
function button(label,action,id=""){return '<button type="button" data-action="'+action+'" data-id="'+id+'">'+label+'</button>'}
function defOf(it){return DEFINITIONS[it.def]}
function allItems(){return [...state.inventory,...Object.values(state.equipment).filter(Boolean),...state.merchants.smith.stock,...state.merchants.store.stock]}
function itemById(id){return allItems().find(it=>it.id===id)}
function equippedText(){return Object.entries(state.equipment).map(([slot,it])=>"<p><b>"+slot+":</b> "+(it?defOf(it).name:"Empty")+"</p>").join("")}
function inventory(){
 const rows=state.inventory.map(it=>{const d=defOf(it);return '<div class="item"><span><b>'+d.name+'</b><small>'+d.desc+' · '+it.id.slice(0,8)+'</small></span>'+button("Inspect","inspect",it.id)+'</div>'}).join("");
 show("Pack",'<p>Currency: '+money(state.player.copper)+'<br>Health: '+state.player.hp+'/'+state.player.maxHp+' · Energy: '+state.player.energy+'/'+state.player.maxEnergy+'</p><h3>Equipment</h3>'+equippedText()+'<h3>Items</h3>'+(rows||"<p>Your pack is empty.</p>"));
}
function inspect(id){
 const it=state.inventory.find(v=>v.id===id);if(!it)return;const d=defOf(it);let actions="";
 if(d.slot)actions+=button("Equip","equip",id);
 if(d.type==="consumable")actions+=button("Use","use",id);
 if(d.type!=="quest")actions+=button("Drop","drop",id);
 show(d.name,"<p>"+d.desc+"</p><p>Instance: <code>"+it.id+"</code></p>"+actions);
}
function merchant(kind){
 const m=state.merchants[kind],markup=ECONOMY.merchantMarkup;
 const stock=m.stock.map(it=>{const d=defOf(it),price=Math.ceil(d.value*markup);return '<div class="item"><span><b>'+d.name+'</b><small>Buy: '+money(price)+'</small></span>'+button("Buy","buy",it.id)+'</div>'}).join("");
 const sells=state.inventory.filter(it=>defOf(it).type!=="quest").map(it=>{const price=Math.floor(defOf(it).value*ECONOMY.resaleRate);return '<div class="item"><span>'+defOf(it).name+'<small>Sell: '+money(price)+'</small></span>'+button("Sell","sell",it.id)+'</div>'}).join("");
 show(kind==="smith"?"Blacksmith":"General Store",'<p>Merchant funds: '+money(m.gold)+'</p><h3>Stock</h3>'+(stock||"<p>Sold out.</p>")+'<h3>Sell items</h3>'+(sells||"<p>Nothing to sell.</p>"));
}
const taskList=[
 ["intro","Meet the innkeeper and move around town."],
 ["gear","Equip a weapon or armour."],
 ["trade","Complete a merchant transaction."],
 ["dummy","Hit the training dummy."],
 ["ability","Use the area ability on the dummy."],
 ["collect","Collect a wild herb."],
 ["delivery","Deliver the herb to the innkeeper."],
 ["usedItem","Use a consumable item."],
 ["explore","Explore the road beyond town."]
];
function taskPanel(){show("Town Tasks",taskList.map(([k,t])=>"<p>"+(state.quests[k]?"✓ ":"○ ")+t+"</p>").join("")+"<p>Completed: "+taskList.filter(([k])=>state.quests[k]).length+"/"+taskList.length+"</p><p>Herb deliveries: "+(state.town.deliveryCount||0)+"</p>"+(!state.quests.deliveryAccepted?button("Accept herb delivery","acceptJob"):""))}
function acceptJobs(){if(!state.quests.deliveryAccepted){toast("A gathering job is available. Accept it here.");}else toast("Gather a wild herb and bring it to the inn.");}
function interact(o){
 if(!o)return;
 if(o.kind==="inn"){state.quests.intro=true;const herb=state.inventory.findIndex(it=>it.def==="herb");let delivery="";if(herb>=0&&state.quests.deliveryAccepted){state.inventory.splice(herb,1);state.player.copper+=100;state.quests.delivery=true;state.quests.deliveryAccepted=false;state.town.deliveryCount=(state.town.deliveryCount||0)+1;delivery="<p><b>Delivery complete.</b> You received 1 silver coin. Deliveries completed: "+state.town.deliveryCount+".</p>";save(false)}show("Wayfarer Inn","<p>Welcome, traveler. This is a safe town. The blacksmith can help with equipment, and the general store sells supplies.</p><p><b>Town job:</b> Bring a wild herb from the patch to the innkeeper.</p>"+delivery+button("Town tasks","tasks"));save(false)}
 if(o.kind==="smith"){merchant("smith")}
 if(o.kind==="store"){merchant("store")}
 if(o.kind==="board"){taskPanel();acceptJobs()}
 if(o.kind==="dummy"){show("Training Dummy","<p>Durability: "+state.town.dummyHp+"/100</p><p>Stand nearby. Basic attacks happen automatically when you are in range. The ability creates an expanding damage field around your character.</p>"+button("Repair dummy","repair"))}
 if(o.kind==="herb"||o.kind==="ore"){
  const readyKey=o.kind+"Ready",timeKey=o.kind+"ReadyAt";
  if(!resourceReady(o.kind)){const seconds=Math.max(1,Math.ceil((state.town[timeKey]-Date.now())/1000));toast("This resource returns in "+seconds+"s.");return}
  state.town[readyKey]=false;state.town[timeKey]=Date.now()+RESOURCE_RESPAWN_MS;state.inventory.push(makeItem(o.kind));if(o.kind==="herb")state.quests.collect=true;
  toast("Collected "+DEFINITIONS[o.kind].name+".");save(false)
 }
 if(o.kind==="road"){state.quests.explore=true;show("Road to the Depths","<p>The road leads beyond the safe town. Dungeon content is reserved for a later stage.</p>");save(false)}
}
function nearestObject(x,y,max=1.6){return objects.map(o=>({o,d:Math.hypot(x-o.x,y-o.y)})).filter(v=>v.d<=max).sort((a,b)=>a.d-b.d)[0]?.o}
function useAbility(){
 const p=state.player;
 if(p.energy<20){toast("Not enough energy.");return}
 p.energy-=20;
 createDamageVolume({shape:"circle",x:p.x,y:p.y,radius:0.2,maxRadius:3.2,duration:650,tickInterval:180,damage:9,targets:["dummy"],effect:"arcane"});
 save(false);
}
function performAutoAttack(){
 const damage=5+(state.equipment.weapon?(DEFINITIONS[state.equipment.weapon.def].damage||0):0);
 createDamageVolume({shape:"circle",x:state.player.x,y:state.player.y,radius:2.5,maxRadius:2.5,duration:130,tickInterval:130,damage,targets:["dummy"],effect:"strike"});
 state.quests.dummy=true;lastAttack=performance.now();save(false);
}
function applyDamage(target,amount){if(target.kind==="dummy")state.town.dummyHp=Math.max(0,state.town.dummyHp-amount)}
let volumes=[],effects=[];
function createDamageVolume(spec){volumes.push({...spec,age:0,lastTick:-Infinity,hitAtTick:new Set()});effects.push({x:spec.x,y:spec.y,age:0,duration:spec.duration,effect:spec.effect});if(spec.effect==="arcane"){state.quests.ability=true;toast("Arcane field released.");}}
function updateVolumes(dt){
 for(const v of volumes){v.age+=dt;const progress=clamp(v.age/v.duration,0,1),r=v.radius+(v.maxRadius-v.radius)*progress;
  if(v.age-v.lastTick>=v.tickInterval){v.lastTick=v.age;v.hitAtTick.clear();for(const o of objects){if(!v.targets.includes(o.kind)||v.hitAtTick.has(o.kind))continue;const d=Math.hypot(o.x-v.x,o.y-v.y);if(v.shape==="circle"&&d<=r){if(o.kind==="dummy"){state.town.dummyHp=Math.max(0,state.town.dummyHp-v.damage);v.hitAtTick.add(o.kind)}}} }
 }
 volumes=volumes.filter(v=>v.age<v.duration);
 effects=effects.filter(e=>(e.age+=dt)<e.duration);
}
function transact(action,id){
 if(action==="repair"){state.town.dummyHp=100;interact(objects.find(o=>o.kind==="dummy"));save(false);return}if(action==="acceptJob"){state.quests.deliveryAccepted=true;taskPanel();toast("Herb delivery accepted.");save(false);return}
 if(action==="tasks"){taskPanel();return}
 if(action==="inspect"){inspect(id);return}
 if(action==="equip"){
  const i=state.inventory.findIndex(v=>v.id===id);if(i<0)return;const it=state.inventory[i],slot=defOf(it).slot;if(!slot)return;
  const old=state.equipment[slot];if(old){old.owner="player";state.inventory.push(old)}
  state.inventory.splice(i,1);it.owner="player";state.equipment[slot]=it;state.quests.gear=true;inventory();save();return;
 }
 if(action==="use"){
  const i=state.inventory.findIndex(v=>v.id===id);if(i<0)return;const it=state.inventory[i],d=defOf(it);
  if(d.effect==="heal"){if(state.player.hp===state.player.maxHp){toast("Health is already full.");return}state.player.hp=Math.min(state.player.maxHp,state.player.hp+30)}
  else if(d.effect==="energy"){if(state.player.energy===state.player.maxEnergy){toast("Energy is already full.");return}state.player.energy=Math.min(state.player.maxEnergy,state.player.energy+30)}
  state.inventory.splice(i,1);state.quests.usedItem=true;inventory();save();return;
 }
 if(action==="drop"){const i=state.inventory.findIndex(v=>v.id===id);if(i<0)return;state.inventory.splice(i,1);inventory();save();return}
 if(action==="buy"||action==="sell"){
  const kind=ui.title.textContent==="Blacksmith"?"smith":"store",m=state.merchants[kind];
  if(action==="buy"){
   const i=m.stock.findIndex(v=>v.id===id);if(i<0)return;const it=m.stock[i],price=Math.ceil(defOf(it).value*ECONOMY.merchantMarkup);
   if(state.player.copper<price){toast("Not enough currency.");return}if(m.gold<0){toast("Merchant cannot complete this trade.");return}
   state.player.copper-=price;m.gold+=price;it.owner="player";state.inventory.push(it);m.stock.splice(i,1);
   state.ledger.push({type:"buy",itemId:id,price,merchant:kind,time:Date.now()});state.quests.trade=true;
  }else{
   const i=state.inventory.findIndex(v=>v.id===id);if(i<0)return;const it=state.inventory[i],price=Math.floor(defOf(it).value*.75);
   if(m.gold<price){toast("Merchant does not have enough funds.");return}
   m.gold-=price;state.player.copper+=price;it.owner=kind;m.stock.push(it);state.inventory.splice(i,1);
   state.ledger.push({type:"sell",itemId:id,price,merchant:kind,time:Date.now()});state.quests.trade=true;
  }
  merchant(kind);save();return;
 }
}
ui.content.addEventListener("click",e=>{const b=e.target.closest("button[data-action]");if(b)transact(b.dataset.action,b.dataset.id)});
document.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;switch(b.id){case"pack":inventory();break;case"tasks":taskPanel();break;case"ability":useAbility();break;case"action":{const target=nearestObject(state.player.x,state.player.y,2.2);if(target)interact(target);else toast("Nothing nearby to interact with.");break;}case"save":save();break}});
canvas.addEventListener("pointerdown",e=>{
 const r=canvas.getBoundingClientRect(),sx=e.clientX-r.left,sy=e.clientY-r.top,dx=(sx-r.width/2)/(tileW/2),dy=(sy-r.height*.5)/(tileH/2),wx=camera.x+(dx+dy)/2,wy=camera.y+(dy-dx)/2;
 const o=objects.map(v=>({o:v,d:Math.hypot(v.x-wx,v.y-wy)})).filter(v=>v.d<1.5).sort((a,b)=>a.d-b.d)[0]?.o;
 if(o&&Math.hypot(state.player.x-o.x,state.player.y-o.y)<2.2)interact(o);else if(o)toast("Move closer to interact.");
});
window.addEventListener("keydown",e=>{const k=e.key.toLowerCase();if(["arrowup","arrowdown","arrowleft","arrowright"," "].includes(k))e.preventDefault();keys[k]=true});
window.addEventListener("keyup",e=>keys[e.key.toLowerCase()]=false);
const joy=$("#joystick"),knob=$("#knob");
function moveStick(e){const r=joy.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),max=r.width*.34,len=Math.hypot(dx,dy)||1,s=Math.min(1,max/len);stick.x=dx/max*s;stick.y=dy/max*s;knob.style.transform="translate("+stick.x*max+"px,"+stick.y*max+"px)"}
joy.addEventListener("pointerdown",e=>{e.preventDefault();stick.active=true;joy.setPointerCapture(e.pointerId);moveStick(e)});
joy.addEventListener("pointermove",e=>{if(stick.active)moveStick(e)});
function releaseStick(){stick.active=false;stick.x=stick.y=0;knob.style.transform="translate(0,0)"}
joy.addEventListener("pointerup",releaseStick);joy.addEventListener("pointercancel",releaseStick);
let tileW=58,tileH=29,viewW=960,viewH=620,dpr=1,last=0;
function resizeCanvas(){const r=canvas.getBoundingClientRect();viewW=Math.max(1,r.width);viewH=Math.max(1,r.height);dpr=Math.min(2,devicePixelRatio||1);const w=Math.round(viewW*dpr),h=Math.round(viewH*dpr);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}ctx.setTransform(dpr,0,0,dpr,0,0);ctx.imageSmoothingEnabled=false;tileW=clamp(viewW/8,40,74);tileH=tileW/2}
window.addEventListener("resize",resizeCanvas);if("ResizeObserver"in window)new ResizeObserver(resizeCanvas).observe($("#world"));
function iso(x,y){return{x:viewW/2+(x-camera.x-y+camera.y)*tileW/2,y:viewH*.5+(x-camera.x+y-camera.y)*tileH/2}}
function drawSprite(key,p,w,h,offsetY=0){
 const cell=SPRITES[key];if(!spritesReady||!cell)return false;
 ctx.drawImage(spriteSheet,cell[0],cell[1],128,128,p.x-w/2,p.y-h+offsetY,w,h);
 return true;
}
function drawGroundSprite(key,p){
 const cell=SPRITES[key];if(!spritesReady||!cell)return false;
 ctx.drawImage(spriteSheet,cell[0],cell[1],128,64,p.x-tileW/2,p.y-tileH/2,tileW,tileH);
 return true;
}
function diamond(x,y,color){ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(x,y-tileH*.52);ctx.lineTo(x+tileW*.52,y);ctx.lineTo(x,y+tileH*.52);ctx.lineTo(x-tileW*.52,y);ctx.closePath();ctx.fill();ctx.strokeStyle="rgba(10,12,10,.13)";ctx.lineWidth=.7;ctx.stroke()}
function polygon(points,color){ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(...points[0]);for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);ctx.closePath();ctx.fill()}
function building(p,o){
 const w=tileW*.94,d=tileH*.95,h=tileH*1.9,x=p.x,y=p.y;
 ctx.fillStyle="rgba(0,0,0,.35)";ctx.beginPath();ctx.ellipse(x,y+2,w*.9,d*.55,0,0,Math.PI*2);ctx.fill();
 polygon([[x-w/2,y-h],[x,y-h+d/2],[x,y+d/2],[x-w/2,y+d/2-h]],THEME.stoneDark);
 polygon([[x,y-h+d/2],[x+w/2,y-h],[x+w/2,y+d/2-h],[x,y+d/2]],THEME.stone);
 polygon([[x-w/2,y-h],[x,y-h-d/2],[x+w/2,y-h],[x,y-h+d/2]],THEME.roof);
 polygon([[x-w/2,y-h],[x,y-h-d/2],[x,y-h-d/2-tileH*.85],[x-w/2,y-h-tileH*.42]],THEME.roofLight);
 polygon([[x,y-h-d/2],[x+w/2,y-h],[x+w/2,y-h-tileH*.42],[x,y-h-d/2-tileH*.85]],THEME.roofDark);
 ctx.strokeStyle="rgba(20,14,12,.55)";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x-w*.48,y-h-tileH*.38);ctx.lineTo(x,y-h-d/2-tileH*.88);ctx.lineTo(x+w*.48,y-h-tileH*.38);ctx.stroke();
 // Timber framing and stone courses
 ctx.strokeStyle=THEME.wood;ctx.lineWidth=Math.max(2,tileW*.035);ctx.beginPath();ctx.moveTo(x-w*.43,y-h*.28);ctx.lineTo(x-w*.43,y-h*.92);ctx.moveTo(x-w*.43,y-h*.72);ctx.lineTo(x-.02*w,y-h*.72);ctx.moveTo(x+.04*w,y-h*.72);ctx.lineTo(x+.43*w,y-h*.72);ctx.stroke();
 ctx.strokeStyle="rgba(190,163,126,.28)";ctx.lineWidth=1;for(let k=0;k<3;k++){const yy=y-h*.22-k*tileH*.25;ctx.beginPath();ctx.moveTo(x-w*.46,yy);ctx.lineTo(x-w*.05,yy+tileH*.08);ctx.stroke()}
 // Warm doorway and windows
 ctx.fillStyle=THEME.woodDark;ctx.fillRect(x-w*.14,y-h*.48,w*.28,h*.48);
 ctx.fillStyle="rgba(224,151,72,.42)";ctx.fillRect(x-w*.105,y-h*.43,w*.21,h*.36);
 ctx.strokeStyle=THEME.wood;ctx.lineWidth=2;ctx.strokeRect(x-w*.105,y-h*.43,w*.21,h*.36);
 ctx.fillStyle="#d49a53";ctx.fillRect(x-w*.36,y-h*.67,w*.11,h*.13);ctx.fillRect(x+w*.25,y-h*.67,w*.11,h*.13);
 ctx.fillStyle="rgba(255,194,112,.42)";ctx.fillRect(x-w*.35,y-h*.66,w*.09,h*.11);ctx.fillRect(x+w*.26,y-h*.66,w*.09,h*.11);
 ctx.strokeStyle=THEME.woodDark;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x-w*.31,y-h*.67);ctx.lineTo(x-w*.31,y-h*.54);ctx.moveTo(x+w*.30,y-h*.67);ctx.lineTo(x+w*.30,y-h*.54);ctx.stroke();
}
function drawObject(o){
 const p=iso(o.x,o.y),s=tileW/48;
 if(spritesReady){
  const key=o.building?o.kind:o.kind;
  const sizes={inn:[tileW*2.25,tileH*4.05,tileH*1.15],smith:[tileW*2.25,tileH*4.05,tileH*1.15],store:[tileW*2.25,tileH*4.05,tileH*1.15],dummy:[tileW*1.55,tileH*3.9,tileH*.85],board:[tileW*1.05,tileH*3.3,tileH*.65],herb:[tileW*1.15,tileH*3.4,tileH*.7],ore:[tileW*1.3,tileH*3.3,tileH*.65],road:[tileW,tileH,0]};
  const size=sizes[key];
  if(size){if(key==="road")drawGroundSprite("path",p);else if((key!=="herb"||resourceReady("herb"))&&(key!=="ore"||resourceReady("ore")))drawSprite(key,p,size[0],size[1],size[2]);
   if(key==="dummy"){const hp=clamp(state.town.dummyHp,0,100),barW=48*s,barH=7*s,barY=p.y-67*s;ctx.fillStyle="#160f0f";ctx.fillRect(p.x-barW/2-1,barY-1,barW+2,barH+2);ctx.fillStyle="#542323";ctx.fillRect(p.x-barW/2,barY,barW,barH);if(hp>0){ctx.fillStyle=THEME.health;ctx.fillRect(p.x-barW/2,barY,barW*(hp/100),barH)}ctx.strokeStyle="#f2d9c0";ctx.lineWidth=Math.max(1,s);ctx.strokeRect(p.x-barW/2-1,barY-1,barW+2,barH+2);ctx.fillStyle="#fff4e8";ctx.font="bold "+Math.max(10,11*s)+"px system-ui";ctx.textAlign="center";ctx.fillText(Math.ceil(hp)+"/100",p.x,barY-4*s);if(selectedTarget)ctx.fillText("IN RANGE",p.x,p.y-79*s)}
   if(key!=="road"){ctx.fillStyle="#fff0d2";ctx.font="bold "+Math.max(10,12*s)+"px system-ui";ctx.textAlign="center";ctx.shadowColor="#080b09";ctx.shadowBlur=5;ctx.fillText(o.name,p.x,p.y-52*s);ctx.shadowBlur=0}
   return;
  }
 }
 if(o.building){building(p,o);return}
 if(o.kind==="dummy"){
  ctx.fillStyle="rgba(0,0,0,.4)";ctx.beginPath();ctx.ellipse(p.x,p.y,17*s,7*s,0,0,7);ctx.fill();
  ctx.strokeStyle=THEME.woodDark;ctx.lineWidth=7*s;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x,p.y-43*s);ctx.stroke();
  ctx.strokeStyle=THEME.woodLight;ctx.lineWidth=4*s;ctx.beginPath();ctx.moveTo(p.x-3*s,p.y-5*s);ctx.lineTo(p.x-3*s,p.y-40*s);ctx.stroke();
  ctx.fillStyle="#a98250";ctx.beginPath();ctx.ellipse(p.x,p.y-37*s,13*s,16*s,0,0,7);ctx.fill();
  ctx.strokeStyle=THEME.woodDark;ctx.lineWidth=2*s;ctx.stroke();
  ctx.fillStyle="#e0c28b";ctx.fillRect(p.x-19*s,p.y-18*s,38*s,5*s);
  const hp=clamp(state.town.dummyHp,0,100),barW=48*s,barH=7*s,barY=p.y-67*s;
  ctx.fillStyle="#160f0f";ctx.fillRect(p.x-barW/2-1,barY-1,barW+2,barH+2);ctx.fillStyle="#542323";ctx.fillRect(p.x-barW/2,barY,barW,barH);if(hp>0){ctx.fillStyle=THEME.health;ctx.fillRect(p.x-barW/2,barY,barW*(hp/100),barH)}ctx.strokeStyle="#f2d9c0";ctx.lineWidth=Math.max(1,s);ctx.strokeRect(p.x-barW/2-1,barY-1,barW+2,barH+2);
  ctx.fillStyle="#fff4e8";ctx.font="bold "+Math.max(10,11*s)+"px system-ui";ctx.textAlign="center";ctx.shadowColor="#160f0f";ctx.shadowBlur=3;ctx.fillText(Math.ceil(hp)+"/100",p.x,barY-4*s);ctx.shadowBlur=0;if(selectedTarget){ctx.fillStyle="#ffe7a3";ctx.fillText("IN RANGE",p.x,p.y-79*s)}
 }else if(o.kind==="board"){
  ctx.fillStyle=THEME.woodDark;ctx.fillRect(p.x-4*s,p.y-30*s,8*s,30*s);ctx.fillStyle=THEME.woodLight;ctx.fillRect(p.x-19*s,p.y-46*s,38*s,24*s);ctx.strokeStyle=THEME.accent;ctx.lineWidth=1.5*s;ctx.strokeRect(p.x-19*s,p.y-46*s,38*s,24*s);ctx.fillStyle="#ead5a9";ctx.fillRect(p.x-10*s,p.y-39*s,20*s,2*s);ctx.fillRect(p.x-10*s,p.y-33*s,15*s,2*s)
 }else if(o.kind==="herb"){
  if(resourceReady("herb"))for(let a=0;a<5;a++){ctx.strokeStyle=a%2?THEME.grass:THEME.grassLight;ctx.lineWidth=3*s;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.quadraticCurveTo(p.x+Math.sin(a*1.3)*8*s,p.y-13*s,p.x+Math.sin(a*1.3)*13*s,p.y-23*s);ctx.stroke();ctx.fillStyle=THEME.grassLight;ctx.beginPath();ctx.ellipse(p.x+Math.sin(a*1.3)*13*s,p.y-23*s,4*s,2*s,a*.4,0,7);ctx.fill()}
 }else if(o.kind==="ore"){
  if(resourceReady("ore")){polygon([[p.x-16*s,p.y],[p.x-12*s,p.y-19*s],[p.x-2*s,p.y-33*s],[p.x+12*s,p.y-24*s],[p.x+18*s,p.y-5*s]],"#59696a");polygon([[p.x-2*s,p.y-33*s],[p.x+12*s,p.y-24*s],[p.x+5*s,p.y-8*s],[p.x-6*s,p.y-15*s]],"#9aaba5");ctx.strokeStyle="#c0c8bd";ctx.lineWidth=1.2*s;ctx.beginPath();ctx.moveTo(p.x-2*s,p.y-29*s);ctx.lineTo(p.x-8*s,p.y-17*s);ctx.stroke()}else{ctx.fillStyle="#414b49";ctx.beginPath();ctx.ellipse(p.x,p.y,18*s,6*s,0,0,7);ctx.fill()}
 }else if(o.kind==="road"){diamond(p.x,p.y,THEME.path)}
 ctx.fillStyle="#fff0d2";ctx.font="bold "+Math.max(10,12*s)+"px system-ui";ctx.textAlign="center";ctx.shadowColor="#080b09";ctx.shadowBlur=5;ctx.fillText(o.name,p.x,p.y-52*s);ctx.shadowBlur=0;
}
function drawPlayer(){
 const p=iso(state.player.x,state.player.y),s=tileW/44,e=state.equipment,facing=state.player.facing||"down";
 ctx.save();if(facing==="left"){ctx.translate(p.x*2,0);ctx.scale(-1,1)}
 const has=slot=>!!e[slot],skin=THEME.skin,hair="#493024",leather="#65432f",steel="#9da9aa",gold="#c49b58",blue="#294a70";
 const path=(points,fill,stroke="#241d19",width=1.5)=>{ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width*s;ctx.stroke()}};
 ctx.fillStyle="rgba(0,0,0,.42)";ctx.beginPath();ctx.ellipse(p.x,p.y,17*s,7*s,0,0,Math.PI*2);ctx.fill();
 // Temporary procedural walk cycle keeps every paper-doll layer aligned.
 const moving=!!state.player.walking,phase=state.player.walkPhase||0;
 if(moving){ctx.translate(0,Math.sin(phase*2)*1.35*s);ctx.translate(p.x,p.y);ctx.rotate(Math.sin(phase)*.025);ctx.translate(-p.x,-p.y)}
 // Rear layer: cloak and hair silhouette.
 if(has("back")){path([[p.x-13*s,p.y-43*s],[p.x+13*s,p.y-43*s],[p.x+19*s,p.y-7*s],[p.x,p.y-2*s],[p.x-19*s,p.y-7*s]],blue,"#17283c",1.8);ctx.strokeStyle=gold;ctx.lineWidth=1.3*s;ctx.beginPath();ctx.moveTo(p.x-10*s,p.y-11*s);ctx.lineTo(p.x,p.y-5*s);ctx.lineTo(p.x+10*s,p.y-11*s);ctx.stroke()}
 // Legs and feet are independent equipment layers.
 path([[p.x-8*s,p.y-27*s],[p.x-1*s,p.y-27*s],[p.x-2*s,p.y-5*s],[p.x-10*s,p.y-5*s]],skin,null);
 path([[p.x+1*s,p.y-27*s],[p.x+8*s,p.y-27*s],[p.x+10*s,p.y-5*s],[p.x+2*s,p.y-5*s]],skin,null);
 if(has("legs")){path([[p.x-9*s,p.y-29*s],[p.x-1*s,p.y-29*s],[p.x-2*s,p.y-8*s],[p.x-10*s,p.y-8*s]],leather,"#30231d");path([[p.x+1*s,p.y-29*s],[p.x+9*s,p.y-29*s],[p.x+10*s,p.y-8*s],[p.x+2*s,p.y-8*s]],leather,"#30231d")}
 if(has("feet")){path([[p.x-10*s,p.y-10*s],[p.x-2*s,p.y-10*s],[p.x-1*s,p.y-3*s],[p.x-13*s,p.y-3*s]],"#493a30");path([[p.x+2*s,p.y-10*s],[p.x+10*s,p.y-10*s],[p.x+13*s,p.y-3*s],[p.x+1*s,p.y-3*s]],"#493a30")}
 else{path([[p.x-10*s,p.y-7*s],[p.x-2*s,p.y-7*s],[p.x-1*s,p.y-3*s],[p.x-13*s,p.y-3*s]],"#8a6748",null);path([[p.x+2*s,p.y-7*s],[p.x+10*s,p.y-7*s],[p.x+13*s,p.y-3*s],[p.x+1*s,p.y-3*s]],"#8a6748",null)}
 // Base body: adult adventurer in simple fitted underclothes; armor is drawn over it.
 path([[p.x-11*s,p.y-47*s],[p.x+11*s,p.y-47*s],[p.x+9*s,p.y-25*s],[p.x-9*s,p.y-25*s]],skin,null);
 path([[p.x-14*s,p.y-44*s],[p.x-9*s,p.y-43*s],[p.x-10*s,p.y-26*s],[p.x-15*s,p.y-29*s]],skin,null);
 path([[p.x+9*s,p.y-43*s],[p.x+14*s,p.y-44*s],[p.x+15*s,p.y-29*s],[p.x+10*s,p.y-26*s]],skin,null);
 // Default underclothing, then replaceable torso armor/clothing.
 path([[p.x-10*s,p.y-43*s],[p.x+10*s,p.y-43*s],[p.x+9*s,p.y-25*s],[p.x-9*s,p.y-25*s]],"#55413a","#2d211d");
 if(has("body")){const item=e.body.def;const color=item==="leather"?"#65432f":item==="tunic"?"#5d7180":"#4b5360";path([[p.x-12*s,p.y-44*s],[p.x+12*s,p.y-44*s],[p.x+10*s,p.y-24*s],[p.x-10*s,p.y-24*s]],color,"#2d211d",2);if(item==="leather"){path([[p.x-9*s,p.y-42*s],[p.x,p.y-36*s],[p.x+9*s,p.y-42*s],[p.x+8*s,p.y-28*s],[p.x-8*s,p.y-28*s]],"#80583a",gold,1.2);ctx.strokeStyle=gold;ctx.lineWidth=1.2*s;ctx.beginPath();ctx.moveTo(p.x,p.y-37*s);ctx.lineTo(p.x,p.y-27*s);ctx.stroke()}else{ctx.strokeStyle="#c9b58e";ctx.lineWidth=1*s;ctx.beginPath();ctx.moveTo(p.x,p.y-40*s);ctx.lineTo(p.x,p.y-26*s);ctx.stroke()}}
 // Arms and gloves.
 ctx.strokeStyle=skin;ctx.lineWidth=5*s;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(p.x-12*s,p.y-40*s);ctx.lineTo(p.x-16*s,p.y-25*s);ctx.moveTo(p.x+12*s,p.y-40*s);ctx.lineTo(p.x+16*s,p.y-25*s);ctx.stroke();
 if(has("hands")){ctx.strokeStyle=leather;ctx.lineWidth=6*s;ctx.beginPath();ctx.moveTo(p.x-16*s,p.y-27*s);ctx.lineTo(p.x-16*s,p.y-22*s);ctx.moveTo(p.x+16*s,p.y-27*s);ctx.lineTo(p.x+16*s,p.y-22*s);ctx.stroke()}
 // Head and long brown hair.
 ctx.fillStyle=skin;ctx.beginPath();ctx.ellipse(p.x,p.y-54*s,7.5*s,9*s,0,0,Math.PI*2);ctx.fill();
 ctx.fillStyle=hair;ctx.beginPath();ctx.moveTo(p.x-8*s,p.y-56*s);ctx.quadraticCurveTo(p.x-8*s,p.y-70*s,p.x,p.y-68*s);ctx.quadraticCurveTo(p.x+10*s,p.y-68*s,p.x+9*s,p.y-54*s);ctx.lineTo(p.x+8*s,p.y-35*s);ctx.lineTo(p.x+4*s,p.y-42*s);ctx.lineTo(p.x-5*s,p.y-40*s);ctx.lineTo(p.x-9*s,p.y-48*s);ctx.closePath();ctx.fill();
 ctx.fillStyle="#241c19";ctx.fillRect(p.x-4*s,p.y-55*s,2*s,1.5*s);ctx.fillRect(p.x+3*s,p.y-55*s,2*s,1.5*s);
 if(facing==="up"){ctx.fillStyle=hair;ctx.beginPath();ctx.ellipse(p.x,p.y-55*s,9*s,12*s,0,0,Math.PI*2);ctx.fill();ctx.fillStyle=skin;ctx.fillRect(p.x-5*s,p.y-49*s,10*s,4*s)}
 if(has("head")){path([[p.x-10*s,p.y-59*s],[p.x-7*s,p.y-66*s],[p.x+7*s,p.y-66*s],[p.x+10*s,p.y-59*s],[p.x+7*s,p.y-56*s],[p.x-7*s,p.y-56*s]],steel,gold,1.2)}
 // Shield is an independent off-hand layer.
 if(has("shield")){path([[p.x+15*s,p.y-43*s],[p.x+25*s,p.y-40*s],[p.x+24*s,p.y-24*s],[p.x+19*s,p.y-19*s],[p.x+14*s,p.y-25*s]],blue,gold,1.5);ctx.strokeStyle="#e4d1a2";ctx.lineWidth=1.1*s;ctx.beginPath();ctx.moveTo(p.x+19*s,p.y-39*s);ctx.lineTo(p.x+19*s,p.y-25*s);ctx.stroke()}
 // Main-hand weapon layer.
 if(has("weapon")){ctx.strokeStyle="#493024";ctx.lineWidth=4*s;ctx.beginPath();ctx.moveTo(p.x-16*s,p.y-24*s);ctx.lineTo(p.x-22*s,p.y-48*s);ctx.stroke();ctx.strokeStyle=steel;ctx.lineWidth=2.4*s;ctx.beginPath();ctx.moveTo(p.x-22*s,p.y-47*s);ctx.lineTo(p.x-27*s,p.y-64*s);ctx.stroke();ctx.strokeStyle=gold;ctx.lineWidth=2*s;ctx.beginPath();ctx.moveTo(p.x-20*s,p.y-43*s);ctx.lineTo(p.x-25*s,p.y-42*s);ctx.stroke()}
 ctx.restore();
}
function render(){
 const w=viewW,h=viewH;ctx.clearRect(0,0,w,h);
 const bg=ctx.createLinearGradient(0,0,0,h);bg.addColorStop(0,"#252c2b");bg.addColorStop(.55,"#202821");bg.addColorStop(1,"#111816");ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
 const radius=Math.ceil(Math.max(w/tileW,h/tileH))+3;
 for(let y=Math.floor(camera.y)-radius;y<=camera.y+radius;y++)for(let x=Math.floor(camera.x)-radius;x<=camera.x+radius;x++){
  const p=iso(x,y);if(p.x<-tileW||p.x>w+tileW||p.y<-tileH||p.y>h+tileH)continue;
  const seed=Math.abs((x*73856093)^(y*19349663)),base=THEME.ground[seed%THEME.ground.length];if(!drawGroundSprite("ground",p))diamond(p.x,p.y,base);
  // Fine cracks, worn stones and sparse grass tufts, deterministic per tile
  ctx.save();ctx.beginPath();ctx.moveTo(p.x,p.y-tileH*.5);ctx.lineTo(p.x+tileW*.5,p.y);ctx.lineTo(p.x,p.y+tileH*.5);ctx.lineTo(p.x-tileW*.5,p.y);ctx.closePath();ctx.clip();
  ctx.strokeStyle="rgba(12,14,12,.24)";ctx.lineWidth=.8;for(let k=0;k<2;k++){const ox=((seed>>(k*3))%19-9)*tileW/30,oy=((seed>>(k*5+2))%13-6)*tileH/20;ctx.beginPath();ctx.moveTo(p.x+ox-4,p.y+oy-2);ctx.lineTo(p.x+ox,p.y+oy+1);ctx.lineTo(p.x+ox+3,p.y+oy-1);ctx.stroke()}
  if(seed%5===0){ctx.strokeStyle=THEME.grass;ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(p.x+tileW*.12,p.y+tileH*.12);ctx.lineTo(p.x+tileW*.1,p.y+tileH*.12-5);ctx.moveTo(p.x+tileW*.12,p.y+tileH*.12);ctx.lineTo(p.x+tileW*.16,p.y+tileH*.12-4);ctx.stroke()}
  ctx.restore();
 }
 for(let n=1;n<10;n++){const p=iso(0,6+n);if(!drawGroundSprite("path",p))diamond(p.x,p.y,THEME.path);ctx.strokeStyle=THEME.pathEdge;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(p.x-tileW*.25,p.y);ctx.lineTo(p.x,p.y-tileH*.2);ctx.stroke()}
 // Warm pools of lantern light behind the town buildings
 for(const o of objects.filter(v=>v.building)){const p=iso(o.x,o.y-1);const glow=ctx.createRadialGradient(p.x,p.y,2,p.x,p.y,tileW*1.5);glow.addColorStop(0,THEME.glow);glow.addColorStop(1,"rgba(0,0,0,0)");ctx.fillStyle=glow;ctx.fillRect(p.x-tileW*1.5,p.y-tileW*1.5,tileW*3,tileW*3)}
 const actors=objects.map(o=>({depth:o.x+o.y,draw:()=>drawObject(o)}));actors.push({depth:state.player.x+state.player.y,draw:drawPlayer});actors.sort((a,b)=>a.depth-b.depth).forEach(a=>a.draw());
 for(const e of effects){const p=iso(e.x,e.y),progress=clamp(e.age/e.duration,0,1),r=3.2*progress*tileW/2;ctx.save();ctx.globalCompositeOperation="screen";ctx.strokeStyle=e.effect==="arcane"?"#8fd7ffcc":"#f5c77dcc";ctx.shadowColor=e.effect==="arcane"?"#70caff":"#f0a54f";ctx.shadowBlur=12;ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(p.x,p.y,r,r*.5,0,0,Math.PI*2);ctx.stroke();ctx.restore()}
 // Subtle vignette for a darker action-RPG atmosphere
 const vignette=ctx.createRadialGradient(w/2,h*.48,Math.min(w,h)*.2,w/2,h*.48,Math.max(w,h)*.72);vignette.addColorStop(0,"rgba(0,0,0,0)");vignette.addColorStop(1,THEME.fog);ctx.fillStyle=vignette;ctx.fillRect(0,0,w,h);
 ctx.fillStyle="#fff0d5";ctx.font="bold 13px system-ui";ctx.textAlign="left";ctx.shadowColor="#000";ctx.shadowBlur=3;ctx.fillText("HP "+state.player.hp+"  EN "+state.player.energy+"  "+money(state.player.copper),10,20);ctx.shadowBlur=0;
}
function update(ts){const dt=Math.min(50,ts-last||16);last=ts;const p=state.player,sx=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0)+stick.x,sy=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0)+stick.y,screenLen=Math.hypot(sx,sy)||1;
 if(sx||sy){const ux=sx/screenLen,uy=sy/screenLen;p.facing=Math.abs(ux)>Math.abs(uy)?(ux<0?"left":"right"):(uy<0?"up":"down");const worldX=(ux+uy)*Math.SQRT1_2,worldY=(uy-ux)*Math.SQRT1_2,nx=p.x+worldX*.004*dt,ny=p.y+worldY*.004*dt;if(!objects.some(o=>o.building&&Math.abs(nx-o.x)<o.w/2+.35&&Math.abs(ny-o.y)<o.h/2+.35)){p.x=nx;p.y=ny}state.quests.intro=true}
 p.walking=!!(sx||sy);if(p.walking)p.walkPhase=(p.walkPhase||0)+dt*.012;
 const regenSeconds=dt/1000;if(p.hp<p.maxHp)p.hp=Math.min(p.maxHp,p.hp+HP_REGEN_PER_SECOND*regenSeconds);if(p.energy<p.maxEnergy)p.energy=Math.min(p.maxEnergy,p.energy+ENERGY_REGEN_PER_SECOND*regenSeconds);if(ts-lastRegenSave>=5000){save(false);lastRegenSave=ts}
 camera.x=p.x;camera.y=p.y;selectedTarget=objects.find(o=>o.kind==="dummy"&&state.town.dummyHp>0&&Math.hypot(p.x-o.x,p.y-o.y)<=2.5)||null;ui.combat.hidden=!selectedTarget;if(selectedTarget){const hp=clamp(state.town.dummyHp,0,100);ui.combatName.textContent=selectedTarget.name;ui.combatHp.textContent=Math.ceil(hp)+"/100";ui.combatFill.style.width=hp+"%"}if(selectedTarget&&performance.now()-lastAttack>=650)performAutoAttack();updateVolumes(dt);ui.status.textContent=money(p.copper);const hpFill=$("#hp-fill"),mpFill=$("#mp-fill"),hpValue=$("#hp-value"),mpValue=$("#mp-value");if(hpFill)hpFill.style.width=clamp(p.hp/p.maxHp*100,0,100)+"%";if(mpFill)mpFill.style.width=clamp(p.energy/p.maxEnergy*100,0,100)+"%";if(hpValue)hpValue.textContent=Math.ceil(p.hp)+"/"+p.maxHp;if(mpValue)mpValue.textContent=Math.ceil(p.energy)+"/"+p.maxEnergy;render();requestAnimationFrame(update)}
load();resizeCanvas();requestAnimationFrame(update);
})();