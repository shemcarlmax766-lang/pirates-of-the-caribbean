// Audio Manager — original WebAudio synth (no copyrighted music)
export class AudioManager {
  constructor(){ this.ctx=null; this.enabled=true; this.musicOn=true; this.master=0.5; this.musicTimer=null; }
  init(){ if(!this.ctx){ try{ this.ctx=new (window.AudioContext||window.webkitAudioContext)(); }catch(e){} } if(this.ctx&&this.ctx.state==='suspended') this.ctx.resume(); }
  setVolume(v){ this.master=v; }
  tone(freq,dur,type='sine',vol=0.2,when=0,slide=0){ if(!this.ctx||!this.enabled) return; const t=this.ctx.currentTime+when; const o=this.ctx.createOscillator(), g=this.ctx.createGain(); o.type=type; o.frequency.setValueAtTime(freq,t); if(slide) o.frequency.exponentialRampToValueAtTime(Math.max(30,freq+slide),t+dur); g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(0.001,t+dur); o.connect(g); g.connect(this.ctx.destination); o.start(t); o.stop(t+dur); }
  noise(dur,vol=0.2,freq=800){ if(!this.ctx||!this.enabled) return; const len=this.ctx.sampleRate*dur; const buf=this.ctx.createBuffer(1,len,this.ctx.sampleRate); const d=buf.getChannelData(0); for(let i=0;i<len;i++) d[i]=(Math.random()*2-1)*(1-i/len); const src=this.ctx.createBufferSource(); src.buffer=buf; const f=this.ctx.createBiquadFilter(); f.type='lowpass'; f.frequency.value=freq; const g=this.ctx.createGain(); g.gain.value=vol; src.connect(f); f.connect(g); g.connect(this.ctx.destination); src.start(); }
  sword(){ this.noise(0.12,0.25,3000); this.tone(1800,0.08,'square',0.08,0,-1200); }
  hit(){ this.tone(120,0.15,'sawtooth',0.25,0,-60); this.noise(0.1,0.2,600); }
  cannon(){ this.noise(0.6,0.5,300); this.tone(60,0.5,'sine',0.4,0,-30); }
  crash(){ this.noise(0.4,0.5,500); this.tone(90,0.4,'sawtooth',0.3,0,-50); this.tone(50,0.5,'sine',0.4,0.05,-20); }
  coin(){ this.tone(1200,0.08,'square',0.12); this.tone(1600,0.12,'square',0.12,0.07); }
  quest(){ [523,659,784].forEach((f,i)=>this.tone(f,0.25,'triangle',0.15,i*0.12)); }
  splash(){ this.noise(0.4,0.2,900); }
  ui(){ this.tone(700,0.06,'sine',0.08); }
  startMusic(){ if(!this.ctx||this.musicTimer) return; const notes=[110,131,165,196,165,131]; let i=0; const play=()=>{ if(!this.musicOn||!this.enabled) return; this.tone(notes[i%notes.length],1.8,'triangle',0.05); this.tone(notes[i%notes.length]*2,1.2,'sine',0.02); i++; }; play(); this.musicTimer=setInterval(play,2000); }
  stopMusic(){ if(this.musicTimer){ clearInterval(this.musicTimer); this.musicTimer=null; } }
}
