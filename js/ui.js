// UI Manager — all menus functional, no dead buttons
import { CAMPAIGNS, ALL_MISSIONS, ITEMS, SHIP_CLASSES, FACTIONS, COMBAT_STYLES, REGIONS, SWORD_TECHNIQUES, CREW_TYPES, BOUNTIES, CAPTAIN_UPGRADES, OBSTACLE_TYPES } from './data.js';
import { SaveManager } from './save.js';

export class UI {
  constructor(game){
    this.game=game;
    this.el={
      menu:document.getElementById('main-menu'), create:document.getElementById('create-screen'), hud:document.getElementById('hud'),
      inventory:document.getElementById('inventory'), journal:document.getElementById('journal'), map:document.getElementById('world-map'),
      shipMenu:document.getElementById('ship-menu'), settings:document.getElementById('settings'), pause:document.getElementById('pause'),
      dialogue:document.getElementById('dialogue'), shop:document.getElementById('shop'), death:document.getElementById('death'), victory:document.getElementById('victory'),
      skills:document.getElementById('skills'), bounty:document.getElementById('bounty'), captain:document.getElementById('captain-screen'), exitScr:document.getElementById('exit-screen'),
      toast:document.getElementById('toast'), objective:document.getElementById('objective'), compass:document.getElementById('compass'),
    };
    this.bind();
    this.updateHUD();
  }
  bind(){
    const g=this.game;
    document.getElementById('btn-demo').onclick=()=>{
      g.audio.init();
      g.newGameState(); g.player.name='Demo Captain'; g.player.style='duelist';
      this.hideAll(); g.state='play'; this.el.hud.style.display='block'; g.audio.startMusic();
      this.toast('⚓ Demo started! WASD to move. Walk to the Navigator and press E to begin the first mission.');
      this.updateHUD();
    };
    document.getElementById('btn-continue').onclick=()=>{ g.audio.init(); const s=SaveManager.loadAuto(); if(s){ g.deserialize(s); this.hideAll(); g.state='play'; this.el.hud.style.display='block'; this.toast('⚓ Welcome back, Captain '+g.player.name); g.audio.startMusic(); } else this.toast('No save found — start a New Game.'); };
    document.getElementById('btn-new').onclick=()=>{ this.hideAll(); this.el.create.style.display='flex'; };
    document.getElementById('btn-load').onclick=()=>this.showLoad();
    document.getElementById('btn-settings').onclick=()=>{ this.hideAll(); this.el.settings.style.display='flex'; };
    document.getElementById('btn-exit').onclick=()=>{ this.hideAll(); this.el.exitScr.style.display='flex'; };
    document.getElementById('btn-exit-back').onclick=()=>{ this.hideAll(); this.el.menu.style.display='flex'; };
    // create
    document.querySelectorAll('.style-card').forEach(c=>c.onclick=()=>{ document.querySelectorAll('.style-card').forEach(x=>x.classList.remove('sel')); c.classList.add('sel'); });
    document.getElementById('btn-start').onclick=()=>{
      const name=document.getElementById('char-name').value.trim()||'Wanderer';
      const style=document.querySelector('.style-card.sel')?.dataset.style||'duelist';
      g.newGameState(); g.player.name=name; g.player.style=style;
      if(style==='brute'){ g.player.maxHp=120; g.player.hp=120; }
      this.hideAll(); g.state='play'; this.el.hud.style.display='block'; g.audio.startMusic();
      this.toast(`🏴‍☠️ Welcome, Captain ${name} the ${COMBAT_STYLES[style].name}! Talk to the Navigator (E) to begin.`);
      this.updateHUD();
    };
    document.getElementById('btn-create-back').onclick=()=>{ this.hideAll(); this.el.menu.style.display='flex'; };
    // HUD buttons
    document.getElementById('hud-captain').onclick=()=>this.showCaptain();
    document.getElementById('captain-apply').onclick=()=>this.applyCaptainAppearance();
    ['captain-coat','captain-skin','captain-headwear','captain-beard'].forEach(id=>document.getElementById(id).onchange=()=>this.previewCaptain());
    document.getElementById('captain-name').oninput=()=>this.previewCaptain();
    document.getElementById('hud-inventory').onclick=()=>this.showInventory();
    document.getElementById('hud-journal').onclick=()=>this.showJournal();
    document.getElementById('hud-map').onclick=()=>this.showMap();
    document.getElementById('hud-ship').onclick=()=>this.showShipMenu();
    document.getElementById('hud-view').onclick=()=>g.toggleView();
    document.getElementById('hud-skills').onclick=()=>this.showSkills();
    document.getElementById('hud-bounty').onclick=()=>this.showBounty();
    document.getElementById('hud-pause').onclick=()=>this.showPause();
    // close buttons
    document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>{ this.hideAll(); this.el.hud.style.display='block'; });
    // pause
    document.getElementById('btn-resume').onclick=()=>{ this.hideAll(); this.el.hud.style.display='block'; };
    document.getElementById('btn-save').onclick=()=>{ const ok=SaveManager.save(g.slot,g.serialize()); this.toast(ok?(SaveManager.lastSavePersistent?'💾 Saved to slot '+g.slot:'💾 Saved for this browser session only (file-page storage is restricted).'):'Save failed'); };
    document.getElementById('btn-pause-settings').onclick=()=>{ this.hideAll(); this.el.settings.style.display='flex'; };
    document.getElementById('btn-quit-menu').onclick=()=>{ g.autosave(); this.hideAll(); this.el.menu.style.display='flex'; this.el.hud.style.display='none'; };
    // settings
    document.getElementById('set-volume').oninput=e=>{ g.settings.volume=e.target.value/100; g.audio.setVolume(g.settings.volume); };
    document.getElementById('set-quality').onchange=e=>{ g.settings.quality=e.target.value; this.toast('Graphics: '+e.target.value); };
    document.getElementById('set-view').onchange=e=>{ g.settings.view=e.target.value; g.view=e.target.value; this.toast('Camera: '+(e.target.value==='first'?'First-person':'Third-person')); };
    document.getElementById('set-music').onchange=e=>{ g.settings.music=e.target.checked; g.audio.musicOn=e.target.checked; };
    document.getElementById('set-sfx').onchange=e=>{ g.settings.sfx=e.target.checked; g.audio.enabled=e.target.checked; };
    document.getElementById('btn-settings-back').onclick=()=>{ this.hideAll(); if(g.state==='play') this.el.hud.style.display='block'; else this.el.menu.style.display='flex'; };
    // death / victory
    document.getElementById('btn-respawn').onclick=()=>{ g.player.hp=g.player.maxHp; g.player.x=620; g.player.y=620; g.player.gold=Math.max(0,g.player.gold-50); this.hideAll(); g.state='play'; this.el.hud.style.display='block'; this.toast('🌊 You wash ashore. -50 gold.'); };
    document.getElementById('btn-victory-menu').onclick=()=>{ this.hideAll(); this.el.menu.style.display='flex'; this.el.hud.style.display='none'; };
    document.getElementById('btn-victory-continue').onclick=()=>{ this.hideAll(); g.state='play'; this.el.hud.style.display='block'; this.toast('Free roam: explore, hunt treasure, sink fleets!'); };
  }
  hideAll(){ Object.values(this.el).forEach(e=>{ if(e&&e.style) e.style.display='none'; }); }
  readCaptainAppearance(){
    return {coat:document.getElementById('captain-coat').value,skin:document.getElementById('captain-skin').value,headwear:document.getElementById('captain-headwear').value,beard:document.getElementById('captain-beard').value};
  }
  previewCaptain(){
    const canvas=document.getElementById('captain-preview'), ctx=canvas.getContext('2d');
    ctx.clearRect(0,0,canvas.width,canvas.height);
    const grad=ctx.createRadialGradient(80,70,5,80,80,85); grad.addColorStop(0,'#44616a'); grad.addColorStop(1,'#101820');
    ctx.fillStyle=grad; ctx.fillRect(0,0,canvas.width,canvas.height);
    this.game.drawCaptainAt(ctx,80,78,31,this.readCaptainAppearance());
    const g=this.game;
    document.getElementById('captain-summary').textContent=`${document.getElementById('captain-name').value||g.player.name} · ${COMBAT_STYLES[g.player.style].name}\nHealth ${g.player.maxHp} · Stamina ${g.player.maxStamina} · Lv ${g.player.level}`;
  }
  showCaptain(){
    const g=this.game, a=g.captainAppearance||{}; this.el.captain.style.display='flex';
    document.getElementById('captain-name').value=g.player.name;
    document.getElementById('captain-coat').value=a.coat||'#8b4513';
    document.getElementById('captain-skin').value=a.skin||'#d9a37f';
    document.getElementById('captain-headwear').value=a.headwear||'tricorn';
    document.getElementById('captain-beard').value=a.beard||'short';
    this.previewCaptain(); this.renderCaptainUpgrades();
  }
  applyCaptainAppearance(){
    const g=this.game, name=document.getElementById('captain-name').value.trim().slice(0,20)||'Wanderer';
    g.player.name=name; g.captainAppearance=this.readCaptainAppearance(); g.autosave();
    this.previewCaptain(); this.updateHUD(); this.toast('⚓ Captain appearance saved.');
  }
  renderCaptainUpgrades(){
    const g=this.game, list=document.getElementById('captain-upgrades'); list.innerHTML='';
    CAPTAIN_UPGRADES.forEach(u=>{
      const level=g.captainUpgrades[u.id]||0, cost=u.baseCost*(level+1), maxed=level>=u.maxLevel;
      const card=document.createElement('div'); card.className='inv-item';
      card.innerHTML=`<b>${u.name}</b> · Rank ${level}/${u.maxLevel}<br><small>${u.effect}</small><br><small>${maxed?'Fully trained':`Next rank: ${cost} gold`}</small>`;
      const button=document.createElement('button'); button.textContent=maxed?'Maximum rank':`Train · ${cost} 🪙`; button.disabled=maxed;
      button.onclick=()=>{ const result=g.buyCaptainUpgrade(u.id); if(!result.ok){ this.toast(result.reason); return; } this.toast(`⬆️ ${u.name} · Rank ${result.level}`); this.renderCaptainUpgrades(); this.previewCaptain(); this.updateHUD(); };
      card.appendChild(button); list.appendChild(card);
    });
  }
  toast(msg){ const t=this.el.toast; t.textContent=msg; t.style.display='block'; clearTimeout(this._tt); this._tt=setTimeout(()=>t.style.display='none',4000); }
  toggleLock(){ const g=this.game; const alive=g.enemies.filter(e=>!e.dead); if(!alive.length){ this.toast('No enemy to lock onto.'); return; } alive.sort((a,b)=>Math.hypot(a.x-g.player.x,a.y-g.player.y)-Math.hypot(b.x-g.player.x,b.y-g.player.y)); g.player.lockOn=alive[0]; this.toast('🎯 Locked: '+alive[0].name); }
  updateHUD(){
    const g=this.game; if(!g) return;
    document.getElementById('hp-bar').style.width=Math.max(0,g.player.hp/g.player.maxHp*100)+'%';
    document.getElementById('hp-text').textContent=`${Math.round(g.player.hp)}/${g.player.maxHp}`;
    document.getElementById('st-bar').style.width=Math.max(0,g.player.stamina/g.player.maxStamina*100)+'%';
    document.getElementById('gold-text').textContent='🪙 '+g.player.gold;
    document.getElementById('level-text').textContent='Lv '+g.player.level+' '+g.player.name;
    const sw=ITEMS[g.equipped.sword];
    document.getElementById('weapon-text').textContent=`⚔️ ${sw?.name||'Fists'} (DMG ${sw?.dmg||0} SPD ${sw?.speed||1} RNG ${sw?.range||70})${g.equipped.pistol?' + 🔫':''}  Combo x${g.player.combo||0}${g.player.riposteReady?' 🤺 RIPOSTE':''}`;
    const sailing=g.windOnSails();
    document.getElementById('hull-text').textContent=`🚢 Hull ${Math.round(g.ship.hull)}/${g.ship.maxHull} · ⛵ Sail ${Math.round(g.ship.sail*100)}% · 🌊 ${g.seaState()}${g.mode==='ship'?` · ${sailing.point} ${Math.round(sailing.efficiency*100)}%`:''}`;
    const m=ALL_MISSIONS[g.quests.currentIndex];
    this.el.objective.textContent=m?`⭐ ${m.campaign} — ${m.title}: ${m.text}`:'Free roam — all campaigns complete!';
    // compass
    const focus=g.mode==='ship'?g.ship:g.player; const deg=Math.round(((g.ship.angle*180/Math.PI)+360)%360);
    const warn=g.mode==='ship'&&g.obstacleWarning?g.obstacleWarning():null;
    this.el.compass.textContent=`🧭 ${deg}° ${g.mode==='ship'?'⛵ Sailing':'🚶 On foot'}  ${g.view==='first'?'👁️ First-person':'👁️ Third-person'}  ${g.weather}  Relics ${g.quests.relics.length}/7${g.grounded?'  🏖️ GROUNDED — reverse (S)!':warn?`  ⚠️ ${OBSTACLE_TYPES[warn.o.type].name} ${Math.round(warn.d)}m`:''}`;
    const vb=document.getElementById('hud-view'); if(vb) vb.textContent=g.view==='first'?'👁️ 1st Person':'👁️ 3rd Person';
    // minimap
    this.drawMinimap();
  }
  drawMinimap(){
    const c=document.getElementById('minimap'); if(!c) return; const ctx=c.getContext('2d'); const g=this.game;
    ctx.fillStyle='#0a2a4a'; ctx.fillRect(0,0,160,110);
    for(const r of REGIONS){ if(g.discovered.includes(r.id)){ ctx.fillStyle=r.color; ctx.fillRect(r.x/5200*160,r.y/2200*110,r.w/5200*160,r.h/2200*110); } }
    for(const o of (g.obstacles||[])){ if(o.dead) continue; ctx.fillStyle=o.type==='mine'?'#ff0000':'#ccc'; ctx.beginPath(); ctx.arc(o.x/5200*160,o.y/2200*110,2,0,6.28); ctx.fill(); }
    ctx.fillStyle='#f1c40f'; ctx.beginPath(); ctx.arc(g.player.x/5200*160,g.player.y/2200*110,3,0,6.28); ctx.fill();
    ctx.fillStyle='#fff'; ctx.fillRect(g.ship.x/5200*160-2,g.ship.y/2200*110-2,4,4);
  }
  showDialogue(lines, onEnd){
    const box=this.el.dialogue; box.style.display='flex'; let i=0; document.getElementById('dlg-options').innerHTML='';
    const render=()=>{ const l=lines[i]; document.getElementById('dlg-who').textContent=l.who; document.getElementById('dlg-text').textContent=l.text; document.getElementById('dlg-next').textContent=i<lines.length-1?'Continue ▶':'Close ✕'; };
    render();
    document.getElementById('dlg-next').onclick=()=>{ i++; if(i>=lines.length){ box.style.display='none'; onEnd&&onEnd(); } else render(); };
  }
  showChoice(choice, cb){
    const box=this.el.dialogue; box.style.display='flex';
    document.getElementById('dlg-who').textContent='⚖️ Decision';
    document.getElementById('dlg-text').textContent=choice.prompt;
    const btn=document.getElementById('dlg-next'); btn.textContent='Choose...';
    btn.onclick=()=>{ // cycle options via prompt-like inline: use first option click creates buttons
      const container=document.getElementById('dlg-options'); container.innerHTML='';
      choice.options.forEach(opt=>{ const b=document.createElement('button'); b.textContent=opt.label; b.onclick=()=>{ container.innerHTML=''; box.style.display='none'; this.toast(opt.text); cb(opt); }; container.appendChild(b); });
    };
  }
  showInventory(){
    const g=this.game; const box=this.el.inventory; box.style.display='flex';
    const list=document.getElementById('inv-list'); list.innerHTML='';
    g.inventory.forEach(id=>{ const it=ITEMS[id]; if(!it) return; const d=document.createElement('div'); d.className='inv-item';
      d.innerHTML=`<span>${it.icon} <b>${it.name}</b> <small>${it.type} ${it.dmg?('DMG '+it.dmg):''} ${it.def?('DEF '+it.def):''} ${it.heal?('HEAL '+it.heal):''}</small><br><small>${it.desc}</small></div>`;
      const eq=document.createElement('button'); eq.textContent=g.equipped.sword===id||g.equipped.pistol===id||g.equipped.clothing===id?'Equipped ✓':'Equip';
      eq.onclick=()=>{ if(it.type==='sword') g.equipped.sword=id; if(it.type==='pistol') g.equipped.pistol=id; if(it.type==='clothing') g.equipped.clothing=id; if(it.type==='consumable'){ g.player.hp=Math.min(g.player.maxHp,g.player.hp+it.heal); g.inventory=g.inventory.filter(x=>x!==id); this.toast(`🧪 Used ${it.name} +${it.heal} HP`); } this.showInventory(); this.updateHUD(); };
      d.appendChild(eq); list.appendChild(d);
    });
    document.getElementById('inv-gold').textContent='Gold: '+g.player.gold+'  |  Relics: '+g.quests.relics.length+'/7';
  }
  showJournal(){
    const g=this.game; const box=this.el.journal; box.style.display='flex';
    const list=document.getElementById('journal-list'); list.innerHTML='';
    CAMPAIGNS.forEach(c=>{ const unlocked = g.quests.completed.length>= (c.id-1)*6 || c.id===1;
      const h=document.createElement('h3'); h.textContent=`${unlocked?'':'🔒 '}${c.name} — ${c.theme}`; list.appendChild(h);
      c.missions.forEach(m=>{ const done=g.quests.completed.includes(m.id); const active=ALL_MISSIONS[g.quests.currentIndex]?.id===m.id;
        const d=document.createElement('div'); d.className='inv-item'; d.innerHTML=`<b>${done?'✅':active?'⭐':'⚪'} ${m.title}</b> — ${m.text}<br><small>Reward: ${m.reward?.gold?m.reward.gold+' gold ':''}${m.reward?.item?ITEMS[m.reward.item]?.name||'':''} ${m.reward?.relic?'RELIC':''}</small>`; list.appendChild(d); });
    });
    document.getElementById('journal-stats').textContent=`Kills: ${g.quests.kills} | Naval: ${g.quests.navalKills} | Treasures: ${g.quests.treasuresFound} | Level: ${g.player.level}`;
  }
  showMap(){
    const g=this.game; const box=this.el.map; box.style.display='flex';
    const c=document.getElementById('bigmap'); const ctx=c.getContext('2d'); ctx.fillStyle='#0a2a4a'; ctx.fillRect(0,0,800,400);
    REGIONS.forEach(r=>{ const disc=g.discovered.includes(r.id); ctx.fillStyle=disc?r.color:'#333'; ctx.fillRect(r.x/5200*800,r.y/2200*400,r.w/5200*800,r.h/2200*400); ctx.fillStyle='#fff'; ctx.font='12px sans-serif'; ctx.fillText(disc?r.name:'???',r.x/5200*800+5,r.y/2200*400+15); });
    for(const o of (g.obstacles||[])){ if(o.dead) continue; ctx.fillStyle=o.type==='mine'?'#ff0000':'#ddd'; ctx.beginPath(); ctx.arc(o.x/5200*800,o.y/2200*400,4,0,6.28); ctx.fill(); }
    ctx.fillStyle='#f1c40f'; ctx.beginPath(); ctx.arc(g.player.x/5200*800,g.player.y/2200*400,6,0,6.28); ctx.fill();
    document.getElementById('map-legend').textContent='Discovered: '+g.discovered.map(id=>REGIONS.find(r=>r.id===id)?.name).join(', ')+'  |  ⚠️ Hazards: 🪨 Rock (heavy dmg) 🪸 Reef (slow) 🏖️ Sandbar (grounds you — reverse S) 🌀 Whirlpool (pulls in) 🛳️ Wreck 💣 Mine (explodes)';
  }
  showShipMenu(){
    const g=this.game; const box=this.el.shipMenu; box.style.display='flex';
    const list=document.getElementById('ship-list'); list.innerHTML='';
    SHIP_CLASSES.forEach(s=>{ const owned=g.shipsOwned.includes(s.id); const d=document.createElement('div'); d.className='inv-item';
      d.innerHTML=`<b>${s.name}</b> — Speed ${s.speed} Hull ${s.hull} Cannons ${s.cannons}<br><small>${s.desc} Price: ${s.price} gold</small>`;
      const b=document.createElement('button'); b.textContent=g.currentShip===s.id?'Current ✓':owned?'Select':'Buy '+s.price+'g';
      b.onclick=()=>{ if(owned){ g.currentShip=s.id; g.ship.maxHull=s.hull; g.ship.hull=s.hull; } else if(g.player.gold>=s.price){ g.player.gold-=s.price; g.shipsOwned.push(s.id); g.currentShip=s.id; g.ship.maxHull=s.hull; g.ship.hull=s.hull; this.toast('⛵ New ship: '+s.name); } else this.toast('Not enough gold!'); this.showShipMenu(); this.updateHUD(); };
      d.appendChild(b); list.appendChild(d);
    });
    // upgrades
    const up=document.getElementById('ship-upgrades'); up.innerHTML='';
    [['Hull Plating (+30 hull)',300,()=>{g.ship.maxHull+=30;g.ship.hull+=30;}],['Reinforced Sails (+speed)',250,()=>{g.ship.sail=1;}],['Heavy Cannons (+25% dmg)',400,()=>{g.cannonPower*=1.25;}],['Repair Hull (full)',100,()=>{g.ship.hull=g.ship.maxHull;}]].forEach(([name,price,fn])=>{
      const b=document.createElement('button'); b.textContent=`${name} — ${price}g`; b.onclick=()=>{ if(g.player.gold>=price){ g.player.gold-=price; fn(); this.toast('✅ '+name); this.showShipMenu(); this.updateHUD(); } else this.toast('Not enough gold'); }; up.appendChild(b);
    });
    // crew hiring
    const crewBox=document.getElementById('crew-list'); crewBox.innerHTML=`<div>Current crew: ${g.crew.length?g.crew.map(c=>CREW_TYPES.find(x=>x.id===c)?.name).join(', '):'None — hire below!'}</div>`;
    CREW_TYPES.forEach(c=>{ const d=document.createElement('div'); d.className='inv-item'; d.innerHTML=`👥 <b>${c.name}</b> — ${c.wage}g wage<br><small>${c.desc}</small>`;
      const b=document.createElement('button'); b.textContent='Hire'; b.onclick=()=>{ if(g.player.gold>=c.wage){ g.player.gold-=c.wage; g.crew.push(c.id); this.toast(`👥 Hired ${c.name}!`); this.showShipMenu(); this.updateHUD(); } else this.toast('Not enough gold'); }; d.appendChild(b); crewBox.appendChild(d); });
    // factions
    document.getElementById('faction-list').innerHTML=FACTIONS.map(f=>`<div>${f.name}: <b>${g.reputation[f.id]||0}</b> <small>${f.desc}</small></div>`).join('');
  }
  showShop(){
    const g=this.game; const box=this.el.shop; box.style.display='flex';
    const list=document.getElementById('shop-list'); list.innerHTML='';
    ['rum','tonic','flintlock','captains_sword','pirates_coat','captains_hat','tide_blade'].forEach(id=>{ const it=ITEMS[id]; const price=Math.round(it.price*(1-(g.reputation.guild||0)/200)); const d=document.createElement('div'); d.className='inv-item'; d.innerHTML=`${it.icon} <b>${it.name}</b> — ${price}g <small>${it.desc}</small>`;
      const b=document.createElement('button'); b.textContent='Buy'; b.onclick=()=>{ if(g.player.gold>=price){ g.player.gold-=price; if(!g.inventory.includes(id)) g.inventory.push(id); this.toast('🛒 Bought '+it.name); this.showShop(); this.updateHUD(); } else this.toast('Not enough gold'); }; d.appendChild(b); list.appendChild(d);
    });
  }
  showLoad(){
    const slots=SaveManager.slots(); this.hideAll(); this.el.menu.style.display='flex';
    const box=document.getElementById('load-box'); box.style.display='block';
    box.innerHTML='<h3>Load Game</h3>'+slots.map(s=>`<div class="inv-item">${s.exists?`Slot ${s.slot}: ${s.data.player.name} Lv${s.data.player.level} — ${new Date(s.data.savedAt).toLocaleString()}`:'Slot '+s.slot+': Empty'} ${s.exists?`<button data-load="${s.slot}">Load</button> <button data-del="${s.slot}">Delete</button>`:''}</div>`).join('')+'<button id="load-back">Back</button>';
    box.querySelectorAll('[data-load]').forEach(b=>b.onclick=()=>{ const s=SaveManager.load(+b.dataset.load); if(s){ this.game.deserialize(s); this.hideAll(); this.game.state='play'; this.el.hud.style.display='block'; this.toast('⚓ Loaded slot '+b.dataset.load); } });
    box.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{ SaveManager.delete(+b.dataset.del); this.showLoad(); });
    document.getElementById('load-back').onclick=()=>box.style.display='none';
  }
  showSkills(){
    const g=this.game; const box=this.el.skills; box.style.display='flex';
    document.getElementById('skills-info').innerHTML=`<b>${g.player.name}</b> — ${COMBAT_STYLES[g.player.style].name} · Level ${g.player.level} · XP ${g.player.xp} · Sword: ${ITEMS[g.equipped.sword]?.name}<br><small>Sword play: J/Click = light combo (3-hit chain), K/Shift+Click = heavy, L = parry (time it when enemy flashes red!), Space = dodge, Tab = lock-on. Practice on the training dummy at the harbour docks.</small>`;
    const list=document.getElementById('skills-list'); list.innerHTML='';
    SWORD_TECHNIQUES.forEach(t=>{ const owned=g.swordSkills.includes(t.id); const d=document.createElement('div'); d.className='inv-item';
      d.innerHTML=`${t.icon} <b>${t.name}</b> — ${t.cost} XP<br><small>${t.desc}</small>`;
      const b=document.createElement('button'); b.textContent=owned?'Learned ✓':`Learn (${t.cost} XP)`;
      b.onclick=()=>{ if(owned) return; if(g.player.xp>=t.cost){ g.player.xp-=t.cost; g.swordSkills.push(t.id); this.toast(`⚔️ Learned ${t.name}!`); g.audio.quest(); this.showSkills(); } else this.toast('Not enough XP — defeat enemies & train on the dummy!'); };
      d.appendChild(b); list.appendChild(d);
    });
  }
  showBounty(){
    const g=this.game; const box=this.el.bounty; box.style.display='flex';
    const list=document.getElementById('bounty-list'); list.innerHTML='';
    if(g.bounty){ list.innerHTML=`<div class="inv-item">📜 Active: <b>${g.bounty.title}</b> — ${g.bounty.text} Progress: ${g.bounty.progress||0}/${g.bounty.count} · Reward ${g.bounty.reward}g</div>`; }
    BOUNTIES.forEach(b=>{ const d=document.createElement('div'); d.className='inv-item'; d.innerHTML=`📜 <b>${b.title}</b> — ${b.reward}g<br><small>${b.text}</small>`;
      const btn=document.createElement('button'); btn.textContent=g.bounty?'Bounty active':'Accept';
      btn.onclick=()=>{ if(g.bounty){ this.toast('Finish your current bounty first!'); return; } g.bounty={...b,progress:0}; this.toast(`📜 Bounty accepted: ${b.title}`); this.showBounty(); };
      d.appendChild(btn); list.appendChild(d);
    });
  }
  showPause(){ this.hideAll(); this.el.pause.style.display='flex'; }
  showDeath(){ this.hideAll(); this.el.death.style.display='flex'; }
  showVictory(){ this.hideAll(); this.el.victory.style.display='flex'; document.getElementById('victory-stats').textContent=`Captain ${this.game.player.name} — Level ${this.game.player.level}, Gold ${this.game.player.gold}, Relics 7/7, Kills ${this.game.quests.kills}`; }
}
