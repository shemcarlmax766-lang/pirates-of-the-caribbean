// LEGENDS OF THE SEVEN SEAS — Data definitions (modular data layer)
// Original IP: no copyrighted characters/ships/dialogue from any film.

export const FACTIONS = [
  { id:'royal', name:'Royal Navy', color:'#c9a227', desc:'Discipline and cannon law.' },
  { id:'pirates', name:'Free Pirates', color:'#e74c3c', desc:'Freedom above all flags.' },
  { id:'guild', name:'Merchant Guild', color:'#2ecc71', desc:'Gold moves the world.' },
  { id:'drowned', name:'Drowned Fleet', color:'#5dade2', desc:'The dead who sail again.' },
  { id:'order', name:'Ancient Order', color:'#af7ac5', desc:'Keepers of the relics.' },
];

export const COMBAT_STYLES = {
  duelist:{ name:'Duelist', desc:'Fast sword attacks, precise counters. +15% light dmg, +parry window.', light:1.15, heavy:0.9, speed:1.1, stamina:1.0 },
  brute:{ name:'Brute', desc:'Heavy strikes. +30% heavy dmg, +20 HP.', light:0.9, heavy:1.3, speed:0.92, stamina:1.2 },
  acrobat:{ name:'Acrobat', desc:'Fast movement, evasive. +25% speed, dodge costs less.', light:1.0, heavy:1.0, speed:1.25, stamina:0.8 },
  shadow:{ name:'Shadow Fighter', desc:'Supernatural abilities. Attacks drain life, special shadow strike.', light:1.05, heavy:1.05, speed:1.05, stamina:1.0 },
};

export const SHIP_CLASSES = [
  { id:'sloop', name:'Sloop', speed:1.35, hull:60, turn:1.4, cannons:2, price:0, desc:'Fast and manoeuvrable.' },
  { id:'brigantine', name:'Brigantine', speed:1.1, hull:110, turn:1.1, cannons:4, price:800, desc:'Balanced speed and combat.' },
  { id:'galleon', name:'Galleon', speed:0.85, hull:200, turn:0.8, cannons:8, price:2000, desc:'Large and powerful.' },
  { id:'ghost', name:'Ghost Ship', speed:1.2, hull:150, turn:1.2, cannons:6, price:3500, desc:'Supernatural vessel, spectral cannons.' },
  { id:'legendary', name:'Legendary Vessel — Seven Seas', speed:1.25, hull:300, turn:1.15, cannons:10, price:6000, desc:'Endgame ship of the ancient kings.' },
];

// --- SWORD PLAY: techniques, combos & sword stats ---
export const SWORD_TECHNIQUES = [
  { id:'riposte', name:'Riposte', cost:50, icon:'🤺', desc:'After a successful parry, your next strike deals +100% damage.' },
  { id:'whirlwind', name:'Whirlwind', cost:80, icon:'🌀', desc:'3rd combo hit hits ALL enemies in range (360° spin).' },
  { id:'lunge', name:'Lunge', cost:60, icon:'🏃', desc:'Heavy attack (K) dashes forward, closing distance.' },
  { id:'stagger', name:'Pommel Strike', cost:70, icon:'💥', desc:'Heavy attacks stagger enemies for 1.5s (they cannot attack).' },
  { id:'execute', name:'Executioner', cost:100, icon:'⚰️', desc:'Finishing blow on enemies below 25% HP deals +150% and grants +50% XP.' },
  { id:'duelist_parry', name:'Master Parry', cost:90, icon:'🛡️', desc:'Parry window doubled. Perfect parry also restores stamina.' },
  { id:'shadow_strike', name:'Shadow Strike', cost:110, icon:'👤', desc:'Dodge (Space) followed by attack teleports behind the enemy for a backstab (+80%).' },
  { id:'combo_master', name:'Combo Master', cost:75, icon:'🔥', desc:'Combo damage bonus doubled (+16% per hit instead of +8%).' },
];
export const COMBO_CHAIN = [ // 3-hit light chain: dmg mult, arc, knockback
  { name:'Slash', mult:1.0, arc:1.6, knock:0 },
  { name:'Backhand', mult:1.1, arc:1.6, knock:0 },
  { name:'Finisher', mult:1.5, arc:2.2, knock:120 },
];

