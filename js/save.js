// Save Manager — localStorage, 3 slots + autosave. Some browsers restrict
// storage for file:// pages, so keep a session-only fallback rather than crash.
const KEY='l7s_save_';
const sessionFallback=new Map();
function read(key){ try{ return window.localStorage.getItem(key); }catch(e){ return sessionFallback.get(key)??null; } }
function write(key,value){ try{ window.localStorage.setItem(key,value); return true; }catch(e){ sessionFallback.set(key,value); return false; } }
export class SaveManager {
  static lastSavePersistent=true;
  static slots(){ return [1,2,3].map(i=>{ try{ const s=JSON.parse(read(KEY+i)); return {slot:i, exists:!!s, data:s}; }catch(e){ return {slot:i, exists:false}; } }); }
  static save(slot, state){ const data=JSON.stringify({...state, savedAt:Date.now()}); const a=write(KEY+slot,data), b=write(KEY+'auto',data); this.lastSavePersistent=a&&b; return true; }
  static load(slot){ try{ return JSON.parse(read(KEY+slot)); }catch(e){ return null; } }
  static loadAuto(){ try{ return JSON.parse(read(KEY+'auto')); }catch(e){ return null; } }
  static hasAuto(){ return !!read(KEY+'auto'); }
  static delete(slot){ try{ window.localStorage.removeItem(KEY+slot); }catch(e){} sessionFallback.delete(KEY+slot); }
}
