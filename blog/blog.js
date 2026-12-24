(()=>{
 'use strict';
 const root=document.documentElement;
 const $=id=>document.getElementById(id);
 function get(k){try{return localStorage.getItem(k)}catch{return null}}
 function set(k,v){try{localStorage.setItem(k,v);return true}catch{return false}}
 const dark=matchMedia('(prefers-color-scheme: dark)');
 let tone=get('pr-theme');
 function palette(){
  const night=tone==='dark'||(tone!=='light'&&dark.matches);
  root.dataset.tone=night?'dark':'light';
  if(!$('theme'))return;
  $('theme').querySelector('use').setAttribute('href',night?'#sun':'#moon');
  $('theme').title=night?'Светлая тема':'Тёмная тема';
  $('theme').setAttribute('aria-label',$('theme').title);
 }
 palette();
 dark.addEventListener('change',palette);
 document.addEventListener('DOMContentLoaded',()=>{
  palette();
  $('theme').onclick=()=>{tone=root.dataset.tone==='dark'?'light':'dark';set('pr-theme',tone);palette()};
  const query=$('query'),saved=$('saved'),status=$('status');
  const kinds=[...$('kinds').querySelectorAll('button')];
  const clean=s=>s.toLowerCase().replaceAll('ё','е').replace(/[^a-zа-я0-9]+/g,' ').trim();
  const cards=[...$('list').querySelectorAll('article')].map(node=>{
   const a=node.querySelector('h2 a'),key='pr-later:'+a.pathname;
   const keep=node.querySelector('.keep');
   const words=clean([a.textContent,node.querySelector('p')?.textContent,node.dataset.kind].join(' '));
   const update=()=>{
    const on=get(key)==='1';
    keep.setAttribute('aria-pressed',String(on));
    keep.title=on?'Убрать из «На потом»':'Сохранить на потом';
    keep.setAttribute('aria-label',keep.title+' — '+a.textContent);
    let pct=0;
    try{pct=JSON.parse(get('pr-article:'+a.pathname+':last'))?.pct||0}catch{}
    node.querySelector('.read span').textContent=pct>2&&pct<99?'Читать дальше · '+pct+'%':'Читать статью';
   };
   keep.hidden=false;
   keep.onclick=()=>{
    const remove=get(key)==='1';
    if(!set(key,remove?'0':'1')){status.textContent='Не удалось сохранить статью в браузере.';return}
    update();filter();
    status.textContent=remove?'Статья убрана из отложенных':'Статья сохранена на этом устройстве';
    if(node.hidden)saved.focus();
   };
   return {node,words,key,update};
  });
  let kind='',later=false;
  function filter(){
   const terms=clean(query.value).split(' ');
   let n=0;
   for(const {node,key,words} of cards){
    node.hidden=Boolean((kind&&kind!==node.dataset.kind)||(later&&get(key)!=='1')||!terms.every(t=>words.includes(t)));
    if(!node.hidden)n++;
   }
   for(const k of kinds)k.setAttribute('aria-pressed',String(k.dataset.kind===kind));
   saved.setAttribute('aria-pressed',String(later));
   saved.title=later?'Показать все статьи':'Показать отложенные статьи';
   $('empty').hidden=n!==0;
   if(!n){
    const noSaved=later&&!cards.some(c=>get(c.key)==='1');
    const emptyKind=kind&&!query.value&&!later;
    $('empty').querySelector('h2').textContent=noSaved?'Здесь пока пусто':emptyKind?'Пока нет статей':'Ничего не нашлось';
    $('empty').querySelector('p').textContent=noSaved?'Нажмите на закладку у статьи, чтобы отложить её на этом устройстве.':emptyKind?'В разделе «'+kind+'» ещё нет публикаций.':'Попробуйте другой запрос или выберите «Все».';
   }
   status.textContent='Найдено статей — '+n;
  }
  function refresh(){
   for(const card of cards)card.update();
   filter();
  }
  function reset(){kind='';later=false;query.value='';filter()}
  for(const k of kinds)k.onclick=()=>{kind=k.dataset.kind;filter()};
  saved.onclick=()=>{later=!later;kind='';query.value='';filter()};
  $('reset').onclick=()=>{reset();kinds[0].focus()};
  query.oninput=filter;
  document.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&document.activeElement===query){query.value='';query.blur();filter()}
   if(e.key==='/'&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&document.activeElement!==query){e.preventDefault();query.focus()}
  });
  if(matchMedia('(max-width:740px)').matches)query.placeholder='Поиск';
  document.querySelector('.tools').hidden=false;
  document.querySelector('.filters').hidden=false;
  addEventListener('pageshow',refresh);
  addEventListener('storage',e=>{if(e.key==='pr-theme'){tone=get('pr-theme');palette()}refresh()});
  refresh();
 });
})();
