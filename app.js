import {ISLANDS,FINAL,PLEDGES} from './content.js';
import {World3D} from './world.js';
import {loadState,saveState,clearState,completion,canGame,checkClear,reportText} from './progress.js';
const $=id=>document.getElementById(id);
const app=$('app');
let state=loadState(),current=-1,caseState=null,toastTimer=0,sfxCtx=null,modalPrevious=null;
let world;
function cfg(){return ISLANDS[current];}function progress(){return state.islands[cfg().id];}
function save(){if(!saveState(state))toast('이 기기에서는 진행 저장이 어려워요. 탭을 닫기 전에 기록을 받아두세요.');}
function esc(v){return String(v??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));}
function button(text,fn,kind='primary-btn',attrs={}){const b=document.createElement('button');b.type='button';b.className=kind;b.textContent=text;b.disabled=!!attrs.disabled;if(attrs.id)b.id=attrs.id;b.addEventListener('click',fn);return b;}
function toast(text){const e=$('toast');e.textContent=text;e.classList.add('on');clearTimeout(toastTimer);toastTimer=setTimeout(()=>e.classList.remove('on'),2600);}
function sound(kind='step'){
 if(!state.settings.sound)return;try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;if(!sfxCtx)sfxCtx=new C();if(sfxCtx.state==='suspended')sfxCtx.resume().catch(()=>{});const a=sfxCtx,t=a.currentTime,freq=kind==='good'?[523.25,659.25,783.99]:kind==='seal'?[392,523,659,784]:kind==='retry'?[330,294]:[540];freq.forEach((f,i)=>{let o=a.createOscillator(),g=a.createGain();o.type='sine';o.frequency.value=f;o.connect(g);g.connect(a.destination);g.gain.setValueAtTime(0,t+i*.08);g.gain.linearRampToValueAtTime(.045,t+i*.08+.014);g.gain.exponentialRampToValueAtTime(.0001,t+i*.08+.18);o.start(t+i*.08);o.stop(t+i*.08+.2);});}catch(e){}
}
function celebrate(){if(state.settings.reduce)return;const e=$('confetti');e.replaceChildren();for(let i=0;i<28;i++){const a=document.createElement('span');a.textContent=['✦','⭐','✧','💛','🌿'][i%5];a.style.left=(Math.random()*100)+'%';a.style.animationDelay=(Math.random()*.5)+'s';e.append(a);}setTimeout(()=>e.replaceChildren(),2500);}
function setHidden(id,v){$(id).hidden=v;}
function modal(html,actions=[]){
 modalPrevious=document.activeElement;$('modalContent').innerHTML=html;
 if(actions.length){let row=document.createElement('div');row.className='modal-actions';for(const a of actions)row.append(button(a[0],a[1],a[2]||'primary-btn'));$('modalContent').append(row);}
 $('modal').hidden=false;world?.keys.clear();if(world){world.stick={x:0,y:0};world.paused=true;}$('modalClose').focus();
}
function stopReading(){try{if('speechSynthesis' in window)window.speechSynthesis.cancel();}catch(e){}}
function readText(t){try{if(!('speechSynthesis' in window))return toast('이 브라우저에는 읽어주기 기능이 없어요.');stopReading();const utter=new SpeechSynthesisUtterance(t);utter.lang='ko-KR';utter.rate=.88;const voice=speechSynthesis.getVoices().find(v=>v.lang.toLowerCase().startsWith('ko')&&v.localService)||speechSynthesis.getVoices().find(v=>v.lang.toLowerCase().startsWith('ko'));if(voice)utter.voice=voice;speechSynthesis.speak(utter);utter.onerror=()=>toast('한국어 읽어주기 음성을 사용할 수 없어요.');}catch(e){toast('읽어주기를 시작하지 못했어요.');}}
function readButton(text,host){const b=button('🔊 읽어주기',()=>readText(text),'read-btn');host.prepend(b);}
function closeModal(){if($('modal').hidden)return;$('modal').hidden=true;if(world)world.paused=false;if(modalPrevious?.isConnected)modalPrevious.focus?.();}
function renderGlobal(){const count=ISLANDS.filter(c=>state.islands[c.id].cleared).length;$('globalDots').innerHTML=ISLANDS.map(c=>'<span class="global-dot '+(state.islands[c.id].cleared?'done':'')+'" title="'+esc(c.name)+'">'+(state.islands[c.id].cleared?'✦':c.icon)+'</span>').join('');$('globalCount').textContent=count+' / 5';$('soundBtn').textContent=state.settings.sound?'🔊':'🔇';$('soundBtn').setAttribute('aria-label',state.settings.sound?'소리 끄기':'소리 켜기');}
function mapView(){
 stopReading();current=-1;caseState=null;app.className='app map-mode'+(!world.ok?' fallback':'');setHidden('mapHero',false);setHidden('mapDock',false);setHidden('miniMap',true);setHidden('arcadeHud',true);setHidden('islandHud',true);setHidden('movementTip',true);setHidden('controls',true);setHidden('casePanel',true);renderGlobal();
 $('islandCards').replaceChildren(...ISLANDS.map((c,i)=>{const p=state.islands[c.id],b=document.createElement('button');b.type='button';b.className='island-card'+(p.cleared?' done':'');b.style.setProperty('--accent',c.accent);b.innerHTML='<span class="card-icon">'+c.icon+'</span><strong>'+esc(c.name)+'</strong><small>'+esc(c.sub)+'</small><div class="card-mini"><i style="width:'+(completion(c,p)*100)+'%"></i></div><div class="card-status">'+(p.cleared?'✓ 별 확보':p.done.length+'/5 이야기 · '+p.tokens.length+'/3 조각')+'</div>';b.addEventListener('click',()=>enterIsland(i));return b;}));
 $('startBtn').textContent=state.started?'이어서 탐험 ➜':'첫 탐험 출발! ➜';
 $('finalBtn').innerHTML=ISLANDS.every(c=>state.islands[c.id].cleared)?'✨ 마음별 등대 <small>마지막 복습 출발!</small>':'✨ 마음별 등대 <small>다섯 섬을 밝히면 열려요</small>';
 world.map(ISLANDS,state);world.resize();if(!world.ok)app.classList.add('fallback');
}
function enterIsland(i){
 if(i<0||i>=ISLANDS.length)return;closeModal();current=i;caseState=null;state.started=true;state.selected=i;state.visits++;save();app.className='app island-mode'+(!world.ok?' fallback':'');
 setHidden('mapHero',true);setHidden('mapDock',true);setHidden('miniMap',!world.ok);setHidden('arcadeHud',true);setHidden('casePanel',true);setHidden('islandHud',false);setHidden('movementTip',false);setHidden('controls',!world.ok);$('actionBtn').lastChild.textContent=' 이야기';renderGlobal();world.island(cfg(),progress());world.resize();renderIsland();sound('step');
 toast(cfg().icon+' '+cfg().name+' 도착! '+(progress().cleared?'다시 탐험할 수 있어요.':'빛나는 표지부터 찾아요.'));
}
function renderIsland(){
 if(current<0)return;const c=cfg(),p=progress();
 $('islandChip').textContent=c.icon+' 섬 '+(current+1)+' / 5 · '+c.sub;
 $('islandTitle').textContent=c.name;$('islandTitle').style.color=c.accent;$('islandIntro').textContent=c.intro;
 $('questProgress').textContent=p.done.length+'/'+c.missions.length;$('tokenProgress').textContent=p.tokens.length+'/3';$('gameProgress').textContent=p.game?'미니게임 ✓':canGame(c,p)?'미니게임 열림!':'미니게임 🔒';
 $('questList').replaceChildren(...c.missions.map((q,i)=>{const b=button('',()=>guidedMission(i),'quest-item'+(p.done.includes(i)?' done':''));b.innerHTML='<span>'+(i+1)+'. '+esc(q.title)+'</span><span>'+(p.done.includes(i)?'✓':'➜')+'</span>';return b;}));
 $('nextBtn').textContent=p.cleared?'다른 섬 탐험 ➜':p.done.length<5?'다음 이야기로 ➜':p.tokens.length<3?'빛 조각 찾기 ➜':'미니게임 도전 ➜';
 $('movementTip').textContent=world.ok?'방향키 또는 조이스틱으로 이동 · 표지를 누르면 길 안내':'표지 대신 이야기 버튼을 눌러 탐험할 수 있어요.';
 renderGlobal();
}
function next(){
 if(current<0)return;const c=cfg(),p=progress();if(p.cleared){mapView();return;}
 const m=c.missions.findIndex((_,i)=>!p.done.includes(i));if(m!==-1){guidedMission(m);return;}
 const tok=c.tokens.findIndex((_,i)=>!p.tokens.includes(i));if(tok>=0){guidedToken(tok);return;}
 if(world.ok&&!state.settings.guided)world.goGame();else openGame();
}
function guidedMission(i){if(state.settings.guided||!world.ok){openMission(i);return;}world.goMission(i);}
function guidedToken(i){if(state.settings.guided||!world.ok){if(world.ok)world.collectToken(i);else collectToken(i);return;}world.goToken(i);}
function collectToken(i){
 if(current<0)return;const p=progress(),c=cfg();if(p.tokens.includes(i))return;p.tokens.push(i);save();renderIsland();sound('good');toast('✦ 빛 조각 확보! '+c.tokens[i]+' ('+p.tokens.length+'/3)');
 if(canGame(c,p)&&!p.game)toast('미니게임이 열렸어요! '+c.game.title);
}
function showCase(){
 app.classList.add('case-open');$('casePanel').hidden=false;$('actionBtn').lastChild.textContent=' 선택';world.resize();setTimeout(()=>world.resize(),230);
}
function closeCase(){
 stopReading();if(!caseState)return;
 if(caseState.type==='arcade'){const i=current;caseState=null;enterIsland(i);return;}if(caseState.type==='mission')world.returnFromChoice(caseState.i);
 else world.clearChoice();
 caseState=null;app.classList.remove('case-open');$('casePanel').hidden=true;$('actionBtn').lastChild.textContent=' 이야기';world.resize();setTimeout(()=>world.resize(),230);renderIsland();
}
function caseHead(eyebrow,title){stopReading();$('caseEyebrow').textContent=eyebrow;$('caseTitle').textContent=title;$('caseFooter').replaceChildren();}
function caseFooter(actions){
 $('caseFooter').replaceChildren(...actions.map(a=>button(a[0],a[1],a[2]||'primary-btn')));
}
function renderChoices(list,fn,selected=null,winner=null){
 const node=document.createElement('div');node.className='choice-list';
 list.forEach((v,i)=>{let cls='choice-btn';if(selected===i)cls+=' selected';if(winner===i)cls+=' correct';const b=button('',()=>fn(i),cls);b.innerHTML='<span class="choice-letter">'+String.fromCharCode(65+i)+'</span><span>'+esc(v)+'</span>';node.append(b);});return node;
}
function openMission(i){
 if(current<0||i<0||i>=cfg().missions.length||caseState)return;
 const c=cfg(),q=c.missions[i],p=progress();
 caseState={type:'mission',i,step:'choice',selected:null,pending:false,review:p.done.includes(i)};
 showCase();caseHead('이야기 '+(i+1)+' / '+c.missions.length+(caseState.review?' · 다시 보기':''),q.title);
 renderMissionChoice();
 sound('step');
}
function renderMissionChoice(){
 const q=cfg().missions[caseState.i];caseState.step='choice';caseState.selected=null;caseState.pending=false;
 $('caseContent').innerHTML='<span class="tag">🧭 이 상황에서 나는?</span><div class="story"><p>'+esc(q.scene)+'</p></div><details class="perspective"><summary>👂 친구 마음도 들어볼래요</summary><p>'+esc(q.other)+'</p></details><h3>어떤 행동을 해 볼까요?</h3><p>버튼을 누르거나 3D 문으로 이동해 선택해요.</p>';
 $('caseContent').append(renderChoices(q.choices,choosePhysical));readButton(q.scene+' '+q.other+' 어떤 행동을 할까요? '+q.choices.join('. '),$('caseContent'));
 caseFooter([['잠시 탐험하기',closeCase,'secondary-btn']]);
 world.makeChoice(q.choices,'decision');
}
function choosePhysical(i){
 if(!caseState||!['choice','game'].includes(caseState.step))return;
 caseState.pending=true;
 $('caseContent').querySelectorAll('.choice-btn').forEach((b,j)=>b.classList.toggle('selected',j===i));
 if(state.settings.guided||!world.ok){onPhysicalChoice(i);return;}
 // A tap on a choice also guides the character to that gate.
 world.goChoice(i);
 toast('선택한 문으로 이동해요!');
}
function onPhysicalChoice(i){
 if(!caseState)return;
 if(caseState.type==='mission'&&caseState.step==='choice')missionOutcome(i);
 else if(caseState.type==='game'&&caseState.step==='game')miniOutcome(i);
}
function missionOutcome(i){
 const c=cfg(),p=progress(),q=c.missions[caseState.i];if(!q.choices[i])return;
 caseState.selected=i;caseState.pending=false;caseState.step='outcome';p.attempts++;save();
 const good=i===q.good;world.react(good,i);sound(good?'good':'retry');
 caseHead(good?'친구의 마음에 빛이 켜졌어요':'다른 길도 살펴볼까요?',q.title);
 $('caseContent').innerHTML='<div class="story"><b>내가 고른 행동</b><p>'+esc(q.choices[i])+'</p></div><div class="outcome '+(good?'':'retry')+'"><h3>'+(good?'✨ 좋은 선택!':'🌱 실수해도 다시 선택할 수 있어요')+'</h3><p>'+esc(q.feedback[i])+'</p></div><div class="perspective"><strong>친구의 입장</strong><p>'+esc(q.other)+'</p></div>';
 readButton(q.feedback[i]+' '+q.other,$('caseContent'));caseFooter(good?[['친구 마음 생각하기 ➜',missionReflection]]:[['다른 행동 골라 보기',renderMissionChoice],['잠시 쉬기',closeCase,'secondary-btn']]);
 $('caseContent').scrollTop=0;
}
function missionReflection(){
 const q=cfg().missions[caseState.i];caseState.step='reflect';caseHead('관점 바꾸기',q.title);
 $('caseContent').innerHTML='<div class="perspective"><strong>상대방 이야기</strong><p>'+esc(q.other)+'</p></div><h3>'+esc(q.question)+'</h3>';
 readButton(q.other+' '+q.question+' '+q.answers.join('. '),$('caseContent'));$('caseContent').append(renderChoices(q.answers,i=>{
  if(caseState.step!=='reflect')return;
  const good=i===q.correct;const old=$('caseContent').querySelector('.reflection-result');if(old)old.remove();
  const rs=document.createElement('div');rs.className='outcome reflection-result '+(good?'':'retry');rs.innerHTML='<h3>'+(good?'✦ 친구의 마음을 살폈어요!':'다른 마음도 생각해 보아요')+'</h3><p>'+esc(good?q.why:'다시 한번 친구의 이야기와 상황을 살펴봐요. 정답을 찾을 때까지 천천히 도전해도 돼요.')+'</p>';$('caseContent').append(rs);
  if(good){caseState.step='reflectDone';$('caseContent').querySelectorAll('.choice-btn').forEach(b=>b.disabled=true);sound('good');caseFooter([['마음별 받기 ✦',finishMission]]);}else{sound('retry');}
 }));
 caseFooter([['상황으로 돌아가기',renderMissionChoice,'secondary-btn']]);
 $('caseContent').scrollTop=0;
}
function finishMission(){
 if(!caseState||caseState.step!=='reflectDone')return;
 const p=progress(),i=caseState.i,q=cfg().missions[i],already=p.done.includes(i);
 if(!already){p.done.push(i);p.reflections.push({i,answer:q.correct});save();world.markCleared(i);}
 closeCase();renderIsland();sound('seal');if(!already){toast('✦ 마음별 +1 · 이야기 '+p.done.length+'/5');if(!state.settings.reduce)celebrate();}else toast('다시 생각해 보았어요!');
 if(canGame(cfg(),p)&&!p.game)toast('✨ 미니게임이 열렸어요!');
}
function openGame(){
 if(current<0||caseState)return;const c=cfg(),p=progress();
 if(!canGame(c,p)){modal('<h2 id="modalTitle">🔒 '+esc(c.game.title)+'</h2><p>이 섬의 이야기를 모두 해결하고 빛 조각 3개를 모으면 특별 미니게임이 열려요.</p><div class="help-tile"><b>현재 진도</b><p>이야기 '+p.done.length+'/5 · 빛 조각 '+p.tokens.length+'/3</p></div>',[['다음 장소로 ➜',()=>{closeModal();next();}],['닫기',closeModal,'secondary-btn']]);return;}
 if(!p.arcade&&world.ok){startArcade();return;}if(!p.arcade){p.arcade=true;save();}caseState={type:'game',step:'game',round:p.game?0:p.gameRound||0,review:p.game,pending:false};showCase();renderMini();
}
const ARCADE_INFO={boundary:['🔎 사실 단서 탐색','사실 단서 4개를 모아요. 추측은 사실로 단정하지 않아요.'],play:['🚦 안전 신호 횡단','빨간 불에 멈추고 초록 불로 통과해요. 네 곳을 지나가세요.'],bond:['🌿 친구 연결 탐험','놀이를 하고 싶은 친구와 같은 활동을 원하는 친구를 연결해요.'],repair:['🧱 사과 조각 운반','네 조각을 찾아 공방 가운데로 하나씩 운반해요.'],words:['💬 말풍선 구조','말풍선 4개를 찾아 존중하는 표현을 보내고 험담의 확산을 멈춰요.']};
function startArcade(){
 if(current<0||!world.ok)return;
 const c=cfg(),info=ARCADE_INFO[c.id];caseState={type:'arcade',step:'arcade',island:c.id};app.classList.add('arcade-mode');$('islandHud').hidden=true;$('arcadeHud').hidden=false;$('arcadeTitle').textContent=info[0];$('arcadeInstruction').textContent=info[1];$('arcadeCount').textContent='0 / 4';$('arcadeFill').style.width='0%';$('actionBtn').lastChild.textContent=' 작동';world.arcadeStart(c);toast('3D 액션 미션 시작! 길 안내를 이용해도 좋아요.');sound('step');
}
function arcadeProgress(count,total,message){
 if(caseState?.type!=='arcade')return;$('arcadeCount').textContent=count+' / '+total;$('arcadeFill').style.width=(count/total*100)+'%';$('arcadeInstruction').textContent=message;if(count>0)sound('good');toast(message);
}
function arcadeComplete(){
 if(caseState?.type!=='arcade')return;const i=current,c=cfg();progress().arcade=true;save();caseState=null;enterIsland(i);sound('seal');celebrate();modal('<div class="badge-burst">✦</div><h2 id="modalTitle">3D 액션 미션 완료!</h2><p>'+esc(ARCADE_INFO[c.id][0])+'의 목표를 모두 달성했어요. 이제 마지막 미니게임에서 배운 내용을 확인해 봐요!</p>',[['마지막 미니게임 도전',()=>{closeModal();openGame();}],['잠시 쉬기',closeModal,'secondary-btn']]);
}
function renderMini(){
 const c=cfg(),g=c.game,r=caseState.round,q=g.rounds[r];if(!q){finishMini();return;}
 caseState.step='game';caseState.pending=false;caseHead('특별 미니게임 · '+(r+1)+'/'+g.rounds.length,g.title);
 $('caseContent').innerHTML='<span class="tag">'+esc(c.icon)+' '+esc(c.name)+'</span><p>'+esc(g.instruction)+'</p><div class="mini-progress">'+g.rounds.map((_,i)=>'<i class="'+(i<r?'done':i===r?'now':'')+'"></i>').join('')+'</div><div class="story"><h3>'+esc(q.q)+'</h3></div>';
 const opts=q.options||g.options;readButton(q.q+' '+opts.join('. '),$('caseContent'));$('caseContent').append(renderChoices(opts,choosePhysical));caseFooter([['잠시 쉬기',closeCase,'secondary-btn']]);
 world.makeChoice(opts,g.type,r);$('caseContent').scrollTop=0;
}
function miniOutcome(i){
 const c=cfg(),p=progress(),g=c.game,r=caseState.round,q=g.rounds[r];if(!q)return;
 const good=i===q.a;caseState.step='miniFeedback';caseState.pending=false;world.react(good,i);sound(good?'good':'retry');
 caseHead(good?'조각 완성!':'다음 선택을 생각해 봐요',g.title);
 $('caseContent').innerHTML='<div class="story"><h3>'+esc(q.q)+'</h3><p>나의 선택: '+esc((q.options||g.options)[i])+'</p></div><div class="outcome '+(good?'':'retry')+'"><h3>'+(good?'✨ 정확한 선택!':'🌱 다시 도전해요')+'</h3><p>'+esc(q.why)+'</p></div>';
 if(good){if(!caseState.review){p.gameRound=Math.max(p.gameRound,r+1);save();}caseFooter([[(r+1===g.rounds.length?'섬의 빛 완성!':'다음 미션 ➜'),()=>{caseState.round++;renderMini();}]]);}
 else caseFooter([['다시 선택하기',renderMini],['잠시 쉬기',closeCase,'secondary-btn']]);
}
function finishMini(){
 const c=cfg(),p=progress(),already=p.cleared;caseState.step='miniDone';p.gameRound=c.game.rounds.length;p.game=true;checkClear(c,p);save();closeCase();sound('seal');celebrate();
 modal('<div class="badge-burst">'+c.icon+'</div><h2 id="modalTitle">'+esc(c.seal)+' 획득!</h2><p>'+esc(c.name)+'의 이야기를 모두 해결했어요. 마음별이 환하게 켜졌습니다.</p><div class="help-tile"><b>이번 섬에서 배운 핵심</b><p>'+esc(c.goal)+'</p></div><p>소중한 건 틀리지 않는 것보다 친구의 마음을 다시 생각하고 행동을 바꾸는 거예요.</p>',[['다른 섬으로 ➜',()=>{closeModal();mapView();}],['이 섬 더 탐험하기',()=>{closeModal();enterIsland(current);},'secondary-btn']]);
}
function journal(){
 let c=cfg(),p=progress();modal('<h2 id="modalTitle">📖 '+esc(c.name)+' 탐험 기록</h2><p>'+esc(c.goal)+'</p><div class="journal-list">'+c.missions.map((m,i)=>'<div class="journal-item">'+(p.done.includes(i)?'✦':'○')+' '+(i+1)+'. '+esc(m.title)+(p.done.includes(i)?'<br><small>'+esc(m.why)+'</small>':'')+'</div>').join('')+'</div><p>빛 조각 '+p.tokens.length+'/3 · 미니게임 '+(p.game?'완료':'진행 중')+'</p>',[['계속 탐험',closeModal]]);
}
function startFinal(){
 if(!ISLANDS.every(c=>state.islands[c.id].cleared)){const done=ISLANDS.filter(c=>state.islands[c.id].cleared).length;modal('<div class="badge-burst">✨</div><h2 id="modalTitle">마음별 등대 '+done+'/5</h2><p>다섯 섬의 빛을 모두 모으면 마지막 등대가 열려요. 한 섬씩 천천히 탐험해도 돼요!</p><div class="journal-list">'+ISLANDS.map(c=>'<div class="journal-item">'+(state.islands[c.id].cleared?'✦':'○')+' '+esc(c.name)+'</div>').join('')+'</div>',[['탐험 계속하기',()=>{closeModal();enterIsland(ISLANDS.findIndex(c=>!state.islands[c.id].cleared));}]]);return;}
 if(state.final.passed){showCertificate();return;}
 finalQuestion();
}
function finalQuestion(){
 const i=FINAL.findIndex((_,j)=>!state.final.answers.includes(j));if(i<0){state.final.passed=true;save();pledge();return;}
 const q=FINAL[i];
 modal('<span class="tag">✨ 마지막 별빛 시험 '+(i+1)+'/5</span><h2 id="modalTitle">다섯 섬에서 배운 것을 떠올려요</h2><div class="story"><p>'+esc(q.q)+'</p></div><div id="finalChoices"></div><div id="finalFeedback"></div>',[]);
 $('finalChoices').append(renderChoices(q.choices,k=>{
  const good=k===q.a;$('finalFeedback').className='outcome '+(good?'':'retry');$('finalFeedback').innerHTML='<h3>'+(good?'✦ 좋아요!':'🌱 다시 천천히 생각해요')+'</h3><p>'+esc(good?q.why:'다섯 섬의 교훈을 떠올리며 다시 선택해 봐요.')+'</p>';
  if(good){state.final.answers.push(i);save();sound('good');$('finalChoices').querySelectorAll('button').forEach(b=>b.disabled=true);$('finalFeedback').append(button('다음 ➜',finalQuestion));}else sound('retry');
 }));
}
function pledge(){
 modal('<div class="badge-burst">🌟</div><h2 id="modalTitle">나만의 실천 약속</h2><p>친구 관계에서 내가 실천해 보고 싶은 행동을 골라요. 실제 친구의 이름이나 사적인 사건은 쓰지 않아도 됩니다.</p><div id="pledgeChoices" class="pledge-grid">'+PLEDGES.map((p,i)=>'<label><input type="checkbox" value="'+i+'" '+(state.final.pledges.includes(i)?'checked':'')+'> '+esc(p)+'</label>').join('')+'</div><label><h3>내 생각 (선택)</h3><textarea id="pledgeNote" maxlength="250" placeholder="앞으로 내가 해 보고 싶은 행동 한 가지">'+esc(state.final.note)+'</textarea></label>',[['약속 저장 · 탐험 완주!',()=>{state.final.pledges=[...$('pledgeChoices').querySelectorAll('input:checked')].map(x=>+x.value);state.final.note=$('pledgeNote').value.trim().slice(0,250);state.final.passed=true;save();showCertificate();celebrate();sound('seal');}],['나중에 작성',showCertificate,'secondary-btn']]);
}
function showCertificate(){
 const seals=ISLANDS.map(c=>'<div class="journal-item">'+c.icon+' '+esc(c.seal)+' · '+esc(c.name)+'</div>').join('');
 modal('<div class="badge-burst">🏆</div><h2 id="modalTitle">마음별 탐험대 완주!</h2><p>다섯 개 섬과 마지막 복습을 모두 통과했어요. 서로의 마음과 경계를 존중하는 탐험가가 되었어요.</p><div class="journal-list">'+seals+'</div><p>내 약속 '+state.final.pledges.length+'개 · '+(state.final.note?esc(state.final.note):'한 가지씩 실천해 보세요.')+'</p>',[['내 탐험 기록 받기',downloadReport],['약속 다시 작성',pledge,'secondary-btn'],['세계 지도',()=>{closeModal();mapView();},'secondary-btn']]);
}
function downloadReport(){
 const data=new Blob(['\ufeff',reportText(state)],{type:'text/plain;charset=utf-8'}),u=URL.createObjectURL(data),a=document.createElement('a');a.href=u;a.download='마음별_나의_탐험기록.txt';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);toast('이 기기의 탐험 기록을 다운로드했어요.');
}
function help(){
 modal('<h2 id="modalTitle">🕹️ 마음별 탐험 방법</h2><div class="help-grid"><div class="help-tile"><b>① 섬 골라 출발</b><p>세계 지도에서 다섯 섬 중 하나를 선택해요. 쉬운 순서부터 해도 좋고 원하는 섬부터 해도 좋아요.</p></div><div class="help-tile"><b>② 움직이기</b><p>키보드 방향키/WASD 또는 화면의 조이스틱을 사용해요. 표지를 누르면 캐릭터가 자동으로 이동해요.</p></div><div class="help-tile"><b>③ 이야기 듣고 선택</b><p>친구의 입장도 읽고 행동을 골라요. "이야기" 버튼 또는 E 키로 가까운 장소에서 시작해요. 스페이스바는 점프예요.</p></div><div class="help-tile"><b>④ 조각 모으기</b><p>이야기 5개와 빛 조각 3개를 모아 특별 미니게임을 열어요. 시간을 재지 않으며 틀려도 다시 할 수 있어요.</p></div><div class="help-tile"><b>⑤ 다시 도전</b><p>맞히기만 하는 것이 목표가 아니에요. 상대가 어떤 마음일지 생각하고 안전한 선택을 연습해요.</p></div><div class="help-tile"><b>⑥ 언제든 이어서</b><p>진행은 이 기기에 자동 저장됩니다. 다른 기기에는 자동으로 공유되지 않아요.</p></div></div>',[['알았어요! 출발',closeModal]]);
}
function badgeShelf(){const count=ISLANDS.filter(c=>state.islands[c.id].cleared).length;modal('<h2 id="modalTitle">🏅 내 마음별 배지 '+count+'/5</h2><div class="journal-list">'+ISLANDS.map(c=>'<div class="journal-item">'+(state.islands[c.id].cleared?'✦':'○')+' '+c.icon+' <b>'+esc(c.seal)+'</b><br><small>'+esc(c.goal)+'</small></div>').join('')+'</div><p>한 번씩 생각하고 도전하면 마음별이 늘어나요.</p>',[['탐험 계속하기',closeModal]]);}
function teacher(){
 const list=ISLANDS.map((c,i)=>'<div class="journal-item"><b>'+(i+1)+'. '+esc(c.name)+'</b><br>'+esc(c.goal)+'<br><small>참고: '+esc(c.source)+'</small></div>').join('');
 modal('<h2 id="modalTitle">👩‍🏫 선생님 안내 · 4학년 친구관계 수업</h2><p>모든 이야기는 가상의 인물과 상황입니다. 학생이 실제 갈등을 공개하거나 고백하도록 강요하지 않고, 선택과 그 결과를 토론해 주세요.</p><div class="journal-list">'+list+'</div><h3>추천 활용</h3><p>한 차시에는 1~2개 섬을 탐험하고, 나머지는 이어서 해도 됩니다. 다섯 섬 완주 후 마음별 등대에서 복습과 실천 약속을 선택합니다. 학생별 경쟁 순위 대신 개인 탐험의 진도와 관점 바꾸기 경험을 강조했습니다.</p><h3>주의와 도움</h3><p>따돌림 여부를 학생이 혼자 판단하도록 하지 않으며, 불안이나 피해가 있으면 믿을 만한 어른에게 도움을 청하도록 안내합니다. 사과는 진심과 실천을 담되 즉각 용서나 친해짐을 강제하지 않습니다.</p><p>자료의 학습 주제를 기반으로 새 시나리오를 제작했습니다. 원본 PDF 이미지나 제3자의 사진·삽화는 웹앱에 포함하지 않았습니다. 따돌림 자료는 전송 중 일부가 잘려 복구된 23쪽을 참고했습니다.</p><p>개인정보를 수집하거나 학교 서버로 전송하지 않습니다. 진행은 접속 기기의 브라우저에만 저장되며, 학생은 자신의 기록을 텍스트 파일로 받을 수 있습니다.</p>',[['현재 기기 기록 받기',downloadReport],['닫기',closeModal,'secondary-btn']]);
}
function settings(){
 modal('<h2 id="modalTitle">⚙️ 탐험 설정</h2><div class="pledge-grid"><label><input type="checkbox" id="setSound" '+(state.settings.sound?'checked':'')+'> 효과음 켜기</label><label><input type="checkbox" id="setReduce" '+(state.settings.reduce?'checked':'')+'> 화면 움직임 줄이기</label><label><input type="checkbox" id="setGuided" '+(state.settings.guided?'checked':'')+'> 쉬운 모드: 걷지 않고 버튼으로 바로 이동</label><label><input type="checkbox" id="setLow" '+(state.settings.low?'checked':'')+'> 그래픽 절약 모드 (오래된 태블릿)</label></div><h3>내 탐험가 옷 색</h3><select id="setAvatar" class="avatar-select"><option value="0" '+(state.settings.avatar===0?'selected':'')+'>파랑 탐험가</option><option value="1" '+(state.settings.avatar===1?'selected':'')+'>분홍 탐험가</option><option value="2" '+(state.settings.avatar===2?'selected':'')+'>초록 탐험가</option><option value="3" '+(state.settings.avatar===3?'selected':'')+'>노랑 탐험가</option></select><p>기기에 따라 3D 그래픽이 보이지 않을 수 있습니다. 쉬운 모드는 탐험 버튼과 이야기 중심으로 진행할 수 있어요.</p><div class="modal-actions"><button id="teacherLink" class="secondary-btn">선생님 안내</button><button id="resetBtn" class="secondary-btn">이 기기의 탐험 기록 초기화</button></div>',[['저장하고 계속',()=>{state.settings.sound=$('setSound').checked;state.settings.reduce=$('setReduce').checked;state.settings.guided=$('setGuided').checked;state.settings.low=$('setLow').checked;state.settings.avatar=Number($('setAvatar').value);world.setAvatar(state.settings.avatar);world.setAvatar(state.settings.avatar);world.setQuality(state.settings.low);world.setReduced(state.settings.reduce||matchMedia('(prefers-reduced-motion: reduce)').matches);app.classList.toggle('reduce-motion',state.settings.reduce);save();renderGlobal();closeModal();}]]);
 $('teacherLink').addEventListener('click',teacher);$('resetBtn').addEventListener('click',()=>modal('<h2 id="modalTitle">진행 기록을 지울까요?</h2><p>이 기기에 저장된 모든 섬의 진행과 실천 약속이 삭제됩니다. 다시 처음부터 탐험하게 됩니다.</p>',[['삭제하고 처음부터',()=>{state=clearState();world.setAvatar(0);world.setQuality(false);world.setReduced(false);closeModal();mapView();}],['취소',settings,'secondary-btn']]));
}
function movement(text){$('movementTip').textContent=text;}
world=new World3D($('worldCanvas'),$('labels'),{onIsland:enterIsland,onFinal:startFinal,onMission:openMission,onToken:collectToken,onGame:openGame,onChoice:onPhysicalChoice,onMovement:movement,onArcadeProgress:arcadeProgress,onArcadeComplete:arcadeComplete,onJump:()=>sound('step')});
world.setAvatar(state.settings.avatar);world.setQuality(state.settings.low);world.setReduced(state.settings.reduce||matchMedia('(prefers-reduced-motion: reduce)').matches);
$('globalDots').addEventListener('click',badgeShelf);$('mapBtn').addEventListener('click',()=>{closeModal();mapView();});
$('startBtn').addEventListener('click',()=>{let i=ISLANDS.findIndex((c,j)=>j>=state.selected&&!state.islands[c.id].cleared);if(i<0)i=ISLANDS.findIndex(c=>!state.islands[c.id].cleared);enterIsland(i<0?0:i);});
$('nextBtn').addEventListener('click',next);$('journalBtn').addEventListener('click',journal);$('finalBtn').addEventListener('click',startFinal);$('caseClose').addEventListener('click',closeCase);
$('soundBtn').addEventListener('click',()=>{state.settings.sound=!state.settings.sound;save();renderGlobal();sound('good');toast(state.settings.sound?'효과음을 켰어요.':'효과음을 껐어요.');});
$('helpBtn').addEventListener('click',help);$('guideBtn').addEventListener('click',help);$('teacherBtn').addEventListener('click',teacher);$('settingsBtn').addEventListener('click',settings);$('modalClose').addEventListener('click',closeModal);
$('arcadeGuide').addEventListener('click',()=>world.guideArcade());$('arcadeBack').addEventListener('click',()=>{if(caseState?.type==='arcade'){const i=current;caseState=null;enterIsland(i);}});$('jumpBtn').addEventListener('click',()=>world.jump());$('rotateBtn').addEventListener('click',()=>world.rotate());$('actionBtn').addEventListener('click',()=>world.interact());
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(!$('modal').hidden)closeModal();else if(caseState)closeCase();}});
let pointer=null;const stick=$('joystick'),knob=$('joyKnob');
function joystickMove(e){if(e.pointerId!==pointer)return;const r=stick.getBoundingClientRect();const dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2;const max=r.width*.31,len=Math.hypot(dx,dy),scale=len>max?max/len:1;world.stick={x:dx*scale/max,y:dy*scale/max};knob.style.transform='translate('+dx*scale+'px,'+dy*scale+'px)';}
stick.addEventListener('pointerdown',e=>{e.preventDefault();pointer=e.pointerId;try{stick.setPointerCapture(pointer);}catch(e){}joystickMove(e);});stick.addEventListener('pointermove',joystickMove);
function stopJoy(e){if(e.pointerId!==pointer)return;pointer=null;world.stick={x:0,y:0};knob.style.transform='';}
['pointerup','pointercancel','lostpointercapture'].forEach(k=>stick.addEventListener(k,stopJoy));
window.addEventListener('resize',()=>world.resize());
mapView();
// Dev-independent smoke-test hooks, only when URL ?test=1 (no student records leave the device).
if(new URLSearchParams(location.search).get('test')==='1')window.__gameTest={get state(){return state;},get current(){return current;},get case(){return caseState;},world,enterIsland,openMission,collectToken,openGame,choosePhysical,onPhysicalChoice,finishMission,startFinal,mapView};

// 오프라인 캐시는 HTTPS / localhost에서만 작동하며, 실패해도 게임은 계속 실행됩니다.
if('serviceWorker' in navigator&&window.isSecureContext&&/^https?:$/.test(location.protocol)&&!location.search.includes('test=1'))navigator.serviceWorker.register('./sw.js').catch(()=>{});
