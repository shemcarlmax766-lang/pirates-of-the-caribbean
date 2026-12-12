// LEGENDS OF THE SEVEN SEAS — Core Game Engine (modular systems in one runtime)
// Systems: Player, Combat, Ship/Sailing, Naval, Quests, NPC, World, Weather, Day/Night
import { CAMPAIGNS, ALL_MISSIONS, ITEMS, SHIP_CLASSES, FACTIONS, COMBAT_STYLES, NPC_DEFS, REGIONS, ENEMY_TYPES } from './data.js';
import { AudioManager } from './audio.js';
import { SaveManager } from './save.js';

export class Game {
  constructor(canvas, ui){
    this.canvas=canvas; this.ctx=canvas.getContext('2d'); this.ui=ui;
    this.audio=new AudioManager();
    this.state='menu'; // menu, create, play, dialogue, dead, victory
    this.mode='foot'; // foot | ship
    this.keys={}; this.mouse={x:0,y:0,down:false};
    this.cam={x:0,y:0,zoom:1};
    this.time=0; this.dayTime=0.35; this.weather='clear'; this.weatherTimer=0; this.wind={dir:0.6, speed:1};
    this.particles=[]; this.floaters=[];
    this.enemies=[]; this.ships=[]; this.treasures=[]; this.npcs=[];
    this.missionTarget=null; this.shake=0;
    this.settings={ volume:0.5, quality:'high', music:true, sfx:true, showMinimap:true };
    this.bindInput();
    this.newGameState();
    this.loop=this.loop.bind(this); requestAnimationFrame(this.loop);
  }
  newGameState(){
    this.player={ name:'Wanderer', style:'duelist', x:620, y:620, vx:0, vy:0, hp:100, maxHp:100, stamina:100, maxStamina:100, gold:100, level:1, xp:0, angle:0, blocking:false, dodging:0, attackCd:0, combo:0, comboTimer:0, lockOn:null, facing:1, onShip:false, swimming:false, dead:false };
    this.inventory=['rusty_sword','rum']; this.equipped={ sword:'rusty_sword', pistol:null, clothing:null };
    this.shipsOwned=['sloop']; this.currentShip='sloop';
    this.ship={ x:900, y:700, angle:0, speed:0, sail:0, hull:60, maxHull:60, cannonCd:0, reload:0, anchored:false };
    this.reputation={ royal:0, pirates:0, guild:0, drowned:0, order:0 };
    this.quests={ currentIndex:0, active:null, completed:[], kills:0, navalKills:0, treasuresFound:0, relics:[] };
    this.discovered=['harbour']; this.decisions=[];
    this.slot=1; this.spawnWorld();
  }
  spawnWorld(){
    this.npcs=NPC_DEFS.map(n=>({...n, bob:Math.random()*6}));
    this.enemies=[]; this.ships=[]; this.treasures=[];
    // Treasure spots (hidden, not auto-revealed)
    const spots=[{x:1650,y:450,reward:'gold_idol'},{x:1750,y:1350,reward:'cursed_coin'},{x:3100,y:500,reward:'gold_idol'},{x:3200,y:1400,reward:'cursed_coin'},{x:4600,y:900,reward:'gold_idol'},{x:700,y:300,reward:'cursed_coin'}];
    spots.forEach((s,i)=>this.treasures.push({...s,id:'t'+i,found:false,clue:i<2}));
    // Ambient enemy ships
    for(let i=0;i<5;i++) this.ships.push({x:1500+Math.random()*2500,y:300+Math.random()*1500,angle:Math.random()*6.28,speed:0.6,hull:80,maxHull:80,hostile:true,cd:0,name:'Pirate Brigantine'});
    this.ships.push({x:1000,y:900,angle:0,speed:0.4,hull:100,maxHull:100,hostile:false,cd:0,name:'Merchant Vessel'});
    this.spawnEnemiesForMission();
  }
  spawnEnemiesForMission(){
    this.enemies=[];
    const m=ALL_MISSIONS[this.quests.currentIndex];
    if(!m) return;
    const type=m.enemy|| (m.type==='kill'?'pirate':null);
    if(m.type==='kill'||m.type==='boss'){
      const count=m.type==='boss'?1:(m.count||3);
      const base = m.type==='boss' ? (m.enemy||'captain_damned') : (m.enemy||'pirate');
      for(let i=0;i<count;i++){
        const t=ENEMY_TYPES[base]||ENEMY_TYPES.pirate;
        // boss near mission area, others near harbour/isles
        const cx = m.campaignId>=3 ? 3100 : 750, cy = m.campaignId>=3 ? 500 : 650;
        this.enemies.push({x:cx+ (i*60-100), y:cy+(i*40), hp:t.hp, maxHp:t.hp, dmg:t.dmg, speed:t.speed, gold:t.gold, color:t.color, name:t.name, boss:!!t.boss, type:base, atkCd:0, hitFlash:0, angle:0});
      }
    } else {
      // ambient pirates near harbour
      for(let i=0;i<3;i++){ const t=ENEMY_TYPES.pirate; this.enemies.push({x:800+i*80,y:700+i*30,hp:t.hp,maxHp:t.hp,dmg:t.dmg,speed:t.speed,gold:t.gold,color:t.color,name:t.name,type:'pirate',atkCd:0,hitFlash:0,angle:0}); }
    }
  }
  bindInput(){
    window.addEventListener('keydown',e=>{ this.keys[e.key.toLowerCase()]=true; this.audio.init(); if([' ','arrowup','arrowdown'].includes(e.key.toLowerCase())) e.preventDefault(); this.onKey(e.key.toLowerCase()); });
    window.addEventListener('keyup',e=>{ this.keys[e.key.toLowerCase()]=false; });
    this.canvas.addEventListener('mousemove',e=>{ const r=this.canvas.getBoundingClientRect(); this.mouse.x=e.clientX-r.left; this.mouse.y=e.clientY-r.top; });
    this.canvas.addEventListener('mousedown',e=>{ this.mouse.down=true; this.onClick(e); });
    window.addEventListener('mouseup',()=>this.mouse.down=false);
    window.addEventListener('resize',()=>this.resize());
    this.resize();
  }
  resize(){ this.canvas.width=window.innerWidth; this.canvas.height=window.innerHeight; }
  onKey(k){
    if(this.state!=='play') return;
    if(k==='e') this.interact();
    if(k==='f' && this.mode==='ship') this.fireCannons();
    if(k==='r' && this.mode==='ship') this.reloadCannons();
    if(k==='q') this.toggleSail();
    if(k==='tab'){ this.ui.toggleLock(); }
    if(k===' '){ this.dodge(); }
    if(k==='j') this.attack('light');
    if(k==='k') this.attack('heavy');
    if(k==='l'){ this.player.blocking=true; setTimeout(()=>this.player.blocking=false,400); }
    if(k==='u') this.usePistol();
    if(k==='m') this.ui.showMap();
    if(k==='escape') this.ui.showPause();
  }
  onClick(e){
    if(this.state!=='play') return;
    if(this.mode==='foot') this.attack('light');
    else this.fireCannons();
  }
  get style(){ return COMBAT_STYLES[this.player.style]; }
  get swordDmg(){ const it=ITEMS[this.equipped.sword]; return it?it.dmg:8; }
  interact(){
    if(this.mode==='foot'){
      // NPC?
      for(const n of this.npcs){ if(Math.hypot(n.x-this.player.x,n.y-this.player.y)<60){ this.talkTo(n); return; } }
      // Treasure?
      for(const t of this.treasures){ if(!t.found && Math.hypot(t.x-this.player.x,t.y-this.player.y)<50){ this.digTreasure(t); return; } }
      // Board ship?
      if(Math.hypot(this.ship.x-this.player.x,this.ship.y-this.player.y)<90){ this.mode='ship'; this.player.onShip=true; this.ui.toast('⛵ Aboard the '+this.shipName()+' — WASD sail, Q sails, F cannons, E disembark'); this.audio.splash(); return; }
      // Shop at merchant?
    } else {
      // disembark near island/harbour
      this.mode='foot'; this.player.onShip=false; this.player.x=this.ship.x+40; this.player.y=this.ship.y+40; this.ui.toast('⚓ Ashore. Explore, fight, talk (E), dig treasure (E).');
    }
  }
  shipName(){ const s=SHIP_CLASSES.find(s=>s.id===this.currentShip); return s?s.name:'Sloop'; }
  talkTo(n){
    const m=ALL_MISSIONS[this.quests.currentIndex];
    let lines=[{who:n.name, text:n.dialogue}];
    if(m && m.type==='talk' && m.dialogue) lines=m.dialogue;
    else if(m && m.dialogue && Math.random()<0.5) lines=m.dialogue;
    this.ui.showDialogue(lines, ()=>{
      if(m && m.type==='talk') this.completeMission();
      if(n.id==='merchant') this.ui.showShop();
      if(n.id==='tavern'){ this.player.hp=Math.min(this.player.maxHp,this.player.hp+30); this.ui.toast('🍾 Tavern: +30 HP. Rumours: treasure lies east...'); }
    });
  }
  digTreasure(t){
    t.found=true; this.quests.treasuresFound++; this.audio.coin();
    const gold=150+Math.floor(Math.random()*200); this.player.gold+=gold;
    if(t.reward && !this.inventory.includes(t.reward)) this.inventory.push(t.reward);
    this.ui.toast(`🗺️ Treasure found! +${gold} gold${t.reward? ' + '+ITEMS[t.reward].name:''}`);
    this.floaters.push({x:t.x,y:t.y-20,text:'+'+gold+' gold',life:2});
    const m=ALL_MISSIONS[this.quests.currentIndex];
    if(m && m.type==='treasure') this.completeMission();
    if(m && m.type==='collect' && m.item===t.reward) this.completeMission();
    this.autosave();
  }
  attack(kind){
    if(this.mode!=='foot'||this.player.attackCd>0) return;
    const st=this.style; const cost=kind==='heavy'?25:12;
    if(this.player.stamina<cost) return;
    this.player.stamina-=cost; this.player.attackCd=kind==='heavy'?0.55:0.32;
    this.player.combo = this.player.comboTimer>0 ? this.player.combo+1 : 1; this.player.comboTimer=1.2;
    this.audio.sword();
    const range=70, arc=1.6;
    let dmg=this.swordDmg * (kind==='heavy'?1.6*st.heavy:1.0*st.light) * (1+ (this.player.combo-1)*0.08);
    if(this.player.style==='shadow') dmg*=1.05;
    // find nearest enemy in range/arc or lock-on
    let target=this.player.lockOn && !this.player.lockOn.dead ? this.player.lockOn : this.enemies.filter(e=>!e.dead && Math.hypot(e.x-this.player.x,e.y-this.player.y)<range).sort((a,b)=>Math.hypot(a.x-this.player.x,a.y-this.player.y)-Math.hypot(b.x-this.player.x,b.y-this.player.y))[0];
    if(target){
      this.player.angle=Math.atan2(target.y-this.player.y,target.x-this.player.x);
      target.hp-=dmg; target.hitFlash=0.2; this.audio.hit(); this.shake=3;
      this.floaters.push({x:target.x,y:target.y-30,text:Math.round(dmg)+' dmg',life:1});
      if(this.player.style==='shadow'){ this.player.hp=Math.min(this.player.maxHp,this.player.hp+dmg*0.15); }
      if(target.hp<=0) this.killEnemy(target);
    }
    this.particles.push({x:this.player.x+Math.cos(this.player.angle)*30,y:this.player.y+Math.sin(this.player.angle)*30,vx:Math.cos(this.player.angle)*100,vy:Math.sin(this.player.angle)*100,life:0.2,color:'#fff'});
  }
  usePistol(){
    if(!this.equipped.pistol){ this.ui.toast('🔫 No pistol equipped. Buy one from the Guild Merchant.'); return; }
    if(this.mode!=='foot') return;
    const target=this.enemies.filter(e=>!e.dead).sort((a,b)=>Math.hypot(a.x-this.player.x,a.y-this.player.y)-Math.hypot(b.x-this.player.x,b.y-this.player.y))[0];
    if(!target) return;
    const d=Math.hypot(target.x-this.player.x,target.y-this.player.y); if(d>300){ this.ui.toast('Too far for pistol.'); return; }
    target.hp-=ITEMS[this.equipped.pistol].dmg; target.hitFlash=0.2; this.audio.cannon(); this.shake=4;
    this.floaters.push({x:target.x,y:target.y-30,text:'PISTOL!',life:1});
    if(target.hp<=0) this.killEnemy(target);
  }
  dodge(){
    if(this.mode!=='foot'||this.player.stamina<15) return;
    this.player.stamina-=15*(this.style.stamina); this.player.dodging=0.35;
    const dx=(this.keys['d']?1:0)-(this.keys['a']?1:0), dy=(this.keys['s']?1:0)-(this.keys['w']?1:0);
    const len=Math.hypot(dx,dy)||1; this.player.vx=dx/len*380; this.player.vy=dy/len*380;
    this.audio.splash();
  }
  killEnemy(e){
    e.dead=true; this.quests.kills++; this.player.gold+=e.gold; this.player.xp+=e.boss?100:25;
    this.audio.coin(); this.floaters.push({x:e.x,y:e.y-40,text:'+'+e.gold+' gold',life:1.5});
    if(this.player.xp>=this.player.level*100){ this.player.level++; this.player.maxHp+=15; this.player.hp=this.player.maxHp; this.ui.toast(`⭐ Level ${this.player.level}! Max HP up.`); }
    const m=ALL_MISSIONS[this.quests.currentIndex];
    if(m){
      if(m.type==='kill' && this.enemies.filter(x=>!x.dead).length===0) this.completeMission();
      if(m.type==='boss' && e.boss) this.completeMission();
    }
    this.autosave();
  }
  toggleSail(){
    if(this.mode!=='ship') return;
    this.ship.sail = this.ship.sail===0?0.5:this.ship.sail===0.5?1:0;
    this.ui.toast(this.ship.sail===0?'⚓ Sails lowered':this.ship.sail===0.5?'⛵ Half sails':'💨 Full sails!');
    this.audio.splash();
  }
  fireCannons(){
    if(this.mode!=='ship'||this.ship.cannonCd>0||this.ship.reload>0) return;
    const cls=SHIP_CLASSES.find(s=>s.id===this.currentShip);
    this.ship.cannonCd=0.8; this.audio.cannon(); this.shake=6;
    // hit nearest hostile ship within 350
    let hit=false;
    for(const s of this.ships){ if(s.hostile && Math.hypot(s.x-this.ship.x,s.y-this.ship.y)<380){ s.hull-=18*cls.cannons/4; hit=true; this.floaters.push({x:s.x,y:s.y-40,text:'💥 '+Math.round(18*cls.cannons/4),life:1}); if(s.hull<=0 && !s.dead){ s.dead=true; this.quests.navalKills++; this.player.gold+=200; this.ui.toast('💥 Enemy ship sunk! +200 gold'); const m=ALL_MISSIONS[this.quests.currentIndex]; if(m&&m.type==='naval'&&this.ships.filter(x=>x.hostile&&!x.dead).length<= (m.count? 5-m.count:0)) {} if(m&&m.type==='naval'&&this.quests.navalKills>=m.count) this.completeMission(); if(m&&m.type==='boss'&&m.enemy==='beast') this.completeMission(); } } }
    // also hit leviathan/beast enemies on foot? beast is ship encounter
    for(const e of this.enemies){ if(!e.dead && Math.hypot(e.x-this.ship.x,e.y-this.ship.y)<380){ e.hp-=25; if(e.hp<=0) this.killEnemy(e); hit=true; } }
    if(!hit) this.ui.toast('💨 Cannon fired — no target in range (380px). Sail closer!');
    this.particles.push({x:this.ship.x+Math.cos(this.ship.angle)*40,y:this.ship.y+Math.sin(this.ship.angle)*40,vx:0,vy:0,life:0.4,color:'#ffaa00'});
  }
  reloadCannons(){ this.ship.reload=1.5; this.ui.toast('🔄 Reloading cannons...'); }
  completeMission(){
    const m=ALL_MISSIONS[this.quests.currentIndex]; if(!m) return;
    this.quests.completed.push(m.id); this.audio.quest();
    let msg=`✅ Mission complete: ${m.title}`;
    if(m.reward?.gold){ this.player.gold+=m.reward.gold; msg+=` +${m.reward.gold} gold`; }
    if(m.reward?.item && !this.inventory.includes(m.reward.item)){ this.inventory.push(m.reward.item); msg+=` + ${ITEMS[m.reward.item]?.name||m.reward.item}`; }
    if(m.reward?.relic && !this.quests.relics.includes(m.reward.relic)){ this.quests.relics.push(m.reward.relic); if(!this.inventory.includes(m.reward.relic)) this.inventory.push(m.reward.relic); msg+=` + RELIC ${this.quests.relics.length}/7`; }
    if(m.reward?.rep){ for(const k in m.reward.rep) this.reputation[k]=(this.reputation[k]||0)+m.reward.rep[k]; }
    this.ui.toast(msg);
    // choice?
    if(m.choice){
      this.ui.showChoice(m.choice, (opt)=>{ if(opt.rep) for(const k in opt.rep) this.reputation[k]=(this.reputation[k]||0)+opt.rep[k]; this.decisions.push({mission:m.id, choice:opt.label}); this.advanceMission(); });
    } else this.advanceMission();
    this.autosave();
  }
  advanceMission(){
    this.quests.currentIndex++;
    if(this.quests.currentIndex>=ALL_MISSIONS.length){ this.state='victory'; this.ui.showVictory(); return; }
    const next=ALL_MISSIONS[this.quests.currentIndex];
    // unlock region
    const regionMap={1:'harbour',2:'emerald',3:'dead',4:'iron',5:'abyss'};
    const r=regionMap[next.campaignId]; if(r&&!this.discovered.includes(r)) this.discovered.push(r);
    this.spawnEnemiesForMission();
    this.ui.toast(`🗺️ New mission: ${next.title} — ${next.text}`);
    this.ui.updateHUD();
  }
  autosave(){ SaveManager.save(this.slot, this.serialize()); }
  serialize(){ return { player:this.player, inventory:this.inventory, equipped:this.equipped, shipsOwned:this.shipsOwned, currentShip:this.currentShip, ship:this.ship, reputation:this.reputation, quests:this.quests, discovered:this.discovered, decisions:this.decisions, settings:this.settings, slot:this.slot }; }
  deserialize(s){ if(!s) return false; Object.assign(this.player,s.player); this.inventory=s.inventory; this.equipped=s.equipped; this.shipsOwned=s.shipsOwned; this.currentShip=s.currentShip; this.ship=s.ship; this.reputation=s.reputation; this.quests=s.quests; this.discovered=s.discovered||['harbour']; this.decisions=s.decisions||[]; this.settings=s.settings||this.settings; this.slot=s.slot||1; this.spawnWorld(); return true; }

