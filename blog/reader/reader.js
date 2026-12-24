(() => {
 'use strict';
 const root = document.documentElement;
 const $ = id => document.getElementById(id);
 const media = matchMedia('(prefers-color-scheme: dark)');
 const sm = matchMedia('(max-width: 540px)');
 const articleKey = 'pr-article:' + location.pathname;
 const prefKey = 'pr-reader-1';
 function read(key) { try {return JSON.parse(localStorage.getItem(key))} catch {return null} }
 function save(key,data) { try {localStorage.setItem(key,JSON.stringify(data));return true} catch {return false} }
 function inherited() {try {return localStorage.getItem('pr-theme')} catch {return null}}
 const defaults = () => ({theme:'auto',font:'lora',style:'mag',align:'left',size:sm.matches?18:20,line:170,width:'normal',focus:false});
 const limits = {theme:['auto','paper','light','dark'],font:['lora','classic','manrope','system'],style:['book','mag','plain'],align:['left','justify'],width:['slim','normal','wide']};
 let prefs = defaults();
 const last = read(prefKey) || {};
 if (!last.theme && ['dark','light'].includes(inherited())) last.theme = inherited();
 for(const key in limits) if(limits[key].includes(last[key])) prefs[key]=last[key];
 if (Number.isInteger(last.size) && last.size>=16 && last.size<=30) prefs.size=last.size;
 if (Number.isInteger(last.line) && last.line>=135 && last.line<=210) prefs.line=last.line;
 prefs.focus=last.focus===true;
 function palette(){
   root.dataset.tone = prefs.theme==='auto' ? (media.matches?'dark':'light') : prefs.theme;
 }
 function apply(){
   palette();
   for(const key of ['font','style','align','width','focus']) root.dataset[key]=prefs[key];
   root.style.setProperty('--size',(prefs.size/16)+'rem');
   root.style.setProperty('--line',prefs.line/100);
 }
 apply();
 document.addEventListener('DOMContentLoaded',()=>{
   const all = sel => Array.from(document.querySelectorAll(sel));
   const narrow = matchMedia('(max-width:1000px)');
   const sections=all('article section'), links=all('#outline nav a');
   const points=all('section > *');
   // Optional article-specific hyphenation for browsers without a Russian dictionary.
   const breaks = new Map(($('wordBreaks')?.content.textContent || '').split(/\s+/)
     .map(word=>[word.replaceAll('-',''),word.replaceAll('-','\u00ad')]));
   function alignText(){
     for(const block of all('article section > p,article section > ul > li')){
       const nodes=document.createTreeWalker(block,NodeFilter.SHOW_TEXT);
       while(nodes.nextNode()){
         const node=nodes.currentNode;
         let value=node.data.replaceAll('\u00ad','');
         if(prefs.align==='justify'){
           value=value.replace(/[а-яё]{7,}/gi,word=>{
             const split=breaks.get(word.toLowerCase());
             return split ? word[0]+split.slice(1) : word;
           });
         }
         if(value!==node.data)node.data=value;
       }
     }
   }
   if(prefs.align==='justify')alignText();
   const instant=matchMedia('(prefers-reduced-motion: reduce)');
   const stateKey=articleKey+':last', markKey=articleKey+':pin';
   const header=document.querySelector('header');
   let activePanel=null,trigger=null,toastTimer,segment=0,fraction=0,raf=0,scrollTimer;
   const storageNotice='Браузер не разрешил сохранить настройки';
   function toast(msg){
     $('toast').textContent=msg;clearTimeout(toastTimer);
     toastTimer=setTimeout(()=>$('toast').textContent='',2500);
   }
   function progress(){
     raf=0;
     const max = Math.max(1,root.scrollHeight-innerHeight);
     fraction = Math.min(1,Math.max(0,scrollY/max));
     $('progress').style.transform='scaleX('+fraction+')';
     $('pct').textContent=Math.round(100*fraction)+'%';
     const at=header.offsetHeight+Math.min(innerHeight*.18,140);
     let index=sections.reduce((i,sec,n)=>sec.getBoundingClientRect().top<=at?n:i,0);
     if(max-scrollY<3)index=sections.length-1;
     if(index!==segment){
       links[segment].removeAttribute('aria-current');
       links[index].setAttribute('aria-current','location');
       segment=index;
     }
   }
   // Anchor to the paragraph, so type and measure can change independently.
   function current(){
     const y=header.offsetHeight+24;
     const index=points.findIndex(e=>e.getBoundingClientRect().bottom>y);
     const bbox=points[Math.max(0,index)].getBoundingClientRect();
     if(index===0 && bbox.top>y+24)return {top:true,pct:0};
     return {index,offset:Math.max(-.9,(y-bbox.top)/Math.max(1,bbox.height)),pct:Math.round(fraction*100),section:segment};
   }
   function jump(pos,smooth=false){
     if(!pos)return;
     const bbox=points[pos.index]?.getBoundingClientRect();
     if(!bbox && !pos.top)return;
     const y=pos.top?0:scrollY+bbox.top+(pos.offset||0)*bbox.height-header.offsetHeight-24;
     scrollTo({top:y,behavior:smooth&&!instant.matches?'smooth':'instant'});
   }
   const resume=read(stateKey);
   let offer=!!(resume && resume.pct>2 && resume.pct<99 && points[resume.index] && !location.hash && scrollY<20);
   function dismiss(){offer=false;$('resume').hidden=true}
   function keep(){if(!offer)save(stateKey,current())}
   if(offer){
      $('resume').hidden=false;
      $('continue').textContent='Продолжить с '+resume.pct+'%';
      $('continue').onclick=()=>{dismiss();jump(resume,true)};
      $('resume').querySelector('.close').onclick=()=>{dismiss();keep()};
   }
   addEventListener('scroll',()=>{
     if(!raf)raf=requestAnimationFrame(progress);
     if(offer && scrollY>130)dismiss();
     clearTimeout(scrollTimer);scrollTimer=setTimeout(keep,330);
   },{passive:true});
   addEventListener('pagehide',keep);
   addEventListener('resize',progress);
   new ResizeObserver(progress).observe(document.querySelector('main'));
   function closePanel(focus=false){
     if(!activePanel)return;
     activePanel.classList.remove('open');
     if(activePanel!==$('outline'))activePanel.hidden=true;
     trigger.setAttribute('aria-expanded','false');
     activePanel=null;
     if(focus && trigger.offsetWidth)trigger.focus({preventScroll:true});
   }
   function toggle(id,btn,keyboard){
     let same=activePanel===$(id);
     closePanel();if(same)return;
     activePanel=$(id);trigger=btn;activePanel.hidden=false;
     activePanel.classList.add('open');trigger.setAttribute('aria-expanded','true');
     if(id==='marks')showMark();
     if(id==='outline'){
       const link=links[segment];
       activePanel.scrollTop=link.offsetTop-activePanel.offsetHeight/2+80;
     }
     if(keyboard)activePanel.querySelector('button').focus({preventScroll:true});
   }
   for(const id of ['settingsBtn','tocBtn','markBtn']){
     const btn=$(id);
     btn.onclick=e=>toggle(btn.getAttribute('aria-controls'),btn,e.detail===0);
   }
   all(':is(.panel,aside) .close').forEach(button=>button.onclick=()=>closePanel(true));
   document.addEventListener('pointerdown',e=>{
     if(activePanel && !activePanel.contains(e.target) && !trigger.contains(e.target))closePanel();
   });
   document.addEventListener('keydown',e=>{
      if(!activePanel)return;
      if(e.key==='Escape'){e.preventDefault();closePanel(true)}
      if(e.key==='Tab'){
        const nodes=[...activePanel.querySelectorAll('button,a,input')].filter(n=>n.offsetWidth&&!n.disabled);
        if(!activePanel.contains(document.activeElement)){e.preventDefault();nodes[e.shiftKey?nodes.length-1:0].focus();return}
        if(document.activeElement===nodes[e.shiftKey?0:nodes.length-1]){
          e.preventDefault();nodes[e.shiftKey?nodes.length-1:0].focus();
        }
      }
   });
   narrow.addEventListener('change',()=>closePanel());
   all('a[href^="#"]').forEach(a=>a.onclick=()=>{
     closePanel();dismiss();
   });
   let daytime=root.dataset.tone==='paper'?'paper':'light';
   function refresh(){
     $('size').value=prefs.size;$('sizeNum').value=prefs.size+' px';
     $('line').value=prefs.line;$('lineNum').value=(prefs.line/100).toLocaleString('ru');
     $('line').setAttribute('aria-valuetext',$('lineNum').value);
     $('smaller').disabled=prefs.size===16;$('bigger').disabled=prefs.size===30;
     $('focusMode').checked=prefs.focus;
     all('[data-key] button').forEach(btn=>btn.setAttribute('aria-pressed',String(prefs[btn.parentElement.dataset.key]===btn.dataset.val)));
     const dark=root.dataset.tone==='dark';
     $('themeBtn').querySelector('use').setAttribute('href',dark?'#sun':'#moon');
     $('themeBtn').title=dark?'Светлая тема':'Тёмная тема';
     $('themeBtn').setAttribute('aria-label',$('themeBtn').title);
     if(!dark)daytime=root.dataset.tone;
     progress();
   }
   function change(key,val){
     const anchor=current();
     if(key==='reset')prefs=defaults();else prefs[key]=val;
     if(key==='align'||key==='reset')alignText();
     apply();refresh();
     if(key!=='theme'){
       if(anchor.top && !['focus','reset'].includes(key)){
         $('intro').scrollIntoView({block:'start',behavior:'instant'});
       }else jump(anchor);
     }
     if(!save(prefKey,prefs))toast(storageNotice);
   }
   $('themeBtn').onclick=()=>change('theme',root.dataset.tone==='dark'?daytime:'dark');
   media.addEventListener('change',()=>{palette();refresh()});
   all('[data-key] button').forEach(btn=>btn.onclick=()=>change(btn.parentElement.dataset.key,btn.dataset.val));
   for(const key of ['size','line'])$(key).oninput=e=>change(key,Number(e.target.value));
   $('smaller').onclick=()=>change('size',Math.max(16,prefs.size-1));
   $('bigger').onclick=()=>change('size',Math.min(30,prefs.size+1));
   $('focusMode').onchange=e=>change('focus',e.target.checked);
   $('reset').onclick=()=>change('reset');
   function showMark(){
     const m=read(markKey);
     $('markBtn').classList.toggle('saved',!!m);
     $('markInfo').textContent=m?(links[m.section||0]?.textContent||'Начало')+' · '+m.pct+'%':'Можно вернуться к этому месту на том же устройстве.';
     $('newMark').textContent=m?'Перенести сюда':'Сохранить это место';
     $('gotoMark').hidden=$('removeMark').hidden=!m;
   }
   $('newMark').onclick=()=>{
      const ok=save(markKey,current());closePanel(true);showMark();
      toast(ok?'Закладка сохранена':'Не удалось сохранить закладку');
   };
   $('removeMark').onclick=()=>{save(markKey,null);showMark();closePanel(true);toast('Закладка удалена')};
   $('gotoMark').onclick=()=>{closePanel(true);dismiss();jump(read(markKey),true)};
   $('shareBtn').onclick=async()=>{
     const url=location.href.split('#')[0];
     if(navigator.share){
       try{await navigator.share({title:document.title,url});return}catch(e){if(e.name==='AbortError')return}
     }
     try{await navigator.clipboard.writeText(url);toast('Ссылка скопирована')}
     catch{prompt('Ссылка на статью',url)}
   };
   const count=all('article section:not(#sources) > :is(p,h2,h3,ul,blockquote)').map(e=>e.textContent).join(' ').trim().split(/\s+/).length;
   $('duration').textContent=Math.max(1,Math.ceil(count/210))+' мин чтения';
   refresh();showMark();
   document.fonts.ready.then(progress);
 });
})();
