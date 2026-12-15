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
let state=fresh(),camera={x:0,y:0},keys={},stick={x:0,y:0,active:false},toastTimer;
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
const joy=$("#joystick"),knob=$("#knob");
function moveStick(e){const r=joy.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,dx=e.clientX-cx,dy=e.clientY-cy,max=r.width*.34,len=Math.hypot(dx,dy)||1,scale=Math.min(1,max/len);stick.x=dx/max*scale;stick.y=dy/max*scale;knob.style.transform="translate("+stick.x*max+"px,"+stick.y*max+"px)"}
joy.addEventListener("pointerdown",e=>{e.preventDefault();stick.active=true;joy.setPointerCapture(e.pointerId);moveStick(e)});
joy.addEventListener("pointermove",e=>{if(stick.active)moveStick(e)});
function releaseStick(){stick.active=false;stick.x=stick.y=0;knob.style.transform="translate(0,0)"}
joy.addEventListener("pointerup",releaseStick);joy.addEventListener("pointercancel",releaseStick);
$("#pack").onclick=inventory;$("#tasks").onclick=tasks;$("#attack").onclick=()=>attack(false);$("#ability").onclick=()=>attack(true);$("#save").onclick=save;
function iso(x,y){return{x:canvas.width/2+(x-camera.x-y+camera.y)*32,y:canvas.height/2+(x-camera.x+y-camera.y)*16}}
function diamond(x,y,color){ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(x,y-16);ctx.lineTo(x+32,y);ctx.lineTo(x,y+16);ctx.lineTo(x-32,y);ctx.closePath();ctx.fill()}
function poly(points,color){ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);for(let n=1;n<points.length;n++)ctx.lineTo(points[n][0],points[n][1]);ctx.closePath();ctx.fill()}
function building(p,o){
 const x=p.x,y=p.y;
 // Deep front and side walls, with a raised roof and dark doorway.
 poly([[x-31,y-37],[x,y-21],[x,y+17],[x-31,y+1]],"#594331");
 poly([[x,y-21],[x+31,y-37],[x+31,y+1],[x,y+17]],"#3e342d");
 poly([[x-37,y-42],[x,y-62],[x+37,y-42],[x,y-22]],o.color);
 poly([[x-37,y-42],[x,y-22],[x,y-15],[x-37,y-35]],"#a78b62");
 poly([[x,y-22],[x+37,y-42],[x+37,y-35],[x,y-15]],"#6f5a43");
 // roof ridge highlights and door
 ctx.strokeStyle="#d1b78b";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,y-62);ctx.lineTo(x,y-22);ctx.stroke();
 ctx.fillStyle="#241f1c";ctx.fillRect(x-9,y-17,18,34);
 ctx.fillStyle="#cbb68f";ctx.fillRect(x+5,y-2,2,2);
}
function draw(){
 const w=canvas.width,h=canvas.height;ctx.clearRect(0,0,w,h);
 const bg=ctx.createLinearGradient(0,0,0,h);bg.addColorStop(0,"#263c35");bg.addColorStop(1,"#172720");ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
 // A continuous diamond-tiled world with subtle seams and raised path stones.
 for(let y=-18;y<=18;y++)for(let x=-22;x<=22;x++){const p=iso(x,y);diamond(p.x,p.y,((x+y)&1)?"#405a47":"#3b5342");ctx.strokeStyle="#526b51";ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(p.x,p.y-16);ctx.lineTo(p.x+32,p.y);ctx.lineTo(p.x,p.y+16);ctx.lineTo(p.x-32,p.y);ctx.closePath();ctx.stroke()}
 // Road toward the dungeon.
 for(let n=1;n<8;n++){const p=iso(0,5+n);diamond(p.x,p.y,"#77674d");diamond(p.x,p.y-2,"#8b7958")}
 // Sort every prop and the hero by ground position for proper overlap.
 const actors=objects.map(o=>({y:o.y,draw:()=>{const p=iso(o.x,o.y);if(o.building)building(p,o);else{
   const colors={dummy:"#a98250",board:"#9c7144",herb:"#69a96c",ore:"#83969d",road:"#9b8158"};
   const color=colors[o.kind]||"#a98b60";
   if(o.kind==="dummy"){ctx.strokeStyle="#4b3928";ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(p.x,p.y-2);ctx.lineTo(p.x,p.y-43);ctx.stroke();ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(p.x,p.y-37,13,17,0,0,Math.PI*2);ctx.fill();ctx.fillStyle="#e0c28b";ctx.fillRect(p.x-18,p.y-18,36,5)}
   else if(o.kind==="board"){ctx.fillStyle="#5b3e2b";ctx.fillRect(p.x-3,p.y-30,6,30);ctx.fillStyle=color;ctx.fillRect(p.x-17,p.y-45,34,22);ctx.strokeStyle="#d7bd8b";ctx.strokeRect(p.x-17,p.y-45,34,22)}
   else if(o.kind==="herb"){for(let a=0;a<5;a++){ctx.strokeStyle="#a2ce75";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x+Math.sin(a*1.3)*12,p.y-18-a%2*5);ctx.stroke()}}
   else if(o.kind==="ore"){poly([[p.x-14,p.y-2],[p.x-10,p.y-20],[p.x,p.y-31],[p.x+13,p.y-18],[p.x+17,p.y-3]],"#667a83");poly([[p.x-10,p.y-20],[p.x,p.y-31],[p.x+3,p.y-9],[p.x-14,p.y-2]],"#aab9b9")}
   else {diamond(p.x,p.y,color)}
  }
  ctx.fillStyle="#fff4d9";ctx.font="bold 12px system-ui";ctx.textAlign="center";ctx.shadowColor="#142019";ctx.shadowBlur=4;ctx.fillText(o.name,p.x,p.y-66);ctx.shadowBlur=0;
 }}));
 actors.push({y:state.player.y,draw:()=>{const p=iso(state.player.x,state.player.y);
   // Ground shadow, legs, torso, head and equipment silhouette.
   ctx.fillStyle="#14201999";ctx.beginPath();ctx.ellipse(p.x,p.y+1,14,7,0,0,Math.PI*2);ctx.fill();
   ctx.fillStyle="#293c53";ctx.fillRect(p.x-8,p.y-17,6,17);ctx.fillRect(p.x+2,p.y-17,6,17);
   ctx.fillStyle=state.equipment.body?"#806044":"#42678a";ctx.beginPath();ctx.moveTo(p.x-11,p.y-37);ctx.lineTo(p.x+11,p.y-37);ctx.lineTo(p.x+9,p.y-15);ctx.lineTo(p.x-9,p.y-15);ctx.fill();
   ctx.fillStyle="#d7ad82";ctx.beginPath();ctx.arc(p.x,p.y-46,9,0,Math.PI*2);ctx.fill();
   ctx.fillStyle="#382c25";ctx.beginPath();ctx.arc(p.x,p.y-50,9,Math.PI,Math.PI*2);ctx.fill();
   if(state.equipment.weapon){ctx.strokeStyle="#c4cbd0";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(p.x+10,p.y-28);ctx.lineTo(p.x+20,p.y-43);ctx.stroke()}
 }});
 actors.sort((a,b)=>a.y-b.y).forEach(a=>a.draw());
 ctx.fillStyle="#fff";ctx.font="bold 13px system-ui";ctx.textAlign="left";ctx.fillText("HP "+state.player.hp+"   Energy "+state.player.energy+"   Gold "+state.player.gold,14,22);
 requestAnimationFrame(draw);
}
function tick(){
 const p=state.player,dx=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0)+stick.x,dy=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0)+stick.y,l=Math.hypot(dx,dy)||1;
 if(dx||dy){p.x+=dx/l*.075;p.y+=dy/l*.075;state.quests.intro=true}
 camera.x+=(p.x-camera.x)*.09;camera.y+=(p.y-camera.y)*.09;
 ui.status.textContent="HP "+p.hp+"/"+p.maxHp+" · Energy "+p.energy+"/"+p.maxEnergy+" · Gold "+p.gold;
 requestAnimationFrame(tick);
}
load();draw();tick();
})();