(() => {
"use strict";
const $ = s => document.querySelector(s);
const canvas = $("#game"), ctx = canvas.getContext("2d");
const ui = {status:$("#status"),panel:$("#panel"),title:$("#panel-title"),content:$("#panel-content"),toast:$("#toast"),combat:$("#combat-hud"),combatName:$("#combat-name"),combatHp:$("#combat-hp"),combatFill:$("#combat-fill")};
const SAVE_KEY = "dugen-crawler-save-v2";
const ECONOMY = {merchantMarkup:1.3,resaleRate:0.75};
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
delivery:{name:"Inn delivery parcel",type:"quest",value:0,desc:"A sealed parcel for the innkeeper."}
};
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : "item-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2));
const makeItem = (def,owner="player") => ({id:uid(),def,owner});
const freshState = () => ({
 player:{x:0,y:0,hp:100,maxHp:100,energy:60,maxEnergy:60,copper:400},
 inventory:[makeItem("tunic"),makeItem("leather"),makeItem("hammer"),makeItem("heal"),makeItem("heal"),makeItem("heal"),makeItem("focus")],
 equipment:{body:null,weapon:null,trinket:null},
 merchants:{smith:{gold:5000,stock:[makeItem("leather","smith"),makeItem("hammer","smith")]},store:{gold:3000,stock:[makeItem("heal","store"),makeItem("focus","store"),makeItem("herb","store"),makeItem("ore","store"),makeItem("ring","store"),makeItem("pick","store")]}},
 quests:{intro:false,gear:false,trade:false,dummy:false,ability:false,collect:false,delivery:false,deliveryAccepted:false,usedItem:false,explore:false},
 town:{herbReady:true,oreReady:true,dummyHp:100,deliveryCount:0},ledger:[]
});
let state=freshState(),keys={},stick={x:0,y:0,active:false},camera={x:0,y:0},toastTimer=0,selectedTarget=null,lastAttack=0;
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
function money(n){const g=Math.floor(n/10000),s=Math.floor(n%10000/100),c=n%100;return [g?g+"g":"",s?s+"s":"",c?c+"c":""] .filter(Boolean).join(" ")||"0c"}
function toast(msg){ui.toast.textContent=msg;ui.toast.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>ui.toast.classList.remove("show"),2200)}
function save(showMessage=true){try{localStorage.setItem(SAVE_KEY,JSON.stringify({version:2,state}));if(showMessage)toast("Progress saved.");return true}catch(e){toast("Save failed: browser storage is unavailable.");return false}}
function validItem(it){return !!it&&typeof it.id==="string"&&!!DEFINITIONS[it.def]&&typeof it.owner==="string"}
function validateSave(d){
 if(!d||d.version!==2||!d.state) return false;
 const s=d.state,p=s.player;
 if(!p||![p.x,p.y,p.hp,p.maxHp,p.energy,p.maxEnergy,p.copper].every(Number.isFinite)||!Array.isArray(s.inventory)||!s.equipment||!s.merchants||!s.quests||!s.town||!Array.isArray(s.ledger))return false;
 if(!s.inventory.every(validItem))return false;
 for(const slot of ["body","weapon","trinket"])if(s.equipment[slot]!==null&&(!validItem(s.equipment[slot])||s.equipment[slot].owner!=="player"))return false;
 for(const shop of ["smith","store"])if(!s.merchants[shop]||!Array.isArray(s.merchants[shop].stock)||!s.merchants[shop].stock.every(validItem)||!Number.isFinite(s.merchants[shop].gold))return false;
 const groups=[s.inventory,...Object.values(s.equipment).filter(Boolean),...s.merchants.smith.stock,...s.merchants.store.stock],ids=new Set();
 for(const it of groups){if(ids.has(it.id))return false;ids.add(it.id)}
 if(s.inventory.some(it=>it.owner!=="player")||Object.values(s.equipment).some(it=>it&&it.owner!=="player")||s.merchants.smith.stock.some(it=>it.owner!=="smith")||s.merchants.store.stock.some(it=>it.owner!=="store"))return false;
 return true;
}
function load(){try{const raw=localStorage.getItem(SAVE_KEY);if(!raw)return;const d=JSON.parse(raw);if(!validateSave(d))throw Error("Invalid save data");state=d.state;toast("Saved progress loaded.");}catch(e){localStorage.removeItem(SAVE_KEY);state=freshState();toast("Save was invalid; started a new game.");}}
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
  const key=o.kind==="herb"?"herbReady":"oreReady";
  if(!state.town[key]){toast("This resource is not ready yet.");return}
  state.town[key]=false;setTimeout(()=>{state.town[key]=true;},15000);state.inventory.push(makeItem(o.kind));if(o.kind==="herb")state.quests.collect=true;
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
function resizeCanvas(){const r=canvas.getBoundingClientRect();viewW=Math.max(1,r.width);viewH=Math.max(1,r.height);dpr=Math.min(2,devicePixelRatio||1);const w=Math.round(viewW*dpr),h=Math.round(viewH*dpr);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}ctx.setTransform(dpr,0,0,dpr,0,0);tileW=clamp(viewW/8,40,74);tileH=tileW/2}
window.addEventListener("resize",resizeCanvas);if("ResizeObserver"in window)new ResizeObserver(resizeCanvas).observe($("#world"));
function iso(x,y){return{x:viewW/2+(x-camera.x-y+camera.y)*tileW/2,y:viewH*.5+(x-camera.x+y-camera.y)*tileH/2}}
function diamond(x,y,color){ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(x,y-tileH/2);ctx.lineTo(x+tileW/2,y);ctx.lineTo(x,y+tileH/2);ctx.lineTo(x-tileW/2,y);ctx.closePath();ctx.fill()}
function polygon(points,color){ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(...points[0]);for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);ctx.closePath();ctx.fill()}
function building(p,o){const w=tileW*.9,d=tileH*.9,h=tileH*1.8,x=p.x,y=p.y;polygon([[x-w/2,y-h],[x,y-h+d/2],[x,y+d/2],[x-w/2,y+d/2-h]],"#51402f");polygon([[x,y-h+d/2],[x+w/2,y-h],[x+w/2,y+d/2-h],[x,y+d/2]],"#342d27");polygon([[x-w/2,y-h],[x,y-h-d/2],[x+w/2,y-h],[x,y-h+d/2]],o.color);polygon([[x-w/2,y-h],[x,y-h-d/2],[x,y-h-d/2-tileH],[x-w/2,y-h-tileH*.5]],"#b69a70");polygon([[x,y-h-d/2],[x+w/2,y-h],[x+w/2,y-h-tileH*.5],[x,y-h-d/2-tileH]],"#72583f");ctx.fillStyle="#211c19";ctx.fillRect(x-w*.13,y-h+d*.1,w*.26,h*.6)}
function drawObject(o){const p=iso(o.x,o.y),s=tileW/48;if(o.building){building(p,o);return}
 if(o.kind==="dummy"){ctx.fillStyle="#161d18aa";ctx.beginPath();ctx.ellipse(p.x,p.y,14*s,6*s,0,0,7);ctx.fill();ctx.strokeStyle="#4b3928";ctx.lineWidth=5*s;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x,p.y-42*s);ctx.stroke();ctx.fillStyle="#a98250";ctx.beginPath();ctx.ellipse(p.x,p.y-37*s,13*s,16*s,0,0,7);ctx.fill();ctx.fillStyle="#e0c28b";ctx.fillRect(p.x-18*s,p.y-18*s,36*s,5*s);const hp=clamp(state.town.dummyHp,0,100),barW=48*s,barH=7*s,barY=p.y-67*s;ctx.fillStyle="#160f0f";ctx.fillRect(p.x-barW/2-1,barY-1,barW+2,barH+2);ctx.fillStyle="#542323";ctx.fillRect(p.x-barW/2,barY,barW,barH);if(hp>0){ctx.fillStyle="#ed3030";ctx.fillRect(p.x-barW/2,barY,barW*(hp/100),barH)}ctx.strokeStyle="#f2d9c0";ctx.lineWidth=Math.max(1,s);ctx.strokeRect(p.x-barW/2-1,barY-1,barW+2,barH+2);ctx.fillStyle="#fff4e8";ctx.font="bold "+Math.max(10,11*s)+"px system-ui";ctx.textAlign="center";ctx.shadowColor="#160f0f";ctx.shadowBlur=3;ctx.fillText(Math.ceil(hp)+"/100",p.x,barY-4*s);ctx.shadowBlur=0;if(selectedTarget){ctx.fillStyle="#ffe7a3";ctx.font="bold "+Math.max(10,11*s)+"px system-ui";ctx.fillText("IN RANGE",p.x,p.y-79*s)}}
 else if(o.kind==="board"){ctx.fillStyle="#3c3025";ctx.fillRect(p.x-3*s,p.y-30*s,6*s,30*s);ctx.fillStyle="#9c7144";ctx.fillRect(p.x-18*s,p.y-46*s,36*s,24*s)}
 else if(o.kind==="herb"){if(state.town.herbReady)for(let a=0;a<5;a++){ctx.strokeStyle="#9bc875";ctx.lineWidth=3*s;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x+Math.sin(a*1.3)*13*s,p.y-23*s);ctx.stroke()}}
 else if(o.kind==="ore"){if(state.town.oreReady)polygon([[p.x-14*s,p.y],[p.x-10*s,p.y-20*s],[p.x,p.y-31*s],[p.x+14*s,p.y-18*s],[p.x+17*s,p.y-3*s]],"#82979b")}
 else if(o.kind==="road")diamond(p.x,p.y,"#9b8158");
 ctx.fillStyle="#fff4d9";ctx.font="bold "+Math.max(10,12*s)+"px system-ui";ctx.textAlign="center";ctx.shadowColor="#142019";ctx.shadowBlur=4;ctx.fillText(o.name,p.x,p.y-52*s);ctx.shadowBlur=0;
}
function drawPlayer(){const p=iso(state.player.x,state.player.y),s=tileW/44;ctx.fillStyle="#10181099";ctx.beginPath();ctx.ellipse(p.x,p.y,16*s,7*s,0,0,7);ctx.fill();ctx.fillStyle="#28394e";ctx.fillRect(p.x-8*s,p.y-19*s,6*s,19*s);ctx.fillRect(p.x+2*s,p.y-19*s,6*s,19*s);ctx.fillStyle=state.equipment.body?"#8c6543":"#3f79a7";ctx.fillRect(p.x-11*s,p.y-40*s,22*s,24*s);ctx.fillStyle="#d9ad82";ctx.beginPath();ctx.arc(p.x,p.y-49*s,9*s,0,7);ctx.fill();ctx.fillStyle="#352820";ctx.beginPath();ctx.arc(p.x,p.y-52*s,9*s,Math.PI,Math.PI*2);ctx.fill();if(state.equipment.weapon){ctx.strokeStyle="#d4dce0";ctx.lineWidth=3*s;ctx.beginPath();ctx.moveTo(p.x+10*s,p.y-27*s);ctx.lineTo(p.x+22*s,p.y-45*s);ctx.stroke()}}
function render(){const w=viewW,h=viewH;ctx.clearRect(0,0,w,h);const bg=ctx.createLinearGradient(0,0,0,h);bg.addColorStop(0,"#293e34");bg.addColorStop(1,"#14231d");ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);const radius=Math.ceil(Math.max(w/tileW,h/tileH))+3;
 for(let y=Math.floor(camera.y)-radius;y<=camera.y+radius;y++)for(let x=Math.floor(camera.x)-radius;x<=camera.x+radius;x++){const p=iso(x,y);if(p.x<-tileW||p.x>w+tileW||p.y<-tileH||p.y>h+tileH)continue;diamond(p.x,p.y,((x+y)%7===0)?"#655b45":(((x+y)&1)?"#405c46":"#38523f"))}
 for(let n=1;n<10;n++){const p=iso(0,6+n);diamond(p.x,p.y,"#75664d")}
 const actors=objects.map(o=>({depth:o.x+o.y,draw:()=>drawObject(o)}));actors.push({depth:state.player.x+state.player.y,draw:drawPlayer});actors.sort((a,b)=>a.depth-b.depth).forEach(a=>a.draw());
 for(const e of effects){const p=iso(e.x,e.y),progress=clamp(e.age/e.duration,0,1),r=3.2*progress*tileW/2;ctx.strokeStyle=e.effect==="arcane"?"#9bd8f5aa":e.effect==="strike"?"#f4d28aaa":"#ffffffaa";ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(p.x,p.y,r,r*.5,0,0,Math.PI*2);ctx.stroke();ctx.fillStyle="#83c9e522";ctx.fill()}
 ctx.fillStyle="#fff";ctx.font="bold 13px system-ui";ctx.textAlign="left";ctx.fillText("HP "+state.player.hp+"  EN "+state.player.energy+"  "+money(state.player.copper),10,20);
}
function update(ts){const dt=Math.min(50,ts-last||16);last=ts;const p=state.player,sx=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0)+stick.x,sy=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0)+stick.y,screenLen=Math.hypot(sx,sy)||1;
 if(sx||sy){const ux=sx/screenLen,uy=sy/screenLen,worldX=(ux+uy)*Math.SQRT1_2,worldY=(uy-ux)*Math.SQRT1_2,nx=p.x+worldX*.004*dt,ny=p.y+worldY*.004*dt;if(!objects.some(o=>o.building&&Math.abs(nx-o.x)<o.w/2+.35&&Math.abs(ny-o.y)<o.h/2+.35)){p.x=nx;p.y=ny}state.quests.intro=true}
 camera.x=p.x;camera.y=p.y;selectedTarget=objects.find(o=>o.kind==="dummy"&&state.town.dummyHp>0&&Math.hypot(p.x-o.x,p.y-o.y)<=2.5)||null;ui.combat.hidden=!selectedTarget;if(selectedTarget){const hp=clamp(state.town.dummyHp,0,100);ui.combatName.textContent=selectedTarget.name;ui.combatHp.textContent=Math.ceil(hp)+"/100";ui.combatFill.style.width=hp+"%"}if(selectedTarget&&performance.now()-lastAttack>=650)performAutoAttack();updateVolumes(dt);ui.status.textContent="HP "+p.hp+"/"+p.maxHp+" · Energy "+p.energy+"/"+p.maxEnergy+" · "+money(p.copper);render();requestAnimationFrame(update)}
load();resizeCanvas();requestAnimationFrame(update);
})();