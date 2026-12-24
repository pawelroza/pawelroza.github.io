import {Editor,StarterKit,TNode,Mark,Extension} from './tiptap.js';

const $=id=>document.getElementById(id);
const q=sel=>document.querySelector(sel);
const all=sel=>[...document.querySelectorAll(sel)];
const icons={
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
function dialog(title,comment){
 $('modalTitle').textContent=title;box.replaceChildren();
 if(comment)box.append(el('p',comment));
 if(!modal.open)modal.showModal();
}
const close=()=>modal.close();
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
const kinds=['Ресерч','Экспириенс','Эссе'];
const fields=['title','subtitle','kind','topic'];
let editor,active,paper,db,docs=[],outline=[],dirty=false,serial=0,flushing=Promise.resolve(),opening=false,photoMode;
const uuid=()=>crypto.randomUUID();
const empty=()=>({id:uuid(),title:'',topic:'',kind:kinds[0],subtitle:'',cover:'',alt:'',content:'<p></p>',path:'',updated:0});
function readArticle(source,path=''){
 const fragment=document.createElement('template');fragment.innerHTML=source;
 const find=s=>fragment.content.querySelector(s), a=find('article');
 if(!a||!find('.hero h1')||!a.querySelector('section'))throw Error('Выберите HTML-файл статьи из читалки.');
 const d=empty();
 d.breaks=find('template#wordBreaks')?.content.textContent||'';
 d.path=path;d.title=text(find('.hero h1'));d.subtitle=text(find('.hero .deck'));d.topic=a.dataset.topic??text(find('.hero .category'));
 const kind=a.dataset.kind;if(kinds.includes(kind))d.kind=kind;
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
    if(conflict){record.id=uuid();record.path=''}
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
      active.id=rec.id;active.path='';preference('active',rec.id);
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
 if(opening)return;
 serial++;dirty=true;status('Сохраняю…');
 clearTimeout(saveTimer);saveTimer=setTimeout(flush,350);
 updateOutline();
}
function renderDocs(){
 $('docs').replaceChildren();
 for(const d of docs){
   const b=action('',async()=>{if(d.id!==active.id)await switchTo(d);if(small.matches)fold(true)},'file','doc'+(d===active?' active':''),$('docs'));
   const s=el('span');s.append(el('b',d.title||'Без названия'),el('small',d.kind+' · '+(d.updated?new Date(d.updated).toLocaleDateString('ru-RU',{day:'numeric',month:'short'}):'Черновик')));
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
 if(create){changed();await flush()}
}
for(const key of fields)$(key).oninput=()=>{resizeTitles();changed()};
$('title').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('subtitle').focus()}};
$('subtitle').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();editor.commands.focus('start')}};
window.addEventListener('beforeunload',e=>{if(dirty){flush();e.preventDefault();e.returnValue=''}});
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
 return readArticle(await r.text(),'reader/index.html');
}
$('options').onclick=()=>{
 dialog('Статья');
 action('Создать копию',async()=>{close();await flush();await switchTo({...active,id:uuid(),title:$('title').value+' — копия',path:'',updated:0},true)},'copy');
 action('Открыть версию с сайта отдельной копией',async()=>{
   try{const d=await fetchArticle();close();await switchTo(d,true)}catch{fail('Страница временно недоступна.')}
 },'file');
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
 const category=$('topic').value.trim();
 find('.category').textContent=category||kind;
 const h=find('h1');h.textContent=title;
 if(title==='А рот ты размял?'){h.textContent='А рот ты ';h.append(el('span','размял?'))}
 find('.deck').textContent=deck;if(!deck)find('.deck').remove();
 const photo=find('.hero img');
 if(active.cover){photo.src=active.cover==='voice'?base+'/blog/reader/orator.webp':active.cover;photo.alt=active.alt;
  if(active.cover!=='voice')photo.setAttribute('style','mix-blend-mode:normal;filter:none;height:auto');}
 else {photo.remove();find('.hero').classList.add('no-art')}
 const meta=find('.meta');meta.lastChild.textContent=asFinal?kind:'Черновик';
 if(!category&&asFinal){meta.lastChild.remove();meta.lastElementChild.remove()}
 art.dataset.kind=kind;art.dataset.topic=category;art.setAttribute('aria-label',title);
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
   $('frame').srcdoc=compose(true);$('view').showModal();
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
   else if(hrefOK(href))window.open(href,'_blank','noopener,noreferrer');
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
  if(!/^(?:[a-z0-9][a-z0-9_-]*\/)?[a-z0-9][a-z0-9_-]*\.html$/.test(path.value)||path.value.startsWith('editor/'))throw Error('Используйте имя вроде voice.html или voice/index.html.');
  if(final.checked&&!$('title').value.trim())throw Error('Укажите название статьи.');
  return compose(false,final.checked);
 };
 action('Скачать HTML',()=>{try{download(make(),path.value.split('/').pop())}catch(e){fail(e.message)}},'upload','pill blue',line);
 action('На GitHub',async()=>{
   let body;
   try{body=make()}catch(e){return fail(e.message)}
   const file=path.value;
   const editing=file==='reader/index.html';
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
 box.append(el('p','Для публикации нужен доступ к репозиторию. Стили и шрифты загружаются с pavelrozanov.com.','help'));
};
async function init(){
 try{
  paper=await fetch('paper.json').then(r=>r.json());
  try{db=await openDB();docs=await loadDocs()}catch{db=null}
  if(docs.length)await switchTo(docs.find(d=>d.id===preference('active'))||docs[0]);
  else {
    let source;
    try{source=await fetchArticle()}catch{toast('Статья с сайта не загрузилась. Создан пустой черновик.');source=empty()}
    await switchTo(source,true);
  }
  for(const node of all('[inert]'))node.inert=false;
  if(!db)toast('Хранилище недоступно. Скачайте HTML перед выходом.');
 }catch(e){status('Ошибка загрузки','error');toast('Не удалось открыть редактор. Перезагрузите страницу.');console.error(e)}
}
init();