// Captain upgrades are purchased with gold and permanently applied to the profile.
export const CAPTAIN_UPGRADES = [
  { id:'vitality', name:'Sea-Hardened Vitality', baseCost:150, maxLevel:5, effect:'+20 max health per rank' },
  { id:'endurance', name:'Mariner Endurance', baseCost:140, maxLevel:5, effect:'+20 max stamina and +2 stamina regen per rank' },
  { id:'swordsmanship', name:'Veteran Swordsmanship', baseCost:180, maxLevel:5, effect:'+5% sword damage per rank' },
  { id:'agility', name:'Fleet-Footed Training', baseCost:160, maxLevel:5, effect:'+4% movement speed per rank' },
];
export const ITEMS = {
  rusty_sword:{ id:'rusty_sword', name:'Rusty Cutlass', type:'sword', icon:'⚔️', dmg:8, speed:1.0, range:70, price:0, desc:'A sailor\'s first blade. Slow but honest.' },
  captains_sword:{ id:'captains_sword', name:'Captain\'s Sabre', type:'sword', icon:'🗡️', dmg:16, speed:1.15, range:75, price:600, desc:'Balanced, keen, honest steel. Faster swings.' },
  tide_blade:{ id:'tide_blade', name:'Tide Blade', type:'sword', icon:'🌊', dmg:26, speed:1.05, range:85, price:1500, desc:'Forged from a sunken temple. Longer reach.' },
  relic_blade:{ id:'relic_blade', name:'Relic Blade of the Drowned King', type:'sword', icon:'👑', dmg:42, speed:1.25, range:95, price:0, desc:'Legendary. Hum with ancient power. Fastest, longest.' },
  flintlock:{ id:'flintlock', name:'Flintlock Pistol', type:'pistol', icon:'🔫', dmg:20, price:500, desc:'One shot, one argument ended.' },
  rum:{ id:'rum', name:'Sea Rum', type:'consumable', icon:'🍾', heal:40, price:30, desc:'Restores 40 HP. Tastes of adventure.' },
  tonic:{ id:'tonic', name:'Navigator\'s Tonic', type:'consumable', icon:'🧪', heal:80, price:80, desc:'Restores 80 HP.' },
  pirates_coat:{ id:'pirates_coat', name:'Pirate Coat', type:'clothing', icon:'🧥', def:5, price:400, desc:'Weathered leather, brass buttons.' },
  captains_hat:{ id:'captains_hat', name:'Captain\'s Tricorn', type:'clothing', icon:'🎩', def:3, price:250, desc:'Authority, slightly damp.' },
  relic1:{ id:'relic1', name:'Relic of Tides', type:'relic', icon:'🔮', dmg:0, price:0, desc:'Fragment of ancient power. 1 of 7.' },
  relic2:{ id:'relic2', name:'Relic of Storms', type:'relic', icon:'⛈️', dmg:0, price:0, desc:'Fragment of ancient power. 2 of 7.' },
  relic3:{ id:'relic3', name:'Relic of Depths', type:'relic', icon:'🌀', dmg:0, price:0, desc:'Fragment of ancient power. 3 of 7.' },
  relic4:{ id:'relic4', name:'Relic of Embers', type:'relic', icon:'🔥', dmg:0, price:0, desc:'Fragment of ancient power. 4 of 7.' },
  relic5:{ id:'relic5', name:'Relic of Echoes', type:'relic', icon:'🎵', dmg:0, price:0, desc:'Fragment of ancient power. 5 of 7.' },
  relic6:{ id:'relic6', name:'Relic of Bones', type:'relic', icon:'💀', dmg:0, price:0, desc:'Fragment of ancient power. 6 of 7.' },
  relic7:{ id:'relic7', name:'Relic of the World\'s End', type:'relic', icon:'🌍', dmg:0, price:0, desc:'Fragment of ancient power. 7 of 7.' },
  map_piece:{ id:'map_piece', name:'Torn Treasure Map', type:'quest', icon:'🗺️', dmg:0, price:0, desc:'X marks something. Probably.' },
  cursed_coin:{ id:'cursed_coin', name:'Cursed Coin', type:'treasure', icon:'🪙', dmg:0, price:300, desc:'It whispers at night.' },
  gold_idol:{ id:'gold_idol', name:'Golden Idol', type:'treasure', icon:'🏺', dmg:0, price:800, desc:'Heavy. Valuable. Possibly haunted.' },
};

