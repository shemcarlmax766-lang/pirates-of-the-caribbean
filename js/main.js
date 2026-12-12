import { Game } from './game.js';
import { UI } from './ui.js';
const canvas=document.getElementById('game-canvas');
const game=new Game(canvas,null);
const ui=new UI(game);
game.ui=ui;
// HUD refresh loop
setInterval(()=>{ if(game.state==='play') ui.updateHUD(); },500);
