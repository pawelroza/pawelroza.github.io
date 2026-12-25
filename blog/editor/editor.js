import * as github from './github.js?v=inbox1';
import {keyStore,readKey,listIssues,readIssue} from './inbox.js?v=1';
import {Editor,StarterKit,TNode,Mark,Extension} from './tiptap.js';

const $=id=>document.getElementById(id);
const q=sel=>document.querySelector(sel);
const all=sel=>[...document.querySelectorAll(sel)];
const icons={
 globe:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M3 12h18M12 3Q4 12 12 21Q20 12 12 3',
 download:'M12 2v13m-5-5 5 5 5-5M4 16v5h16v-5',
 panel:'M3 4h18v16H3z M9 4v16',moon:'M21 14A9 9 0 0 1 10 3a9.25 9.25 0 1 0 11 11Z',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
 eye:'M2 12Q12 -3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 share:'M12 14V2m-4.5 4.5L12 2l4.5 4.5M7 10H4v11h16V10h-3',
 plus:'M4 12h16M12 4v16',upload:'M12 2v14m-5-5 5 5 5-5M4 16v5h16v-5',
 drive:'M2 14h20v7H2ZM2 14 5 4h14l3 10M6 17.5h.3M10 17.5h.3',
 undo:'M9 5 3 11l6 6M3 11h11q7 0 7 8',redo:'M15 5l6 6-6 6m6-6H10q-7 0-7 8',
 link:'M10 13a5 5 0 0 0 7 .1l3-3a4.8 4.8 0 0 0-7-7L11 5M14 11a5 5 0 0 0-7-.1l-3 3a4.8 4.8 0 0 0 7 7l2-2',
 list:'M8 5h13M8 12h13M8 19h13M3 5h.3M3 12h.3M3 19h.3',
 num:'M9 6h12M9 12h12M9 18h12M2 4l2-1v6M2 15a2 2 0 0 1 4 0l-4 5h4',
 quote:'M10 5C5 6 3 9 3 15v3h7v-7H6q0-3 4-6ZM21 5c-5 1-7 4-7 10v3h7v-7h-4q0-3 4-6Z',
 photo:'M3 4h18v16H3z M3 16l5-5 5 5 4-4 4 4M16 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
 more:'M5 12h.4m6.6 0h.4m6.6 0h.4',x:'M5 5l14 14m0-14L5 19',back:'M21 12H3m7-7-7 7 7 7',
 desktop:'M2 3h20v14H2zM12 17v4M7 21h10',mobile:'M6 2h12v20H6zM11 19h2',
 file:'M5 2h9l5 5v15H5zM14 2v6h5M9 12h6m-6 4h4',
 wave:'M2 10v4m4-8v12m4-16v20m4-14v8m4-11v14m4-9v4',
 remove:'M3 6h18M9 6V3h6v3m-10 0 1 15h12l1-15M10 10v7m4-7v7',
 copy:'M9 9h12v12H9zM5 16H3V3h13v2',line:'M2 12h20'
};
function icon(name){
 const wrap=document.createElement('template');
 wrap.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[name]+'"/></svg>';
 return wrap.content.firstChild;
}
for(const el of all('[data-icon]')){
 el.prepend(icon(el.dataset.icon));
 if(el.title)el.setAttribute('aria-label',el.title);
}
function el(tag,txt='',cls=''){
 const e=document.createElement(tag);e.textContent=txt;if(cls)e.className=cls;return e;
}
const text=node=>node?.textContent.trim()||'';
const small=matchMedia('(max-width:970px)');
const main=q('main');
function fold(on){document.body.classList.toggle('fold',on);$('toggle').setAttribute('aria-expanded',!on)}
fold(small.matches);
$('toggle').onclick=()=>fold(!document.body.classList.contains('fold'));
$('shade').onclick=()=>fold(true);
small.addEventListener('change',()=>fold(small.matches));
function preference(k,v){
 try{if(v===undefined)return localStorage.getItem('pr-edit-'+k);localStorage.setItem('pr-edit-'+k,v)}catch{}
}
function theme(dark){
 document.documentElement.dataset.tone=dark?'dark':'light';
 $('theme').replaceChildren(icon(dark?'sun':'moon'));
}
theme((preference('tone')||preference('theme')||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'))==='dark');
$('theme').onclick=()=>{theme(document.documentElement.dataset.tone!=='dark');preference('tone',document.documentElement.dataset.tone)};
let timeout;
function toast(message){
 clearTimeout(timeout);$('message').textContent=message;
 timeout=setTimeout(()=>$('message').textContent='',3500);
}
const modal=$('modal'),box=$('content');
let writing=false;
modal.addEventListener('cancel',e=>{if(writing)e.preventDefault()});
modal.addEventListener('close',()=>{if(!modal.open)box.replaceChildren()});
function dialog(title,comment){
 $('modalTitle').textContent=title;box.replaceChildren();
 if(comment)box.append(el('p',comment));
 if(!modal.open)modal.showModal();
}
const close=()=>{if(!writing)modal.close()};
all('.close').forEach(b=>b.onclick=()=>b.closest('dialog').close());
modal.onclick=e=>{if(e.target===modal&&e.clientX<modal.getBoundingClientRect().left)close()};
function action(label,fn,ico,cls='row',parent=box){
 const b=el('button',label,cls);
 if(ico)b.prepend(icon(ico));
 b.onclick=fn;parent.append(b);return b;
}
function field(name,value,placeholder){
 const label=el('label',name),input=el('input');input.value=value;input.placeholder=placeholder||'';
 label.append(input);box.append(label);return input;
}
function fail(msg){box.querySelector('.error')?.remove();box.append(el('p',msg,'error'))}

// Only typed rich-text nodes enter the renderer. Imported scripts and formatting attributes are discarded.
const hrefOK=s=>typeof s==='string'&&/^(https?:\/\/|mailto:|#[\w-]+)/i.test(s);
const imageOK=s=>typeof s==='string'&&/^data:image\/(?:jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(s);
const Link=Mark.create({
 name:'link',inclusive:false,addAttributes:()=>({href:{default:''}}),
 parseHTML:()=>[{tag:'a[href]',getAttrs:a=>hrefOK(a.getAttribute('href'))?{href:a.getAttribute('href')}:false}],
 renderHTML:({HTMLAttributes:a})=>['a',{href:hrefOK(a.href)?a.href:'#',class:a.href.startsWith('#ref')?'cite':null},0]
});
const labels={blind:'Слепое прослушивание',spectrum:'Спектр голоса'};
const Lab=TNode.create({
 name:'lab',group:'block',atom:true,draggable:true,
 addAttributes:()=>({lab:{default:'blind',parseHTML:n=>n.dataset.lab==='spectrum'?'spectrum':'blind'}}),
 parseHTML:()=>[{tag:'div[data-lab]'}],
 renderHTML:({node})=>['div',{'data-lab':node.attrs.lab,class:'block'},labels[node.attrs.lab]]
});
const Photo=TNode.create({
 name:'photo',group:'block',atom:true,draggable:true,
 addAttributes:()=>({src:{default:''},alt:{default:''}}),
 parseHTML:()=>[{tag:'img[src]',getAttrs:n=>imageOK(n.getAttribute('src'))?{}:false}],
 renderHTML:({node})=>['img',{src:imageOK(node.attrs.src)?node.attrs.src:'',alt:node.attrs.alt}]
});
const Anchors=Extension.create({
 name:'anchors',addGlobalAttributes:()=>[{types:['heading','listItem'],attributes:{id:{
 default:null,parseHTML:n=>/^(?:ref\d+|experiment|hamlet|physics|warmup|coffee|result|sources|part-\d+)$/.test(n.id)?n.id:null
 }}}]
});
const kinds=['Ресерч','Экспириенс','Эссе','Пятничный отчёт'];
const fields=['title','subtitle','kind'];
let editor,active,paper,db,docs=[],outline=[],dirty=false,serial=0,flushing=Promise.resolve(),opening=false,photoMode;
const uuid=()=>crypto.randomUUID();
const empty=()=>({id:uuid(),title:'',topic:'',kind:kinds[0],subtitle:'',cover:'',alt:'',content:'<p></p>',path:'',updated:0});
function readArticle(source,path=''){
 const fragment=document.createElement('template');fragment.innerHTML=source;
 const find=s=>fragment.content.querySelector(s), a=find('article');
 if(!a||!find('.hero h1')||!a.querySelector('section'))throw Error('Выберите HTML-файл статьи из читалки.');
 const d=empty();
 d.breaks=find('template#wordBreaks')?.content.textContent||'';
 d.published=!!path&&!find('meta[name=robots][content*="noindex"]');
 d.path=path;d.title=text(find('.hero h1'));d.subtitle=text(find('.hero .deck'));
 const label=text(find('.hero .category'));
 const kind=a.dataset.kind||label;
 if(kinds.includes(kind))d.kind=kind;
 // Keep the original topic in older articles for round-trip compatibility.
 d.topic=a.dataset.topic??(kinds.includes(label)?'':label);
 const photo=find('.hero img'),src=photo?.getAttribute('src');
 d.cover=imageOK(src)?src:src?.endsWith('orator.webp')?'voice':'';
 d.alt=photo?.getAttribute('alt')||'';
 const holder=el('div');
 for(const section of a.querySelectorAll(':scope > section')){
   const h=section.querySelector(':scope > h2');if(h)h.id=section.id;
   for(const lab of section.querySelectorAll('.lab')){
     const block=el('div');block.dataset.lab=lab.id==='spectrum'?'spectrum':'blind';lab.replaceWith(block);
   }
   for(const invalid of section.querySelectorAll('script,style,svg,iframe,object,video,audio,form,template,meta,link,base,embed,source'))invalid.remove();
   for(const node of section.querySelectorAll('*')){
     for(const attr of [...node.attributes]){
       if(!['id','data-lab','alt','href','src','start'].includes(attr.name))node.removeAttribute(attr.name);
     }
     if(node.hasAttribute('src')&&(node.tagName!=='IMG'||!imageOK(node.getAttribute('src'))))node.removeAttribute('src');
   }
   holder.append(...section.children);
 }
 d.content=holder.innerHTML;
 return d;
}
function resizeTitles(){
 for(const id of ['title','subtitle']){
   const e=$(id);e.style.height='auto';e.style.height=(e.scrollHeight+2)+'px';
 }
}
new ResizeObserver(resizeTitles).observe(q('.paper').parentElement);
document.fonts.ready.then(resizeTitles);
function showCover(){
 const image=$('image');$('cover').classList.toggle('empty',!active.cover);
 image.hidden=!active.cover;image.classList.toggle('etch',active.cover==='voice');
 if(active.cover)image.src=active.cover==='voice'?'/blog/reader/orator.webp':active.cover;
 else image.removeAttribute('src');
 image.alt=active.alt;
}
function status(s,cls=''){$('saved').textContent=s;$('saved').className=cls}
function openDB(){
 return new Promise((ok,no)=>{
  const req=indexedDB.open('pr-blog-editor-v1',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('articles',{keyPath:'id'});
  req.onsuccess=()=>ok(req.result);req.onerror=()=>no(req.error);
 });
}
function loadDocs(){
 return new Promise((ok,no)=>{
   const req=db.transaction('articles').objectStore('articles').getAll();
   req.onsuccess=()=>ok(req.result.sort((a,b)=>b.updated-a.updated));req.onerror=()=>no(req.error);
 });
}
function put(record,prev){
 return new Promise((ok,no)=>{
  const tx=db.transaction('articles','readwrite'), store=tx.objectStore('articles');
  const req=store.get(record.id);
  let conflict=false;
  req.onsuccess=()=>{
    conflict=(req.result?.updated||0)!==prev;
    if(conflict){record.id=uuid();record.path='';record.sha='';record.published=false}
    store.put(record);
  };
  tx.oncomplete=()=>ok(conflict);tx.onabort=()=>no(tx.error);
 });
}
function flush(){
 flushing=flushing.then(async()=>{
   if(!dirty||!active||!editor)return true;
   const seq=serial;
   active.content=editor.getHTML();
   for(const key of fields)active[key]=$(key).value;
   const rec={...active,updated:Math.max(Date.now(),active.updated+1)};
   if(!db){status('В памяти вкладки','error');return false}
   try{
    const fork=await put(rec,active.updated);
    if(fork){
      active.id=rec.id;active.path='';active.sha='';active.published=false;showNotice();preference('active',rec.id);
      toast('Статья изменилась в другой вкладке. Ваши правки сохранены в копии.');
    }
    active.updated=rec.updated;
    if(seq===serial){dirty=false;status('Сохранено','ok')}
    renderDocs();return true;
   }catch{status('Не сохранено','error');return false}
 });
 return flushing;
}
let saveTimer;
function changed(){
 if(!opening&&active)active.modified=true;
 markDirty();
}
function markDirty(){
 if(opening)return;
 serial++;dirty=true;status('Сохраняю…');
 clearTimeout(saveTimer);saveTimer=setTimeout(flush,350);
 updateOutline();
}
function renderDocs(){
 showInbox();
 $('docs').replaceChildren();
 for(const d of docs){
   const b=action('',async()=>{if(d.id!==active.id)await switchTo(d);if(small.matches)fold(true)},'file','doc'+(d===active?' active':''),$('docs'));
   const s=el('span');s.append(el('b',d.title||'Без названия'),el('small',d.kind+' · '+(d.published?(d.modified?'Есть правки':'Опубликовано'):d.updated?new Date(d.updated).toLocaleDateString('ru-RU',{day:'numeric',month:'short'}):'Черновик')));
   b.append(s);
 }
}
function highlight(){
 const pos=main.getBoundingClientRect().top+140;
 let idx=0;outline.forEach((s,i)=>{if(s.getBoundingClientRect().top<=pos)idx=i});
 [...$('outline').children].forEach((n,i)=>n.classList.toggle('here',i===idx));
}
main.onscroll=highlight;
function updateOutline(){
 if(!editor)return;
 outline=[q('.intro'),...all('.tiptap > h2')];
 const list=$('outline');list.replaceChildren();
 outline.forEach((n,i)=>{
   const b=action('',()=>{n.scrollIntoView({block:'start'});if(small.matches)fold(true)},null,'',$('outline'));
   b.append(el('span',i?text(n)||'Новый раздел':'Начало'));
 });
 highlight();
 const words=editor.getText().match(/\S+/g)?.length||0;
 const name=words%10===1&&words%100!==11?'слово':words%10>=2&&words%10<=4&&!(words%100>=12&&words%100<=14)?'слова':'слов';
 $('counts').textContent=words+' '+name+'  ·  '+Math.max(1,Math.ceil(words/210))+' мин чтения';
}
function toolbar(){
 if(!editor)return;
 for(const b of all('[data-cmd]')){
   const cmd=b.dataset.cmd;
   if(['undo','redo'].includes(cmd))b.disabled=!editor.can()[cmd]();
   else if(!['img','insert'].includes(cmd))b.setAttribute('aria-pressed',String(editor.isActive(cmd)));
 }
 $('style').value=editor.isActive('heading')?String(editor.getAttributes('heading').level):'p';
}
async function switchTo(d,create=false){
 if(opening)return;
 if(active&&dirty&&!(await flush())&&db){toast('Скачайте файл перед сменой статьи.');return}
 opening=true;
 if(create)docs.unshift(d);
 active=d;
 if(editor)editor.destroy();
 for(const key of fields)$(key).value=d[key];
 showCover();
 editor=new Editor({
  element:$('body'),extensions:[StarterKit.configure({link:false,heading:{levels:[2,3]},codeBlock:false,code:false,trailingNode:false}),Lab,Photo,Link,Anchors],
  content:d.content,
  editorProps:{attributes:{'aria-label':'Текст статьи',role:'textbox','aria-multiline':'true',spellcheck:'true'},scrollMargin:{top:80,bottom:70,left:0,right:0},
  handleClick:(view,pos,e)=>{if(e.target.closest('a'))e.preventDefault()}},
  onUpdate:changed,onTransaction:toolbar
 });
 opening=false;preference('active',d.id);resizeTitles();main.scrollTop=0;renderDocs();updateOutline();toolbar();
 if(small.matches)fold(true);
 status(db?'Сохранено':'В памяти вкладки',db?'ok':'error');
 showNotice();
 if(create){markDirty();await flush()}
}
for(const key of fields)$(key).oninput=()=>{resizeTitles();changed()};
$('title').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('subtitle').focus()}};
$('subtitle').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();editor.commands.focus('start')}};
window.addEventListener('beforeunload',e=>{if(dirty||writing){flush();e.preventDefault();e.returnValue=''}});
document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()});
$('new').onclick=async()=>{await switchTo(empty(),true);$('title').focus()};
$('import').onclick=()=>$('loadfile').click();
$('loadfile').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;e.target.value='';
 try{await switchTo(readArticle(await file.text()),true)}catch{toast('Нужен HTML-файл из этой читалки.')}
};