export const CAMPAIGNS = [
  { id:1, name:'The Cursed Seas', theme:'Cursed treasure & supernatural pirates', region:'Royal Harbour', missions:[
    { id:'1-1', title:'The Beginning', type:'talk', target:'navigator', text:'You wash ashore at Port Royal with nothing but a rusty cutlass and a name no one remembers. The Navigator waits by the tavern.', reward:{gold:50, item:'rum'}, dialogue:[
      {who:'Navigator', text:'You look like trouble the sea spat out. I am the Navigator. I know these waters — and what sleeps beneath them.'},
      {who:'Wanderer', text:'I need a ship, a crew, and answers. Where do I start?'},
      {who:'Navigator', text:'Start by proving you can hold a blade. The Free Pirates recruit at the docks. Speak to Captain Mara.'},
    ]},
    { id:'1-2', title:"A Pirate's Bargain", type:'kill', count:3, text:'Captain Mara of the Free Pirates will test you. Defeat 3 dock rats who have been stealing from her crew.', reward:{gold:120, item:'captains_sword'}, dialogue:[
      {who:'Captain Mara', text:'You want to sail with us? Earn it. Three of my former hands turned thief. Put them down — non-lethal is for saints.'},
    ]},
    { id:'1-3', title:'The Hidden Map', type:'treasure', text:'Mara hands you a torn map. Follow the X to the Emerald Isles and dig up what the old captain buried.', reward:{gold:200, item:'map_piece'}, dialogue:[
      {who:'Captain Mara', text:'Old Captain Rook buried his share before the Navy hanged him. Map\'s yours if you bring back half.'},
    ]},
    { id:'1-4', title:'The Cursed Treasure', type:'collect', item:'cursed_coin', text:'The chest holds a cursed coin that whispers. Bring it to the Ancient Order priest at the harbour shrine.', reward:{gold:150, rep:{order:10}}, dialogue:[
      {who:'Priest of the Order', text:'That coin belonged to the Drowned King\'s fleet. It is a relic fragment in disguise. Keep it — or be kept by it.'},
    ]},
    { id:'1-5', title:'The Undead Crew', type:'kill', count:4, enemy:'undead', text:'At night, Rook\'s crew rises on the Dead Waters. Board their wreck and lay them to rest.', reward:{gold:300, item:'pirates_coat'}, dialogue:[
      {who:'Navigator', text:'The Dead Waters do not give up their dead. Take your ship, aim true, and do not listen to the singing.'},
    ]},
    { id:'1-6', title:'Breaking the Curse', type:'boss', enemy:'captain_damned', text:'The Captain of the Damned guards the relic. Defeat him and break the curse over the Cursed Seas.', reward:{gold:600, item:'tide_blade', relic:'relic1'}, dialogue:[
      {who:'Captain of the Damned', text:'Another living fool seeking the relic... The sea will have you, as it had me.'},
      {who:'Wanderer', text:'Then I will make the sea regret it.'},
    ]},
  ]},
  { id:2, name:'Beyond the Horizon', theme:'Exploration & ancient sea mysteries', region:'Emerald Isles', missions:[
    { id:'2-1', title:'The Lost Navigator', type:'talk', target:'navigator', text:'The Navigator vanished on the Emerald Isles. Find her at the waterfall camp.', reward:{gold:200}, dialogue:[{who:'Navigator', text:'I found a sunken temple below the falls. The Order has been lying about the relics for a century.'}]},
    { id:'2-2', title:'Island of Forgotten Kings', type:'explore', text:'Explore the Forgotten Coast ruins and light the three braziers.', reward:{gold:350, item:'flintlock'}, dialogue:[{who:'Navigator', text:'These stones were built before any flag flew here. Light the braziers — the old kings respect fire.'}]},
    { id:'2-3', title:'The Sunken Temple', type:'treasure', text:'Dive the Sunken Temple in the Emerald Isles and recover the Tide Idol.', reward:{gold:500, item:'gold_idol'}, dialogue:[{who:'Navigator', text:'Hold your breath. The temple breathes too — do not let it notice you.'}]},
    { id:'2-4', title:'The Sea Beast', type:'boss', enemy:'beast', text:'A leviathan circles the Forbidden Passage. Sink it with cannon fire.', reward:{gold:700, relic:'relic2'}, dialogue:[{who:'Navigator', text:'That is no whale. Fire when it surfaces — and pray it is not hungry for captains.'}]},
    { id:'2-5', title:'The Forbidden Passage', type:'sail', text:'Sail the Forbidden Passage through the storm to the Forgotten Coast.', reward:{gold:400, rep:{pirates:10}}, dialogue:[{who:'Captain Mara', text:'Storms are just the sea arguing. Sail through and you will be legend.'}]},
    { id:'2-6', title:'The Relic of Tides', type:'collect', item:'relic2', text:'Claim the Relic of Tides from the temple vault.', reward:{gold:800, item:'tide_blade'}, dialogue:[{who:'Priest of the Order', text:'Two relics now sing in your pack. The Drowned King will feel it.'}]},
  ]},
  { id:3, name:'The Ghost Fleet', theme:'Supernatural warfare', region:'Dead Waters', missions:[
    { id:'3-1', title:'The Silent Harbour', type:'explore', text:'Investigate the Silent Harbour where no bell has rung in 50 years.', reward:{gold:400}, dialogue:[{who:'Navigator', text:'No birds. No bells. The harbour is holding its breath.'}]},
    { id:'3-2', title:'The Ship That Never Docks', type:'sail', text:'Intercept the ghost ship that never docks, in the Dead Waters.', reward:{gold:500, item:'tonic'}, dialogue:[{who:'Captain Mara', text:'It sails every night, same course, no crew you can see. Board it if you dare.'}]},
    { id:'3-3', title:'Voices Beneath the Water', type:'talk', target:'priest', text:'The Priest of the Order hears voices beneath the water. Listen and learn the truth.', reward:{gold:300, rep:{order:15}}, dialogue:[{who:'Priest of the Order', text:'They are the first kings. They drowned so the sea would not take the world. The Drowned King broke his oath.'}]},
    { id:'3-4', title:'The Captain of the Damned', type:'boss', enemy:'captain_damned', text:'Face the Captain of the Damned aboard his ghost fleet flagship.', reward:{gold:900, relic:'relic3'}, dialogue:[{who:'Captain of the Damned', text:'You carry the relics of my kings. Give them, or join my crew forever.'}]},
    { id:'3-5', title:'The Ghost Fleet', type:'naval', count:3, text:'Sink 3 ghost ships of the Drowned Fleet.', reward:{gold:1000}, dialogue:[{who:'Admiral', text:'The Navy cannot fight ghosts. Pirates can. I am... asking for help. Do not tell anyone.'}]},
    { id:'3-6', title:'The Heart of the Abyss', type:'boss', enemy:'drowned_king', text:'Descend to the Heart of the Abyss and confront the Drowned King\'s lieutenant.', reward:{gold:1200, relic:'relic3', item:'relic_blade'}, dialogue:[{who:'Drowned King', text:'Little captain. The boundary thins. Soon the sea will walk on land.'}]},
  ]},
  { id:4, name:'The Pirate War', theme:'Political conflict & large-scale naval warfare', region:'Iron Coast', missions:[
    { id:'4-1', title:'The Pirate Council', type:'talk', target:'mara', text:'The Pirate Council convenes at the Iron Coast fortress. Choose your allegiance.', reward:{gold:500, rep:{pirates:15}}, dialogue:[{who:'Captain Mara', text:'The Council decides the war. The Admiral offers gold, the Order offers truth. Choose with your eyes open.'}], choice:{ prompt:'Who do you side with?', options:[{label:'Free Pirates', rep:{pirates:20}, text:'The Council roars approval.'},{label:'Royal Navy', rep:{royal:20}, text:'The Admiral nods, coldly satisfied.'},{label:'Ancient Order', rep:{order:20}, text:'The Priest smiles. "The old way, then."'}]} },
    { id:'4-2', title:'Betrayal at Sea', type:'naval', count:2, text:'Your ally betrays you mid-voyage. Sink their flagship.', reward:{gold:700}, dialogue:[{who:'Admiral', text:'Betrayal is a tide, Captain. It always turns.'}]},
    { id:'4-3', title:'The Broken Alliance', type:'kill', count:5, enemy:'soldier', text:'Break the Royal blockade of the Iron Coast. Defeat 5 elite guards at the fortress gate.', reward:{gold:800, rep:{pirates:10}}, dialogue:[{who:'Captain Mara', text:'The blockade starves us. Break it, and the coast is ours.'}]},
    { id:'4-4', title:'Siege of the Fortress', type:'naval', count:3, text:'Besiege the Iron Coast fortress — sink 3 warships guarding it.', reward:{gold:1000}, dialogue:[{who:'Admiral', text:'That fortress has never fallen. Make it fall.'}]},
    { id:'4-5', title:'The Battle of Seven Flags', type:'naval', count:4, text:'The Battle of Seven Flags begins. Sink 4 enemy vessels.', reward:{gold:1300, relic:'relic4'}, dialogue:[{who:'Captain Mara', text:'Seven flags, one sea. Let them remember yours.'}]},
    { id:'4-6', title:'The Fall of the Pirate Lords', type:'boss', enemy:'admiral', text:'Defeat the Admiral aboard his flagship. The Pirate Lords fall — or rise.', reward:{gold:1500, relic:'relic4'}, dialogue:[{who:'Admiral', text:'You were never a pirate. You were a storm in a borrowed coat. I will end you.'}]},
  ]},
  { id:5, name:"The World's End", theme:'The final battle for control of the ocean', region:'The Abyss', missions:[
    { id:'5-1', title:'The Last Voyage', type:'sail', text:'Sail to the Abyss — the World\'s End. There is no turning back.', reward:{gold:800}, dialogue:[{who:'Navigator', text:'Beyond this point, maps end and legends begin. Are you ready, Captain?'}]},
    { id:'5-2', title:'The Drowned Kingdom', type:'explore', text:'Explore the Drowned Kingdom beneath the waves.', reward:{gold:900, item:'tonic'}, dialogue:[{who:'Priest of the Order', text:'The kingdom still stands. Its king still sits. Go gently.'}]},
    { id:'5-3', title:'The Seven Relics', type:'collect', item:'relic7', text:'Gather all seven relics. You hold the power to remake the sea.', reward:{gold:1500, relic:'relic5'}, dialogue:[{who:'Drowned King', text:'Seven fragments. One throne. Come and take what is mine — if you can.'}]},
    { id:'5-4', title:'The Sea Ruler', type:'boss', enemy:'drowned_king', text:'Face the Drowned King himself in the Abyss.', reward:{gold:2000, relic:'relic6'}, dialogue:[{who:'Drowned King', text:'I AM THE SEA. Kneel, or be drowned.'},{who:'Wanderer', text:'The sea has no king. It has captains.'}]},
    { id:'5-5', title:'The Final Fleet', type:'naval', count:5, text:'The Drowned Fleet rises. Sink 5 ghost ships in the final battle.', reward:{gold:1800}, dialogue:[{who:'Captain Mara', text:'Every pirate who ever sailed sails with you today. Hold the line!'}]},
    { id:'5-6', title:"World's End", type:'boss', enemy:'drowned_king', text:'The final battle for the ocean. Decide the fate of the boundary between worlds.', reward:{gold:3000, relic:'relic7', item:'relic_blade'}, dialogue:[{who:'Drowned King', text:'This is where the world ends, little captain.'},{who:'Wanderer', text:'No. This is where it begins.'}], choice:{ prompt:'How does the story end?', options:[{label:'Seal the boundary — restore the sea', text:'You seal the boundary. The sea calms. Legends remain.'},{label:'Claim the throne of the sea', text:'You take the throne. The ocean answers to you now.'},{label:'Shatter the relics — free the sea', text:'The relics shatter. Power returns to the waves, wild and free.'}]} },
  ]},
];

