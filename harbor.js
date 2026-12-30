'use strict';
const $=s=>document.querySelector(s);
const all=s=>[...document.querySelectorAll(s)];
const puzzles={
 ru:['ВОЛНА','ПАРУС','ОКЕАН','ЛОДКА','БУХТА','ЯКОРЬ'],
 en:['OCEAN','WATER','STORM','LIGHT','COAST','SHORE']
};
const turns=[[4,0,1,3,2],[3,4,0,1,2],[1,2,3,0,4],[0,4,3,2,1],[2,1,4,3,0],[3,2,4,1,0]];
const points=[0,1,2,3,4].map(i=>{
 const a=2*Math.PI*i/5;
 return [200+147*Math.sin(a),200-147*Math.cos(a)];
});
let lang='ru',round=0,selected=[],won=false,pointer=null,example=true,timer;
const t=(ru,en)=>lang==='ru'?ru:en;
const letters=()=>selected.map(i=>tiles[i].textContent).join('');
const tiles=points.map(([x,y],i)=>{
 const el=document.createElement('button');
 el.className='tile';
 el.style.left=x/4+'%';el.style.top=y/4+'%';
 el.style.setProperty('--tilt',[-6,9,-7,6,-10][i]+'deg');
 el.append(document.createElement('span'));
 el.addEventListener('click',e=>{if(e.detail===0) choose(i,true)});
 $('.stones').append(el);return el;
});
for(let i=0;i<35;i++){
 const point=document.createElement('i');
 point.style.cssText='left:'+((13+i*71.59)%100)+'%;top:'+((4+i*13.6)%92)+'%;animation-delay:-'+(i*2.143%8)+'s;width:'+((i%3)+1)+'px;height:'+((i%3)+1)+'px';
 $('.sky').append(point);
}
function draw(message){
 const value=letters();
 const d=selected.map((i,n)=>(n?'L':'M')+points[i].join(' ')).join(' ');
 all('.tracks path').forEach(p=>p.setAttribute('d',d));
 tiles.forEach((el,i)=>{
   el.classList.toggle('on',selected.includes(i));
   el.setAttribute('aria-pressed',String(selected.includes(i)));
   el.disabled=won;
 });
 $('.word').replaceChildren(...Array.from({length:5},(_,n)=>{
   const s=document.createElement('span');s.textContent=value[n]||'';
   if(value[n])s.className='lit';return s;
 }));
 $('.demo').classList.toggle('won',won);
 $('.next').hidden=!won;
 $('.message').textContent=message||(value?t('Продолжи слово','Finish the word'):t('Соедини пять букв','Connect all five letters'));
 $('.reset').setAttribute('aria-label',t('Сбросить слово','Clear word')+' '+value);
}
function start(prefill=false){
 clearTimeout(timer);pointer=null;won=false;example=prefill;
 const order=turns[round];
 order.forEach((pos,n)=>tiles[pos].firstElementChild.textContent=puzzles[lang][round][n]);
 selected=prefill?order.slice(0,2):[];
 draw();
}
function choose(i,first){
 if(won||i<0)return;
 if(example&&first&&i===selected[0])selected=[];
 example=false;
 const old=selected.indexOf(i);
 if(old<0) selected.push(i);
 else if(first||old===selected.length-2)selected=selected.slice(0,old+(first?0:1));
 else return;
 if(selected.length!==5){draw();return}
 const value=letters();
 if(puzzles[lang][round]===value||({COAST:['COATS','TACOS','ASCOT'],SHORE:['HORSE','HOERS'],OCEAN:['CANOE']})[puzzles[lang][round]]?.includes(value)){
  won=true;
  $('.next').textContent=t('Верно! Ещё слово →','Well done! Next word →');
  draw();if(document.activeElement===document.body&&pointer===null)$('.next').focus({preventScroll:true});
 }else{
  draw(t('Попробуй ещё раз','Try again'));
  timer=setTimeout(()=>start(true),1000);
 }
}
const wheel=$('.wheel');
function hit(x,y){
 const box=wheel.getBoundingClientRect();
 const u=400*(x-box.left)/box.width,v=400*(y-box.top)/box.height;
 return points.findIndex(([a,b])=>Math.hypot(a-u,b-v)<51);
}
wheel.addEventListener('pointerdown',e=>{
 if(!e.isPrimary||e.button!==0||won||selected.length===5)return;
 const i=hit(e.clientX,e.clientY);if(i<0)return;
 wheel.setPointerCapture(e.pointerId);pointer=e.pointerId;choose(i,true);
});
wheel.addEventListener('pointermove',e=>{
 if(e.pointerId===pointer&&selected.length<5)choose(hit(e.clientX,e.clientY),false);
});
for(const ev of ['lostpointercapture','pointerup','pointercancel'])wheel.addEventListener(ev,e=>{
 if(pointer===e.pointerId)pointer=null;
});
$('.reset').onclick=()=>start();
$('.next').onclick=()=>{round=(round+1)%turns.length;start(true)};
all('[data-en]').forEach(el=>el.dataset.ru=el.textContent);
function locale(code){
 lang=code;document.documentElement.lang=code;
 document.title=t('Бухта слов','Word Harbor')+' · me_shy';
 all('[data-en]').forEach(el=>el.textContent=el.dataset[code]);
 all('[data-locale]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.locale===code)));
 start(true);
}
all('[data-locale]').forEach(el=>el.onclick=()=>{if(el.dataset.locale!==lang)locale(el.dataset.locale)});
all('[data-dialog]').forEach(btn=>btn.onclick=()=>{
 $('.copied').textContent='';
 $('#'+btn.dataset.dialog).showModal();
});
all('.close,.dismiss').forEach(btn=>btn.onclick=()=>{
 btn.closest('dialog').close();
 if(btn.classList.contains('dismiss'))$('.demo').scrollIntoView({block:'center'});
});
all('dialog').forEach(el=>el.addEventListener('click',e=>{
 if(e.target!==el)return;
 const b=el.getBoundingClientRect();
 if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)el.close();
}));
$('.copy').onclick=async()=>{
 try{
  await navigator.clipboard.writeText($('.email').textContent);
  $('.copied').textContent=t('Адрес скопирован','Address copied');
 }catch{
  const sel=window.getSelection(),range=document.createRange();
  range.selectNodeContents($('.email'));sel.removeAllRanges();sel.addRange(range);
  $('.copied').textContent=t('Адрес выделен. Скопируй его вручную.','Address selected. Copy it manually.');
 }
};
locale('ru');