function linkDialog(){
 const a=editor.getAttributes('link'),has=editor.isActive('link');
 dialog('Ссылка');
 const url=field('Адрес',a.href||'','https://…');
 const label=editor.state.selection.empty&&!has?field('Текст ссылки','','Подпись'):null;
 const bar=el('div','','actions');box.append(bar);
 const apply=()=>{
   let href=url.value.trim();
   if(/^www\./i.test(href))href='https://'+href;
   if(!hrefOK(href))return fail('Введите адрес с https://, mailto: или #.');
   close();
   if(label)editor.chain().focus().insertContent({type:'text',text:label.value||href,marks:[{type:'link',attrs:{href}}]}).run();
   else editor.chain().focus().extendMarkRange('link').setMark('link',{href}).run();
 };
 action('Применить',apply,null,'blue pill',bar);
 if(has)action('Убрать ссылку',()=>{close();editor.chain().focus().extendMarkRange('link').unsetMark('link').run()},null,'',bar);
 url.onkeydown=e=>{if(e.key==='Enter')apply()};url.focus();
}
function choose(mode){photoMode=mode;close();$('picture').click()}
$('picture').onchange=e=>{
 const file=e.target.files[0];if(!file)return;e.target.value='';
 if(file.size>5*1024*1024){toast('Выберите картинку до 5 МБ.');return}
 const target=active,mode=photoMode;
 const reader=new FileReader();
 reader.onload=async()=>{
   if(!imageOK(reader.result))return toast('Выберите файл PNG, JPEG или WebP.');
   const img=new Image();img.src=reader.result;
   try{await img.decode()}catch{return toast('Не удалось открыть картинку.')}
   if(active!==target)return;
   if(mode==='cover'){active.cover=reader.result;active.alt='';showCover();changed()}
   else editor.chain().focus().insertContent({type:'photo',attrs:{src:reader.result,alt:''}}).run();
 };
 reader.readAsDataURL(file);
};
$('cover').onclick=()=>{
 dialog('Обложка');
 action('Выбрать изображение',()=>choose('cover'),'photo');
 if(active.cover!=='voice')action('Вернуть иллюстрацию с оратором',()=>{active.cover='voice';active.alt='Античный оратор и звуковая волна';close();showCover();changed()},'undo');
 if(active.cover){
  action('Убрать обложку',()=>{active.cover='';active.alt='';close();showCover();changed()},'remove');
  const alt=field('Описание для экранного диктора',active.alt);
  action('Сохранить',()=>{active.alt=alt.value;showCover();changed();close()},null,'pill blue');
 }
};
function insert(){
 dialog('Вставить в текст');
 action('Изображение',()=>choose('body'),'photo');
 action('Разделитель',()=>{close();editor.chain().focus().setHorizontalRule().run()},'line');
 action('Ссылка',linkDialog,'link');
 box.append(el('hr'));
 for(const [lab,label] of Object.entries(labels)){
  const exists=!!q('.tiptap [data-lab="'+lab+'"]');
  const b=action(label+(exists?' · уже в статье':''),()=>{
    close();editor.chain().focus().insertContent({type:'lab',attrs:{lab}}).run();
  },'wave');b.disabled=exists;
 }
 box.append(el('p','Интерактивные блоки работают в режиме просмотра.','help'));
}
for(const button of all('[data-cmd]')){
 const command=button.dataset.cmd;button.setAttribute('aria-label',button.title);
 button.onmousedown=e=>e.preventDefault();
 button.onclick=()=>{
  if(command==='link')return linkDialog();
  if(command==='img')return choose('body');
  if(command==='insert')return insert();
  const fn=['undo','redo'].includes(command)?command:'toggle'+command[0].toUpperCase()+command.slice(1);
  editor.chain().focus()[fn]().run();
 };
}
$('style').onchange=e=>{
 const level=Number(e.target.value);
 if(level)editor.chain().focus().setHeading({level}).run();
 else editor.chain().focus().setParagraph().run();
};
document.addEventListener('keydown',async e=>{
 if(!editor||modal.open||$('view').open)return;
 if(e.key==='Escape'&&small.matches)fold(true);
 if(!(e.ctrlKey||e.metaKey))return;
 if(e.code==='KeyS'){e.preventDefault();toast(await flush()&&db?'Сохранено в этом браузере':'Скачайте HTML для сохранения')}
 if(e.code==='KeyK'&&editor.isFocused){e.preventDefault();linkDialog()}
});
async function fetchArticle(){
 const r=await fetch('/blog/reader/',{cache:'no-store'});
 if(!r.ok)throw Error('Не удалось открыть статью.');
 const html=await r.text();
 return {...readArticle(html,'reader/index.html'),sha:await github.version(html)};
}
$('options').onclick=()=>{
 dialog('Статья');
 action('Создать копию',async()=>{close();await flush();await switchTo({...active,id:uuid(),title:$('title').value+' — копия',path:'',sha:'',published:false,updated:0},true)},'copy');
 if(active.path){
  external('Открыть страницу ↗',github.address(active.path),'row');
  action('Открыть версию с сайта отдельной копией',()=>openOnline(active.path),'globe');
  action('Сравнить с версией на сайте',()=>compareOnline(),'list');
 }
 action('Экспорт HTML',()=>$('export').onclick(),'download');
 if(github.connected())action('Отключить GitHub',()=>{github.disconnect();close();toast('Токен удалён из памяти вкладки')},'x');
 action('Удалить местный черновик',()=>{
   dialog('Удалить черновик?','Удалится только копия в этом браузере. Статья на сайте останется без изменений.');
   action('Удалить',async()=>{
     await flush();
     if(db){
       try{await new Promise((ok,no)=>{
         const tx=db.transaction('articles','readwrite'), store=tx.objectStore('articles'),get=store.get(active.id);
         get.onsuccess=()=>{if(get.result?.updated!==active.updated)tx.abort();else store.delete(active.id)};
         tx.oncomplete=ok;tx.onabort=no;
       })}catch{return fail('Не удалось удалить эту версию. Обновите страницу.')}
     }
     close();docs=docs.filter(d=>d!==active);dirty=false;await switchTo(docs[0]||empty(),!docs.length);
   },'remove','danger');
   action('Отмена',close);
 },'remove','danger');
};

