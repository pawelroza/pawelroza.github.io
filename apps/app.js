'use strict';
const by=id=>document.getElementById(id);
const app=document.body.dataset.app, model=models[app],key='lab-v1-'+app;
const fmt=(x,n=7)=>typeof x==='string'?x:(Math.abs(x)>=1e8||(x!==0&&Math.abs(x)<.0001)?x.toExponential(n-1):String(Number(x.toPrecision(n)))).replace('.',',');
const parse=s=>Number(String(s).trim().replace(',','.'));
const baseUnit=f=>Object.keys(U[f.unit]||{})[0]||'';
let s={},exportData,svgText;
const tasks={
 pulse:[
  ['Энергия по мощности','Введите среднюю мощность с измерителя и частоту повторения. Узнайте, сколько энергии доходит до образца за один импульс.'],
  ['Пиковая мощность','Введите энергию одного импульса и его длительность. Частота нужна для расчёта средней мощности.'],
  ['Энергия для заданного пятна','Задайте диаметр пятна и желаемую плотность энергии в его центре. Получите необходимую энергию на выходе лазера.'],
  ['Подобрать диаметр','Задайте энергию импульса и нужную плотность в центре. Рассчитайте, до какого диаметра сфокусировать пучок.']
 ],
 beam:[
  ['Размер на расстоянии','Задайте радиус в самом узком месте пучка и расстояние от него до экрана. Узнайте диаметр пятна на экране.'],
  ['По расходимости','Введите половину полного угла расходимости. Получите размер перетяжки и диаметр на экране.'],
  ['Пятно после линзы','Измерьте диаметр коллимированного пучка перед линзой. Узнайте, на каком расстоянии поставить образец и какого размера будет пятно.'],
  ['Подобрать линзу','Задайте диаметр коллимированного пучка и нужный диаметр пятна. Расчёт подберёт фокусное расстояние собирающей линзы.']
 ],
 designer:[
  ['Найти период Λ','Какой период записать, чтобы решётка отражала нужную длину волны? Задайте длину волны считывания и угол падения.'],
  ['Найти длину волны λ','На какой длине волны отражает готовая решётка? Задайте её период и угол считывания.'],
  ['Найти угол','Как повернуть готовую решётку для выбранного лазера? Задайте период и длину волны считывания.']
 ]
}[app];
let lastResult;
function put(k,v){
 if(Number.isFinite(v))s[k]=String(Number((v/(U[model.fields(s).find(f=>f.key===k)?.unit]?.[s[k+'U']]||1)).toPrecision(14)));
}
function changeTask(i){
 const previous=s.mode,g=lastResult?.geometry,a=lastResult?.pulse,focus=lastResult?.focus;
 if(i===previous)return;
 s.mode=i;
 if(g){
  if(i===0)put('wave',g.wave);
  if(i===1)put('period',g.period);
  if(i===2){if(previous===0)put('period',g.period);else put('wave',g.wave)}
  if(previous===2){s.side=g.ext===null?0:1;put('theta',g.ext??g.theta)}
 }
 if(a){
  if(i===0)put('power',a.source*a.rate);
  if(i===1||i===3)put('energy',a.source);
  if(i>=2)put('flu',a.flu);
  if(previous===3)put('d',a.d);
 }
 if(focus){
  if(i===3)put('target',2*focus.wo);
  if(i===2)put('f',focus.f);
 }
 build();
}
function pickButtons(parent,items,choose,selected){
 parent.replaceChildren();
 for(const [k,text] of items){
  const button=document.createElement('button');
  button.textContent=text;button.type='button';
  if(selected!==undefined)button.setAttribute('aria-pressed',String(k===selected));
  button.onclick=()=>choose(k);parent.append(button);
 }
}
function buildTasks(){
 const order=app==='beam'?[2,3,0,1]:tasks.map((_,i)=>i);
 pickButtons(by('tasks'),order.map(i=>[i,tasks[i][0]]),changeTask,s.mode);
 by('intent').textContent=tasks[s.mode][1];
}
function raySketch(g){
 const {theta,ext}=g,inside=theta/deg,out=ext===null?'Нет ввода':fmt(ext/deg,5)+'°';
 const h=Math.min(62,118/Math.max(1e-8,Math.tan(theta))),dx=h*Math.tan(theta);
 const dy=ext===null?0:Math.min(67,(198-dx)/Math.max(Math.tan(ext),1e-8)),ex=ext===null?0:dy*Math.tan(ext);
 let lines='';
 for(let y=107;y<192;y+=11)lines+='<path d="M22 '+y+'H458" stroke="var(--info)" opacity=".24"/>';
 const L=240-dx,R=240+dx,Y=96+h;
 const pts=ext===null?[[L,96],[240,Y],[R,96]]:[[L-ex,96-dy],[L,96],[240,Y],[R,96],[R+ex,96-dy]];
 let beam='';
 for(let i=1;i<pts.length;i++){
  const [x,y]=pts[i-1],[u,v]=pts[i],angle=Math.atan2(v-y,u-x)/deg;
  beam+='<path d="M'+x+' '+y+' L'+u+' '+v+'" stroke="var(--info)" stroke-width="2.6"/>';
  if(Math.hypot(u-x,v-y)>16)beam+='<path d="M-6 -4L5 0L-6 4Z" transform="translate('+(x+(u-x)*.64)+' '+(y+(v-y)*.64)+') rotate('+angle+')" fill="var(--info)"/>';
 }
 return '<svg viewBox="0 0 480 204" role="img" aria-label="Считывание отражательной решётки. Штриховая линия — нормаль." fill="var(--muted)" font-family="Arial" font-size="15"><rect x="22" y="96" width="436" height="100" fill="var(--info)" opacity=".055"/>'+lines+'<path d="M22 96H458 M22 196H458" stroke="var(--muted)"/><path d="M'+L+' 20V188" stroke="var(--muted)" stroke-dasharray="4 4"/>'+beam+'<circle cx="240" cy="'+Y+'" r="4" fill="var(--info)"/><text x="22" y="17">Воздух · '+out+'</text><text x="32" y="186">Стекло · '+fmt(inside,5)+'°</text></svg>';
}
function showTask(result){
 lastResult=result;
 const {lead,value,geometry:g,pulse,focus}=result;
 let info='';
 if(g)info=g.ext===null?'Через плоскую грань из воздуха такой угол получить нельзя.':g.theta<1e-10?'При нормальном падении свет возвращается по той же оси.':'Отсчёт от нормали к поверхности. В воздухе '+fmt(g.ext/deg,6)+'°, в стекле '+fmt(g.theta/deg,6)+'°.';
 if(pulse)info=(s.mode===0?'Частота повторения '+fmt(pulse.rate,6)+' Гц':('За импульс на образце '+fmt(pulse.E*1000,6)+' мДж'))+'. В центре пятна '+fmt(pulse.flu/1e4,6)+' Дж/см².';
 if(focus)info='Минимум находится в '+fmt(focus.dist*1000,6)+' мм от тонкой линзы.'+(s.mode===3?' Диаметр там '+fmt(focus.wo*2e6,6)+' мкм.':'');
 if(app==='beam'&&!focus)info='Диаметр равен двум радиусам. На графике верхняя и нижняя границы показывают профиль пучка.';
 by('lead').innerHTML='<div>'+lead+'</div><strong>'+fmt(value[1])+' '+value[2]+'</strong><p>'+info+'</p>';
 by('sketch').innerHTML=g?raySketch(g)+'<p>Штриховая линия показывает нормаль. Плоскости решётки параллельны поверхности.</p>':'';
 by('chartTitle').textContent=g?(s.mode===0?'Как меняется нужный период с углом':'Как перестраивается решётка при повороте'):(pulse?(s.curve?'Профиль пятна':'Форма импульса'):'Ход пучка');
 if(g&&s.mode!==2)by('angleRange').value=Math.min(89.99,parse(s.theta)*U.angle[s.thetaU]/deg);
}
function controls(){
 let panel;
 const saved=by('profiles')?.open;
 by('inputs').replaceChildren();
 for(const f of model.fields(s)){
  if(f.key==='mode')continue;
  const advanced=app==='pulse'&&['shape','temporal'].includes(f.key);
  if(advanced&&!panel){
   panel=document.createElement('details');panel.id='profiles';panel.className='wide';
   const head=document.createElement('summary');head.textContent='Профили пучка и импульса';panel.append(head);panel.open=!!saved;
   by('inputs').append(panel);
  }
  addField(f,advanced?panel:by('inputs'));
  if(app==='designer'&&f.key==='theta'){
   const slider=document.createElement('input');slider.type='range';slider.id='angleRange';
   slider.min='0';slider.max='89.99';slider.step='.01';slider.className='wide';slider.setAttribute('aria-label','Изменить угол');
   slider.oninput=()=>{put('theta',Number(slider.value)*deg);by('theta').value=s.theta.replace('.',',');render()};
   by('inputs').append(slider);
  }
  if(app==='designer'&&['wave','period'].includes(f.key)){
   const box=document.createElement('div');box.className='shortcuts wide';
   const values=f.key==='wave'?[432,450,839.1,1064]:[177.46,300,500,1000];
   pickButtons(box,values.map(v=>[v,fmt(v)+' нм']),v=>{put(f.key,v*1e-9);by(f.key).value=s[f.key].replace('.',',');render()});
   by('inputs').append(box);
  }
 }
}


