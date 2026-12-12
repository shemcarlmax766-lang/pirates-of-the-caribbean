// LEGENDS OF THE SEVEN SEAS — Core Game Engine (modular systems in one runtime)
// Systems: Player, Combat, Ship/Sailing, Naval, Quests, NPC, World, Weather, Day/Night
import { CAMPAIGNS, ALL_MISSIONS, ITEMS, SHIP_CLASSES, FACTIONS, COMBAT_STYLES, NPC_DEFS, REGIONS, ENEMY_TYPES, CREW_TYPES, BOUNTIES, VAULTS, LADDERS, WRECKS, MISSION_TARGETS, SWORD_TECHNIQUES, COMBO_CHAIN, CAPTAIN_UPGRADES, OBSTACLE_TYPES, OBSTACLE_SPAWNS } from './data.js';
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
    this.settings={ volume:0.5, quality:'high', music:true, sfx:true, showMinimap:true, view:'third' };
    this.view='third'; this.wheelAngle=0; this.captainLean=0;
    this.bindInput();
    this.newGameState();
    this.loop=this.loop.bind(this); requestAnimationFrame(this.loop);
  }
  newGameState(){
    this.player={ name:'Wanderer', style:'duelist', x:620, y:620, vx:0, vy:0, hp:100, maxHp:100, stamina:100, maxStamina:100, gold:100, level:1, xp:0, angle:0, blocking:false, dodging:0, attackCd:0, combo:0, comboTimer:0, comboStep:0, lockOn:null, facing:1, onShip:false, swimming:false, dead:false, parryUntil:0, riposteReady:false, shadowReady:false, swordTrail:0, swingAnim:0 };
    this.captainAppearance={coat:'#8b4513',skin:'#d9a37f',headwear:'tricorn',beard:'short'};
    this.captainUpgrades={vitality:0,endurance:0,swordsmanship:0,agility:0};
    this.swordSkills=[]; this.crew=[]; this.bounty=null; this.missionNavalKills=0; this.missionKills=0; this.anchored=false; this.cannonPower=1; this.boarding=null; this.dummy={x:540,y:680,hp:9999,respawn:0}; this.laddersUsed=[]; this.wrecksLooted=[]; this.vaultsClaimed=[]; this.encounterTimer=45;
    this.obstacles=[]; this.grounded=false; this.obstacleWarnCd=0; this.spawnObstacles();
    this.projectiles=[]; this.explosions=[]; this.screenFlash=0;
    this.hitIndicator={angle:0,time:-9,source:''}; this.incomingWarn={angle:0,time:-9,kind:''}; this.dangerText=''; this.dangerTime=-9; this.warnAudioCd=0;
    this.inventory=['rusty_sword','rum']; this.equipped={ sword:'rusty_sword', pistol:null, clothing:null };
    this.shipsOwned=['sloop']; this.currentShip='sloop';
    this.ship={ x:900, y:700, angle:0, speed:0, lateralSpeed:0, heel:0, heave:0, sail:0, hull:60, maxHull:60, cannonCd:0, reload:0, anchored:false };
    this.reputation={ royal:0, pirates:0, guild:0, drowned:0, order:0 };
    this.quests={ currentIndex:0, active:null, completed:[], kills:0, navalKills:0, treasuresFound:0, relics:[] };
    this.discovered=['harbour']; this.decisions=[];
    this.slot=1; this.spawnWorld();
  }
  spawnObstacles(){
    this.obstacles=OBSTACLE_SPAWNS.map((o,i)=>({ ...o, id:'obs'+i, radius:OBSTACLE_TYPES[o.type].radius, hitCd:0, dead:false, spin:Math.random()*6.28 }));
  }
  obstacleWarning(){
    // nearest obstacle ahead within warning range (Lookout crew sees further)
    const warnRange=this.crew.includes('lookout')?380:260;
    let best=null,bd=1e9;
    for(const o of this.obstacles){ if(o.dead) continue; const d=Math.hypot(o.x-this.ship.x,o.y-this.ship.y); if(d<warnRange&&d<bd){ bd=d; best=o; } }
    return best?{o:best,d:bd}:null;
  }
  checkObstacleCollisions(dt){
    const s=this.ship, SHIP_R=30;
    this.obstacleWarnCd=Math.max(0,this.obstacleWarnCd-dt);
    this.grounded=false;
    for(const o of this.obstacles){
      if(o.dead) continue;
      o.hitCd=Math.max(0,o.hitCd-dt); o.spin+=dt*(o.type==='whirlpool'?3:0.5);
      const dx=s.x-o.x, dy=s.y-o.y, d=Math.hypot(dx,dy)||1, minD=SHIP_R+o.radius;
      const t=OBSTACLE_TYPES[o.type];
      // whirlpool pull (works even before contact)
      if(t.pull && d<o.radius+90){
        const pull=(1-d/(o.radius+90))*140;
        s.x-=dx/d*pull*dt; s.y-=dy/d*pull*dt; s.angle+=dt*1.2; // spin!
        if(d<o.radius*0.45){ this.damageShip(t.dmg*dt*2,o.x,o.y,'Whirlpool'); if(this.obstacleWarnCd<=0){ this.obstacleWarnCd=2; this.ui.toast('🌀 Whirlpool! Sail out — hull taking damage!'); } }
        continue;
      }
      if(d>=minD) continue;
      // --- COLLISION ---
      const nx=dx/d, ny=dy/d; // push-out normal
      if(t.ground){ // sandbar: stop forward motion, but allow reverse (S) to back clear
        if(this.keys['s']){ this.grounded=false; continue; }
        this.grounded=true; s.speed=Math.min(s.speed,0);
        if(this.obstacleWarnCd<=0){ this.obstacleWarnCd=2.5; this.ui.toast('🏖️ Grounded on a sandbar! Reverse (S) to free your ship.'); this.audio.splash(); }
        continue;
      }
      if(t.explode){ // mine: one-shot explosion
        o.dead=true; this.damageShip(t.dmg,o.x,o.y,'Naval mine'); this.createExplosion(o.x,o.y,{kind:'mine',power:1.7,radius:145,duration:1.05});
        this.floaters.push({x:s.x,y:s.y-60,text:'💣 MINE! -'+t.dmg+' hull',life:1.5});
        this.ui.toast('💣 Naval mine exploded! -'+t.dmg+' hull. Watch the Iron Coast lanes!');
        s.speed=-Math.abs(s.speed)*0.3; s.x+=nx*20; s.y+=ny*20;
        if(s.hull<=0){ s.hull=20; this.ui.toast('🚢 Hull critical! Repair at the shipyard (Ship menu).'); }
        continue;
      }
      // rock / reef / wreck: impact damage scaled by speed, bounce back
      if(o.hitCd>0) continue;
      o.hitCd=1.0;
      const impact=Math.abs(s.speed);
      const dmg=Math.round(t.dmg*(0.5+impact/180));
      this.damageShip(dmg,o.x,o.y,t.name); this.shake=Math.max(this.shake,5+impact/40);
      this.createExplosion(s.x,s.y,{kind:'splash',power:0.28,radius:34,duration:0.32});
      for(let i=0;i<10;i++) this.particles.push({x:s.x,y:s.y,vx:(Math.random()-0.5)*250,vy:(Math.random()-0.5)*250,life:0.5,color:'#ffffff'});
      this.floaters.push({x:s.x,y:s.y-60,text:`${t.icon} ${t.name}! -${dmg} hull`,life:1.5});
      this.ui.toast(`${t.icon} Collision with ${t.name}! -${dmg} hull. Slow down near hazards!`);
      // bounce: push out + reverse + deflect heading
      s.x=o.x+nx*minD; s.y=o.y+ny*minD;
      s.speed=-impact*(t.bounce||0.4);
      s.angle=Math.atan2(ny,nx)+(Math.random()-0.5)*0.6;
      if(t.drag) s.speed*=t.drag;
      if(s.hull<=0){ s.hull=20; this.ui.toast('🚢 Hull critical! Repair at the shipyard (Ship menu).'); }
    }
    // approach warning (throttled)
    const w=this.obstacleWarning();
    if(w && this.obstacleWarnCd<=0 && w.d>60){ this.obstacleWarnCd=3; this.ui.toast(`⚠️ ${OBSTACLE_TYPES[w.o.type].icon} ${OBSTACLE_TYPES[w.o.type].name} ahead (${Math.round(w.d)}m) — steer clear!`); }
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
    if(k==='l') this.parry();
    if(k==='c' && this.mode==='ship') this.toggleAnchor();
    if(k==='v') this.toggleView();
    if(k==='u') this.usePistol();
    if(k==='m') this.ui.showMap();
    if(k==='escape') this.ui.showPause();
  }
  onClick(e){
    if(this.state!=='play') return;
    if(this.mode==='foot'){ // aim sword toward mouse (world coords)
      const wx=this.mouse.x - this.canvas.width/2 + this.cam.x, wy=this.mouse.y - this.canvas.height/2 + this.cam.y;
      this.player.angle=Math.atan2(wy-this.player.y, wx-this.player.x);
      this.attack(e.shiftKey?'heavy':'light');
    }
    else this.fireCannons();
  }
  hasSkill(id){ return this.swordSkills.includes(id); }
  parry(){
    if(this.mode!=='foot') return;
    const windowMs = this.hasSkill('duelist_parry')?0.5:0.25;
    this.player.parryUntil=this.time+windowMs; this.player.blocking=true;
    setTimeout(()=>{ if(this.time>this.player.parryUntil) this.player.blocking=false; }, windowMs*1000+50);
    this.audio.sword();
  }
  toggleAnchor(){ this.anchored=!this.anchored; this.ship.anchored=this.anchored; this.ui.toast(this.anchored?'⚓ Anchor dropped — ship holds position':'⚓ Anchor raised'); }
  buyCaptainUpgrade(id){
    const upgrade=CAPTAIN_UPGRADES.find(x=>x.id===id); if(!upgrade) return {ok:false,reason:'Unknown upgrade'};
    const level=this.captainUpgrades[id]||0;
    if(level>=upgrade.maxLevel) return {ok:false,reason:'Already at maximum rank'};
    const cost=upgrade.baseCost*(level+1);
    if(this.player.gold<cost) return {ok:false,reason:`Need ${cost} gold`};
    this.player.gold-=cost; this.captainUpgrades[id]=level+1;
    if(id==='vitality'){ this.player.maxHp+=20; this.player.hp=Math.min(this.player.maxHp,this.player.hp+20); }
    if(id==='endurance'){ this.player.maxStamina+=20; this.player.stamina=Math.min(this.player.maxStamina,this.player.stamina+20); }
    this.autosave();
    return {ok:true,cost,level:level+1,upgrade};
  }
  // --- Damage helpers: every hit records direction for the hit-arrow indicator ---
  damagePlayer(amount,sx,sy,sourceName){
    if(this.player.dodging>0) return false; // i-frames: no hit, no arrow
    this.player.hp-=amount*(this.equipped.clothing?0.85:1);
    this.hitIndicator={angle:Math.atan2(sy-this.player.y,sx-this.player.x),time:this.time,source:sourceName||''};
    this.dangerText=sourceName?`HIT BY ${String(sourceName).toUpperCase()}`:'UNDER ATTACK'; this.dangerTime=this.time;
    this.audio.hit(); this.shake=Math.max(this.shake,4);
    if(this.player.hp<=0){ this.player.hp=0; this.state='dead'; this.ui.showDeath(); }
    return true;
  }
  damageShip(amount,sx,sy,sourceName){
    this.ship.hull-=amount;
    this.hitIndicator={angle:Math.atan2(sy-this.ship.y,sx-this.ship.x),time:this.time,source:sourceName||''};
    this.dangerText=sourceName?`HULL HIT: ${String(sourceName).toUpperCase()}`:'SHIP UNDER FIRE'; this.dangerTime=this.time;
    if(amount>=1){ this.audio.cannon(); this.shake=Math.max(this.shake,5); this.floaters.push({x:this.ship.x,y:this.ship.y-50,text:'💥 Hull -'+Math.round(amount),life:1}); }
    if(this.ship.hull<=0){ this.ship.hull=20; this.ui.toast('🚢 Hull critical! Repair at the shipyard (Ship menu).'); }
  }
  warnIncoming(sx,sy,kind){
    this.incomingWarn={angle:Math.atan2(sy-(this.mode==='ship'?this.ship.y:this.player.y),sx-(this.mode==='ship'?this.ship.x:this.player.x)),time:this.time,kind};
    this.dangerText=kind==='cannonball'?'INCOMING CANNON FIRE':kind==='melee'?'INCOMING ATTACK':`${String(kind||'').toUpperCase()} INCOMING`; this.dangerTime=this.time;
    if(this.warnAudioCd<=0){ this.warnAudioCd=1.2; this.audio.tone?this.audio.tone(880,0.15,'square',0.15):null; }
  }
  createExplosion(x,y,{kind='cannon',power=1,radius=95,duration=0.8}={}){
    const fire=kind!=='splash';
    const rays=Array.from({length:18},()=>({angle:Math.random()*Math.PI*2,length:0.45+Math.random()*0.8}));
    this.explosions.push({x,y,kind,power,radius,duration,age:0,rays});
    const focus=this.mode==='ship'?this.ship:this.player;
    const distance=Math.hypot(focus.x-x,focus.y-y);
    if(distance<520) this.screenFlash=Math.max(this.screenFlash,Math.max(0,1-distance/520)*Math.min(0.9,0.45*power));
    this.shake=Math.max(this.shake,Math.min(22,power*(kind==='ship'?13:9)));
    const count=Math.round((fire?30:24)*power);
    for(let i=0;i<count;i++){
      const a=Math.random()*Math.PI*2, speed=(fire?70:90)+Math.random()*(fire?260:210), life=0.35+Math.random()*(fire?0.55:0.4);
      const color=fire?['#fff5b0','#ffd34f','#ff7b24','#d83a1e'][i%4]:['#ffffff','#b8eaff','#63c8ff'][i%3];
      this.particles.push({x,y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed-(fire?35:10),life,maxLife:life,color,size:2+Math.random()*4,gravity:fire?55:15});
    }
    if(fire) for(let i=0;i<8*power;i++){
      const a=Math.random()*Math.PI*2, life=0.9+Math.random()*0.55;
      this.particles.push({x:x+(Math.random()-0.5)*radius*0.25,y:y+(Math.random()-0.5)*radius*0.25,vx:Math.cos(a)*(15+Math.random()*55),vy:-25-Math.random()*65,life,maxLife:life,color:'#42474a',size:10+Math.random()*17,smoke:true,gravity:-5});
    }
  }
  drawExplosionAt(ctx,e,x=e.x,y=e.y,radius=e.radius){
    const t=Math.min(1,e.age/e.duration), fade=Math.max(0,1-t), pulse=Math.min(1,t*9);
    const fire=e.kind!=='splash', tint=fire?'255,125,30':'95,205,255';
    const coreR=radius*(0.62*(1-pulse)+0.12), ringR=radius*(0.15+t*1.15);
    ctx.save(); ctx.globalCompositeOperation='lighter';
    // Expanding pressure wave, then a second fading water/fire ring.
    ctx.globalAlpha=fade*0.8; ctx.strokeStyle=fire?'rgba(255,205,105,.9)':'rgba(195,240,255,.9)'; ctx.lineWidth=Math.max(2,radius*(0.055*(1-t)+0.012));
    ctx.beginPath(); ctx.arc(x,y,ringR,0,Math.PI*2); ctx.stroke();
    if(t>0.08){ ctx.globalAlpha=fade*0.36; ctx.strokeStyle=fire?'rgba(255,95,30,.85)':'rgba(55,155,255,.8)'; ctx.lineWidth=Math.max(1,radius*0.018); ctx.beginPath(); ctx.arc(x,y,ringR*0.68,0,Math.PI*2); ctx.stroke(); }
    // Radial debris streaks turn the burst into a fast, readable impact.
    ctx.globalAlpha=fade*(1-pulse*0.48); ctx.lineWidth=Math.max(1,radius*0.025); ctx.lineCap='round';
    for(const ray of e.rays){ const inner=radius*(0.12+pulse*0.12), outer=radius*(0.42+ray.length*0.55)*(0.8+t*0.35); const a=ray.angle+t*0.35;
      ctx.strokeStyle=fire?(ray.length>.95?'#fff1ba':'#ff9b35'):'#d7f7ff'; ctx.beginPath(); ctx.moveTo(x+Math.cos(a)*inner,y+Math.sin(a)*inner); ctx.lineTo(x+Math.cos(a)*outer,y+Math.sin(a)*outer); ctx.stroke(); }
    // Bright core with hot center and a soft colored falloff.
    const grad=ctx.createRadialGradient(x,y,Math.max(1,coreR*0.04),x,y,Math.max(1,coreR));
    if(fire){ grad.addColorStop(0,`rgba(255,255,235,${fade})`); grad.addColorStop(0.18,`rgba(255,221,105,${fade*0.95})`); grad.addColorStop(0.52,`rgba(${tint},${fade*0.75})`); grad.addColorStop(1,'rgba(115,26,8,0)'); }
    else { grad.addColorStop(0,`rgba(255,255,255,${fade*0.95})`); grad.addColorStop(0.3,`rgba(135,225,255,${fade*0.8})`); grad.addColorStop(1,'rgba(25,95,170,0)'); }
    ctx.globalAlpha=1; ctx.fillStyle=grad; ctx.beginPath(); ctx.arc(x,y,coreR,0,Math.PI*2); ctx.fill();
    // A brief dark smoke halo follows the flash.
    if(fire&&t>0.12){ ctx.globalCompositeOperation='source-over'; ctx.globalAlpha=fade*0.3; const smoke=ctx.createRadialGradient(x,y,coreR*0.2,x,y,radius*(0.45+t*0.5)); smoke.addColorStop(0,'rgba(60,42,35,.4)'); smoke.addColorStop(1,'rgba(30,35,42,0)'); ctx.fillStyle=smoke; ctx.beginPath(); ctx.arc(x,y,radius*(0.45+t*0.5),0,Math.PI*2); ctx.fill(); }
    ctx.restore();
  }
  fireProjectile(x,y,angle,speed,dmg,from){
    this.projectiles.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,dmg,from,life:1.2});
  }
  updateProjectiles(dt){
    for(const p of this.projectiles){
      p.x+=p.vx*dt; p.y+=p.vy*dt; p.life-=dt;
      // A cannonball that clips a hazard bursts into a short salt-water spray.
      const obstacle=this.obstacles.find(o=>!o.dead&&Math.hypot(o.x-p.x,o.y-p.y)<o.radius+6);
      if(obstacle){ p.life=0; this.createExplosion(p.x,p.y,{kind:'splash',power:0.35,radius:38,duration:0.38}); continue; }
      if(p.life<=0) continue;
      if(p.from==='enemy'){
        const fx=this.mode==='ship'?this.ship.x:this.player.x, fy=this.mode==='ship'?this.ship.y:this.player.y;
        const d=Math.hypot(fx-p.x,fy-p.y), heading=Math.atan2(p.vy,p.vx), toPlayer=Math.atan2(fy-p.y,fx-p.x);
        let diff=Math.abs(heading-toPlayer); if(diff>Math.PI) diff=Math.PI*2-diff;
        if(d<280&&diff<0.5) this.warnIncoming(p.x,p.y,'cannonball');
        if(d<36){
          p.life=0; this.createExplosion(p.x,p.y,{kind:'cannon',power:0.7,radius:72,duration:0.65});
          if(this.mode==='ship') this.damageShip(p.dmg,p.x,p.y,'Enemy cannonball'); else this.damagePlayer(p.dmg,p.x,p.y,'Cannonball');
        }
        continue;
      }
      const targetShip=this.ships.find(s=>s.hostile&&!s.dead&&Math.hypot(s.x-p.x,s.y-p.y)<36);
      if(targetShip){
        p.life=0; this.createExplosion(p.x,p.y,{kind:'cannon',power:0.75,radius:78,duration:0.7});
        targetShip.hull-=p.dmg; this.floaters.push({x:targetShip.x,y:targetShip.y-40,text:'💥 '+Math.round(p.dmg),life:1});
        if(targetShip.hull<=0){
          targetShip.dead=true; this.createExplosion(targetShip.x,targetShip.y,{kind:'ship',power:1.8,radius:185,duration:1.35});
          this.quests.navalKills++; this.missionNavalKills++; this.player.gold+=200; this.ui.toast('💥 Enemy ship sunk! +200 gold');
          const m=ALL_MISSIONS[this.quests.currentIndex];
          if(m&&m.type==='naval'&&this.missionNavalKills>=m.count) this.completeMission();
          if(this.bounty&&this.bounty.type==='naval'){ this.bounty.progress=(this.bounty.progress||0)+1; if(this.bounty.progress>=this.bounty.count) this.completeBounty(); }
          if(m&&m.type==='boss'&&m.enemy==='beast') this.completeMission();
        }
        continue;
      }
      const targetEnemy=this.enemies.find(e=>!e.dead&&Math.hypot(e.x-p.x,e.y-p.y)<24);
      if(targetEnemy){ p.life=0; this.createExplosion(p.x,p.y,{kind:'cannon',power:0.48,radius:48,duration:0.45}); targetEnemy.hp-=p.dmg; if(targetEnemy.hp<=0) this.killEnemy(targetEnemy); }
    }
    this.projectiles=this.projectiles.filter(p=>p.life>0);
  }
  drawThreatOverlay(ctx,W,H){
    if(this.screenFlash>0){ ctx.save(); ctx.globalAlpha=Math.min(0.45,this.screenFlash*0.55); ctx.fillStyle='#ffd88a'; ctx.fillRect(0,0,W,H); ctx.restore(); }
    const heading=this.view==='first'?(this.mode==='ship'?this.ship.angle:this.player.angle):0;
    const drawArrow=(entry,color,label,age,maxAge,radius)=>{
      const remaining=1-age/maxAge; if(remaining<=0) return;
      let a=entry.angle-heading; while(a>Math.PI)a-=Math.PI*2; while(a<-Math.PI)a+=Math.PI*2;
      const x=W/2+Math.cos(a)*radius, y=H/2+Math.sin(a)*radius;
      ctx.save(); ctx.globalAlpha=Math.min(1,remaining*2.5); ctx.translate(x,y); ctx.rotate(a);
      ctx.fillStyle=color; ctx.shadowColor=color; ctx.shadowBlur=16;
      ctx.beginPath(); ctx.moveTo(18,0); ctx.lineTo(-12,-11); ctx.lineTo(-7,0); ctx.lineTo(-12,11); ctx.closePath(); ctx.fill();
      ctx.restore();
      ctx.save(); ctx.globalAlpha=Math.min(1,remaining*2.5); ctx.fillStyle='#fff'; ctx.font='bold 11px sans-serif'; ctx.textAlign='center';
      ctx.fillText(label, x, y+27); ctx.restore();
    };
    const hitAge=this.time-this.hitIndicator.time, warnAge=this.time-this.incomingWarn.time;
    drawArrow(this.incomingWarn,'#ffb000','DANGER',warnAge,1.25,Math.min(W,H)*0.39);
    drawArrow(this.hitIndicator,'#ff394a','HIT FROM',hitAge,1.4,Math.min(W,H)*0.32);
    const dangerAge=this.time-this.dangerTime;
    if(dangerAge<1.5){
      const alpha=Math.max(0,1-dangerAge/1.5);
      ctx.save(); ctx.globalAlpha=alpha*0.65;
      const vg=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*0.22,W/2,H/2,Math.max(W,H)*0.72);
      vg.addColorStop(0,'rgba(255,0,0,0)'); vg.addColorStop(1,'rgba(200,0,20,0.8)');
      ctx.fillStyle=vg; ctx.fillRect(0,0,W,H);
      ctx.globalAlpha=alpha; ctx.fillStyle='#ffdfdf'; ctx.font='bold 17px sans-serif'; ctx.textAlign='center';
      ctx.shadowColor='#8b0000'; ctx.shadowBlur=10; ctx.fillText(this.dangerText,W/2,62); ctx.restore();
    }
  }
  toggleView(){
    this.view=this.view==='third'?'first':'third'; this.settings.view=this.view;
    this.ui.toast(this.view==='first'
      ? (this.mode==='ship'?'👁️ First-person helm view — you are piloting! WASD steer/sail, F cannons forward. V to switch back.':'👁️ First-person view — sword in hand. V to switch back.')
      : (this.mode==='ship'?'👁️ Third-person chase view — captain at the helm. V to switch.':'👁️ Third-person view. V to switch.'));
    this.audio.ui();
  }
  get style(){ return COMBAT_STYLES[this.player.style]; }
  get swordDmg(){ const it=ITEMS[this.equipped.sword]; return it?it.dmg:8; }
  interact(){
    if(this.mode==='foot'){
      for(const n of this.npcs){ if(Math.hypot(n.x-this.player.x,n.y-this.player.y)<60){ this.talkTo(n); return; } }
      for(const t of this.treasures){ if(!t.found && Math.hypot(t.x-this.player.x,t.y-this.player.y)<50){ this.digTreasure(t); return; } }
      // relic vault (collect missions)
      const m=ALL_MISSIONS[this.quests.currentIndex];
      if(m&&m.type==='collect'&&VAULTS[m.id]){ const v=VAULTS[m.id]; if(Math.hypot(v.x-this.player.x,v.y-this.player.y)<60){ if(!this.vaultsClaimed.includes(m.id)){ this.vaultsClaimed.push(m.id); if(!this.inventory.includes(v.item)) this.inventory.push(v.item); this.ui.toast(`🔮 Claimed ${ITEMS[v.item].name} from ${v.name}!`); this.audio.quest(); this.completeMission(); } return; } }
      // ladders: climb for lookout bonus
      for(const l of LADDERS){ if(!this.laddersUsed.includes(l.name) && Math.hypot(l.x-this.player.x,l.y-this.player.y)<50){ this.laddersUsed.push(l.name); this.player.gold+=l.reward; this.player.xp+=30; this.ui.toast(`🧗 Climbed ${l.name}! +${l.reward} gold, +30 XP. The sea looks different from up here.`); this.audio.coin(); return; } }
      // wrecks: dive loot (must be swimming)
      for(const w of WRECKS){ if(!this.wrecksLooted.includes(w.name) && Math.hypot(w.x-this.player.x,w.y-this.player.y)<60){ this.wrecksLooted.push(w.name); this.player.gold+=w.reward; this.quests.treasuresFound++; this.ui.toast(`🤿 Wreck looted: ${w.name} +${w.reward} gold!`); this.audio.coin(); if(this.bounty&&this.bounty.type==='treasure') this.completeBounty(); return; } }
      // training dummy hint
      if(Math.hypot(this.dummy.x-this.player.x,this.dummy.y-this.player.y)<60){ this.ui.toast('🎯 Training dummy — attack it (J / Click) to practice combos, parries & finishers. Earn XP!'); return; }
      if(Math.hypot(this.ship.x-this.player.x,this.ship.y-this.player.y)<90){ this.mode='ship'; this.player.onShip=true; this.ui.toast('⛵ Aboard the '+this.shipName()+' — WASD sail, Q sails, C anchor, F cannons, E board/disembark'); this.audio.splash(); return; }
    } else {
      // boarding: weakened hostile ship nearby?
      for(const s of this.ships){ if(s.hostile&&!s.dead&&s.hull<s.maxHull*0.4&&Math.hypot(s.x-this.ship.x,s.y-this.ship.y)<120){ this.boardShip(s); return; } }
      // disembark: only safe near land, else swim warning
      const nx=this.ship.x+40, ny=this.ship.y+40;
      this.mode='foot'; this.player.onShip=false; this.player.x=nx; this.player.y=ny;
      this.ui.toast(this.isLand(nx,ny)?'⚓ Ashore. Explore, fight, talk (E), dig treasure (E).':'🌊 You leap into the sea — swim (stamina drains, not HP). Hold Shift to dive for wrecks!');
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
      if(n.id==='tavern'){ this.player.hp=Math.min(this.player.maxHp,this.player.hp+30); this.ui.toast('🍾 Tavern: +30 HP. Check the Bounty Board (HUD) for side work!'); this.ui.showBounty(); }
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
    const st=this.style, sword=ITEMS[this.equipped.sword]||ITEMS.rusty_sword;
    const cost=kind==='heavy'?25:12;
    if(this.player.stamina<cost){ this.ui.toast('😮‍💨 Exhausted — stamina low!'); return; }
    this.player.stamina-=cost;
    this.player.attackCd=(kind==='heavy'?0.55:0.32)/(sword.speed||1);
    this.player.swingAnim=0.25; this.player.swordTrail=0.2;
    // combo chain (light): 1-2-3, 3rd is finisher
    if(kind==='light'){ this.player.combo = this.player.comboTimer>0 ? this.player.combo+1 : 1; this.player.comboTimer=1.4; }
    else { this.player.comboStep=0; this.player.comboTimer=1.4; }
    const stepIndex=this.player.comboStep;
    const step=COMBO_CHAIN[stepIndex]||COMBO_CHAIN[0];
    if(kind==='light') this.player.comboStep=(this.player.comboStep+1)%3; // next hit advances chain
    const comboBonus = this.hasSkill('combo_master')?0.16:0.08;
    let dmg=this.swordDmg * (kind==='heavy'?1.6*st.heavy:step.mult*st.light) * (1+(this.player.combo-1)*comboBonus) * (1+(this.captainUpgrades.swordsmanship||0)*0.05);
    if(this.player.style==='shadow') dmg*=1.05;
    // riposte after parry
    if(this.player.riposteReady){ dmg*=2; this.player.riposteReady=false; this.floaters.push({x:this.player.x,y:this.player.y-50,text:'🤺 RIPOSTE!',life:1.2}); }
    // shadow strike: dodge then attack = backstab teleport
    if(this.player.shadowReady){ this.player.shadowReady=false; dmg*=1.8; this.floaters.push({x:this.player.x,y:this.player.y-50,text:'👤 SHADOW STRIKE!',life:1.2}); }
    this.audio.sword();
    const range=sword.range||70;
    // lunge: heavy dashes forward
    if(kind==='heavy' && this.hasSkill('lunge')){ this.player.x+=Math.cos(this.player.angle)*60; this.player.y+=Math.sin(this.player.angle)*60; }
    // whirlwind: 3rd hit hits all around
    const whirl = kind==='light' && stepIndex===2 && this.hasSkill('whirlwind');
    let targets=[];
    if(whirl) targets=this.enemies.filter(e=>!e.dead && Math.hypot(e.x-this.player.x,e.y-this.player.y)<range+20);
    else {
      let t=this.player.lockOn && !this.player.lockOn.dead ? this.player.lockOn : this.enemies.filter(e=>!e.dead && Math.hypot(e.x-this.player.x,e.y-this.player.y)<range).sort((a,b)=>Math.hypot(a.x-this.player.x,a.y-this.player.y)-Math.hypot(b.x-this.player.x,b.y-this.player.y))[0];
      if(t) targets=[t];
    }
    // training dummy counts as target
    if(!targets.length && Math.hypot(this.dummy.x-this.player.x,this.dummy.y-this.player.y)<range){ this.dummy.hp-=dmg; this.player.xp+=5; this.floaters.push({x:this.dummy.x,y:this.dummy.y-30,text:Math.round(dmg)+' dmg (training)',life:1}); this.audio.hit(); if(this.dummy.hp<=0){ this.dummy.hp=9999; this.player.gold+=10; this.ui.toast('🎯 Dummy destroyed! +10 gold, +XP. It respawns.'); } }
    for(const target of targets){
      this.player.angle=Math.atan2(target.y-this.player.y,target.x-this.player.x);
      // executioner: low HP finisher
      let finalDmg=dmg, executed=false;
      if(this.hasSkill('execute') && target.hp>0 && target.hp/target.maxHp<0.25){ finalDmg=dmg*2.5; executed=true; }
      // enemy block: 20% chance (guards 35%), reduces dmg 60%
      const blockChance = target.type==='guard'?0.35:0.18;
      if(Math.random()<blockChance && !executed){ finalDmg*=0.4; this.floaters.push({x:target.x,y:target.y-45,text:'🛡️ Blocked!',life:0.8}); this.audio.hit(); }
      // enemy parry on 3rd combo hit (10%)
      if(stepIndex===2 && Math.random()<0.10){ this.floaters.push({x:target.x,y:target.y-45,text:'⚔️ Parried!',life:0.8}); this.player.stamina=Math.max(0,this.player.stamina-10); continue; }
      target.hp-=finalDmg; target.hitFlash=0.25; this.audio.hit(); this.shake=executed?6:3;
      this.floaters.push({x:target.x,y:target.y-30,text:(executed?'⚰️ ':'')+Math.round(finalDmg)+' dmg',life:1});
      // knockback on finisher
      if(step.knock){ target.x+=Math.cos(this.player.angle)*step.knock*0.3; target.y+=Math.sin(this.player.angle)*step.knock*0.3; }
      // stagger on heavy with skill
      if(kind==='heavy' && this.hasSkill('stagger')){ target.staggered=1.5; this.floaters.push({x:target.x,y:target.y-55,text:'💥 Staggered!',life:1}); }
      if(this.player.style==='shadow') this.player.hp=Math.min(this.player.maxHp,this.player.hp+finalDmg*0.15);
      if(executed) this.player.xp+=50;
      // sparks
      for(let i=0;i<5;i++) this.particles.push({x:target.x,y:target.y,vx:(Math.random()-0.5)*200,vy:(Math.random()-0.5)*200,life:0.3,color:'#ffd700'});
      if(target.hp<=0) this.killEnemy(target);
    }
    this.particles.push({x:this.player.x+Math.cos(this.player.angle)*30,y:this.player.y+Math.sin(this.player.angle)*30,vx:Math.cos(this.player.angle)*120,vy:Math.sin(this.player.angle)*120,life:0.2,color:'#fff'});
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
    if(this.hasSkill('shadow_strike')) this.player.shadowReady=true;
    const dx=(this.keys['d']?1:0)-(this.keys['a']?1:0), dy=(this.keys['s']?1:0)-(this.keys['w']?1:0);
    const len=Math.hypot(dx,dy)||1; this.player.vx=dx/len*380; this.player.vy=dy/len*380;
    this.audio.splash();
  }
  killEnemy(e){
    e.dead=true; e.deathTimer=0; this.quests.kills++; this.missionKills++; this.player.gold+=e.gold; this.player.xp+=e.boss?100:25;
    if(this.bounty&&this.bounty.type==='kill'&&(!this.bounty.enemy||this.bounty.enemy===e.type)){ this.bounty.progress=(this.bounty.progress||0)+1; if(this.bounty.progress>=this.bounty.count) this.completeBounty(); }
    if(e.deck && this.boarding && this.enemies.filter(x=>x.deck&&!x.dead).length===0) this.captureShip();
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
    const gunnerBonus=this.crew.filter(c=>c==='gunner').length*0.15;
    this.ship.cannonCd=Math.max(0.3,0.8-gunnerBonus); this.audio.cannon(); this.shake=6;
    const dmg=18*cls.cannons/4*this.cannonPower;
    // fire a visible cannonball forward (first-person: straight ahead; third: ship heading)
    const mx=this.ship.x+Math.cos(this.ship.angle)*40, my=this.ship.y+Math.sin(this.ship.angle)*40;
    this.fireProjectile(mx,my,this.ship.angle,600,dmg,'player');
    this.createExplosion(mx,my,{kind:'cannon',power:0.42,radius:42,duration:0.32});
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
  completeBounty(){ if(!this.bounty) return; this.player.gold+=this.bounty.reward; this.ui.toast(`📜 Bounty complete: ${this.bounty.title} +${this.bounty.reward} gold`); this.audio.quest(); this.bounty=null; this.autosave(); }
  boardShip(s){
    // Boarding: weakened enemy ship -> deck fight (spawn 2 pirates at ship), win = capture
    this.boarding=s; this.mode='foot'; this.player.x=s.x; this.player.y=s.y;
    for(let i=0;i<2;i++){ const t=ENEMY_TYPES.pirate; this.enemies.push({x:s.x+40+i*30,y:s.y+20,hp:t.hp,maxHp:t.hp,dmg:t.dmg,speed:t.speed,gold:t.gold,color:t.color,name:'Deck Pirate',type:'pirate',atkCd:0,hitFlash:0,angle:0,deck:true}); }
    this.ui.toast('⚔️ Boarding! Defeat the deck crew to capture this ship!');
    this.audio.sword();
  }
  captureShip(){
    if(!this.boarding) return; const s=this.boarding; s.dead=true; this.boarding=null;
    const loot=250+Math.floor(Math.random()*200); this.player.gold+=loot; this.quests.navalKills++; this.missionNavalKills++;
    this.ui.toast(`🏴‍☠️ Ship captured! Plundered +${loot} gold.`);
    const m=ALL_MISSIONS[this.quests.currentIndex]; if(m&&m.type==='naval'&&this.missionNavalKills>=m.count) this.completeMission();
    if(this.bounty&&this.bounty.type==='naval'){ this.bounty.progress=(this.bounty.progress||0)+1; if(this.bounty.progress>=this.bounty.count) this.completeBounty(); }
    this.mode='ship'; this.player.x=this.ship.x; this.player.y=this.ship.y; this.autosave();
  }
  advanceMission(){
    this.missionNavalKills=0; this.missionKills=0;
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
  serialize(){ const p={...this.player, lockOn:null}; return { player:p, inventory:this.inventory, equipped:this.equipped, shipsOwned:this.shipsOwned, currentShip:this.currentShip, ship:this.ship, reputation:this.reputation, quests:this.quests, discovered:this.discovered, decisions:this.decisions, settings:this.settings, slot:this.slot, swordSkills:this.swordSkills, crew:this.crew, cannonPower:this.cannonPower, captainAppearance:this.captainAppearance, captainUpgrades:this.captainUpgrades, laddersUsed:this.laddersUsed, wrecksLooted:this.wrecksLooted, vaultsClaimed:this.vaultsClaimed, explodedMines:this.obstacles.filter(o=>o.dead).map(o=>o.id) }; }
  deserialize(s){ if(!s) return false; Object.assign(this.player,s.player); this.player.lockOn=null; this.inventory=s.inventory; this.equipped=s.equipped; this.shipsOwned=s.shipsOwned; this.currentShip=s.currentShip; this.ship=s.ship; this.ship.lateralSpeed??=0; this.ship.heel??=0; this.ship.heave??=0; this.reputation=s.reputation; this.quests=s.quests; this.discovered=s.discovered||['harbour']; this.decisions=s.decisions||[]; this.settings=s.settings||this.settings; this.slot=s.slot||1; this.swordSkills=s.swordSkills||[]; this.crew=s.crew||[]; this.cannonPower=s.cannonPower||1; this.captainAppearance={coat:'#8b4513',skin:'#d9a37f',headwear:'tricorn',beard:'short',...(s.captainAppearance||{})}; this.captainUpgrades={vitality:0,endurance:0,swordsmanship:0,agility:0,...(s.captainUpgrades||{})}; this.laddersUsed=s.laddersUsed||[]; this.wrecksLooted=s.wrecksLooted||[]; this.vaultsClaimed=s.vaultsClaimed||[]; this.view=this.settings.view||'third'; this.spawnWorld(); if(s.explodedMines) for(const id of s.explodedMines){ const o=this.obstacles.find(x=>x.id===id); if(o) o.dead=true; } return true; }

  update(dt){
    this.time+=dt; this.dayTime=(this.dayTime+dt*0.005)%1;
    this.weatherTimer-=dt; if(this.weatherTimer<=0){ this.weatherTimer=20+Math.random()*20; const w=['clear','clear','windy','storm','fog']; this.weather=w[Math.floor(Math.random()*w.length)]; this.wind.speed=this.weather==='storm'?2.2:this.weather==='windy'?1.5:1; this.wind.dir=(this.wind.dir+(Math.random()-0.5)*0.9+Math.PI*2)%(Math.PI*2); }
    this.player.attackCd=Math.max(0,this.player.attackCd-dt); this.player.comboTimer=Math.max(0,this.player.comboTimer-dt); if(this.player.comboTimer===0) this.player.combo=0;
    this.player.dodging=Math.max(0,this.player.dodging-dt);
    this.player.swingAnim=Math.max(0,(this.player.swingAnim||0)-dt); this.player.swordTrail=Math.max(0,(this.player.swordTrail||0)-dt);
    this.player.stamina=Math.min(this.player.maxStamina,this.player.stamina+dt*(22+(this.captainUpgrades.endurance||0)*2));
    this.ship.cannonCd=Math.max(0,this.ship.cannonCd-dt); this.ship.reload=Math.max(0,this.ship.reload-dt);
    this.shake=Math.max(0,this.shake-dt*10); this.warnAudioCd=Math.max(0,this.warnAudioCd-dt);
    this.screenFlash=Math.max(0,(this.screenFlash||0)-dt*2.8);
    this.explosions=(this.explosions||[]).filter(e=>{e.age+=dt;return e.age<e.duration;});
    // Particles carry their own decay and gravity for sparks, spray and smoke.
    this.particles=this.particles.filter(p=>{p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=(p.gravity||0)*dt;p.vx*=Math.max(0,1-dt*(p.smoke?0.55:0.8));if(p.smoke)p.size+=dt*10;return p.life>0;});
    this.floaters=this.floaters.filter(f=>{f.life-=dt;f.y-=30*dt;return f.life>0;});
    if(this.state!=='play') return;
    this.updateProjectiles(dt);
    if(this.mode==='foot') this.updateFoot(dt); else this.updateShip(dt);
    this.updateEnemies(dt); this.updateShips(dt);
    // random sea encounters while sailing
    this.encounterTimer-=dt;
    if(this.mode==='ship' && this.encounterTimer<=0){ this.encounterTimer=40+Math.random()*40;
      if(Math.random()<0.6){ this.ships.push({x:this.ship.x+300,y:this.ship.y+200,angle:Math.random()*6.28,speed:0.7,hull:80,maxHull:80,hostile:true,cd:0,name:'Pirate Brigantine'}); this.ui.toast('⚠️ Random encounter! Hostile ship on the horizon!'); }
      else { const t=ENEMY_TYPES.pirate; this.enemies.push({x:this.ship.x+200,y:this.ship.y+150,hp:t.hp,maxHp:t.hp,dmg:t.dmg,speed:t.speed,gold:t.gold,color:t.color,name:t.name,type:'pirate',atkCd:0,hitFlash:0,angle:0}); this.ui.toast('⚠️ Pirates sighted nearby!'); }
    }
    // camera: third-person = chase/follow; first-person = at the captain's eyes
    const focus=this.mode==='foot'?this.player:this.ship;
    if(this.view==='first'){ this.cam.x=focus.x; this.cam.y=focus.y; }
    else if(this.mode==='ship'){ // chase cam behind the ship so the captain at the helm stays in frame
      const tx=focus.x-Math.cos(focus.angle)*110, ty=focus.y-Math.sin(focus.angle)*110;
      this.cam.x+=(tx-this.cam.x)*0.07; this.cam.y+=(ty-this.cam.y)*0.07;
    } else { this.cam.x+=(focus.x-this.cam.x)*0.08; this.cam.y+=(focus.y-this.cam.y)*0.08; }
    // region discovery
    for(const r of REGIONS){ if(focus.x>r.x&&focus.x<r.x+r.w&&focus.y>r.y&&focus.y<r.y+r.h&&!this.discovered.includes(r.id)){ this.discovered.push(r.id); this.ui.toast(`🗺️ Discovered: ${r.name}`); } }
    // lock-on auto
    if(this.player.lockOn && this.player.lockOn.dead) this.player.lockOn=null;
  }
  updateFoot(dt){
    const p=this.player, st=this.style;
    let dx=(this.keys['d']?1:0)-(this.keys['a']?1:0), dy=(this.keys['s']?1:0)-(this.keys['w']?1:0);
    const sprint=(this.keys['shift'])?1.6:1;
    const speed=180*st.speed*(1+(this.captainUpgrades.agility||0)*0.04)*sprint*(p.dodging>0?2.2:1);
    if(p.dodging<=0){ p.vx=dx*speed; p.vy=dy*speed; }
    p.x+=p.vx*dt; p.y+=p.vy*dt;
    p.x=Math.max(20,Math.min(5200,p.x)); p.y=Math.max(20,Math.min(2200,p.y));
    if(dx||dy) p.angle=Math.atan2(dy,dx);
    // swimming check: if in ocean (not on land rects) — simplified: harbour/island rects are land
    p.swimming = !this.isLand(p.x,p.y);
    if(p.swimming){ // swimming drains stamina, not HP; dive with Shift for wrecks
      p.stamina=Math.max(0,p.stamina-dt*8);
      if(p.stamina<=0){ p.hp-=dt*10; if(p.hp<=0){ p.hp=20; p.x=620; p.y=620; p.stamina=100; this.ui.toast('🌊 You nearly drowned! Washed ashore at Port Royal.'); } }
    }
    // explore missions also complete on foot
    const m=ALL_MISSIONS[this.quests.currentIndex];
    if(m&&m.type==='explore'&&MISSION_TARGETS[m.id]){ const t=MISSION_TARGETS[m.id]; if(Math.hypot(t.x-p.x,t.y-p.y)<150) this.completeMission(); }
  }
  isLand(x,y){
    // harbour + islands as land
    const lands=[{x:400,y:350,w:500,h:400},{x:1500,y:300,w:400,h:300},{x:1650,y:500,w:300,h:200},{x:1500,y:1300,w:400,h:300},{x:2900,y:300,w:400,h:300},{x:2900,y:1300,w:400,h:300},{x:4300,y:800,w:400,h:300}];
    return lands.some(l=>x>l.x&&x<l.x+l.w&&y>l.y&&y<l.y+l.h);
  }
  waveScale(){ return this.weather==='storm'?2.8:this.weather==='windy'?1.65:this.weather==='fog'?0.9:0.65; }
  sampleWaves(x,y){
    // Two traveling swells with different periods and directions, locked to the sea rather than the camera.
    const amp=this.waveScale(), dir=this.wind.dir, along=x*Math.cos(dir)+y*Math.sin(dir), across=-x*Math.sin(dir)+y*Math.cos(dir);
    const p1=along/270-this.time*(0.85+this.wind.speed*0.22);
    const p2=(along+across*0.42)/155-this.time*(1.35+this.wind.speed*0.3)+1.7;
    return {amp,dir,height:amp*(Math.sin(p1)+0.28*Math.sin(p2)),side:Math.cos(p1)*0.68+Math.cos(p2)*0.32};
  }
  windOnSails(){
    let angle=Math.abs(Math.atan2(Math.sin(this.ship.angle-(this.wind.dir+Math.PI)),Math.cos(this.ship.angle-(this.wind.dir+Math.PI))));
    const a=Math.min(Math.PI,angle), efficiency=0.12+0.88*Math.pow(Math.sin(a/2),0.9)*(a>2.35?1-0.18*(a-2.35)/(Math.PI-2.35):1);
    const point=a<0.44?'into wind':a<1.15?'close-hauled':a<2.05?'beam reach':a<2.7?'broad reach':'running';
    return {angle:a,efficiency,point};
  }
  seaState(){ return this.weather==='storm'?'Heavy swell':this.weather==='windy'?'Choppy':this.weather==='fog'?'Gentle swell':'Calm'; }
  updateShip(dt){
    const s=this.ship, cls=SHIP_CLASSES.find(c=>c.id===this.currentShip)||SHIP_CLASSES[0];
    const crewSpeed=this.crew.filter(c=>c==='sailor').length*0.05+this.crew.filter(c=>c==='lookout').length*0.03;
    const turn=(this.keys['a']?-1:0)+(this.keys['d']?1:0), throttle=(this.keys['w']?1:0)-(this.keys['s']?1:0);
    const wind=this.windOnSails(), waves=this.sampleWaves(s.x,s.y);
    const maxDrive=220*cls.speed*(1+crewSpeed)*s.sail*this.wind.speed*wind.efficiency*(this.weather==='storm'?0.78:1);
    const targetSpeed=throttle<0?-Math.min(48,Math.max(18,maxDrive*0.28)):(s.sail>0?maxDrive*(throttle>0?1:0.72):(throttle>0?32:0));
    const accel=throttle<0?58:throttle>0?(s.sail>0?45+wind.efficiency*24:22):(s.sail>0?4.5:17);
    if(this.anchored){ s.speed=0; s.lateralSpeed=0; }
    else s.speed+=Math.max(-accel*dt,Math.min(accel*dt,targetSpeed-s.speed));
    // A rudder needs water flowing past it; at low speed the helm responds sluggishly.
    const speedRatio=Math.min(1,Math.abs(s.speed)/Math.max(45,maxDrive));
    const rudderAuthority=(0.12+speedRatio*0.88)/(1+waves.amp*0.13); // rough seas steal helm authority
    const waveCross=Math.sin(waves.dir-s.angle), sailExposure=1+s.sail*0.25;
    const waveYaw=waves.side*waves.amp*waveCross*(0.008+Math.abs(s.speed)*0.00035)*sailExposure;
    const rudderSign=s.speed< -5?-0.65:1;
    if(!this.anchored) s.angle+=(turn*1.55*cls.turn*rudderAuthority*rudderSign+waveYaw)*dt;
    const heelTarget=Math.max(-0.62,Math.min(0.62,turn*speedRatio*0.42+waves.side*waveCross*waves.amp*(0.03+s.sail*0.014)));
    s.heel+=(heelTarget-s.heel)*Math.min(1,dt*2.8);
    s.heave=waves.height;
    // Beam seas push the hull sideways. Momentum decays through water instead of stopping instantly.
    if(!this.anchored){
      const sideAccel=waves.side*waves.amp*waveCross*(4+Math.abs(s.speed)*0.15)*sailExposure;
      s.lateralSpeed=(s.lateralSpeed||0)+sideAccel*dt;
      s.lateralSpeed*=Math.exp(-1.15*dt);
      s.x+=(Math.cos(s.angle)*s.speed-Math.sin(s.angle)*s.lateralSpeed)*dt;
      s.y+=(Math.sin(s.angle)*s.speed+Math.cos(s.angle)*s.lateralSpeed)*dt;
    }
    this.wheelAngle+=turn*dt*(2.2+speedRatio*1.4);
    this.captainLean+=(turn*speedRatio*0.35+s.heel*0.65-this.captainLean)*Math.min(1,dt*5);
    if(this.crew.includes('medic')) s.hull=Math.min(s.maxHull,s.hull+dt*0.5);
    s.x=Math.max(30,Math.min(5200,s.x)); s.y=Math.max(30,Math.min(2200,s.y));
    this.checkObstacleCollisions(dt);
    if(this.grounded){ s.speed=0; s.lateralSpeed=0; } // sandbar holds you until you back free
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
      e.staggered=Math.max(0,(e.staggered||0)-dt); e.windup=Math.max(0,(e.windup||0)-dt);
      if(e.staggered>0) continue; // staggered: cannot move/attack
      const focus=this.mode==='foot'?this.player:this.ship;
      const d=Math.hypot(focus.x-e.x,focus.y-e.y);
      if(d<350){
        const ang=Math.atan2(focus.y-e.y,focus.x-e.x); e.angle=ang;
        if(d>40){ e.x+=Math.cos(ang)*e.speed*60*dt; e.y+=Math.sin(ang)*e.speed*60*dt; }
        else if(e.atkCd<=0 && e.windup<=0){ e.windup=0.4; e.atkCd=1.2; e.strikeDone=false; this.warnIncoming(e.x,e.y,'melee'); } // telegraph: flashes red + warning arrow
        else if(e.atkCd>0 && e.windup<=0 && d<55 && !e.strikeDone){
          e.strikeDone=true;
          // strike lands now
          if(this.player.dodging>0){ this.floaters.push({x:this.player.x,y:this.player.y-40,text:'💨 Dodged!',life:0.8}); }
          else if(this.time<this.player.parryUntil){ // PARRY!
            e.staggered=2.0; this.audio.sword(); this.shake=5;
            this.floaters.push({x:e.x,y:e.y-50,text:'🤺 PARRIED!',life:1.2});
            for(let i=0;i<8;i++) this.particles.push({x:e.x,y:e.y,vx:(Math.random()-0.5)*250,vy:(Math.random()-0.5)*250,life:0.4,color:'#00d4ff'});
            if(this.hasSkill('riposte')) this.player.riposteReady=true;
            if(this.hasSkill('duelist_parry')) this.player.stamina=Math.min(this.player.maxStamina,this.player.stamina+20);
            this.ui.toast('🤺 Parry! Enemy staggered — strike now!');
          }
          else if(this.player.blocking){ this.ui.toast('🛡️ Blocked!'); this.audio.hit(); }
          else { this.damagePlayer(e.dmg,e.x,e.y,e.name); }
        }
      }
    }
    // remove dead after short fade
    for(const e of this.enemies) if(e.dead) e.deathTimer=(e.deathTimer||0)+dt;
    this.enemies=this.enemies.filter(e=>!e.dead||(e.deathTimer||0)<1.5);
  }
  updateShips(dt){
    for(const s of this.ships){ if(s.dead) continue;
      s.cd=Math.max(0,s.cd-dt);
      // obstacle avoidance: steer away from hazards ahead (they can still blunder into them!)
      for(const o of this.obstacles){ if(o.dead) continue; const od=Math.hypot(o.x-s.x,o.y-s.y);
        if(od<140){ const away=Math.atan2(s.y-o.y,s.x-o.x); s.angle+=(away-s.angle)*dt*1.5; }
        if(od<30+o.radius){ const t=OBSTACLE_TYPES[o.type]; if(t.dmg&&!t.explode){ s.hull-=t.dmg*dt*3; } if(t.explode&&!o.dead){ o.dead=true; s.hull-=t.dmg; this.createExplosion(o.x,o.y,{kind:'mine',power:1.5,radius:130,duration:1}); this.floaters.push({x:s.x,y:s.y-40,text:'💣 Enemy hit a mine!',life:1.2}); } if(s.hull<=0&&!s.dead){ s.dead=true; this.createExplosion(s.x,s.y,{kind:'ship',power:1.5,radius:155,duration:1.2}); this.ui.toast('💥 Enemy ship wrecked on the hazards!'); } }
      }
      const d=Math.hypot(this.ship.x-s.x,this.ship.y-s.y);
      if(s.hostile && d<500 && this.mode==='ship'){
        const ang=Math.atan2(this.ship.y-s.y,this.ship.x-s.x); s.angle+= (ang-s.angle)*dt*0.5;
        s.x+=Math.cos(s.angle)*s.speed*40*dt; s.y+=Math.sin(s.angle)*s.speed*40*dt;
        if(d<300){
          if(s.cd<=0){
            if(!s.preFire){ s.preFire=true; s.cd=0.75; } // give the player a readable warning window
            else { s.preFire=false; s.cd=2.2; this.audio.cannon(); const fireAng=Math.atan2(this.ship.y-s.y,this.ship.x-s.x); this.fireProjectile(s.x+Math.cos(fireAng)*30,s.y+Math.sin(fireAng)*30,fireAng,340,8,'enemy'); }
          }
          if(s.preFire) this.warnIncoming(s.x,s.y,'enemy ship');
        } else { s.preFire=false; }
      } else { s.x+=Math.cos(s.angle)*s.speed*20*dt; s.y+=Math.sin(s.angle)*s.speed*20*dt; if(Math.random()<0.001) s.angle+=1; }
    }
  }
  loop(ts){
    const dt=Math.min(0.05,(ts-(this._last||ts))/1000); this._last=ts;
    this.update(dt); this.render();
    requestAnimationFrame(this.loop);
  }
  render(){
    if(this.view==='first'){ this.renderFirstPerson(); return; }
    const ctx=this.ctx, W=this.canvas.width, H=this.canvas.height;
    const night=this.dayTime<0.25||this.dayTime>0.75;
    // ocean
    const grad=ctx.createLinearGradient(0,0,0,H); grad.addColorStop(0,night?'#0a1a2f':'#1a4a6b'); grad.addColorStop(1,night?'#051020':'#2a7ab5');
    ctx.fillStyle=grad; ctx.fillRect(0,0,W,H);
    // Wind-driven diagonal wave crests: more amplitude and faster travel in rough weather.
    const waveCount=this.settings.quality==='low'?12:this.settings.quality==='medium'?25:this.settings.quality==='ultra'?60:40;
    const waveDir=this.wind.dir, waveDx=Math.cos(waveDir), waveDy=Math.sin(waveDir), crestX=-waveDy, crestY=waveDx, span=Math.hypot(W,H)*1.3, amp=this.waveScale();
    ctx.strokeStyle=this.weather==='storm'?'rgba(235,248,255,0.2)':this.weather==='windy'?'rgba(235,248,255,0.14)':'rgba(255,255,255,0.09)'; ctx.lineWidth=1.2;
    for(let i=0;i<waveCount;i++){
      const offset=((i*72+this.time*(24+this.wind.speed*22))%span)-span/2, ox=W/2+waveDx*offset, oy=H/2+waveDy*offset;
      ctx.beginPath();
      for(let j=0;j<=span;j+=32){ const along=j-span/2, swell=Math.sin(along*0.018+i*0.83-this.time*1.1)*amp*1.8; const x=ox+crestX*along+waveDx*swell, y=oy+crestY*along+waveDy*swell; if(j===0) ctx.moveTo(x,y); else ctx.lineTo(x,y); }
      ctx.stroke();
    }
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
    // vaults, ladders, wrecks, dummy
    const mNow=ALL_MISSIONS[this.quests.currentIndex];
    if(mNow&&mNow.type==='collect'&&VAULTS[mNow.id]&&!this.vaultsClaimed.includes(mNow.id)){ const v=VAULTS[mNow.id]; ctx.fillStyle='#af7ac5'; ctx.font='28px serif'; ctx.fillText('🔮',v.x-14,v.y+10); ctx.fillStyle='#fff'; ctx.font='11px sans-serif'; ctx.textAlign='center'; ctx.fillText(v.name,v.x,v.y-22); ctx.textAlign='left'; }
    for(const l of LADDERS){ ctx.fillStyle=this.laddersUsed.includes(l.name)?'#555':'#c9a227'; ctx.font='22px serif'; ctx.fillText('🪜',l.x-11,l.y+8); }
    for(const w of WRECKS){ if(this.wrecksLooted.includes(w.name)) continue; ctx.fillStyle='rgba(255,255,255,0.5)'; ctx.font='20px serif'; ctx.fillText('🚢',w.x-10,w.y+7); }
    ctx.fillStyle='#8a6d3b'; ctx.font='24px serif'; ctx.fillText('🎯',this.dummy.x-12,this.dummy.y+8); ctx.fillStyle='#fff'; ctx.font='10px sans-serif'; ctx.textAlign='center'; ctx.fillText('Training Dummy',this.dummy.x,this.dummy.y-20); ctx.textAlign='left';
    // NPCs
    for(const n of this.npcs){ ctx.fillStyle=n.color; ctx.beginPath(); ctx.arc(n.x,n.y+Math.sin(this.time*2+n.bob)*3,14,0,6.28); ctx.fill(); ctx.fillStyle='#000'; ctx.font='10px sans-serif'; ctx.textAlign='center'; ctx.fillText(n.name.split(' ').pop(),n.x,n.y-20); ctx.textAlign='left'; }
    // sea obstacles / hazards
    for(const o of this.obstacles){ if(o.dead) continue; const t=OBSTACLE_TYPES[o.type];
      // foam ring
      ctx.strokeStyle='rgba(255,255,255,0.35)'; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(o.x,o.y,o.radius+6+Math.sin(this.time*2+o.spin)*3,0,6.28); ctx.stroke();
      if(o.type==='whirlpool'){ ctx.strokeStyle='#4a90d9'; for(let i=0;i<3;i++){ ctx.beginPath(); ctx.arc(o.x,o.y,o.radius*(0.4+i*0.25),o.spin+i*2,o.spin+i*2+4); ctx.stroke(); } ctx.fillStyle='#0a2a4a'; ctx.beginPath(); ctx.arc(o.x,o.y,o.radius*0.3,0,6.28); ctx.fill(); }
      else if(o.type==='sandbar'){ ctx.fillStyle='rgba(240,220,150,0.7)'; ctx.beginPath(); ctx.ellipse(o.x,o.y,o.radius,o.radius*0.6,0,0,6.28); ctx.fill(); }
      else if(o.type==='mine'){ ctx.fillStyle=Math.sin(this.time*6)>0?'#ff0000':'#333'; ctx.beginPath(); ctx.arc(o.x,o.y,10,0,6.28); ctx.fill(); ctx.fillStyle='#fff'; ctx.font='12px serif'; ctx.textAlign='center'; ctx.fillText('💣',o.x,o.y+4); ctx.textAlign='left'; }
      else if(o.type==='reef'){ ctx.fillStyle='#e67e22'; ctx.beginPath(); ctx.arc(o.x,o.y,o.radius*0.7,0,6.28); ctx.fill(); ctx.fillStyle='#f39c12'; ctx.beginPath(); ctx.arc(o.x-8,o.y-6,8,0,6.28); ctx.fill(); }
      else if(o.type==='wreck'){ ctx.fillStyle='#5d4037'; ctx.fillRect(o.x-18,o.y-6,36,12); ctx.fillRect(o.x-4,o.y-16,8,20); }
      else { ctx.fillStyle='#7f8c8d'; ctx.beginPath(); ctx.moveTo(o.x,o.y-o.radius); ctx.lineTo(o.x+o.radius,o.y+o.radius*0.6); ctx.lineTo(o.x-o.radius,o.y+o.radius*0.6); ctx.closePath(); ctx.fill(); }
      ctx.fillStyle='rgba(255,255,255,0.85)'; ctx.font='10px sans-serif'; ctx.textAlign='center'; ctx.fillText(t.icon+' '+t.name,o.x,o.y-o.radius-10); ctx.textAlign='left';
    }
    // Glowing cannonballs leave a short streak through smoke and sparks.
    for(const p of this.projectiles){ ctx.save(); ctx.strokeStyle=p.from==='enemy'?'rgba(255,115,55,.55)':'rgba(255,220,115,.6)'; ctx.lineWidth=4; ctx.beginPath(); ctx.moveTo(p.x-p.vx*0.055,p.y-p.vy*0.055); ctx.lineTo(p.x,p.y); ctx.stroke(); ctx.fillStyle=p.from==='enemy'?'#ff7b35':'#fff0a0'; ctx.shadowColor=ctx.fillStyle; ctx.shadowBlur=14; ctx.beginPath(); ctx.arc(p.x,p.y,6,0,6.28); ctx.fill(); ctx.restore(); }
    // enemy ships
    for(const s of this.ships){ if(s.dead) continue; this.drawShip(s.x,s.y,s.angle,s.hostile?'#7b241c':'#2e4053',s.name); }
    // player ship
    this.drawShip(this.ship.x,this.ship.y,this.ship.angle, this.currentShip==='ghost'?'#aed6f1':'#6e5100', this.shipName(), true);
    // enemies (windup flash = incoming strike, parry it!; staggered = vulnerable)
    for(const e of this.enemies){ if(e.dead) continue; const windup=(e.windup||0)>0, stag=(e.staggered||0)>0;
      ctx.fillStyle=e.hitFlash>0?'#fff':windup?'#ff4444':stag?'#ffd700':e.color; ctx.beginPath(); ctx.arc(e.x,e.y,e.boss?22:14,0,6.28); ctx.fill();
      if(windup){ ctx.strokeStyle='#ff0000'; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(e.x,e.y,20+Math.sin(this.time*20)*3,0,6.28); ctx.stroke(); }
      if(stag){ ctx.fillStyle='#ffd700'; ctx.font='14px serif'; ctx.fillText('💫',e.x-7,e.y-30); }
      ctx.fillStyle='#000'; ctx.font='10px sans-serif'; ctx.textAlign='center'; ctx.fillText(e.name,e.x,e.y-26);
      ctx.fillStyle='#333'; ctx.fillRect(e.x-20,e.y-22,40,5); ctx.fillStyle='#e74c3c'; ctx.fillRect(e.x-20,e.y-22,40*(e.hp/e.maxHp),5); ctx.textAlign='left'; }
    // player + sword play visuals
    if(this.mode==='foot'){ const p=this.player; this.drawCaptainAt(ctx,p.x,p.y,14); ctx.fillStyle='#000'; ctx.font='bold 12px sans-serif'; ctx.textAlign='center'; ctx.fillText(p.name,p.x,p.y-25); ctx.textAlign='left';
      // sword: blade line + swing arc + trail
      const sword=ITEMS[this.equipped.sword]||ITEMS.rusty_sword; const reach=(sword.range||70)*0.6;
      ctx.strokeStyle=p.riposteReady?'#00d4ff':'#e8e8e8'; ctx.lineWidth=3;
      ctx.beginPath(); ctx.moveTo(p.x,p.y); ctx.lineTo(p.x+Math.cos(p.angle)*reach,p.y+Math.sin(p.angle)*reach); ctx.stroke();
      if(p.swingAnim>0){ const prog=1-p.swingAnim/0.25; ctx.strokeStyle='rgba(255,255,255,0.7)'; ctx.lineWidth=4; ctx.beginPath(); ctx.arc(p.x,p.y,reach,p.angle-1.2+prog*1.5,p.angle-0.4+prog*1.5); ctx.stroke(); }
      if(p.swordTrail>0){ ctx.strokeStyle='rgba(0,212,255,0.4)'; ctx.lineWidth=6; ctx.beginPath(); ctx.arc(p.x,p.y,reach,p.angle-1.5,p.angle-0.5); ctx.stroke(); }
      if(p.blocking){ ctx.strokeStyle=this.time<p.parryUntil?'#00d4ff':'#3498db'; ctx.lineWidth=4; ctx.beginPath(); ctx.arc(p.x,p.y,20,0,6.28); ctx.stroke(); if(this.time<p.parryUntil){ ctx.fillStyle='#00d4ff'; ctx.font='10px sans-serif'; ctx.textAlign='center'; ctx.fillText('PARRY!',p.x,p.y-30); ctx.textAlign='left'; } }
      if(p.riposteReady){ ctx.fillStyle='#00d4ff'; ctx.font='bold 11px sans-serif'; ctx.textAlign='center'; ctx.fillText('🤺 RIPOSTE READY',p.x,p.y-42); ctx.textAlign='left'; }
      if(p.lockOn&&!p.lockOn.dead){ ctx.strokeStyle='#f1c40f'; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(p.lockOn.x,p.lockOn.y,18,0,6.28); ctx.stroke(); }
    }
    // sparks, spray and drifting smoke
    for(const p of this.particles){
      const alpha=Math.min(1,p.life/(p.maxLife||0.5)); ctx.globalAlpha=p.smoke?alpha*0.58:alpha;
      ctx.fillStyle=p.color;
      if(p.smoke){ ctx.beginPath(); ctx.arc(p.x,p.y,p.size||8,0,6.28); ctx.fill(); }
      else { ctx.shadowColor=p.color; ctx.shadowBlur=p.size?10:0; ctx.beginPath(); ctx.arc(p.x,p.y,p.size||3,0,6.28); ctx.fill(); ctx.shadowBlur=0; }
    }
    ctx.globalAlpha=1;
    for(const e of (this.explosions||[])) this.drawExplosionAt(ctx,e);
    // floaters
    ctx.font='bold 14px sans-serif'; for(const f of this.floaters){ ctx.fillStyle='#fff'; ctx.strokeStyle='#000'; ctx.strokeText(f.text,f.x,f.y); ctx.fillText(f.text,f.x,f.y); }
    // mission marker (per-mission target)
    const m=ALL_MISSIONS[this.quests.currentIndex];
    if(m&&MISSION_TARGETS[m.id]){ const t=MISSION_TARGETS[m.id]; ctx.fillStyle='#f1c40f'; ctx.font='20px serif'; ctx.fillText('⭐',t.x,t.y+Math.sin(this.time*4)*5); }
    ctx.restore();
    // vignette night
    if(night){ ctx.fillStyle='rgba(0,0,20,0.25)'; ctx.fillRect(0,0,W,H); }
    // weather label
    const weatherLabel=`${this.weather==='clear'?'☀️ Clear':this.weather==='storm'?'⛈️ Storm':this.weather==='fog'?'🌫️ Fog':'💨 Windy'}  ${night?'🌙 Night':'☀️ Day'}  Wind ${Math.round(this.wind.speed*10)}kn @ ${Math.round(this.wind.dir*180/Math.PI)}°  🌊 ${this.seaState()}`;
    ctx.fillStyle='rgba(0,0,0,0.55)'; ctx.fillRect(10,10,Math.min(W-20,360),30); ctx.fillStyle='#fff'; ctx.font='12px sans-serif'; ctx.fillText(weatherLabel,16,30,Math.max(80,W-32));
    this.drawThreatOverlay(ctx,W,H);
  }
  // ===== FIRST-PERSON VIEW: captain's eyes at the helm (ship) / sword in hand (foot) =====
  renderFirstPerson(){
    const ctx=this.ctx, W=this.canvas.width, H=this.canvas.height;
    const night=this.dayTime<0.25||this.dayTime>0.75;
    const isShip=this.mode==='ship';
    const fx=isShip?this.ship.x:this.player.x, fy=isShip?this.ship.y:this.player.y;
    const heading=isShip?this.ship.angle:this.player.angle;
    const horizon=H*0.42+(isShip?this.ship.heave*4:0), FOV=1.9; // wave bob at captain's eye height
    // sky
    const sky=ctx.createLinearGradient(0,0,0,horizon); sky.addColorStop(0,night?'#050a1a':'#87ceeb'); sky.addColorStop(1,night?'#1a2a4a':'#cfe8f5');
    ctx.fillStyle=sky; ctx.fillRect(0,0,W,horizon+2);
    // sun / moon + clouds
    ctx.fillStyle=night?'#f5f3ce':'#ffd700'; ctx.beginPath(); ctx.arc(W*0.75,H*0.12,26,0,6.28); ctx.fill();
    ctx.fillStyle='rgba(255,255,255,0.7)'; for(let i=0;i<4;i++){ const cx=((i*300+this.time*15)%(W+200))-100; ctx.beginPath(); ctx.ellipse(cx,H*0.08+i*22,60,14,0,0,6.28); ctx.fill(); }
    // sea
    const sea=ctx.createLinearGradient(0,horizon,0,H); sea.addColorStop(0,night?'#0a1a2f':'#2a7ab5'); sea.addColorStop(1,night?'#051020':'#1a4a6b');
    ctx.fillStyle=sea; ctx.fillRect(0,horizon,W,H-horizon);
    const viewWind=this.wind.dir-heading, swellAmp=this.waveScale();
    ctx.strokeStyle=this.weather==='storm'?'rgba(255,255,255,0.26)':'rgba(255,255,255,0.16)';
    for(let i=0;i<16;i++){ const base=horizon+((i*39+this.time*(24+this.wind.speed*18))%(H-horizon)); ctx.beginPath(); ctx.moveTo(0,base);
      for(let x=40;x<=W;x+=40){ const diagonal=(x-W/2)*Math.sin(viewWind)*0.22, crest=Math.sin(x*0.018*Math.cos(viewWind)+this.time*1.4+i)*swellAmp*2.2; ctx.lineTo(x,base+diagonal+crest); }
      ctx.stroke();
    }
    if(this.weather==='storm'){ ctx.fillStyle='rgba(0,0,0,0.25)'; ctx.fillRect(0,0,W,H); }
    if(this.weather==='fog'){ ctx.fillStyle='rgba(200,200,200,0.3)'; ctx.fillRect(0,0,W,H); }
    // project world objects ahead (far -> near)
    const proj=(x,y,base)=>{ const dx=x-fx, dy=y-fy, dist=Math.hypot(dx,dy); if(dist<5) return null;
      let bearing=Math.atan2(dy,dx)-heading; while(bearing>Math.PI)bearing-=Math.PI*2; while(bearing<-Math.PI)bearing+=Math.PI*2;
      if(Math.abs(bearing)>FOV/2) return null;
      const sx=W/2+(bearing/(FOV/2))*(W/2), t=1/(1+dist/180), sy=horizon+(H-horizon)*t*0.92, size=base*(0.25+t*1.6);
      return {sx,sy,size,dist,bearing}; };
    const drawables=[];
    for(const e of (this.explosions||[])){ const q=proj(e.x,e.y,e.radius); if(q) drawables.push({p:q,draw:()=>this.drawExplosionAt(ctx,e,q.sx,q.sy,Math.max(8,Math.min(260,q.size*0.72)))}); }
    const lands=[{x:650,y:550,w:500,h:400,name:'Port Royal'},{x:1700,y:450,w:400,h:300,name:'Emerald Isles'},{x:1700,y:1450,w:400,h:300,name:'Forgotten Coast'},{x:3100,y:450,w:400,h:300,name:'Dead Waters'},{x:3100,y:1450,w:400,h:300,name:'Iron Coast'},{x:4500,y:950,w:400,h:300,name:'The Abyss'}];
    for(const l of lands){ const p=proj(l.x,l.y,180); if(p) drawables.push({p,draw:()=>{ ctx.fillStyle='#3a7d44'; ctx.beginPath(); ctx.ellipse(p.sx,p.sy,p.size,p.size*0.35,0,0,6.28); ctx.fill(); ctx.fillStyle='#fff'; ctx.font=`${Math.max(10,p.size*0.12)}px serif`; ctx.textAlign='center'; ctx.fillText(l.name,p.sx,p.sy-p.size*0.3); ctx.textAlign='left'; }}); }
    for(const o of this.obstacles){ if(o.dead) continue; const p=proj(o.x,o.y,40); if(p) drawables.push({p,draw:()=>{ ctx.font=`${p.size}px serif`; ctx.textAlign='center'; ctx.fillText(OBSTACLE_TYPES[o.type].icon,p.sx,p.sy); ctx.fillStyle='rgba(255,255,255,0.8)'; ctx.font='10px sans-serif'; ctx.fillText(OBSTACLE_TYPES[o.type].name,p.sx,p.sy-p.size*0.6); ctx.textAlign='left'; }}); }
    for(const p of this.projectiles){ const q=proj(p.x,p.y,10), tail=proj(p.x-p.vx*0.055,p.y-p.vy*0.055,10); if(q) drawables.push({p:q,draw:()=>{ ctx.save(); ctx.strokeStyle=p.from==='enemy'?'rgba(255,115,55,.65)':'rgba(255,220,115,.65)'; ctx.lineWidth=3; ctx.beginPath(); ctx.moveTo(tail?.sx??q.sx,tail?.sy??q.sy); ctx.lineTo(q.sx,q.sy); ctx.stroke(); ctx.fillStyle=p.from==='enemy'?'#ff7b35':'#fff0a0'; ctx.shadowColor=ctx.fillStyle; ctx.shadowBlur=12; ctx.beginPath(); ctx.arc(q.sx,q.sy,Math.max(3,q.size*0.45),0,6.28); ctx.fill(); ctx.restore(); }}); }
    for(const s of this.ships){ if(s.dead) continue; const p=proj(s.x,s.y,70); if(p) drawables.push({p,draw:()=>{ ctx.fillStyle=s.hostile?'#7b241c':'#2e4053'; ctx.beginPath(); ctx.moveTo(p.sx,p.sy-p.size); ctx.lineTo(p.sx-p.size,p.sy); ctx.lineTo(p.sx+p.size,p.sy); ctx.closePath(); ctx.fill(); ctx.fillStyle='#fff'; ctx.font='10px sans-serif'; ctx.textAlign='center'; ctx.fillText(s.name,p.sx,p.sy-p.size-6); ctx.textAlign='left'; }}); }
    if(!isShip) for(const e of this.enemies){ if(e.dead) continue; const p=proj(e.x,e.y,30); if(p) drawables.push({p,draw:()=>{ ctx.fillStyle=(e.windup||0)>0?'#ff4444':e.color; ctx.beginPath(); ctx.arc(p.sx,p.sy,p.size*0.5,0,6.28); ctx.fill(); ctx.fillStyle='#fff'; ctx.font='10px sans-serif'; ctx.textAlign='center'; ctx.fillText(e.name,p.sx,p.sy-p.size*0.7); ctx.textAlign='left'; }}); }
    const m=ALL_MISSIONS[this.quests.currentIndex];
    if(m&&MISSION_TARGETS[m.id]){ const t=MISSION_TARGETS[m.id]; const p=proj(t.x,t.y,30); if(p) drawables.push({p,draw:()=>{ ctx.fillStyle='#f1c40f'; ctx.font=`${p.size}px serif`; ctx.textAlign='center'; ctx.fillText('⭐',p.sx,p.sy); ctx.textAlign='left'; }}); }
    drawables.sort((a,b)=>b.p.dist-a.p.dist).forEach(d=>d.draw());
    // ship bow + deck (piloting!) or sword (on foot)
    if(isShip){
      // deck perspective
      ctx.fillStyle='#6e5100'; ctx.beginPath(); ctx.moveTo(W*0.5,H); ctx.lineTo(W*0.28,H*0.72); ctx.lineTo(W*0.72,H*0.72); ctx.closePath(); ctx.fill();
      ctx.fillStyle='#8a6d3b'; ctx.beginPath(); ctx.moveTo(W*0.5,H); ctx.lineTo(W*0.38,H*0.78); ctx.lineTo(W*0.62,H*0.78); ctx.closePath(); ctx.fill();
      // mast + sail ahead
      ctx.fillStyle='#4a3520'; ctx.fillRect(W*0.5-4,H*0.38,8,H*0.34);
      if(this.ship.sail>0){ ctx.fillStyle='rgba(245,230,200,0.9)'; ctx.beginPath(); ctx.moveTo(W*0.5,H*0.4); ctx.lineTo(W*0.5+90*this.ship.sail,H*0.52); ctx.lineTo(W*0.5,H*0.64); ctx.closePath(); ctx.fill(); }
      // wheel + captain's hands (they turn with steering!)
      const wx=W*0.5, wy=H*0.86, wr=52;
      ctx.strokeStyle='#c9a227'; ctx.lineWidth=6; ctx.beginPath(); ctx.arc(wx,wy,wr,this.wheelAngle,this.wheelAngle+6.28); ctx.stroke();
      for(let i=0;i<6;i++){ const a=this.wheelAngle+i*Math.PI/3; ctx.beginPath(); ctx.moveTo(wx+Math.cos(a)*wr,wy+Math.sin(a)*wr); ctx.lineTo(wx+Math.cos(a)*(wr+14),wy+Math.sin(a)*(wr+14)); ctx.stroke(); }
      ctx.fillStyle='#f1c40f'; ctx.beginPath(); ctx.arc(wx,wy,10,0,6.28); ctx.fill();
      ctx.fillStyle='#f39c12'; ctx.beginPath(); ctx.arc(wx-wr*0.7,wy+8,14,0,6.28); ctx.fill(); ctx.beginPath(); ctx.arc(wx+wr*0.7,wy+8,14,0,6.28); ctx.fill(); // hands on wheel
      // speed / sail readout
      const wind=this.windOnSails();
      const readoutWidth=Math.min(W-20,380);
      ctx.fillStyle='rgba(0,0,0,0.58)'; ctx.fillRect(W/2-readoutWidth/2,H-62,readoutWidth,48); ctx.fillStyle='#fff'; ctx.font='12px sans-serif'; ctx.textAlign='center';
      ctx.fillText(`⛵ ${Math.round(Math.abs(this.ship.speed))} kn · Sail ${Math.round(this.ship.sail*100)}% · Hull ${Math.round(this.ship.hull)} · ${this.seaState()}`,W/2,H-42,readoutWidth-12);
      ctx.fillText(`Wind: ${wind.point} (${Math.round(wind.efficiency*100)}% drive) · ${this.anchored?'⚓ Anchored':this.grounded?'🏖️ GROUNDED — reverse S':''}`,W/2,H-24,readoutWidth-12); ctx.textAlign='left';
    } else {
      // sword in hand (bottom-right), swings on attack
      const swing=this.player.swingAnim>0?Math.sin((1-this.player.swingAnim/0.25)*Math.PI)*40:0;
      ctx.strokeStyle='#e8e8e8'; ctx.lineWidth=5; ctx.beginPath(); ctx.moveTo(W*0.72,H); ctx.lineTo(W*0.72+60+swing,H*0.62-swing); ctx.stroke();
      ctx.fillStyle='#f39c12'; ctx.beginPath(); ctx.arc(W*0.72,H*0.92,16,0,6.28); ctx.fill(); // hand
      if(this.player.blocking){ ctx.strokeStyle='#3498db'; ctx.lineWidth=4; ctx.beginPath(); ctx.arc(W*0.6,H*0.8,30,0,6.28); ctx.stroke(); }
    }
    // crosshair (cannon aim in FP)
    if(isShip){ ctx.strokeStyle='rgba(255,255,255,0.8)'; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(W/2-12,horizon+40); ctx.lineTo(W/2+12,horizon+40); ctx.moveTo(W/2,horizon+28); ctx.lineTo(W/2,horizon+52); ctx.stroke(); }
    ctx.fillStyle='rgba(0,0,0,0.5)'; ctx.fillRect(10,10,260,28); ctx.fillStyle='#fff'; ctx.font='13px sans-serif'; ctx.fillText('👁️ FIRST-PERSON  •  V = third-person',16,28);
    if(night){ ctx.fillStyle='rgba(0,0,20,0.2)'; ctx.fillRect(0,0,W,H); }
    this.drawThreatOverlay(ctx,W,H);
  }
  drawCaptainAt(ctx,x,y,r,appearance=this.captainAppearance){
    const a=appearance||{coat:'#8b4513',skin:'#d9a37f',headwear:'tricorn',beard:'short'};
    ctx.save();
    // coat and shoulders
    ctx.fillStyle=a.coat||'#8b4513'; ctx.beginPath(); ctx.ellipse(x,y+r*0.22,r*0.78,r*0.66,0,0,6.28); ctx.fill();
    // face
    ctx.fillStyle=a.skin||'#d9a37f'; ctx.beginPath(); ctx.arc(x,y-r*0.38,r*0.48,0,6.28); ctx.fill();
    // beard is a selectable visual, not a stat item
    if(a.beard==='short'||a.beard==='full'){
      ctx.fillStyle='#49342b'; ctx.beginPath();
      if(a.beard==='full'){ ctx.moveTo(x-r*0.38,y-r*0.25); ctx.lineTo(x+r*0.38,y-r*0.25); ctx.lineTo(x+r*0.25,y+r*0.15); ctx.lineTo(x,y+r*0.35); ctx.lineTo(x-r*0.25,y+r*0.15); }
      else { ctx.moveTo(x-r*0.3,y-r*0.08); ctx.lineTo(x+r*0.3,y-r*0.08); ctx.lineTo(x+r*0.22,y+r*0.1); ctx.lineTo(x-r*0.22,y+r*0.1); }
      ctx.closePath(); ctx.fill();
    }
    // headwear
    if(a.headwear==='tricorn'){
      ctx.fillStyle='#2b241e'; ctx.beginPath(); ctx.moveTo(x-r*0.78,y-r*0.67); ctx.quadraticCurveTo(x-r*0.55,y-r*1.28,x,y-r*1.02); ctx.quadraticCurveTo(x+r*0.55,y-r*1.28,x+r*0.78,y-r*0.67); ctx.quadraticCurveTo(x,y-r*0.49,x-r*0.78,y-r*0.67); ctx.fill();
    } else if(a.headwear==='bandana'){
      ctx.fillStyle='#9d2933'; ctx.fillRect(x-r*0.47,y-r*0.84,r*0.94,r*0.22);
      ctx.beginPath(); ctx.moveTo(x+r*0.38,y-r*0.76); ctx.lineTo(x+r*0.78,y-r*0.56); ctx.lineTo(x+r*0.37,y-r*0.56); ctx.fill();
    }
    // bright neckerchief makes the chosen outfit readable at small scale
    ctx.fillStyle='#d4a62a'; ctx.beginPath(); ctx.moveTo(x-r*0.3,y-r*0.01); ctx.lineTo(x+r*0.3,y-r*0.01); ctx.lineTo(x,y+r*0.2); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  drawShip(x,y,angle,color,name,isPlayerShip=false){
    const ctx=this.ctx;
    if(isPlayerShip){ y+=this.ship.heave*3; angle+=this.ship.heel*0.055; }
    ctx.save(); ctx.translate(x,y); ctx.rotate(angle);
    if(isPlayerShip){ ctx.strokeStyle='rgba(225,248,255,.36)'; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(-24,-7); ctx.quadraticCurveTo(-46,-13-this.ship.lateralSpeed*0.025,-70,-17-this.ship.lateralSpeed*0.05); ctx.moveTo(-24,7); ctx.quadraticCurveTo(-46,13-this.ship.lateralSpeed*0.025,-70,17-this.ship.lateralSpeed*0.05); ctx.stroke(); }
    // hull + deck
    ctx.fillStyle=color; ctx.beginPath(); ctx.moveTo(34,0); ctx.lineTo(-22,-16); ctx.lineTo(-32,0); ctx.lineTo(-22,16); ctx.closePath(); ctx.fill();
    ctx.fillStyle='#8a6d3b'; ctx.beginPath(); ctx.moveTo(24,0); ctx.lineTo(-16,-10); ctx.lineTo(-22,0); ctx.lineTo(-16,10); ctx.closePath(); ctx.fill();
    // mast + sail (billows with sail level on the player's ship)
    ctx.fillStyle='#4a3520'; ctx.fillRect(-2,-2,4,4);
    const sailAmt=isPlayerShip?this.ship.sail:0.7;
    if(sailAmt>0){ ctx.fillStyle='rgba(245,230,200,0.95)'; ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(18*sailAmt,-8); ctx.lineTo(18*sailAmt,8); ctx.closePath(); ctx.fill(); }
    // wheel at the stern (helm)
    ctx.strokeStyle='#c9a227'; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(-18,0,6,isPlayerShip?this.wheelAngle:0,isPlayerShip?this.wheelAngle+6.28:6.28); ctx.stroke();
    // captain at the helm (player's ship only) — leans into turns while piloting
    if(isPlayerShip){
      ctx.save(); ctx.translate(-18+(this.captainLean||0)*6,0); ctx.rotate((this.captainLean||0)*0.4);
      this.drawCaptainAt(ctx,0,0,7,this.captainAppearance);
      ctx.restore();
    }
    ctx.restore(); ctx.fillStyle='#fff'; ctx.font='11px sans-serif'; ctx.textAlign='center'; ctx.fillText(name,x,y-28); ctx.textAlign='left';
  }
}
