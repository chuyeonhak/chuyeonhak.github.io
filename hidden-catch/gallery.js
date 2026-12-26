'use strict';
const doc=document.documentElement;
const languages=document.querySelector('select');
const root=doc.dataset.home==='true'?'./':'../';
const supported=id=>[...languages.options].some(o=>o.value===id);
if(doc.dataset.home==='true'){
  const id=navigator.languages.map(tag=>tag.split('-')[0]).map(x=>x==='tl'?'fil':x).find(supported)||'en';
  if(id!=='ko')location.replace('./'+id+'/index.html');
}
languages.addEventListener('change',()=>{
  if(supported(languages.value))location.assign(root+languages.value+'/index.html');
});
window.addEventListener('pageshow',()=>{languages.selectedIndex=[...languages.options].findIndex(o=>o.defaultSelected)});
const gallery=document.querySelector('.gallery'),deck=gallery.querySelector('.deck');
const cards=[...deck.querySelectorAll('a')],counter=document.querySelector('output b');
const back=document.querySelector('#back'),forward=document.querySelector('#forward');
const dialog=document.querySelector('dialog'),picture=dialog.querySelector('img');
const dir=doc.dir==='rtl'?-1:1;
let active=0;
function move(step){
  active=(active+step+cards.length)%cards.length;
  cards.forEach((a,i)=>{
    const distance=(i-active+cards.length)%cards.length;
    const role=distance===0?'active':distance===1?'next':distance===cards.length-1?'prev':'';
    a.hidden=!role;
    a.className=role;
    if(!role)return;
    const image=a.querySelector('img');
    image.loading='eager';
    const action=role==='active'?gallery.dataset.zoom:(role==='next'?forward:back).ariaLabel;
    a.ariaLabel=action+' · '+image.alt;
  });
  counter.textContent=String(active+1).padStart(2,'0');
  if(dialog.open)show();
}
function show(){
  const image=cards[active].querySelector('img');
  picture.src=image.src;
  picture.alt=image.alt;
  if(!dialog.open)dialog.showModal();
}
let start;
deck.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true});
deck.addEventListener('touchend',e=>{
  if(!start)return;
  const touch=e.changedTouches[0],dx=touch.clientX-start.clientX;
  if(Math.abs(dx)>35&&Math.abs(dx)>Math.abs(touch.clientY-start.clientY))move(-dir*Math.sign(dx));
  start=null;
},{passive:true});
cards.forEach(a=>a.addEventListener('click',e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  e.preventDefault();
  if(a.className==='active')show();
  else {move(a.className==='prev'?-1:1);cards[active].focus({preventScroll:true})}
}));
back.addEventListener('click',()=>move(-1));
forward.addEventListener('click',()=>move(1));
dialog.addEventListener('click',e=>{if(e.target===dialog||e.target===picture)dialog.close()});
document.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.target===languages)return;
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
    e.preventDefault();
    move(e.key==='ArrowRight'?dir:-dir);
    if(deck.contains(e.target))cards[active].focus({preventScroll:true});
  }
});
move(0);
