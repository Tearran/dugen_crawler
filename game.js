(() => {
"use strict";
const $=s=>document.querySelector(s), canvas=$("#game"),ctx=canvas.getContext("2d");
const ui={status:$("#status"),panel:$("#panel"),title:$("#panel-title"),content:$("#panel-content"),toast:$("#toast")};
const SAVE_KEY="dugen-crawler-save-v1";
const defs={
 tunic:{name:"Cloth tunic",type:"armor",slot:"body",price:8,desc:"Simple travel clothing."},
 leather:{name:"Leather vest",type:"armor",slot:"body",price:30,desc:"Basic leather protection."},
 hammer:{name:"Apprentice hammer",type:"weapon",slot:"weapon",damage:5,price:20,desc:"A dependable starter weapon."},
 ring:{name:"Copper ring",type:"trinket",slot:"trinket",price:35,desc:"A small keepsake."},
 heal:{name:"Healing potion",type:"consumable",effect:"heal",price:8,desc:"Restores 30 health."},
 focus:{name:"Ability potion",type:"consumable",effect:"focus",price:12,desc:"Restores 30 energy."},
 herb:{name:"Wild herb",type:"material",price:3,desc:"A useful gathering material."},
 ore:{name:"Iron ore",type:"material",price:5,desc:"A lump of iron ore."}
};
const item=(def,owner="player")=>({id:crypto.randomUUID?crypto.randomUUID():String(Date.now())+Math.random(),def,owner});
const fresh=()=>({
 player:{x:0,y:0,hp:100,maxHp:100,energy:60,maxEnergy:60,gold:40},
 items:[item("tunic"),item("hammer"),item("heal"),item("heal"),item("heal"),item("focus")],
 equipment:{body:null,weapon:null,trinket:null},
 quests:{intro:false,gear:false,trade:false,dummy:false,ability:false,delivery:false},
 merchant:{stock:["leather","ring","heal","focus","herb","ore"],gold:100},
 dummy:{hp:100,maxHp:100},ledger:[]
});
let state=fresh(),camera={x:0,y:0},keys={},touch={up:0,down:0,left:0,right:0},toastTimer;
const objects=[
{x:-3,y:-2,name:"Inn",kind:"inn",color:"#805b40",building:true},
{x:0,y:-2,name:"Blacksmith",kind:"smith",color:"#536a78",building:true},
{x:3,y:-2,name:"General Store",kind:"store",color:"#927448",building:true},
{x:-3,y:2,name:"Task Board",kind:"board"},
{x:0,y:3,name:"Training Dummy",kind:"dummy"},
{x:3,y:2,name:"Herb Patch",kind:"herb"},
{x:5,y:2,name:"Ore Vein",kind:"ore"},
{x:0,y:6,name:"Dungeon Road",kind:"road"}
];
function toast(s){ui.toast.textContent=s;ui.toast.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>ui.toast.classList.remove("show"),2100)}
function save(){try{localStorage.setItem(SAVE_KEY,JSON.stringify({version:1,state}));toast("Game saved.");}catch(e){toast("Could not save this game.");}}
function load(){try{const raw=localStorage.getItem(SAVE_KEY);if(!raw)return;const d=JSON.parse(raw);if(d.version!==1||!d.state?.player||!Array.isArray(d.state.items))throw Error("bad save");state=d.state;toast("Saved game loaded.");}catch(e){localStorage.removeItem(SAVE_KEY);toast("Save was damaged. A new game has started.");}}
function show(title,html){ui.title.textContent=title;ui.content.innerHTML=html;ui.panel.hidden=false}
function close(){ui.panel.hidden=true}
$("#close").onclick=close;
function btn(label,action,arg=""){return '<button data-action="'+action+'" data-arg="'+arg+'">'+label+'</button>'}
function getDef(inst){return defs[inst.def]||{name:"Unknown item",type:"misc",price:0,desc:""}}
function inventory(){
 const gear=Object.entries(state.equipment).map(([slot,id])=>"<p><b>"+slot+":</b> "+(id?defs[id].name:"Empty")+"</p>").join("");
 const rows=state.items.map((it,i)=>{const d=getDef(it);return '<div class="item"><span><b>'+d.name+'</b><small>'+d.desc+'</small></span>'+btn("Inspect","inspect",i)+'</div>'}).join("");
 show("Inventory",'<p>Gold: '+state.player.gold+' · Health: '+state.player.hp+'/'+state.player.maxHp+' · Energy: '+state.player.energy+'/'+state.player.maxEnergy+'</p><h3>Equipped</h3>'+gear+'<h3>Pack</h3>'+(rows||"<p>Your pack is empty.</p>"));
}
function inspect(i){
 const it=state.items[Number(i)];if(!it)return;const d=getDef(it);let actions="";
 if(d.slot)actions+=btn("Equip","equip",i);
 if(d.type==="consumable")actions+=btn("Use","use",i);
 actions+=btn("Drop","drop",i);
 show(d.name,"<p>"+d.desc+"</p><p>Instance ID: <code>"+it.id.slice(0,8)+"</code></p>"+actions);
}
function shop(){
 const stock=state.merchant.stock.map((id,i)=>{const d=defs[id];return '<div class="item"><span><b>'+d.name+'</b><small>'+d.price+' gold</small></span>'+btn("Buy","buy",i)+'</div>'}).join("");
 const sells=state.items.map((it,i)=>{const d=getDef(it),price=Math.max(1,Math.floor(d.price*.75));return '<div class="item"><span>'+d.name+'<small>Sell for '+price+' gold</small></span>'+btn("Sell","sell",i)+'</div>'}).join("");
 show("General Store",'<p>Merchant funds: '+state.merchant.gold+' gold.</p><h3>For sale</h3>'+stock+'<h3>Sell from pack</h3>'+(sells||"<p>Nothing to sell.</p>"));
}
function tasks(){
 const rows=[["intro","Meet the innkeeper and learn to move."],["gear","Equip your hammer or armour."],["trade","Buy or sell at the General Store."],["dummy","Strike the training dummy."],["ability","Test the area ability."],["delivery","Gather a wild herb and return to the innkeeper."]];
 show("Town Tasks",rows.map(([k,t])=>"<p>"+(state.quests[k]?"✓ ":"○ ")+t+"</p>").join(""));
}
function interact(o){
 if(!o)return;
 if(o.kind==="inn"){state.quests.intro=true;show("The Wayfarer Inn","<p>Welcome, traveler. This town is safe. Visit the smith and store, then practice at the training dummy.</p><p>Town job: gather a wild herb from the patch and return here.</p>"+btn("Save game","save"));}
 if(o.kind==="smith"){show("Blacksmith","<p>Equip your starter hammer from your pack. The smith can inspect your equipment.</p><p>Weapon: "+(state.equipment.weapon?defs[state.equipment.weapon].name:"None")+"</p>"+btn("Open inventory","inventory"));}
 if(o.kind==="store")shop();
 if(o.kind==="board")tasks();
 if(o.kind==="dummy")show("Training Dummy","<p>Dummy health: "+state.dummy.hp+"/"+state.dummy.maxHp+"</p><p>Stand close and use Attack or Ability.</p>"+btn("Reset dummy","reset"));
 if(o.kind==="herb"||o.kind==="ore"){state.items.push(item(o.kind));toast("Collected "+defs[o.kind].name+".");save();}
 if(o.kind==="road")show("Road to the Depths","<p>The dungeon entrance lies beyond this road. Dungeon levels are not part of this town prototype yet.</p>");
}
function nearby(){return objects.map(o=>({o,d:Math.hypot(state.player.x-o.x,state.player.y-o.y)})).filter(v=>v.d<1.5).sort((a,b)=>a.d-b.d)[0]?.o}
function attack(ability){
 const p=state.player;if(ability&&p.energy<20){toast("Not enough energy.");return}
 if(Math.hypot(p.x,p.y-3)>(ability?2.7:1.8)){toast("Move closer to the training dummy.");return}
 if(ability)p.energy-=20;
 const damage=ability?18:5+(state.equipment.weapon?defs[state.equipment.weapon].damage:0);
 state.dummy.hp=Math.max(0,state.dummy.hp-damage);state.quests[ability?"ability":"dummy"]=true;
 toast((ability?"Ability":"Strike")+" dealt "+damage+" damage.");save();
}
function action(name,arg){
 const i=Number(arg),it=state.items[i],d=it&&getDef(it);
 if(name==="inspect")inspect(i);
 if(name==="inventory")inventory();
 if(name==="save")save();
 if(name==="reset"){state.dummy.hp=state.dummy.maxHp;interact(objects.find(o=>o.kind==="dummy"));}
 if(name==="equip"&&it&&d.slot){state.equipment[d.slot]=it.def;state.items.splice(i,1);state.quests.gear=true;inventory();save();}
 if(name==="use"&&it&&d.type==="consumable"){if(d.effect==="heal")state.player.hp=Math.min(state.player.maxHp,state.player.hp+30);else state.player.energy=Math.min(state.player.maxEnergy,state.player.energy+30);state.items.splice(i,1);inventory();save();}
 if(name==="drop"&&it){state.items.splice(i,1);inventory();save();}
 if(name==="buy"){const id=state.merchant.stock[i],price=defs[id]?.price;if(id&&state.player.gold>=price){state.player.gold-=price;state.items.push(item(id));state.ledger.push({type:"buy",item:id,price});state.quests.trade=true;shop();save()}else toast("Not enough gold.");}
 if(name==="sell"&&it){const price=Math.max(1,Math.floor(d.price*.75));state.items.splice(i,1);state.player.gold+=price;state.merchant.gold-=price;state.ledger.push({type:"sell",item:it.def,price});state.quests.trade=true;shop();save();}
}
ui.content.addEventListener("click",e=>{const b=e.target.closest("button[data-action]");if(b)action(b.dataset.action,b.dataset.arg)});
canvas.addEventListener("pointerdown",e=>{const r=canvas.getBoundingClientRect(),sx=(e.clientX-r.left)*canvas.width/r.width,sy=(e.clientY-r.top)*canvas.height/r.height;const wx=(sx-canvas.width/2)/32+camera.x,wy=(sy-canvas.height/2)/16+camera.y;const o=objects.find(o=>Math.abs(o.x-wx)<1.2&&Math.abs(o.y-wy)<1.2);if(o)interact(o)});
window.addEventListener("keydown",e=>{const k=e.key.toLowerCase();if(["arrowup","arrowdown","arrowleft","arrowright"," "].includes(k))e.preventDefault();keys[k]=true});
window.addEventListener("keyup",e=>keys[e.key.toLowerCase()]=false);
document.querySelectorAll("[data-move]").forEach(b=>{const k=b.dataset.move;const down=e=>{e.preventDefault();touch[k]=1},up=e=>{e.preventDefault();touch[k]=0};b.addEventListener("pointerdown",down);["pointerup","pointerleave","pointercancel"].forEach(ev=>b.addEventListener(ev,up))});
$("#pack").onclick=inventory;$("#tasks").onclick=tasks;$("#attack").onclick=()=>attack(false);$("#ability").onclick=()=>attack(true);$("#save").onclick=save;
function iso(x,y){return{x:canvas.width/2+(x-camera.x-y+camera.y)*32,y:canvas.height/2+(x-camera.x+y-camera.y)*16}}
function diamond(x,y,color){ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(x,y-16);ctx.lineTo(x+32,y);ctx.lineTo(x,y+16);ctx.lineTo(x-32,y);ctx.closePath();ctx.fill()}
function draw(){
 const w=canvas.width,h=canvas.height;ctx.clearRect(0,0,w,h);ctx.fillStyle="#182522";ctx.fillRect(0,0,w,h);
 for(let y=-14;y<=14;y++)for(let x=-17;x<=17;x++){const p=iso(x,y);diamond(p.x,p.y,((x+y)&1)?"#30443a":"#354a3e")}
 objects.slice().sort((a,b)=>a.y-b.y).forEach(o=>{const p=iso(o.x,o.y);
 if(o.building){ctx.fillStyle=o.color;ctx.fillRect(p.x-32,p.y-44,64,44);ctx.fillStyle="#c3a77d";ctx.fillRect(p.x-37,p.y-49,74,9);ctx.fillStyle="#302b26";ctx.fillRect(p.x-9,p.y-27,18,27)}
 else{ctx.fillStyle=o.kind==="dummy"?"#b18a59":o.kind==="board"?"#a77c4c":o.kind==="herb"?"#68a66a":o.kind==="ore"?"#8799a0":"#a98b60";ctx.beginPath();ctx.arc(p.x,p.y-9,11,0,Math.PI*2);ctx.fill()}
 ctx.fillStyle="#fff";ctx.font="12px system-ui";ctx.textAlign="center";ctx.fillText(o.name,p.x,p.y-57);
 });
 const p=iso(state.player.x,state.player.y);ctx.fillStyle="#e0bd83";ctx.beginPath();ctx.arc(p.x,p.y-13,9,0,Math.PI*2);ctx.fill();ctx.fillStyle="#385779";ctx.fillRect(p.x-8,p.y-4,16,18);
 ctx.fillStyle="#fff";ctx.font="13px system-ui";ctx.textAlign="left";ctx.fillText("HP "+state.player.hp+"   Energy "+state.player.energy+"   Gold "+state.player.gold,12,20);
 requestAnimationFrame(draw);
}
function tick(){
 const p=state.player,dx=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0)+touch.right-touch.left,dy=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0)+touch.down-touch.up,l=Math.hypot(dx,dy)||1;
 if(dx||dy){p.x+=dx/l*.075;p.y+=dy/l*.075;state.quests.intro=true}
 camera.x+=(p.x-camera.x)*.09;camera.y+=(p.y-camera.y)*.09;
 ui.status.textContent="HP "+p.hp+"/"+p.maxHp+" · Energy "+p.energy+"/"+p.maxEnergy+" · Gold "+p.gold;
 requestAnimationFrame(tick);
}
load();draw();tick();
})();