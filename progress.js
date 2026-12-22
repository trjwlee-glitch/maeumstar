import { ISLANDS } from './content.js';
export const STORAGE_KEY='maeumstar-v1';
export function fresh(){return {version:1,started:false,selected:0,settings:{sound:false,reduce:false,guided:false,low:false,avatar:0},islands:Object.fromEntries(ISLANDS.map(x=>[x.id,{done:[],tokens:[],attempts:0,arcade:false,game:false,cleared:false,gameRound:0,reflections:[]}])),final:{answers:[],passed:false,pledges:[],note:''},visits:0};}
function validInts(a,max){return [...new Set((Array.isArray(a)?a:[]).filter(x=>Number.isInteger(x)&&x>=0&&x<max))];}
export function sanitize(raw){
 const s=fresh();if(!raw||typeof raw!=='object')return s;
 s.started=!!raw.started;s.selected=Number.isInteger(raw.selected)?Math.max(0,Math.min(4,raw.selected)):0;s.visits=Math.max(0,Math.min(100000,Number(raw.visits)||0));
 for(const k of ['sound','reduce','guided','low'])s.settings[k]=!!raw.settings?.[k];s.settings.avatar=[0,1,2,3].includes(raw.settings?.avatar)?raw.settings.avatar:0;
 for(const cfg of ISLANDS){const p=raw.islands?.[cfg.id];if(!p)continue;const o=s.islands[cfg.id];o.done=validInts(p.done,cfg.missions.length);o.tokens=validInts(p.tokens,cfg.tokens.length);o.attempts=Math.max(0,Math.min(10000,Number(p.attempts)||0));o.gameRound=Math.max(0,Math.min(cfg.game.rounds.length,Number(p.gameRound)||0));o.game=!!p.game&&o.gameRound===cfg.game.rounds.length;o.arcade=!!p.arcade||o.game;o.cleared=o.arcade&&o.game&&o.done.length===cfg.missions.length&&o.tokens.length===cfg.tokens.length;o.reflections=(Array.isArray(p.reflections)?p.reflections:[]).filter(r=>r&&Number.isInteger(r.i)&&r.i>=0&&r.i<cfg.missions.length).map(r=>({i:r.i,answer:Number(r.answer)||0})).slice(0,10);}
 s.final.answers=validInts(raw.final?.answers,5);s.final.passed=s.final.answers.length===5&&ISLANDS.every(i=>s.islands[i.id].cleared);s.final.pledges=(Array.isArray(raw.final?.pledges)?raw.final.pledges:[]).filter(x=>Number.isInteger(x)&&x>=0&&x<5);s.final.note=typeof raw.final?.note==='string'?raw.final.note.slice(0,250):'';return s;
}
export function loadState(){try{return sanitize(JSON.parse(localStorage.getItem(STORAGE_KEY)||'null'));}catch(e){return fresh();}}
export function saveState(s){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(s));return true;}catch(e){return false;}}
export function clearState(){try{localStorage.removeItem(STORAGE_KEY);}catch(e){}return fresh();}
export function completion(cfg,p){return (p.done.length+p.tokens.length+(p.arcade?1:0)+(p.game?1:0))/(cfg.missions.length+cfg.tokens.length+2);}
export function canGame(cfg,p){return p.done.length===cfg.missions.length&&p.tokens.length===cfg.tokens.length;}
export function checkClear(cfg,p){p.cleared=canGame(cfg,p)&&p.arcade&&p.game;return p.cleared;}
export function reportText(s){
 let lines=['마음별 탐험대 · 나의 탐험 기록','기록 일시: '+new Date().toLocaleString('ko-KR'),'학생 이름이나 친구의 개인정보는 포함하지 않아요.',''];
 for(const cfg of ISLANDS){const p=s.islands[cfg.id];lines.push(cfg.name+' — '+(p.cleared?'완주':'탐험 중'),'  이야기 '+p.done.length+'/'+cfg.missions.length+', 빛 조각 '+p.tokens.length+'/3, 미니게임 '+(p.game?'완료':'진행 중'),'  핵심: '+cfg.goal,'');}
 lines.push('마지막 복습: '+s.final.answers.length+'/5','실천 약속: '+(s.final.pledges.length+'개'),s.final.note?'내 생각(기기에서 작성한 내용): '+s.final.note:'','모든 학생은 서로 다른 마음과 선택을 존중받을 수 있어요.');return lines.join('\n');
}