function defaults(){
 const init={mode:0,lens:0};
 for(const mode of (tasks?.length===4?[0,1,2,3]:[0,1,2])){
  for(const f of model.fields({mode,lens:1}).filter(Boolean)){
   if(f.type==='menu')init[f.key]=0;
   else {init[f.key]=String(f.start);init[f.key+'U']=baseUnit(f)}
  }
 }
 if(app==='beam')init.mode=2;
 if(app==='designer')init.side=1;
 return init;
}
function restore(){
 s=defaults();
 let raw=location.hash.slice(1);
 if(!raw)try{raw=localStorage.getItem(key)}catch{}
 if(app==='beam'&&!location.hash&&raw==='mode=0&wave=1064&waveU=%D0%BD%D0%BC&m=1&w=1&wU=%D0%BC%D0%BC&z=500&zU=%D0%BC%D0%BC&lens=0')raw='';
 const params=new URLSearchParams(raw||'');
 if(app==='designer'&&params.has('theta')&&!params.has('side'))s.side=0;
 for(const k of Object.keys(s)){
  if(!params.has(k))continue;
  const val=params.get(k);
  if(typeof s[k]==='number'){
   const f=model.fields(s).find(f=>f.key===k);
   if(f?.options&&/^\d$/.test(val)&&Number(val)<f.options.length)s[k]=Number(val);
  }else if(val.length<=36)s[k]=val;
 }
 build();
}
function option(text,value,selected){
 const el=document.createElement('option');el.value=value;el.textContent=text;el.selected=selected;return el;
}
function build(){

 if(tasks){buildTasks();controls()}else{
  by('inputs').replaceChildren();
  for(const f of model.fields(s))addField(f,by('inputs'));
 }
 by('hint').textContent=model.hint+(app==='pulse'?' Пучок — '+(s.shape?'равномерный диск':'гауссов')+', импульс — '+(s.temporal?'прямоугольный.':'гауссов.'):'');by('math').textContent=model.math;
 render();
}
function addField(f,parent){
  const k=f.key,label=document.createElement('label');
  label.textContent=f.label;label.htmlFor=k;
  if(f.type==='menu'){
   label.className='wide';
   const el=document.createElement('select');el.id=k;
   f.options.forEach((v,i)=>el.append(option(v,i,s[k]===i)));
   el.onchange=()=>{s[k]=Number(el.value);
    if(k==='side'&&lastResult?.geometry){
     const g=lastResult.geometry;
     if(s.side&&g.ext===null){s.side=0;el.value=0;by('hint').textContent='Такой внутренний угол недоступен из воздуха. Уменьшите угол в стекле.';return}
     put('theta',s.side?g.ext:g.theta);
    }
    build();by(k).focus({preventScroll:true})};
   label.append(el);
  }else{
   const wrap=document.createElement('div'),input=document.createElement('input');
   wrap.className='input';input.id=k;input.inputMode=f.type==='any'||f.type==='signed'?'text':'decimal';
   input.maxLength=36;input.autocomplete='off';input.value=String(s[k]).replace('.',',');
   input.oninput=()=>{s[k]=input.value;render()};
   wrap.append(input);
   if(f.unit){
    const units=U[f.unit],sel=document.createElement('select'),u=k+'U';
    if(!Object.hasOwn(units,s[u]))s[u]=baseUnit(f);
    sel.id=u;sel.setAttribute('aria-label','Единица измерения · '+f.label);
    for(const name of Object.keys(units))sel.append(option(name,name,name===s[u]));
    sel.onchange=()=>{
     const x=parse(s[k])*units[s[u]]/units[sel.value];s[u]=sel.value;
     if(isFinite(x)&&String(s[k]).trim())input.value=s[k]=fmt(x,13);
     render();
    };
    wrap.append(sel);
   }
   label.append(wrap);
  }
  parent.append(label);
}
function state(){
 let result=new URLSearchParams();
 for(const f of model.fields(s)){
  result.set(f.key,String(s[f.key]).replace(',','.'));
  if(f.unit)result.set(f.key+'U',s[f.key+'U']);
 }
 return result.toString();
}
function render(){
 by('share').textContent='Скопировать ссылку';
 by('share').disabled=true;by('answer').hidden=true;by('error').hidden=true;
 try{
  const args={},rows=[['Параметр','Значение','Единица']];
  for(const f of model.fields(s)){
   const k=f.key,v=s[k],u=s[k+'U'];
   if(f.type==='menu'){args[k]=v;rows.push([f.label,f.options[v],'']);continue}
   const x=parse(v);
   check(/^[-+]?(?:\d+(?:[.,]\d*)?|[.,]\d+)(?:[eE][+-]?\d+)?$/.test(String(v).trim())&&Number.isFinite(x),'Введите число в поле «'+f.label+'».');
   const val=x*(f.unit?U[f.unit][u]:1);
   check(val===0?x===0:Math.abs(val)>=1e-25&&Math.abs(val)<=1e25,'Значение вне диапазона расчёта.');
   if(f.type==='positive')check(val>0,'«'+f.label+'» должно быть больше нуля.');
   if(f.type==='zero')check(val>=0,'«'+f.label+'» не может быть отрицательным.');
   if(f.type==='index')check(val>=1,'«'+f.label+'» должно быть не меньше единицы.');
   if(f.type==='signed')check(val!==0,'Укажите ненулевой фокус или отключите линзу.');
   args[k]=val;rows.push([f.label,x,u||'']);
  }
  const result=model.solve(args),{stats,plot,note,links=[]}=result;
  check(stats.every(([,v])=>typeof v==='string'||Number.isFinite(v)),'Слишком большой диапазон значений.');
  if(tasks){
   showTask(result);
   if(app==='beam'&&s.mode>=2)stats.unshift(result.value);
  }
  const hiddenStat=app==='pulse'?[0,1,6,8][s.mode]:app==='beam'?(s.mode<2?1:0):app==='designer'?[0,1,result.geometry.ext===null?3:4][s.mode]:-1;
  by('stats').innerHTML=stats.filter((row,i)=>i!==hiddenStat).map(([l,v,u])=>'<div class="stat">'+l+'<strong>'+fmt(v)+' <small>'+u+'</small></strong></div>').join('');
  by('note').textContent=note||'';
  by('next').replaceChildren();
  for(const [text,href] of links){
   const el=document.createElement('a');el.className='link';el.textContent=text;el.href=href;by('next').append(el);
  }
  by('answer').hidden=false;
  exportData=[...rows,[],['Результат','Значение','Единица'],...stats,[],[plot.x,plot.y],...chart(plot)];
  by('share').disabled=false;
  if(location.hash)try{history.replaceState(null,'','#'+state())}catch{}
  try{localStorage.setItem(key,state())}catch{}
 }catch(e){
  lastResult=null;by('answer').hidden=true;by('error').hidden=false;by('error').textContent=e.message;
 }
}
function chart({x,y,a,b,fn,marks,sym}){
 const small=by('chart').clientWidth<510;
 const W=small?400:720,H=small?290:308,left=small?83:96,right=W-21,top=62,bottom=H-52;
 const xs=new Set(Array.from({length:501},(_,i)=>a+(b-a)*i/500));
 marks.forEach(([v])=>xs.add(v));
 const data=Array.from(xs).sort((a,b)=>a-b).map(v=>[v,fn(v)]);
 check(data.every(row=>row.every(Number.isFinite))&&b>a,'Проверьте диапазон по осям графика.');
 const yy=data.map(r=>r[1]);
 let low=Math.min(0,...yy),high=Math.max(0,...yy);
 if(sym)low=-high;
 if(low===high)high+=1;
 const X=v=>left+(right-left)*(v-a)/(b-a),Y=v=>bottom-(bottom-top)*(v-low)/(high-low);
 const ink='var(--muted)',blue='var(--info)',gray='var(--line)';
 const line=(x,y,u,v,col=gray,dash='')=>'<path d="M'+x+' '+y+' L'+u+' '+v+'" stroke="'+col+'" stroke-dasharray="'+dash+'"/>';
 const label=(x,y,text,anchor='start',col=ink)=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" fill="'+col+'">'+text+'</text>';
 let svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+y+' / '+x+'" font-family="Arial,sans-serif" font-size="'+(small?14:15)+'"><rect width="100%" height="100%" fill="var(--sheet)"/>';
 svg+=label(3,19,y)+label(right,H-4,x,'end');
 for(let i=0;i<=4;i++){
  const y=low+(high-low)*i/4;
  svg+=line(left,Y(y),right,Y(y))+label(left-8,Y(y)+5,fmt(y,4),'end');
 }
 const steps=small?2:4;
 for(let i=0;i<=steps;i++){
  const v=a+(b-a)*i/steps;
  svg+=line(X(v),top,X(v),bottom)+label(X(v),bottom+21,fmt(v,4),i===steps?'end':'middle');
 }
 const path=pts=>pts.map(([v,u])=>X(v).toFixed(2)+','+Y(u).toFixed(2)).join(' ');
 const upper=path(data),lower=sym?path(data.map(([v,u])=>[v,-u])):'';
 svg+='<polygon points="'+upper+' '+(sym?lower.split(' ').reverse().join(' '):right+','+Y(0)+' '+left+','+Y(0))+'" fill="'+blue+'" opacity=".10"/>';
 for(const d of [upper,lower].filter(Boolean))svg+='<polyline fill="none" stroke="'+blue+'" stroke-width="2.4" points="'+d+'"/>';
 if(sym||low<0)svg+=line(left,Y(0),right,Y(0),ink,'5 5');
 const groups=[];
 for(const [v,name] of marks){
  svg+=line(X(v),top-4,X(v),bottom,blue,'4 4')+'<circle cx="'+X(v)+'" cy="'+Y(fn(v))+'" r="4" fill="'+blue+'"/>';
  const last=groups.find(g=>Math.abs(g.x-X(v))<55);
  if(last)last.name+=' / '+name;else groups.push({x:X(v),name});
 }
 for(const g of groups)svg+=label(Math.min(right-40,Math.max(left+12,g.x)),47,g.name,'middle',blue);
 svgText=svg.replaceAll(ink,'#505363').replaceAll(gray,'#dddfe6').replaceAll(blue,'#263fc4').replaceAll('var(--sheet)','#ffffff')+'</svg>';
 by('chart').innerHTML=svg+'<circle id="cursor" r="5" visibility="hidden" fill="var(--hot)"/></svg>';
 const root=by('chart').firstChild;
 by('probe').textContent='Коснитесь графика для отсчёта';
 function probe(ev){
  const r=root.getBoundingClientRect(),t=Math.max(0,Math.min(1,((ev.clientX-r.left)*W/r.width-left)/(right-left)));
  const v=a+t*(b-a),u=fn(v);
  by('cursor').setAttribute('cx',X(v));by('cursor').setAttribute('cy',Y(u));by('cursor').setAttribute('visibility','visible');
  by('probe').textContent=fmt(v,6)+' '+x.split(', ')[1]+' → '+fmt(u,6)+' '+y.split(', ').slice(1).join(', ');
 }
 root.onpointermove=root.onpointerdown=probe;
 return data;
}
function download(ext,data,type){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type}));a.download=app+'.'+ext;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
}
by('csv').onclick=()=>download('csv','\uFEFF'+exportData.map(row=>row.map(v=>'"'+(typeof v==='number'?String(v).replace('.',','):v.replaceAll('"','""'))+'"').join(';')).join('\r\n'),'text/csv;charset=utf-8');
by('svg').onclick=()=>download('svg',svgText,'image/svg+xml;charset=utf-8');
by('share').onclick=async()=>{
 const url=location.href.split('#')[0]+'#'+state();
 try{await navigator.clipboard.writeText(url);by('share').textContent='Ссылка скопирована'}catch{prompt('Ссылка на расчёт',url)}
};
by('reset').onclick=()=>{history.replaceState(null,'',location.pathname);s=defaults();build()};
addEventListener('hashchange',restore);
let narrow=innerWidth<780;
addEventListener('resize',()=>{if(narrow!==(innerWidth<780)){narrow=!narrow;render()}});
restore();
