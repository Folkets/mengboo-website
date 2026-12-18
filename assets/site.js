const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const lang=document.documentElement.lang.slice(0,2);
const tr=(a,b)=>lang==='en'?b:a;
try{localStorage.setItem('mengboo-language',lang)}catch{}
const menu=$('.menu'),header=$('.header');
function toggle(open){
 header.classList.toggle('open',open);
 menu.setAttribute('aria-expanded',open);
}
menu.onclick=()=>toggle(!header.classList.contains('open'));
document.addEventListener('click',e=>{if(!header.contains(e.target))toggle(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&header.classList.contains('open')){toggle(false);menu.focus()}});
header.addEventListener('focusout',e=>{if(e.relatedTarget&&!header.contains(e.relatedTarget))toggle(false)});
menu.onkeydown=e=>{if(e.key==='Tab'&&!e.shiftKey&&header.classList.contains('open')){e.preventDefault();$('nav a').focus()}};
const press=(nodes,chosen)=>nodes.forEach((b,j)=>b.setAttribute('aria-pressed',j===chosen));
const reel=$('.reel');
if(reel){
 const slides=all('.slide'),dots=all('[data-index]');
 let index=0,origin;
 function show(n){
  index=(n+slides.length)%slides.length;
  slides.forEach((s,j)=>s.hidden=j!==index);
  $('#number').textContent=String(index+1).padStart(2,'0');
  press(dots,index);
 }
 dots.forEach((b,j)=>b.onclick=()=>show(j));
 all('[data-dir]').forEach(b=>b.onclick=()=>show(index+Number(b.dataset.dir)));
 reel.onkeydown=e=>{if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();show(index+(e.key==='ArrowRight'?1:-1))}};
 reel.ontouchstart=e=>origin=e.touches[0];
 reel.ontouchend=e=>{
  const t=e.changedTouches[0],x=t.clientX-origin.clientX;
  if(Math.abs(x)>55&&Math.abs(x)>Math.abs(t.clientY-origin.clientY)*1.5)show(index+(x<0?1:-1));
 };
}
const filters=all('[data-filter]');
if(filters.length){
 const applyFilter=key=>{
  const selected=filters.findIndex(x=>x.dataset.filter===key);
  press(filters,selected);
  all('.collection').forEach(section=>section.hidden=selected>0&&section.dataset.section!==key);
 };
 const restore=()=>{
  const key=location.hash.slice(1);
  const old=document.getElementById(key);
  if(old?.matches('a.entry'))return location.replace(old.href);
  applyFilter(['studio','support'].includes(key)?key:'all');
 };
 filters.forEach(btn=>btn.onclick=()=>{location.hash=btn.dataset.filter;applyFilter(btn.dataset.filter)});
 window.addEventListener('hashchange',restore);
 restore();
}
if($('dialog')){
 const dialog=$('dialog'),images=all('.enlarge'),preview=$('dialog img');
 let current=0;
 function showFrame(n){
  current=(n+images.length)%images.length;
  const src=images[current].querySelector('img');
  preview.src=src.src; preview.alt=src.alt;
  $('.lightbar span').textContent=(images.length>1?(current+1)+' / '+images.length+'　':'')+images[current].dataset.caption;
 }
 images.forEach((b,j)=>b.onclick=()=>{showFrame(j);dialog.showModal()});
 all('[data-step]').forEach(b=>{b.hidden=images.length===1;b.onclick=()=>showFrame(current+Number(b.dataset.step))});
 $('.close').onclick=()=>dialog.close();
 dialog.onclick=e=>{if(e.target===dialog||e.target===preview)dialog.close()};
 dialog.onkeydown=e=>{if(['ArrowRight','ArrowLeft'].includes(e.key))showFrame(current+(e.key==='ArrowRight'?1:-1))};
 let x;
 preview.ontouchstart=e=>x=e.touches[0].clientX;
 preview.ontouchend=e=>{let dx=e.changedTouches[0].clientX-x;if(Math.abs(dx)>50)showFrame(current+(dx<0?1:-1))};
}

const slider=$('.compare input');
if(slider)slider.oninput=()=>slider.parentNode.style.setProperty('--split',slider.value+'%');
if($('#demo')){
 const shots=all('[data-shot]'),options=all('.options button'),note=$('#note'),play=$('#play'),img=$('.monitor img');
 const prompts=[
 tr('从河面望向岸边的灯火。','Look across the water to the lights on shore.'),
 tr('视线落在荷塘，女孩向蜻蜓伸出手。','In the lotus pond, a girl reaches for a dragonfly.'),
 tr('群像收尾，前景两位主角与身后众人同框。','End on the two leads with the ensemble behind them.')];
 const notes=['','',''],versions=[0,0,0],label=play.textContent,initial=$('#status').textContent;
 let active=0,timer=null,elapsed=0;
 function time(){ $('output').textContent='00:0'+elapsed+' / 00:09' }
 function render(j){
  active=j;
  const shot=shots[j];
  press(shots,j);press(options,versions[j]);
  img.src=shot.querySelector('img').src;
  img.alt=prompts[j];
  img.classList.toggle('zoom',!!versions[j]);
  img.style.transformOrigin=['36% 56%','87% 45%','51% 31%'][j];
  $('#subject').textContent=shot.textContent.trim().slice(2).trim();
  $('#shot').textContent='0'+(j+1)+' / 03';
  $('#script').textContent=prompts[j];
  note.value=notes[j];$('#status').textContent=initial;
  time();
 }
 function stop(){clearInterval(timer);timer=null;play.textContent=label}
 shots.forEach((b,j)=>b.onclick=()=>{stop();elapsed=j*3;render(j)});
 options.forEach((b,j)=>b.onclick=()=>{stop();versions[active]=j;render(active)});
 note.oninput=()=>{stop();notes[active]=note.value;$('#status').textContent=initial};
 $('#save').onclick=()=>{notes[active]=note.value;$('#status').textContent=tr('批注已保存在当前页面','Note saved on this page')};
 $('#reset').onclick=()=>{stop();notes.fill('');versions.fill(0);elapsed=0;render(0)};
 play.onclick=()=>{
  if(timer){stop();return}
  elapsed=0;render(0);play.textContent=tr('停止播放','Stop');
  timer=setInterval(()=>{
   elapsed++;time();
   if(elapsed>=9)stop();
   else if(elapsed%3===0)render(elapsed/3);
  },1000);
 };
 render(0);
}