  update(dt){
    this.time+=dt; this.dayTime=(this.dayTime+dt*0.005)%1;
    this.weatherTimer-=dt; if(this.weatherTimer<=0){ this.weatherTimer=20+Math.random()*20; const w=['clear','clear','windy','storm','fog']; this.weather=w[Math.floor(Math.random()*w.length)]; this.wind.speed=this.weather==='storm'?2.2:this.weather==='windy'?1.5:1; }
    this.player.attackCd=Math.max(0,this.player.attackCd-dt); this.player.comboTimer=Math.max(0,this.player.comboTimer-dt); if(this.player.comboTimer===0) this.player.combo=0;
    this.player.dodging=Math.max(0,this.player.dodging-dt);
    this.player.stamina=Math.min(this.player.maxStamina,this.player.stamina+dt*22);
    this.ship.cannonCd=Math.max(0,this.ship.cannonCd-dt); this.ship.reload=Math.max(0,this.ship.reload-dt);
    this.shake=Math.max(0,this.shake-dt*10);
    // particles/floaters
    this.particles=this.particles.filter(p=>{p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;return p.life>0;});
    this.floaters=this.floaters.filter(f=>{f.life-=dt;f.y-=30*dt;return f.life>0;});
    if(this.state!=='play') return;
    if(this.mode==='foot') this.updateFoot(dt); else this.updateShip(dt);
    this.updateEnemies(dt); this.updateShips(dt);
    // camera
    const focus=this.mode==='foot'?this.player:this.ship;
    this.cam.x+= (focus.x - this.cam.x)*0.08; this.cam.y+= (focus.y - this.cam.y)*0.08;
    // region discovery
    for(const r of REGIONS){ if(focus.x>r.x&&focus.x<r.x+r.w&&focus.y>r.y&&focus.y<r.y+r.h&&!this.discovered.includes(r.id)){ this.discovered.push(r.id); this.ui.toast(`🗺️ Discovered: ${r.name}`); } }
    // lock-on auto
    if(this.player.lockOn && this.player.lockOn.dead) this.player.lockOn=null;
  }
  updateFoot(dt){
    const p=this.player, st=this.style;
    let dx=(this.keys['d']?1:0)-(this.keys['a']?1:0), dy=(this.keys['s']?1:0)-(this.keys['w']?1:0);
    const sprint=(this.keys['shift'])?1.6:1;
    const speed=180*st.speed*sprint*(p.dodging>0?2.2:1);
    if(p.dodging<=0){ p.vx=dx*speed; p.vy=dy*speed; }
    p.x+=p.vx*dt; p.y+=p.vy*dt;
    p.x=Math.max(20,Math.min(5200,p.x)); p.y=Math.max(20,Math.min(2200,p.y));
    if(dx||dy) p.angle=Math.atan2(dy,dx);
    // swimming check: if in ocean (not on land rects) — simplified: harbour/island rects are land
    p.swimming = !this.isLand(p.x,p.y);
    if(p.swimming){ p.hp-=dt*2; if(p.hp<=0){ p.hp=20; p.x=620; p.y=620; this.ui.toast('🌊 You nearly drowned! Washed ashore at Port Royal.'); } }
  }
  isLand(x,y){
    // harbour + islands as land
    const lands=[{x:400,y:350,w:500,h:400},{x:1500,y:300,w:400,h:300},{x:1650,y:500,w:300,h:200},{x:1500,y:1300,w:400,h:300},{x:2900,y:300,w:400,h:300},{x:2900,y:1300,w:400,h:300},{x:4300,y:800,w:400,h:300}];
    return lands.some(l=>x>l.x&&x<l.x+l.w&&y>l.y&&y<l.y+l.h);
  }
  updateShip(dt){
    const s=this.ship, cls=SHIP_CLASSES.find(c=>c.id===this.currentShip)||SHIP_CLASSES[0];
    const turn=(this.keys['a']?-1:0)+(this.keys['d']?1:0);
    s.angle+=turn*1.6*cls.turn*dt*(s.speed>0?1:0.3);
    const throttle=(this.keys['w']?1:0)-(this.keys['s']?0.5:0);
    const maxSpeed=220*cls.speed*s.sail*this.wind.speed*(this.weather==='storm'?0.7:1);
    s.speed+= (throttle*maxSpeed - s.speed)*dt*0.8;
    if(this.keys['s']&&!this.keys['w']) s.speed*=0.95;
    s.x+=Math.cos(s.angle)*s.speed*dt; s.y+=Math.sin(s.angle)*s.speed*dt;
    s.x=Math.max(30,Math.min(5200,s.x)); s.y=Math.max(30,Math.min(2200,s.y));
    this.player.x=s.x; this.player.y=s.y;
    // sail mission check
    const m=ALL_MISSIONS[this.quests.currentIndex];
    if(m&&m.type==='sail'){
      const targets={ '2-5':{x:1900,y:1500}, '3-2':{x:3100,y:500}, '5-1':{x:4600,y:900} };
      const t=targets[m.id]; if(t&&Math.hypot(t.x-s.x,t.y-s.y)<120) this.completeMission();
    }
    if(m&&m.type==='explore'){
      const t={ '2-2':{x:1700,y:1400}, '3-1':{x:3100,y:400}, '5-2':{x:4600,y:900} }[m.id];
      if(t&&Math.hypot(t.x-s.x,t.y-s.y)<150) this.completeMission();
    }
  }
  updateEnemies(dt){
    for(const e of this.enemies){ if(e.dead) continue;
      e.hitFlash=Math.max(0,e.hitFlash-dt); e.atkCd=Math.max(0,e.atkCd-dt);
      const focus=this.mode==='foot'?this.player:this.ship;
      const d=Math.hypot(focus.x-e.x,focus.y-e.y);
      if(d<350){
        const ang=Math.atan2(focus.y-e.y,focus.x-e.x); e.angle=ang;
        if(d>40){ e.x+=Math.cos(ang)*e.speed*60*dt; e.y+=Math.sin(ang)*e.speed*60*dt; }
        else if(e.atkCd<=0){ e.atkCd=1.0;
          if(this.player.blocking){ this.ui.toast('🛡️ Blocked!'); this.audio.hit(); }
          else { this.player.hp-=e.dmg*(this.equipped.clothing?0.85:1); this.audio.hit(); this.shake=4; if(this.player.hp<=0){ this.player.hp=0; this.state='dead'; this.ui.showDeath(); } }
        }
      }
    }
    this.enemies=this.enemies.filter(e=>!e.dead||e.deathTimer===undefined);
  }
  updateShips(dt){
    for(const s of this.ships){ if(s.dead) continue;
      s.cd=Math.max(0,s.cd-dt);
      const d=Math.hypot(this.ship.x-s.x,this.ship.y-s.y);
      if(s.hostile && d<500 && this.mode==='ship'){
        const ang=Math.atan2(this.ship.y-s.y,this.ship.x-s.x); s.angle+= (ang-s.angle)*dt*0.5;
        s.x+=Math.cos(s.angle)*s.speed*40*dt; s.y+=Math.sin(s.angle)*s.speed*40*dt;
        if(d<300 && s.cd<=0){ s.cd=2; this.ship.hull-=8; this.audio.cannon(); this.shake=5; this.floaters.push({x:this.ship.x,y:this.ship.y-50,text:'💥 Hull -8',life:1}); if(this.ship.hull<=0){ this.ship.hull=20; this.ui.toast('🚢 Hull critical! Repair at harbour shipyard (Ship menu).'); } }
      } else { s.x+=Math.cos(s.angle)*s.speed*20*dt; s.y+=Math.sin(s.angle)*s.speed*20*dt; if(Math.random()<0.001) s.angle+=1; }
    }
  }
  loop(ts){
    const dt=Math.min(0.05,(ts-(this._last||ts))/1000); this._last=ts;
    this.update(dt); this.render();
    requestAnimationFrame(this.loop);
  }
  render(){
    const ctx=this.ctx, W=this.canvas.width, H=this.canvas.height;
    const night=this.dayTime<0.25||this.dayTime>0.75;
    // ocean
    const grad=ctx.createLinearGradient(0,0,0,H); grad.addColorStop(0,night?'#0a1a2f':'#1a4a6b'); grad.addColorStop(1,night?'#051020':'#2a7ab5');
    ctx.fillStyle=grad; ctx.fillRect(0,0,W,H);
    // waves
    ctx.strokeStyle='rgba(255,255,255,0.08)'; ctx.lineWidth=1;
    for(let i=0;i<40;i++){ const y=((i*47+this.time*20)%H); ctx.beginPath(); ctx.moveTo(0,y); for(let x=0;x<W;x+=40) ctx.lineTo(x,y+Math.sin(x*0.02+this.time+i)*6); ctx.stroke(); }
    if(this.weather==='storm'){ ctx.fillStyle='rgba(0,0,0,0.3)'; ctx.fillRect(0,0,W,H); ctx.strokeStyle='rgba(255,255,255,0.3)'; for(let i=0;i<20;i++){ const x=Math.random()*W,y=Math.random()*H; ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x-10,y+30); ctx.stroke(); } }
    if(this.weather==='fog'){ ctx.fillStyle='rgba(200,200,200,0.25)'; ctx.fillRect(0,0,W,H); }
    ctx.save();
    const shakeX=(Math.random()-0.5)*this.shake, shakeY=(Math.random()-0.5)*this.shake;
    ctx.translate(W/2 - this.cam.x + shakeX, H/2 - this.cam.y + shakeY);
    // regions
    for(const r of REGIONS){ ctx.fillStyle=r.color+'33'; ctx.fillRect(r.x,r.y,r.w,r.h); ctx.strokeStyle=r.color; ctx.setLineDash([8,8]); ctx.strokeRect(r.x,r.y,r.w,r.h); ctx.setLineDash([]); ctx.fillStyle='#fff'; ctx.font='bold 20px serif'; ctx.fillText(r.name,r.x+10,r.y+25); }
    // land
    const lands=[{x:400,y:350,w:500,h:400,name:'Port Royal'},{x:1500,y:300,w:400,h:300,name:'Emerald Isles'},{x:1650,y:500,w:300,h:200,name:'Waterfall'},{x:1500,y:1300,w:400,h:300,name:'Forgotten Coast'},{x:2900,y:300,w:400,h:300,name:'Dead Waters'},{x:2900,y:1300,w:400,h:300,name:'Iron Coast'},{x:4300,y:800,w:400,h:300,name:'The Abyss'}];
    for(const l of lands){ ctx.fillStyle='#3a7d44'; ctx.beginPath(); ctx.ellipse(l.x+l.w/2,l.y+l.h/2,l.w/2,l.h/2,0,0,6.28); ctx.fill(); ctx.fillStyle='#2d5a33'; ctx.beginPath(); ctx.ellipse(l.x+l.w/2,l.y+l.h/2,l.w/3,l.h/3,0,0,6.28); ctx.fill(); ctx.fillStyle='#fff'; ctx.font='14px serif'; ctx.textAlign='center'; ctx.fillText(l.name,l.x+l.w/2,l.y+l.h/2); ctx.textAlign='left'; }
    // harbour buildings
    ctx.fillStyle='#8a6d3b'; for(let i=0;i<6;i++) ctx.fillRect(450+i*70,400+(i%2)*80,50,40);
    // treasures
    for(const t of this.treasures){ if(t.found) continue; ctx.fillStyle='#f1c40f'; ctx.font='24px serif'; ctx.fillText('💰',t.x-12,t.y+8); if(t.clue){ ctx.fillStyle='rgba(241,196,15,0.3)'; ctx.beginPath(); ctx.arc(t.x,t.y,30+Math.sin(this.time*3)*5,0,6.28); ctx.fill(); } }
    // NPCs
    for(const n of this.npcs){ ctx.fillStyle=n.color; ctx.beginPath(); ctx.arc(n.x,n.y+Math.sin(this.time*2+n.bob)*3,14,0,6.28); ctx.fill(); ctx.fillStyle='#000'; ctx.font='10px sans-serif'; ctx.textAlign='center'; ctx.fillText(n.name.split(' ').pop(),n.x,n.y-20); ctx.textAlign='left'; }
    // enemy ships
    for(const s of this.ships){ if(s.dead) continue; this.drawShip(s.x,s.y,s.angle,s.hostile?'#7b241c':'#2e4053',s.name); }
    // player ship
    this.drawShip(this.ship.x,this.ship.y,this.ship.angle, this.currentShip==='ghost'?'#aed6f1':'#6e5100', this.shipName());
    // enemies
    for(const e of this.enemies){ if(e.dead) continue; ctx.fillStyle=e.hitFlash>0?'#fff':e.color; ctx.beginPath(); ctx.arc(e.x,e.y,e.boss?22:14,0,6.28); ctx.fill(); ctx.fillStyle='#000'; ctx.font='10px sans-serif'; ctx.textAlign='center'; ctx.fillText(e.name,e.x,e.y-26); // hp bar
      ctx.fillStyle='#333'; ctx.fillRect(e.x-20,e.y-22,40,5); ctx.fillStyle='#e74c3c'; ctx.fillRect(e.x-20,e.y-22,40*(e.hp/e.maxHp),5); ctx.textAlign='left'; }
    // player
    if(this.mode==='foot'){ const p=this.player; ctx.fillStyle='#f39c12'; ctx.beginPath(); ctx.arc(p.x,p.y,14,0,6.28); ctx.fill(); ctx.fillStyle='#000'; ctx.font='bold 12px sans-serif'; ctx.textAlign='center'; ctx.fillText('🏴‍☠️',p.x,p.y+4); ctx.fillText(p.name,p.x,p.y-22); ctx.textAlign='left';
      // sword arc
      if(p.attackCd>0.15){ ctx.strokeStyle='#fff'; ctx.lineWidth=3; ctx.beginPath(); ctx.arc(p.x,p.y,30,p.angle-0.8,p.angle+0.8); ctx.stroke(); }
      if(p.blocking){ ctx.strokeStyle='#3498db'; ctx.lineWidth=4; ctx.beginPath(); ctx.arc(p.x,p.y,20,0,6.28); ctx.stroke(); }
    }
    // particles
    for(const p of this.particles){ ctx.fillStyle=p.color; ctx.globalAlpha=p.life*2; ctx.fillRect(p.x-3,p.y-3,6,6); ctx.globalAlpha=1; }
    // floaters
    ctx.font='bold 14px sans-serif'; for(const f of this.floaters){ ctx.fillStyle='#fff'; ctx.strokeStyle='#000'; ctx.strokeText(f.text,f.x,f.y); ctx.fillText(f.text,f.x,f.y); }
    // mission marker
    const m=ALL_MISSIONS[this.quests.currentIndex];
    if(m){ const tx=m.type==='sail'?1900:750, ty=m.type==='sail'?1500:650; ctx.fillStyle='#f1c40f'; ctx.font='20px serif'; ctx.fillText('⭐',tx,ty+Math.sin(this.time*4)*5); }
    ctx.restore();
    // vignette night
    if(night){ ctx.fillStyle='rgba(0,0,20,0.25)'; ctx.fillRect(0,0,W,H); }
    // weather label
    ctx.fillStyle='rgba(0,0,0,0.5)'; ctx.fillRect(10,10,220,28); ctx.fillStyle='#fff'; ctx.font='13px sans-serif'; ctx.fillText(`${this.weather==='clear'?'☀️ Clear':this.weather==='storm'?'⛈️ Storm':this.weather==='fog'?'🌫️ Fog':'💨 Windy'}  ${night?'🌙 Night':'☀️ Day'}  Wind ${Math.round(this.wind.speed*10)}kn`,16,28);
  }
  drawShip(x,y,angle,color,name){
    const ctx=this.ctx; ctx.save(); ctx.translate(x,y); ctx.rotate(angle);
    ctx.fillStyle=color; ctx.beginPath(); ctx.moveTo(30,0); ctx.lineTo(-20,-14); ctx.lineTo(-30,0); ctx.lineTo(-20,14); ctx.closePath(); ctx.fill();
    ctx.fillStyle='#fff'; ctx.fillRect(-5,-2,20,4); ctx.fillStyle='#000'; ctx.font='10px sans-serif'; ctx.fillText('🏴‍☠️',-8,4);
    ctx.restore(); ctx.fillStyle='#fff'; ctx.font='11px sans-serif'; ctx.textAlign='center'; ctx.fillText(name,x,y-24); ctx.textAlign='left';
  }
}