// Compile the editor schema into a copy of the reader. Never execute an imported page.
function compose(preview=false,asFinal=false){
 if(/github_pat_[a-z0-9_]{12,}/i.test(editor.getHTML()+fields.map(k=>$(k).value).join(' ')+active.alt))
   throw Error('В статье найден текст, похожий на токен GitHub. Удалите его перед продолжением.');
 const doc=new DOMParser().parseFromString(paper.shell,'text/html');
 const find=s=>doc.querySelector(s), art=find('article'),foot=find('footer'),nav=find('nav');
 const title=$('title').value.trim()||'Без названия',deck=$('subtitle').value.trim(),kind=$('kind').value;
 const base=preview?location.origin:'https://pavelrozanov.com';
 doc.title=title+' · Блог Павла Розанова';
 find('meta[name=description]').content=deck;
 if(asFinal)find('meta[name=robots]').remove();
 for(const a of doc.querySelectorAll('script[src],link[href]')){
   const attr=a.tagName==='SCRIPT'?'src':'href';
   a.setAttribute(attr,new URL(a.getAttribute(attr),base+'/blog/reader/').href);
 }
 if(preview)find('#shareBtn').removeAttribute('title');
 find('.category').textContent=kind;
 const h=find('h1');h.textContent=title;
 if(title==='А рот ты размял?'){h.textContent='А рот ты ';h.append(el('span','размял?'))}
 find('.deck').textContent=deck;if(!deck)find('.deck').remove();
 const photo=find('.hero img');
 if(active.cover){photo.src=active.cover==='voice'?base+'/blog/reader/orator.webp':active.cover;photo.alt=active.alt;
  if(active.cover!=='voice')photo.setAttribute('style','mix-blend-mode:normal;filter:none;height:auto');}
 else {photo.remove();find('.hero').classList.add('no-art')}
 if(asFinal){
  const meta=find('.meta');
  meta.lastChild.remove();meta.lastElementChild.remove();
 }
 art.dataset.kind=kind;
 if(active.topic)art.dataset.topic=active.topic;
 art.setAttribute('aria-label',title);
 const style=el('style', '.hero h1,.hero .deck,.hero .category{overflow-wrap:anywhere}.hero.no-art{display:block}.no-art .headline{display:block}article section img{max-width:100%;height:auto;display:block;margin:1.5em auto}article section a:not(.cite){color:var(--blue);text-decoration:underline;text-underline-offset:.2em}article section hr{border:0;border-bottom:1px solid var(--hair);margin:2em 0}article li>p,article blockquote>p{margin:0}article blockquote>p{font:inherit}article section{overflow-wrap:anywhere}.hero .meta{flex-wrap:wrap}'+(title.length>20?'.hero h1{font-size:clamp(34px,5vw,71px);line-height:1.02}':'')+(preview?'#shareBtn{display:none}':''));
 doc.head.append(style);
 const chunks=el('div');chunks.innerHTML=editor.getHTML();
 if(chunks.querySelector(':scope > * [data-lab]'))throw Error('Перенесите интерактивный блок из списка или цитаты в отдельный абзац.');
 let section,ix=0;const labs=new Set(),used=new Set();
 function add(id,name){
   if(!id||used.has(id))do{id='part-'+(++ix)}while(used.has(id));
   used.add(id);section=el('section');section.id=id;section.setAttribute('aria-label',name);
   const item=el('a',name);item.setAttribute('href','#'+id);
   if(!nav.children.length)item.setAttribute('aria-current','location');
   nav.append(item);art.insertBefore(section,foot);
 }
 for(let node of [...chunks.children]){
   if(node.matches('h2')){
     const id=node.id||(text(node).toLowerCase()==='источники'?'sources':'');
     node.removeAttribute('id');add(id,text(node)||'Новый раздел');
   }else if(!section)add('intro','Вместо вступления');
   if(node.matches('h3')&&text(node)==='Скороговорки'&&!used.has('tongue-twisters')){
     node.id='tongue-twisters';used.add(node.id);
     node.style.scrollMarginTop='calc(var(--bar) + 22px)';
   }
   if(node.dataset.lab){
     const key=node.dataset.lab;
     if(!Object.hasOwn(labels,key)||labs.has(key))throw Error('В статье должен быть только один блок каждого опыта.');
     labs.add(key);
     const t=el('template');t.innerHTML=paper[key];node=t.content.firstElementChild;
   }
   if(node.matches('blockquote,ol,ul'))for(const p of node.querySelectorAll('p:only-child'))p.replaceWith(...p.childNodes);
   for(const li of node.querySelectorAll('li[id]')){
     if(used.has(li.id))li.removeAttribute('id');else used.add(li.id);
   }
   section.append(node);section.append('\n');
 }
 if(!section){add('intro','Начало');section.append(el('p'))}
 // The existing reader uses #intro when the reader changes typography at the top.
 if(!find('#intro'))art.firstElementChild.firstElementChild.id='intro';
 find('.skip').setAttribute('href',nav.firstElementChild.getAttribute('href'));
 const labScript=find('script[defer]');
 if(!labs.size)labScript.remove();else if(labs.size===1)labScript.src=base+'/blog/editor/labs.js';
 if(active.breaks){const words=el('template');words.id='wordBreaks';words.content.append(document.createTextNode(active.breaks));doc.body.append(words)}
 return '<!doctype html>\n'+doc.documentElement.outerHTML;
}
$('preview').onclick=()=>{
 try{
   $('frame').srcdoc=compose(true,true);$('view').showModal();
 }catch(e){toast(e.message)}
};
$('view').onclose=()=>{$('frame').removeAttribute('srcdoc')};
$('frame').onload=()=>{
 const sub=$('frame').contentDocument;
 if(!sub||!$('view').open)return;
 sub.addEventListener('click',e=>{
   const a=e.target.closest('a');if(!a)return;
   const href=a.getAttribute('href');e.preventDefault();
   if(href.startsWith('#'))sub.getElementById(href.slice(1))?.scrollIntoView();
   else if(href==='/blog/'||hrefOK(href))window.open(href,'_blank','noopener,noreferrer');
 });
};
for(const id of ['desk','mobile'])$(id).onclick=()=>{
 $('view').classList.toggle('narrow',id==='mobile');
 for(const k of ['desk','mobile'])$(k).setAttribute('aria-pressed',String(k===id));
};
function download(source,filename){
 const url=URL.createObjectURL(new Blob([source],{type:'text/html;charset=utf-8'}));
 const a=el('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),4000);
}
$('export').onclick=()=>{
 dialog('Экспорт статьи','Черновик хранится в этом браузере. Чтобы продолжить на другом устройстве, скачайте HTML и откройте его там в редакторе.');
 const path=field('Путь внутри blog/',active.path||'article-'+active.id.slice(0,8)+'.html');
 const final=el('input');final.type='checkbox';
 const wrap=el('label',' Убрать отметку «Черновик» и разрешить индексацию');wrap.prepend(final);box.append(wrap);
 const line=el('div','','actions');box.append(line);
 const make=()=>{
  if(!/^(?:[a-z0-9][a-z0-9_-]*\/)?[a-z0-9][a-z0-9_-]*\.html$/.test(path.value)||path.value.startsWith('editor/')||path.value==='index.html')throw Error('Используйте имя вроде voice.html или voice/index.html.');
  if(final.checked&&!$('title').value.trim())throw Error('Укажите название статьи.');
  return compose(false,final.checked);
 };
 action('Скачать HTML',()=>{try{download(make(),path.value.split('/').pop())}catch(e){fail(e.message)}},'upload','pill blue',line);
 action('Вручную через GitHub',async()=>{
   let body;
   try{body=make()}catch(e){return fail(e.message)}
   const file=path.value;
   const editing=file===active.path;
   const root='https://github.com/pawelroza/pawelroza.github.io/';
   let copied=false;
   try{await navigator.clipboard.writeText(body);copied=true}catch{}
   dialog('Публикация через GitHub',(copied?'Код статьи скопирован. ':'Скопируйте код из поля ниже. ')+(editing?'Проверьте текущий текст на GitHub, замените его скопированным кодом и проверьте изменения. ':'Вставьте код в новый файл. Если файл уже существует, откройте его на GitHub в режиме редактирования. ')+'Подтвердите изменения кнопкой Commit changes. До этого сайт останется прежним.');
   if(!copied){
    const t=el('textarea');t.value=body;t.readOnly=true;t.style.cssText='height:90px;overflow:auto;font:12px monospace';box.append(t);t.select();
   }
   const a=el('a',editing?'Открыть редактор GitHub':'Создать файл на GitHub','pill blue');
   a.href=root+(editing?'edit/main/blog/'+file:'new/main/blog?filename='+encodeURIComponent(file));
   a.target='_blank';a.rel='noopener noreferrer';box.append(a,el('p','Файл на сайте — blog/'+file,'help'));
 },'share','pill',line);
 box.append(el('p','Ручной экспорт не обновляет каталог. Для автоматического добавления в блог используйте кнопку публикации в редакторе.','help'));
};
// Article publishing. Drafts remain in IndexedDB and never include the credential.
const readerPath='reader/index.html';
function external(label,url,cls='textlink',parent=box){
 const a=el('a',label,cls);
 a.href=url;a.target='_blank';a.rel='noopener noreferrer';parent.append(a);return a;
}
function showNotice(){
 for(const button of [$('publish'),$('publishPreview')]){
   button.lastChild.textContent=active?.published?'Обновить':'Опубликовать';
 }
 const bar=$('notice');
 bar.replaceChildren();bar.hidden=true;
 if(!active?.path||!github.validPath(active.path))return;
 const doc=active,path=doc.path,sha=doc.sha;
 function notify(message){
  if(active!==doc||doc.sha!==sha||doc.path!==path)return;
  bar.replaceChildren(el('span',message));
  action('Сравнить',compareOnline,null,'soft',bar);
  const x=action('',()=>bar.hidden=true,'x','',bar);x.setAttribute('aria-label','Скрыть');
  bar.hidden=false;
 }
 if(!sha)return notify('Это черновик из прежней версии редактора. Проверьте, что изменилось на сайте.');
 // Check the served page only. A deployment can lag behind a successful commit.
 if(doc.sentAt&&Date.now()-doc.sentAt<180000)return;
 fetch(new URL(github.address(path)).pathname,{cache:'no-store'}).then(async r=>{
   if(r.ok&&await github.version(await r.text())!==sha)notify('На сайте другая версия. Ваш черновик сохранён отдельно.');
 }).catch(()=>{});
}
function busyLine(message){
 const line=el('p',message,'help');line.setAttribute('role','status');box.append(line);return line;
}
async function openOnline(path){
 dialog('Загрузка статьи');
 const pending=busyLine('Открываем последнюю версию…');
 try{
  const {html,sha}=await github.remote(path);
  const doc=readArticle(html,path);doc.sha=sha;
  if(!pending.isConnected||!modal.open)return;
  close();await switchTo(doc,true);
  toast('Версия с сайта открыта отдельной копией');
 }catch(e){if(pending.isConnected){pending.remove();fail(e.message);action('Повторить',()=>openOnline(path))}}
}
$('online').onclick=async()=>{
 dialog('На сайте','Откройте свежую версию отдельной копией. Локальные правки сохранятся.');
 const line=busyLine('Получаем список…');
 try{
  const items=await github.catalog();
  if(!line.isConnected||!modal.open)return;
  line.remove();
  for(const {path,sha} of items){
   const current=docs.find(d=>d.path===path&&d.sha===sha&&!d.modified);
   const name=current?.title||(path===readerPath?'А рот ты размял?':path.replace(/(\/index)?\.html$/,'').replace(/-/g,' '));
   const b=action('',()=>openOnline(path),'file','row');
   const label=el('span');label.append(el('b',name),el('small',new URL(github.address(path)).pathname));b.append(label);
  }
  if(!items.length)box.append(el('p','Статей пока нет.'));
 }catch(e){
  if(!line.isConnected)return;
  line.remove();fail(e.message);action('Повторить',()=> $('online').onclick());
 }
};

function differences(online,local,parent=box){
 function lines(html){
  const root=el('template');root.innerHTML=html;
  const nodes=[...root.content.querySelectorAll('.hero h1,.hero .deck,.hero .category,article section > *')];
  return nodes.flatMap(n=>{
   if(n.matches('img'))return ['[Изображение]'];
   if(n.matches('.lab'))return [labels[n.id]||'Интерактивный блок'];
   if(n.matches('ul,ol'))return [...n.children].map(text);
   return [text(n)];
  }).filter(Boolean);
 }
 const a=lines(online),b=lines(local);
 function missing(a,b){
  const remain=new Map();
  for(const line of b)remain.set(line,(remain.get(line)||0)+1);
  return a.filter(line=>{
    if(!remain.get(line))return true;
    remain.set(line,remain.get(line)-1);return false;
  });
 }
 const diff=el('div','','diff');
 for(const [title,values] of [['Только на сайте',missing(a,b)],['Только в черновике',missing(b,a)]]){
  if(!values.length)continue;
  diff.append(el('b',title));
  for(const value of values)diff.append(el('p',value));
 }
 if(!diff.children.length)diff.append(el('p','Различий в тексте абзацев не найдено.'));
 parent.append(diff,el('p','Сравнение учитывает текст абзацев. Проверьте отдельно порядок, оформление, ссылки и картинки.','help'));
}
async function compareOnline(){
 dialog('Сравнение версий');
 const pending=busyLine('Проверяем статью…');
 try{
  const latest=await github.remote(active.path);
  if(!pending.isConnected||!modal.open)return;
  const local=compose();pending.remove();
  differences(latest.html,local);
  // Offer a narrow migration for the placeholder in early copies of the voice article.
  const source=el('template');source.innerHTML=latest.html;
  const items=[...source.content.querySelectorAll('#tongue-twisters ~ ul:first-of-type > li')].map(text);
  let start=null,end=null;
  editor.state.doc.forEach((node,pos)=>{
   if(node.type.name==='blockquote'&&node.textContent.trim()==='СЮДА ВСТАВИТЬ СКОРОГОВОРКИ'){
    start=pos;end=pos+node.nodeSize;
   }
  });
  if(active.path===readerPath&&items.length&&start!==null){
   action('Заменить заглушку скороговорками с сайта',()=>{
    const list={type:'bulletList',content:items.map(item=>({type:'listItem',content:[
     {type:'paragraph',content:[{type:'text',text:item}]}
    ]}))};
    close();editor.chain().focus().insertContentAt({from:start,to:end},list).run();
    toast('Скороговорки добавлены в черновик');
   },'plus','row');
  }
  external('Открыть страницу',github.address(active.path));
  action('Открыть свежую копию',()=>openOnline(active.path),'file','row');
  action('К черновику',close,'back','row');
 }catch(e){if(pending.isConnected){pending.remove();fail(e.message)}}
}
function connect(parent){
 const wrap=el('div','','connect');parent.append(wrap);
 if(github.connected()){
  wrap.append(el('span','GitHub подключён в этой вкладке'));
  action('Отключить',()=>{github.disconnect();wrap.remove();connect(parent)},null,'textlink',wrap);
  return;
 }
 const label=el('label','Токен GitHub');
 const input=el('input');input.type='password';input.autocomplete='off';input.spellcheck=false;input.autocapitalize='none';
 input.id='accessKey';input.placeholder='github_pat_…';label.append(input);wrap.append(label);
 const help=el('details');help.append(el('summary','Как получить токен?'));
 help.append(el('p','На GitHub выберите Only select repositories → pawelroza.github.io. В разделе Repository permissions проверьте Contents → Read and write. Нажмите Generate token и вставьте его в поле выше.'));
 external('Создать токен на GitHub ↗','https://github.com/settings/personal-access-tokens/new?name=Pavel+Rozanov+Blog&target_name=pawelroza&expires_in=30&contents=write','textlink',help);
 wrap.append(help,el('p','Токен отправляется только в GitHub и хранится в памяти вкладки до перезагрузки.','help'));
}
function result(path,sha,saved){
 dialog('Изменения отправлены');
 const state=busyLine('GitHub принял статью. Ждём обновления страницы…');
 const url=github.address(path);
 const link=external(url.replace('https://',''),url,'url');
 external('Открыть блог ↗','/blog/');
 const actions=el('div','','actions');box.append(actions);
 action('Скопировать ссылку',async e=>{
  const b=e.currentTarget;
  try{await navigator.clipboard.writeText(url);b.textContent='Скопировано'}catch{
   const range=document.createRange();range.selectNodeContents(link);
   getSelection().removeAllRanges();getSelection().addRange(range);
   b.textContent='Скопируйте выделенную ссылку';
  }
 },'copy','pill blue',actions);
 action('Готово',close,null,'pill',actions);
 if(!saved)fail('Статья отправлена, но обновить местный черновик не удалось. Скачайте его в HTML.');
 let attempts=0;
 async function check(){
  if(!state.isConnected||!modal.open)return;
  try{
   const r=await fetch(new URL(url).pathname,{cache:'no-store'});
   if(r.ok&&await github.version(await r.text())===sha){
    if(!state.isConnected||!modal.open)return;
    $('modalTitle').textContent='Статья опубликована';
    state.textContent='Страница обновилась. Ссылкой можно делиться.';return;
   }
  }catch{}
  if(++attempts<13)setTimeout(check,7000);
  else state.textContent='GitHub принял изменения. Страница ещё не обновилась. Проверьте её по ссылке чуть позже.';
 }
 setTimeout(check,4500);
}
function warning(parent,message){
 const label=el('label','','confirm');
 const input=el('input');input.type='checkbox';
 label.append(input,el('span',message));parent.append(label);return input;
}
function publication(){
 if(top!==self){dialog('Откройте редактор в отдельной вкладке');external('Открыть редактор','https://pavelrozanov.com/blog/editor/');return}
 const title=$('title').value.trim(),updating=!!active.path;
 if(!title||!editor.getText().trim()){
  const needsTitle=!title;
  dialog('Статья не готова',needsTitle?'Укажите название статьи.':'Добавьте текст статьи.');
  action('Вернуться к статье',()=>{close();if(needsTitle)$('title').focus();else editor.commands.focus('end')},'back','pill blue');return;
 }
 if(updating&&!github.validPath(active.path)){dialog('Проверьте адрес','Откройте статью из раздела «На сайте».');return}
 let html;
 try{html=compose(false,true)}catch(e){dialog('Проверьте статью',e.message);return}
 dialog(active.published?'Обновить статью':'Публикация');
 const card=el('div','','review');
 const info=el('div');info.append(el('b',title),el('small',$('kind').value+' · '+$('counts').textContent));
 if(active.cover){const photo=el('img');photo.src=$('image').src;photo.alt='';card.append(photo)}
 card.append(info);box.append(card);
 let slug;
 const path=()=>updating?active.path:slug.value.trim()+'/index.html';
 const link=el('div','','url');
 if(!updating){
  slug=field('Адрес статьи',github.slug(title),'nazvanie-stati');slug.id='slug';
  slug.autocapitalize='none';slug.spellcheck=false;slug.maxLength=80;
  slug.oninput=()=>{
   slug.value=slug.value.toLowerCase();
   link.textContent=github.validPath(path())&&slug.value.trim()!=='reader'?github.address(path()).slice(8):'Используйте латинские буквы, цифры и дефис.';
  };
  slug.oninput();
 }else link.textContent=github.address(path()).slice(8);
 box.append(link);
 const notes=editor.getText().split(/\n+/).filter(t=>/сюда вставить|придумать итоги|\bTODO\b|\bFIXME\b|\[заглушка\]/i.test(t));
 const confirmations=[];
 if(notes.length){
  const alert=el('div','','warning');
  alert.append(el('b','Похоже, осталась заметка для себя'));
  for(const note of notes)alert.append(el('p',note.slice(0,200)));
  action('К заметке',()=>{
    close();
    const target=all('.tiptap p,.tiptap h2,.tiptap h3,.tiptap li').find(n=>n.textContent.includes(notes[0].trim()));
    target?.scrollIntoView({block:'center'});
    if(target)editor.commands.focus(editor.view.posAtDOM(target,0));
  },'back','textlink',alert);
  confirmations.push(warning(alert,'Оставить заметки в опубликованной статье'));
  box.append(alert);
 }
 const comparison=el('div');box.append(comparison);
 const access=el('div');box.append(access);connect(access);
 box.append(el('p','Статья появится в блоге и будет доступна для поисковых систем.','help'));
 const error=el('div');error.setAttribute('role','alert');box.append(error);
 const row=el('div','','actions');box.append(row);
 const label=active.published?'Обновить на сайте':'Опубликовать';
 const submit=action(label,send,'share','pill blue',row);
 const cancel=action('Отмена',close,null,'pill',row);
 const status=el('p','','help');box.append(status);
 let prior='',busy=false;
 function available(){
  submit.disabled=busy||confirmations.some(input=>!input.checked);
 }
 comparison.onchange=available;confirmations.forEach(input=>input.onchange=available);
 function lock(on){
  writing=on;busy=on;available();
  for(const node of [cancel,modal.querySelector('.close'),slug,...confirmations,...access.querySelectorAll('input,button'),...box.querySelectorAll('.textlink, .warning button')]){
   if(node)node.disabled=on;
  }
 }
 async function inspect(){
  busy=true;available();status.textContent='Сверяем версию с GitHub…';
  comparison.replaceChildren();
  try{
   const fresh=await github.remote(active.path);
   if(!comparison.isConnected||!modal.open)return;
   readArticle(fresh.html,active.path);
   prior=fresh.sha;
   if(html===fresh.html){
    status.textContent='Эта версия уже есть на GitHub.';
    external('Открыть статью ↗',github.address(active.path),'textlink',comparison);
    access.hidden=true;return;
   }
   if(!active.sha||prior!==active.sha){
    const warn=el('div','','warning');
    warn.append(el('b',active.sha?'На сайте есть другая версия':'Проверьте старый черновик'));
    const group=el('details');group.open=true;group.append(el('summary','Сравнение с черновиком'));
    differences(fresh.html,html,group);
    warn.append(group);
    action('Открыть свежую копию',()=>openOnline(active.path),'file','textlink',warn);
    confirmations.push(warning(warn,'Я проверил различия и хочу заменить версию на сайте этим черновиком'));
    comparison.append(warn);
   }
   status.textContent='';busy=false;available();
  }catch(e){
   if(!comparison.isConnected)return;
   status.textContent='';
   comparison.append(el('p',e.code===404?'Исходный файл не найден. Создайте копию статьи с новым адресом.':e.message,'error'));
   action('Повторить проверку',inspect,null,'textlink',comparison);
  }
 }
 if(updating)inspect();else available();
 async function send(){
  if(busy||writing||confirmations.some(input=>!input.checked))return;
  error.replaceChildren();
  const destination=path();
  if(!github.validPath(destination)||(!updating&&destination===readerPath)){
   error.append(el('p','Выберите свободный адрес из латинских букв, цифр и дефисов.','error'));slug?.focus();return;
  }
  const input=$('accessKey');
  const token=input?.value.trim();
  if(!github.connected()&&!/^github_pat_[a-zA-Z0-9_]+$/.test(token||'')){
   error.append(el('p','Вставьте fine-grained токен GitHub.','error'));input?.focus();return;
  }
  lock(true);
  status.textContent='Проверяем черновик…';
  const id=active.id;
  try{
   const saved=await flush();
   if(active.id!==id||destination!==(active.path||destination)||updating!==!!active.path)
    throw Error('Черновик изменился в другой вкладке. Откройте публикацию ещё раз.');
   if(!saved&&db)throw Error('Не удалось сохранить черновик. Скачайте резервную копию.');

   if(updating&&!prior)throw Error('Сначала проверьте версию статьи.');
   if(html!==compose(false,true))throw Error('Черновик изменился. Откройте публикацию ещё раз.');
   status.textContent='Обновляем статью и каталог…';
   const sha=await github.publish({path:destination,html,title,previous:prior,token});
   if(input)input.value='';
   Object.assign(active,{path:destination,sha,published:true,modified:false,sentAt:Date.now()});
   markDirty();
   const stored=await flush();
   showNotice();renderDocs();
   lock(false);result(destination,sha,stored);
  }catch(e){
   lock(false);status.textContent='';
   error.append(el('p',e.message,'error'));
   if(!github.connected()&&!$('accessKey')){access.replaceChildren();connect(access)}
   if(e.code===401&&input)input.value='';
   if(updating&&[409,422].includes(e.code)){
    busy=true;available();
    action('Проверить заново',publication,null,'textlink',error);
   }
  }
 }
}
$('publish').onclick=publication;
$('publishPreview').onclick=()=>{$('view').close();publication()};

// Download incoming drafts without changing the open article. Opening an issue
// creates an editable local copy. Subsequent refreshes never replace that copy.
let readerKey=null, incoming=[], checking=false, checkedAt=0, syncState='', pageSize=5;
const issueID=name=>'friday:'+name;
function showInbox(){
 const target=$('incoming');target.replaceChildren();
 const enabled=Boolean(readerKey);
 $('keySetup').hidden=enabled;
 $('checkIssues').hidden=$('forgetKey').hidden=!enabled;
 $('checkIssues').disabled=$('forgetKey').disabled=checking;
 $('inboxStatus').textContent=syncState;
 const pending=incoming.filter(item=>!docs.some(d=>d.id===issueID(item.name)));
 $('toggle').classList.toggle('has-news',pending.length>0);
 for(const item of pending.slice(0,pageSize)){
  const b=action('',async()=>{
   b.disabled=true;
   try{
    const article=item.article||await readIssue(readerKey,item.name);
    const id=issueID(item.name);
    const copy=docs.find(d=>d.id===id);
    if(copy)await switchTo(copy);
    else await switchTo({...empty(),...article,id},true);
   }catch{toast('Не удалось открыть выпуск. Обновите черновики.')}
   finally{b.disabled=false}
  },'file','doc fresh',target);
  const label=el('span');
  label.append(el('b',item.article?.title||'Пятничный отчёт'),el('small',item.article?.subtitle||item.name.slice(0,10).split('-').reverse().join('.')));
  b.append(label);
 }
 if(pending.length>pageSize)action('Показать ещё',()=>{pageSize+=5;showInbox()},null,'soft',target);
 if(enabled&&!checking&&!syncState&&!pending.length)$('inboxStatus').textContent='Новых выпусков нет';
}
async function refreshInbox(force=false){
 if(!readerKey||checking||(!force&&Date.now()-checkedAt<900000))return;
 checking=true;syncState='Проверяю выпуски…';showInbox();
 try{
  const names=await listIssues();
  const next=names.map(name=>incoming.find(i=>i.name===name)||{name});
  const pending=next.filter(item=>!item.article&&!docs.some(d=>d.id===issueID(item.name)));
  const results=await Promise.allSettled(pending.slice(0,5).map(async item=>{
    item.article=await readIssue(readerKey,item.name);
  }));
  incoming=next;checkedAt=Date.now();
  syncState=results.some(r=>r.status==='rejected')?'Не все выпуски загрузились. Повторите проверку.':'';
 }catch{syncState='Нет связи с GitHub. Повторите проверку позже.'}
 finally{checking=false;showInbox()}
}
$('checkIssues').onclick=()=>refreshInbox(true);
$('keySetup').onclick=()=>$('inboxKey').click();
$('inboxKey').onchange=async e=>{
 const file=e.target.files[0];e.target.value='';if(!file)return;
 $('keySetup').disabled=true;
 try{
  if(file.size>8192)throw Error('key');
  readerKey=await readKey(await file.text());
  try{await keyStore(readerKey);$('keyWarning').hidden=true}
  catch{$('keyWarning').hidden=false}
  await refreshInbox(true);
 }catch{syncState='Ключ не подошёл. Выберите Friday-Editor-Key.txt.';showInbox()}
 finally{$('keySetup').disabled=false}
};
$('forgetKey').onclick=async()=>{
 if(checking)return;
 try{await keyStore(null)}
 catch{if($('keyWarning').hidden){toast('Не удалось удалить ключ из браузера');return}}
 readerKey=null;incoming=[];syncState='Ключ удалён. Местные копии остались в этом браузере.';
 $('keyWarning').hidden=true;showInbox();
};
async function initInbox(){
 try{readerKey=await keyStore()}catch{}
 showInbox();
 if(location.hash==='#drafts'){fold(false);$('inbox').scrollIntoView({block:'nearest'})}
 await refreshInbox();
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshInbox()});
 setInterval(()=>{if(!document.hidden)refreshInbox()},1800000);
}

async function init(){
 try{
  paper=await fetch('paper.json?v=blog1').then(r=>r.json());
  try{db=await openDB();docs=await loadDocs()}catch{db=null}
  if(docs.length)await switchTo(docs.find(d=>d.id===preference('active'))||docs[0]);
  else {
    let source;
    try{source=await fetchArticle()}catch{toast('Статья с сайта не загрузилась. Создан пустой черновик.');source=empty()}
    await switchTo(source,true);
  }
  for(const node of all('[inert]'))node.inert=false;
  initInbox().catch(()=>toast('Не удалось подключить черновики.'));
  if(!db)toast('Хранилище недоступно. Скачайте HTML перед выходом.');
 }catch(e){status('Ошибка загрузки','error');toast('Не удалось открыть редактор. Перезагрузите страницу.');console.error(e)}
}
init();
