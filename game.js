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
let state=fresh(),camera={x:0,y:0},keys={},stick={x:0,y:0,active:false},toastTimer,selectedTarget=null;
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
function save(showMessage=true){try{localStorage.setItem(SAVE_KEY,JSON.stringify({version:1,state}));if(showMessage)toast("Game saved.");}catch(e){if(showMessage)toast("Could not save this game.");}}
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
function findTarget(){
 const p=state.player;
 return objects.filter(o=>o.kind==="dummy").map(o=>({o,d:Math.hypot(p.x-o.x,p.y-o.y)}))
  .filter(v=>v.d<=3.2).sort((a,b)=>a.d-b.d)[0]?.o||null;
}
function attack(ability){
 const p=state.player,target=selectedTarget||findTarget();
 if(!target){toast("No target in range.");return}
 const distance=Math.hypot(p.x-target.x,p.y-target.y);
 if(distance>(ability?3.2:2.5)){toast("Move closer to your target.");return}
 if(ability&&p.energy<20){toast("Not enough energy.");return}
 if(ability)p.energy-=20;
 const damage=ability?18:5+(state.equipment.weapon?defs[state.equipment.weapon].damage:0);
 state.dummy.hp=Math.max(0,state.dummy.hp-damage);state.quests[ability?"ability":"dummy"]=true;
 save(false);toast((ability?"Ability":"Strike")+" dealt "+damage+" damage.");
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
canvas.addEventListener("pointerdown",e=>{const r=canvas.getBoundingClientRect(),sx=e.clientX-r.left,sy=e.clientY-r.top,dx=(sx-r.width/2)/(tileW/2),dy=(sy-r.height/2)/(tileH/2),wx=camera.x+(dx+dy)/2,wy=camera.y+(dy-dx)/2;const o=objects.map(o=>({o,d:Math.hypot(o.x-wx,o.y-wy)})).filter(v=>v.d<1.35).sort((a,b)=>a.d-b.d)[0]?.o;if(o)interact(o)});
window.addEventListener("keydown",e=>{const k=e.key.toLowerCase();if(["arrowup","arrowdown","arrowleft","arrowright"," "].includes(k))e.preventDefault();keys[k]=true});
window.addEventListener("keyup",e=>keys[e.key.toLowerCase()]=false);
const joy=$("#joystick"),knob=$("#knob");
function moveStick(e){const r=joy.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,dx=e.clientX-cx,dy=e.clientY-cy,max=r.width*.34,len=Math.hypot(dx,dy)||1,scale=Math.min(1,max/len);stick.x=dx/max*scale;stick.y=dy/max*scale;knob.style.transform="translate("+stick.x*max+"px,"+stick.y*max+"px)"}
joy.addEventListener("pointerdown",e=>{e.preventDefault();stick.active=true;joy.setPointerCapture(e.pointerId);moveStick(e)});
joy.addEventListener("pointermove",e=>{if(stick.active)moveStick(e)});
function releaseStick(){stick.active=false;stick.x=stick.y=0;knob.style.transform="translate(0,0)"}
joy.addEventListener("pointerup",releaseStick);joy.addEventListener("pointercancel",releaseStick);
// One delegated click path keeps every footer control working on touch and mouse.
document.addEventListener("click",e=>{
 const b=e.target.closest("button");
 if(!b)return;
 switch(b.id){
  case "pack":e.preventDefault();inventory();break;
  case "tasks":e.preventDefault();tasks();break;
  case "attack":e.preventDefault();attack(false);break;
  case "ability":e.preventDefault();attack(true);break;
  case "save":e.preventDefault();save();break;
 }
});
let tileW=58,tileH=29,viewW=960,viewH=620,dpr=1;
function resizeCanvas(){
 const r=canvas.getBoundingClientRect();viewW=Math.max(1,r.width);viewH=Math.max(1,r.height);dpr=Math.min(2,window.devicePixelRatio||1);
 const bw=Math.round(viewW*dpr),bh=Math.round(viewH*dpr);
 if(canvas.width!==bw||canvas.height!==bh){canvas.width=bw;canvas.height=bh}
 ctx.setTransform(dpr,0,0,dpr,0,0);
 tileW=Math.max(42,Math.min(68,viewW/11));tileH=tileW*.5;
}
window.addEventListener("resize",resizeCanvas);if("ResizeObserver"in window)new ResizeObserver(resizeCanvas).observe($("#world"));
function iso(x,y){return{x:viewW/2+(x-camera.x-y+camera.y)*tileW/2,y:viewH*.58+(x-camera.x+y-camera.y)*tileH/2}}
function diamond(x,y,color){ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(x,y-tileH/2);ctx.lineTo(x+tileW/2,y);ctx.lineTo(x,y+tileH/2);ctx.lineTo(x-tileW/2,y);ctx.closePath();ctx.fill()}
function poly(points,color){ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);for(let n=1;n<points.length;n++)ctx.lineTo(points[n][0],points[n][1]);ctx.closePath();ctx.fill()}
function building(p,o){
 const w=tileW*.66,depth=tileH*.68,wall=tileH*1.55,roof=tileH*1.5,x=p.x,y=p.y;
 // The building has a raised foundation, two visible wall planes and a pitched roof.
 poly([[x-w/2,y-wall],[x,y-wall+depth/2],[x,y+depth/2],[x-w/2,y+depth/2-wall]],"#574332");
 poly([[x,y-wall+depth/2],[x+w/2,y-wall],[x+w/2,y+depth/2-wall],[x,y+depth/2]],"#3c3028");
 poly([[x-w/2,y-wall],[x,y-wall-depth/2],[x+w/2,y-wall],[x,y-wall+depth/2]],o.color);
 poly([[x-w/2,y-wall],[x,y-wall-depth/2],[x,y-wall-depth/2-roof*.45],[x-w/2,y-wall-roof*.2]],"#b69a70");
 poly([[x,y-wall-depth/2],[x+w/2,y-wall],[x+w/2,y-wall-roof*.2],[x,y-wall-depth/2-roof*.45]],"#72583f");
 // Roof seams and timber framing add readable structure and depth.
 ctx.strokeStyle="#d4bd91aa";ctx.lineWidth=1.2;ctx.beginPath();
 ctx.moveTo(x-w*.34,y-wall-roof*.12);ctx.lineTo(x-w*.34,y-wall+depth*.35);
 ctx.moveTo(x+w*.34,y-wall-roof*.12);ctx.lineTo(x+w*.34,y-wall+depth*.35);
 ctx.moveTo(x-w*.32,y-wall-roof*.12);ctx.lineTo(x,y-wall-depth/2-roof*.4);
 ctx.moveTo(x+w*.32,y-wall-roof*.12);ctx.lineTo(x,y-wall-depth/2-roof*.4);ctx.stroke();
 ctx.fillStyle="#211c19";ctx.fillRect(x-w*.13,y-wall+depth*.05,w*.26,wall*.52);
 ctx.fillStyle="#d6bd91";ctx.fillRect(x+w*.16,y-wall*.48,3,3);
 ctx.strokeStyle="#d5bd91";ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x,y-wall-depth/2-roof*.45);ctx.lineTo(x,y-wall+depth/2);ctx.stroke();
}
function drawProp(o){
 const p=iso(o.x,o.y),s=tileW/58;
 if(o.building){building(p,o);return}
 if(o.kind==="dummy"){
   if(selectedTarget===o){ctx.strokeStyle="#f3d16f";ctx.lineWidth=2.5*s;ctx.beginPath();ctx.ellipse(p.x,p.y+1,22*s,9*s,0,0,Math.PI*2);ctx.stroke();ctx.fillStyle="#ffe69a";ctx.font="bold 10px system-ui";ctx.textAlign="center";ctx.fillText("TARGET",p.x,p.y-56*s)}
   ctx.fillStyle="#161d18aa";ctx.beginPath();ctx.ellipse(p.x,p.y+2,14*s,6*s,0,0,Math.PI*2);ctx.fill();
   ctx.strokeStyle="#4b3928";ctx.lineWidth=5*s;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x,p.y-43*s);ctx.stroke();
   ctx.fillStyle="#a98250";ctx.beginPath();ctx.ellipse(p.x,p.y-38*s,13*s,16*s,0,0,Math.PI*2);ctx.fill();
   ctx.fillStyle="#e0c28b";ctx.fillRect(p.x-18*s,p.y-18*s,36*s,5*s);
 } else if(o.kind==="board"){
   ctx.fillStyle="#3c3025";ctx.fillRect(p.x-3*s,p.y-30*s,6*s,30*s);ctx.fillStyle="#9c7144";ctx.fillRect(p.x-17*s,p.y-45*s,34*s,22*s);ctx.strokeStyle="#e0c99e";ctx.strokeRect(p.x-17*s,p.y-45*s,34*s,22*s);
 } else if(o.kind==="herb"){
   for(let a=0;a<5;a++){ctx.strokeStyle="#9bc875";ctx.lineWidth=3*s;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.quadraticCurveTo(p.x+Math.sin(a*1.3)*7*s,p.y-12*s,p.x+Math.sin(a*1.3)*13*s,p.y-23*s);ctx.stroke()}
 } else if(o.kind==="ore"){
   poly([[p.x-14*s,p.y],[p.x-10*s,p.y-20*s],[p.x,p.y-31*s],[p.x+14*s,p.y-18*s],[p.x+17*s,p.y-3*s]],"#586d76");
   poly([[p.x-10*s,p.y-20*s],[p.x,p.y-31*s],[p.x+3*s,p.y-9*s],[p.x-14*s,p.y]],"#aab9b9");
 } else if(o.kind==="road"){diamond(p.x,p.y,"#9b8158")}
 ctx.fillStyle="#fff4d9";ctx.font="bold "+Math.max(10,12*s)+"px system-ui";ctx.textAlign="center";ctx.shadowColor="#142019";ctx.shadowBlur=4;ctx.fillText(o.name,p.x,p.y-52*s);ctx.shadowBlur=0;
}
function drawPlayer(){
 const p=iso(state.player.x,state.player.y),s=tileW/58;
 // Bright ground marker and strong silhouette keep the hero visible on every background tile.
 ctx.fillStyle="#10181099";ctx.beginPath();ctx.ellipse(p.x,p.y+2,16*s,7*s,0,0,Math.PI*2);ctx.fill();
 ctx.strokeStyle="#e7d29c";ctx.lineWidth=2*s;ctx.beginPath();ctx.ellipse(p.x,p.y+1,12*s,5*s,0,0,Math.PI*2);ctx.stroke();
 ctx.fillStyle="#28394e";ctx.fillRect(p.x-8*s,p.y-19*s,6*s,19*s);ctx.fillRect(p.x+2*s,p.y-19*s,6*s,19*s);
 ctx.fillStyle=state.equipment.body?"#8c6543":"#3f79a7";ctx.beginPath();ctx.moveTo(p.x-12*s,p.y-39*s);ctx.lineTo(p.x+12*s,p.y-39*s);ctx.lineTo(p.x+10*s,p.y-16*s);ctx.lineTo(p.x-10*s,p.y-16*s);ctx.closePath();ctx.fill();
 ctx.strokeStyle="#172333";ctx.lineWidth=2*s;ctx.stroke();
 ctx.fillStyle="#d9ad82";ctx.beginPath();ctx.arc(p.x,p.y-49*s,9*s,0,Math.PI*2);ctx.fill();
 ctx.fillStyle="#352820";ctx.beginPath();ctx.arc(p.x,p.y-52*s,9*s,Math.PI,Math.PI*2);ctx.fill();
 ctx.fillStyle="#fff";ctx.font="bold 11px system-ui";ctx.textAlign="center";ctx.fillText("YOU",p.x,p.y-65*s);
 if(state.equipment.weapon){ctx.strokeStyle="#d4dce0";ctx.lineWidth=3*s;ctx.beginPath();ctx.moveTo(p.x+10*s,p.y-28*s);ctx.lineTo(p.x+22*s,p.y-46*s);ctx.stroke()}
}
function draw(){
 resizeCanvas();const w=viewW,h=viewH;ctx.clearRect(0,0,w,h);
 const bg=ctx.createLinearGradient(0,0,0,h);bg.addColorStop(0,"#293e34");bg.addColorStop(1,"#14231d");ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
 // Draw only the visible ground around the camera. The diamond plane is deliberately large enough to fill mobile screens.
 const radius=Math.ceil(Math.max(w/tileW,h/tileH))+3,cx=Math.floor(camera.x),cy=Math.floor(camera.y);
 for(let y=cy-radius;y<=cy+radius;y++)for(let x=cx-radius;x<=cx+radius;x++){
   const p=iso(x,y);if(p.x < -tileW||p.x>w+tileW||p.y < -tileH||p.y>h+tileH)continue;
   const path=((x+y)%7===0),c=path?"#655b45":(((x+y)&1)?"#405c46":"#38523f");
   diamond(p.x,p.y,c);
   // Small deterministic grass and stone details break up the repeating floor.
   const seed=Math.abs((x*73856093)^(y*19349663)),s=tileW/58;
   if(seed%5===0){ctx.strokeStyle="#78916a88";ctx.lineWidth=1.2*s;ctx.beginPath();ctx.moveTo(p.x-5*s,p.y+2*s);ctx.lineTo(p.x-7*s,p.y-5*s);ctx.moveTo(p.x-5*s,p.y+2*s);ctx.lineTo(p.x+1*s,p.y-7*s);ctx.stroke()}
   if(seed%11===0){ctx.fillStyle="#a1a18a55";ctx.beginPath();ctx.ellipse(p.x+9*s,p.y+2*s,2*s,1.2*s,-.3,0,Math.PI*2);ctx.fill()}
   ctx.strokeStyle="#66806055";ctx.lineWidth=.65;ctx.beginPath();ctx.moveTo(p.x,p.y-tileH/2);ctx.lineTo(p.x+tileW/2,p.y);ctx.lineTo(p.x,p.y+tileH/2);ctx.lineTo(p.x-tileW/2,p.y);ctx.closePath();ctx.stroke();
 }
 // A raised, narrowing stone road leads away from the town.
 for(let n=1;n<9;n++){const p=iso(0,5+n);diamond(p.x,p.y,"#75664d");diamond(p.x,p.y-2,"#8d7958")}
 const actors=objects.map(o=>({depth:o.x+o.y,fn:()=>drawProp(o)}));
 actors.push({depth:state.player.x+state.player.y,fn:drawPlayer});
 actors.sort((a,b)=>a.depth-b.depth).forEach(a=>a.fn());
 ctx.fillStyle="#fff";ctx.font="bold 13px system-ui";ctx.textAlign="left";ctx.fillText("HP "+state.player.hp+"   Energy "+state.player.energy+"   Gold "+state.player.gold,10,19);
 requestAnimationFrame(draw);
}
function tick(){
 const p=state.player;selectedTarget=findTarget();const dx=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0)+stick.x,dy=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0)+stick.y,l=Math.hypot(dx,dy)||1;
 if(dx||dy){p.x+=dx/l*.075;p.y+=dy/l*.075;state.quests.intro=true}
 camera.x=p.x;camera.y=p.y;
 ui.status.textContent="HP "+p.hp+"/"+p.maxHp+" · Energy "+p.energy+"/"+p.maxEnergy+" · Gold "+p.gold;
 requestAnimationFrame(tick);
}
load();resizeCanvas();draw();tick();
})();