export const ALL_MISSIONS = CAMPAIGNS.flatMap(c=>c.missions.map(m=>({...m, campaign:c.name, campaignId:c.id})));

export const NPC_DEFS = [
  { id:'navigator', name:'The Navigator', role:'Explorer & lore keeper', x:620, y:520, color:'#f1c40f', region:'harbour', dialogue:'I chart what others fear to name. Need a course, Captain?' },
  { id:'mara', name:'Captain Mara', role:'Free Pirates leader', x:700, y:560, color:'#e74c3c', region:'harbour', dialogue:'The Free Pirates respect strength. Show me yours.' },
  { id:'admiral', name:'The Admiral', role:'Royal Navy commander', x:560, y:480, color:'#3498db', region:'harbour', dialogue:'The Navy does not negotiate with pirates. ...Unless the price is right.' },
  { id:'priest', name:'Priest of the Order', role:'Ancient Order keeper', x:660, y:470, color:'#af7ac5', region:'harbour', dialogue:'The relics sing when you are near. That is... unusual.' },
  { id:'merchant', name:'Guild Merchant', role:'Buys & sells', x:590, y:600, color:'#2ecc71', region:'harbour', dialogue:'Gold for goods, goods for gold. The Guild provides.' },
  { id:'tavern', name:'Tavern Keeper', role:'Rum & rumours', x:640, y:640, color:'#e67e22', region:'harbour', dialogue:'Rum\'s warm, news is warmer. What\'ll it be?' },
];

