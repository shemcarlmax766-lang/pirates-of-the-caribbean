// Save Manager — localStorage, 3 slots + autosave
const KEY='l7s_save_';
export class SaveManager {
  static slots(){ return [1,2,3].map(i=>{ try{ const s=JSON.parse(localStorage.getItem(KEY+i)); return {slot:i, exists:!!s, data:s}; }catch(e){ return {slot:i, exists:false}; } }); }
  static save(slot, state){ try{ localStorage.setItem(KEY+slot, JSON.stringify({...state, savedAt:Date.now()})); localStorage.setItem(KEY+'auto', JSON.stringify({...state, savedAt:Date.now()})); return true; }catch(e){ return false; } }
  static load(slot){ try{ return JSON.parse(localStorage.getItem(KEY+slot)); }catch(e){ return null; } }
  static loadAuto(){ try{ return JSON.parse(localStorage.getItem(KEY+'auto')); }catch(e){ return null; } }
  static hasAuto(){ return !!localStorage.getItem(KEY+'auto'); }
  static delete(slot){ localStorage.removeItem(KEY+slot); }
}