export const REGIONS = [
  { id:'harbour', name:'The Royal Harbour', x:0, y:0, w:1200, h:900, color:'#8a6d3b', desc:'Colonial port: merchants, taverns, shipyard.' },
  { id:'emerald', name:'The Emerald Isles', x:1400, y:200, w:1100, h:800, color:'#27ae60', desc:'Tropical islands, jungles, waterfalls, caves.' },
  { id:'forgotten', name:'The Forgotten Coast', x:1400, y:1200, w:1100, h:800, color:'#d4ac0d', desc:'Ancient temples, ruins, relics.' },
  { id:'dead', name:'The Dead Waters', x:2800, y:200, w:1100, h:800, color:'#5d6d7e', desc:'Fog, wrecks, the supernatural.' },
  { id:'iron', name:'The Iron Coast', x:2800, y:1200, w:1100, h:800, color:'#7f8c8d', desc:'Fortresses, naval bases, war.' },
  { id:'abyss', name:'The Abyss', x:4200, y:700, w:1000, h:900, color:'#6c3483', desc:'Supernatural dimension. The World\'s End.' },
];

// --- Expansion data (Stage 4/5): crew, bounties, vaults, ladders, wrecks, targets ---
export const CREW_TYPES = [
  { id:'sailor', name:'Sailor', wage:20, speed:0.05, reload:-0.1, desc:'Keeps sails trim. +5% speed.' },
  { id:'gunner', name:'Gunner', wage:35, speed:0, reload:-0.3, desc:'Faster cannon reload (-30%).' },
  { id:'lookout', name:'Lookout', wage:25, speed:0.03, reload:0, desc:'Spots treasure & enemies. +3% speed, reveals clues.' },
  { id:'medic', name:'Ship Medic', wage:30, speed:0, reload:0, desc:'Slowly heals hull & crew morale.' },
];
export const BOUNTIES = [
  { id:'b1', title:'Dock Rats', type:'kill', count:3, enemy:'pirate', reward:180, text:'Clear 3 pirates near Port Royal.' },
  { id:'b2', title:'Navy Deserter', type:'kill', count:2, enemy:'soldier', reward:260, text:'Defeat 2 Royal Soldiers on the Iron Coast approach.' },
  { id:'b3', title:'Restless Dead', type:'kill', count:3, enemy:'undead', reward:320, text:'Lay 3 Undead Sailors to rest in the Dead Waters.' },
  { id:'b4', title:'Ghostly Toll', type:'naval', count:1, reward:400, text:'Sink 1 hostile ship at sea.' },
  { id:'b5', title:'Wreck Diver', type:'treasure', count:1, reward:350, text:'Recover treasure from a sunken wreck (dive in open water).' },
];
export const VAULTS = { // collect-mission sites: press E to claim
  '1-4':{ x:660, y:470, name:'Harbour Shrine', item:'cursed_coin' },
  '2-6':{ x:1700, y:1400, name:'Temple Vault', item:'relic2' },
  '5-3':{ x:4500, y:1000, name:'Throne of the Drowned King', item:'relic7' },
};
export const LADDERS = [
  { x:500, y:420, name:'Harbour Watchtower', reward:60 },
  { x:1600, y:380, name:'Emerald Lookout', reward:80 },
  { x:3000, y:1400, name:'Iron Coast Rampart', reward:100 },
];
export const WRECKS = [ // underwater dive sites (swim + Shift to dive, E to loot)
  { x:1200, y:600, name:'Sunken Sloop', reward:220 },
  { x:2600, y:600, name:'Drowned Brigantine', reward:300 },
  { x:4000, y:1100, name:'Abyssal Wreck', reward:450 },
];
export const MISSION_TARGETS = { // {x,y} per mission id for marker + completion zones
  '1-1':{x:620,y:520},'1-2':{x:750,y:650},'1-3':{x:1650,y:450},'1-4':{x:660,y:470},'1-5':{x:3100,y:500},'1-6':{x:3100,y:500},
  '2-1':{x:1800,y:600},'2-2':{x:1700,y:1400},'2-3':{x:1650,y:450},'2-4':{x:2200,y:900},'2-5':{x:1900,y:1500},'2-6':{x:1700,y:1400},
  '3-1':{x:3100,y:400},'3-2':{x:3100,y:500},'3-3':{x:660,y:470},'3-4':{x:3100,y:500},'3-5':{x:3100,y:600},'3-6':{x:4500,y:1000},
  '4-1':{x:700,y:560},'4-2':{x:3100,y:1400},'4-3':{x:3100,y:1400},'4-4':{x:3100,y:1400},'4-5':{x:3100,y:1400},'4-6':{x:3100,y:1400},
  '5-1':{x:4600,y:900},'5-2':{x:4500,y:1000},'5-3':{x:4500,y:1000},'5-4':{x:4500,y:1000},'5-5':{x:4500,y:1000},'5-6':{x:4500,y:1000},
};
// --- SEA OBSTACLES: hazards that damage / ground / pull ships on collision ---
export const OBSTACLE_TYPES = {
  rock:    { name:'Sea Rock',    icon:'🪨', radius:28, dmg:18, bounce:0.5, desc:'Jagged rock. Heavy hull damage, bounces you back.' },
  reef:    { name:'Coral Reef',  icon:'🪸', radius:38, dmg:10, bounce:0.3, drag:0.6, desc:'Shallow reef. Scrapes hull and slows you down.' },
  sandbar: { name:'Sandbar',     icon:'🏖️', radius:42, dmg:0,  bounce:0,   ground:true, desc:'Shallow sand. No damage, but you run aground — reverse (S) to free yourself.' },
  whirlpool:{ name:'Whirlpool',  icon:'🌀', radius:58, dmg:6,  bounce:0,   pull:true, desc:'Spinning whirlpool. Pulls you in and batters the hull — sail out fast!' },
  wreck:   { name:'Sunken Wreck',icon:'🛳️', radius:32, dmg:12, bounce:0.4, desc:'Half-sunken hull. Solid impact, medium damage.' },
  mine:    { name:'Naval Mine',  icon:'💣', radius:20, dmg:28, bounce:0,   explode:true, desc:'Iron Coast naval mine. Explodes on contact — one use only.' },
};
export const OBSTACLE_SPAWNS = [
  // harbour -> Emerald Isles lane
  {type:'rock',x:1150,y:550},{type:'reef',x:1250,y:700},{type:'sandbar',x:1080,y:800},{type:'rock',x:1350,y:450},
  // Emerald Isles -> Dead Waters lane
  {type:'whirlpool',x:2300,y:600},{type:'rock',x:2450,y:750},{type:'wreck',x:2200,y:450},{type:'reef',x:2550,y:500},
  // Dead Waters -> Iron Coast lane
  {type:'mine',x:3000,y:1000},{type:'mine',x:3150,y:1100},{type:'rock',x:2900,y:1150},{type:'whirlpool',x:3300,y:950},
  // harbour -> Forgotten Coast lane
  {type:'reef',x:1100,y:1300},{type:'rock',x:1250,y:1150},{type:'sandbar',x:1000,y:1500},{type:'wreck',x:1350,y:1400},
  // Forgotten Coast -> Iron Coast lane
  {type:'rock',x:2400,y:1400},{type:'mine',x:2550,y:1250},{type:'reef',x:2650,y:1500},
  // Abyss approach (dangerous)
  {type:'whirlpool',x:3900,y:900},{type:'rock',x:4050,y:750},{type:'mine',x:3950,y:1100},{type:'wreck',x:4150,y:950},{type:'reef',x:3800,y:1200},
  // open-water scatter
  {type:'rock',x:1800,y:1000},{type:'whirlpool',x:2000,y:200},{type:'sandbar',x:3400,y:300},{type:'rock',x:3600,y:1600},{type:'reef',x:800,y:1000},
];
export const ENEMY_TYPES = {
  pirate:{ name:'Dock Pirate', hp:40, dmg:8, speed:1.0, gold:15, color:'#c0392b' },
  soldier:{ name:'Royal Soldier', hp:60, dmg:12, speed:1.05, gold:25, color:'#2471a3' },
  guard:{ name:'Elite Guard', hp:90, dmg:16, speed:1.1, gold:40, color:'#1a5276' },
  undead:{ name:'Undead Sailor', hp:70, dmg:14, speed:0.9, gold:30, color:'#7dcea0' },
  ghost:{ name:'Ghost Sailor', hp:80, dmg:18, speed:1.0, gold:50, color:'#aed6f1' },
  captain_damned:{ name:'Captain of the Damned', hp:220, dmg:22, speed:1.1, gold:300, color:'#2e4053', boss:true },
  beast:{ name:'Leviathan', hp:300, dmg:25, speed:1.0, gold:400, color:'#117a65', boss:true },
  admiral:{ name:'The Admiral', hp:260, dmg:24, speed:1.15, gold:500, color:'#1b4f72', boss:true },
  drowned_king:{ name:'The Drowned King', hp:400, dmg:30, speed:1.2, gold:1000, color:'#4a235a', boss:true },
};
