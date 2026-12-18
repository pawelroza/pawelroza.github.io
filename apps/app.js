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
  ['Пятно после линзы','Измерьте диаметр пучка перед линзой. Узнайте, на каком расстоянии поставить образец и какого размера будет пятно.'],
  ['Подобрать линзу','Задайте диаметр пучка на линзе и нужный диаметр пятна. Расчёт подберёт фокусное расстояние собирающей линзы.']
 ],
 designer:[
  ['Найти период Λ','Какой период записать, чтобы решётка отражала нужную длину волны? Задайте длину волны считывания и угол падения.'],
  ['Найти длину волны λ','На какой длине волны отражает готовая решётка? Задайте её период и угол считывания.'],
  ['Найти угол','Как повернуть готовую решётку для выбранного лазера? Задайте период и длину волны считывания.']
 ]
}[app];
let lastResult;
function put(k,v){
 const unit=model.fields(s).find(f=>f.key===k)?.unit;
 const factor=U[unit]?.[s[k+'U']]||1;
 if(Number.isFinite(v))s[k]=String(Number((v/factor).toPrecision(14)));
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
 if(app==='beam' && previous<2 && i<2 && lastResult){
  const waist=lastResult.stats[2][1]/1000;
  if(i===0)put('w',waist);
  else put('div',parse(s.m)*parse(s.wave)*U.wave[s.waveU]/(pi*waist));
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
function chooseKind(i){
 if(s.kind===i)return;
 s.kind=i;
 if(i&&s.mode!==2&&parse(s.theta)===0)put('theta',30*deg);
 build();
}
function buildTasks(){
 if(app==='designer'){
  pickButtons(by('kinds'),[[0,'Отражательная'],[1,'Пропускающая']],chooseKind,s.kind);
  by('kindTitle').textContent=s.kind?'Пропускающая решётка':'Отражательная решётка';
 }
 const order=app==='beam'?[2,3,0,1]:tasks.map((_,i)=>i);
 pickButtons(by('tasks'),order.map(i=>[i,tasks[i][0]]),changeTask,s.mode);
 by('intent').textContent=s.kind?[
  'Какой период нужен, чтобы свет заданной длины волны отклонялся при прохождении через решётку? Укажите угол падения от нормали.',
  'Какая длина волны будет дифрагировать в первом порядке при заданном периоде и угле?',
  'Под каким углом направить лазер на готовую решётку? Введите длину волны и период.'
 ][s.mode]:tasks[s.mode][1];
}
function transmissionSketch({theta,ext}){
 const height=Math.min(58,85/Math.tan(theta)),dx=height*Math.tan(theta);
 const dy=ext===null?0:Math.min(56,102/Math.tan(ext)),ex=ext===null?0:dy*Math.tan(ext);
 const top=130-height,bot=130+height,x=230-dx;
 let img='<svg viewBox="0 0 480 266" role="img" aria-label="Ход лучей при считывании пропускающей решётки" font-family="Arial" font-size="15" fill="var(--fg)">';
 img+='<rect x="14" y="'+top+'" width="452" height="'+2*height+'" fill="var(--info)" fill-opacity=".08" stroke="var(--muted)"/>';
 for(let k=26;k<460;k+=12)img+='<path stroke="var(--info)" opacity=".26" d="M'+k+' '+top+'v'+2*height+'"/>';
 function arrow(x1,y1,x2,y2,zero=false){
  const c=zero?'var(--muted)':'var(--info)';
  img+='<path d="M'+x1+' '+y1+'L'+x2+' '+y2+'" stroke="'+c+'" stroke-width="'+(zero?1.8:2.8)+'" '+(zero?'stroke-dasharray="6 4"':'')+'/>';
  if(Math.hypot(x1-x2,y1-y2)>22)img+='<path fill="'+c+'" d="M-6 -4L6 0L-6 4Z" transform="translate('+((x1+x2)/2)+' '+((y1+y2)/2)+') rotate('+Math.atan2(y2-y1,x2-x1)/deg+')"/>';
 }
 img+='<path d="M'+x+' 10V245" stroke="var(--muted)" stroke-dasharray="3 4"/>';
 arrow(x,top,230,130);arrow(230,130,x,bot);arrow(230,130,230+dx,bot,true);
 if(ext!==null){arrow(x-ex,top-dy,x,top);arrow(x,bot,x-ex,bot+dy);arrow(230+dx,bot,230+dx+ex,bot+dy,true)}
 return img+'<circle cx="230" cy="130" r="4" fill="var(--info)"/><text x="468" y="24" text-anchor="end">'+(ext===null?'Ввод через призму или среду':'Падение '+fmt(ext/deg,5)+'°')+'</text><text x="31" y="261" fill="var(--info)">Дифракция</text><text x="455" y="261" text-anchor="end">Нулевой порядок</text></svg>';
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
 if(g?.transmission&&g.ext!==null)info='Угол в стекле '+fmt(g.theta/deg,6)+'°. В воздухе падающий луч идёт под +'+fmt(g.ext/deg,6)+'°, дифрагированный под −'+fmt(g.ext/deg,6)+'° от нормали.';
 if(pulse)info=(s.mode===0?'Частота повторения '+fmt(pulse.rate,6)+' Гц':('За импульс на образце '+fmt(pulse.E*1000,6)+' мДж'))+'. В центре пятна '+fmt(pulse.flu/1e4,6)+' Дж/см².';
 if(focus)info='Минимум находится в '+fmt(focus.dist*1000,6)+' мм от тонкой линзы.'+(s.mode===3?' Диаметр там '+fmt(focus.wo*2e6,6)+' мкм.':'');
 if(app==='beam'&&!focus)info='Диаметр равен двум радиусам. На графике верхняя и нижняя границы показывают профиль пучка.';
 by('lead').innerHTML='<div>'+lead+'</div><strong>'+fmt(value[1])+' '+value[2]+'</strong><p>'+info+'</p>';
 by('sketch').innerHTML=g?.transmission?transmissionSketch(g)+'<p>Плоскости штрихов перпендикулярны поверхности. Пунктиром показан нулевой порядок. Схема без масштаба.</p>':g?raySketch(g)+'<p>Штриховая линия показывает нормаль. Плоскости решётки параллельны поверхности.</p>':'';
 by('chartTitle').textContent=g?(s.mode===0?'Как меняется нужный период с углом':'Как перестраивается решётка при повороте'):(pulse?(s.curve?'Профиль пятна':'Форма импульса'):'Ход пучка');
 if(g){
  const layer=result.layer;
  const panel=by('layerOutput');
  panel.hidden=!layer;
  if(layer){
   const weak=s.response===1;
   let text='<h3>'+(weak?'Отклик слабой решётки':'Дифракция в слое')+'</h3>';
   text+='<div class="layer-stats">'+layer.stats.map(([name,v,u])=>'<div class="stat">'+name+'<strong>'+fmt(v)+' <small>'+u+'</small></strong></div>').join('')+'</div>';
   if(layer.plot){
    const pm=g.wave*1e12;
    text+='<p>На половине высоты · '+fmt((pm+layer.lowPm)/1000,11)+' – '+fmt((pm+layer.highPm)/1000,11)+' нм.</p>';
    if(layer.angles){
     const angle=x=>layer.accessible?Math.asin(g.n*Math.sin(x)):x;
     text+='<p>Границы '+(layer.accessible?'в воздухе':'в стекле')+' · '+fmt(angle(layer.lower)/deg,9)+'° … '+fmt(angle(layer.upper)/deg,9)+'°.</p>';
    }
    text+='<p>'+(weak?'График нормирован на значение при Брэгге.':'Эффективность внутри слоя, без потерь на гранях.')+' FWHM — полная ширина на половине высоты.</p>';
    by('chartTitle').textContent=layer.angularScan?'Угловой отклик при фиксированной λ':'Спектральный отклик при фиксированном угле';
   }
   if(layer.message)text+='<p class="'+(layer.message.startsWith('Угловая полоса')?'':'caution')+'">'+layer.message+'</p>';
   panel.innerHTML=text;
  }
 }
 if(g&&s.mode!==2)by('angleRange').value=Math.min(89.99,parse(s.theta)*U.angle[s.thetaU]/deg);
}
function controls(){
 let panel;
 const saved=by('profiles')?.open;
 by('inputs').replaceChildren();
 for(const f of model.fields(s)){
  if(f.key==='mode'||f.key==='kind')continue;
  const advanced=app==='pulse'&&['shape','ellipse','aspect','temporal'].includes(f.key);
  if(advanced&&!panel){
   panel=document.createElement('details');panel.id='profiles';panel.className='wide';
   const head=document.createElement('summary');head.textContent='Профили пучка и импульса';panel.append(head);panel.open=!!saved;
   by('inputs').append(panel);
  }
  addField(f,advanced?panel:by('inputs'));
  if(f.key==='response'){
   const info=document.createElement('p');
   info.className='field-note wide';
   info.textContent=[
    'Для полосы считывания выберите модель с толщиной. Положение Брэгга от толщины не зависит.',
    'Если Δn неизвестна, можно оценить полосу в пределе слабой связи. Укажите толщину записанной области.',
    'Параметры даны для примера. Введите 100 для Δn = 0,0001. Толщина относится только к записанному слою.'
   ][s.response];
   by('inputs').append(info);
  }
  if(app==='designer'&&f.key==='theta'){
   const slider=document.createElement('input');slider.type='range';slider.id='angleRange';
   slider.min=s.kind?'.01':'0';slider.max='89.99';slider.step='.01';slider.className='wide';slider.setAttribute('aria-label','Изменить угол');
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
  for(const f of model.fields({mode,lens:1,response:2,change:1,ellipse:1,contrast:1,front:1,solid:1}).filter(Boolean)){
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
 if(app==='designer'&&params.get('kind')==='1'){
  if(!params.has('theta'))s.theta='30';
  if(!params.has('period'))s.period='1000';
 }
 if(app==='designer'&&params.has('theta')&&!params.has('side'))s.side=0;
 // Restore selector dependencies before their numeric inputs.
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
 by('hint').textContent=s.kind?'Угол отсчитывается от нормали к пластине. При переключении с 0° подставляется пример 30°. Укажите n стекла на длине волны считывания.':model.hint+(app==='pulse'?' Пучок — '+(s.shape?'равномерный диск':'гауссов')+', импульс — '+(s.temporal?'прямоугольный.':'гауссов.'):'');
 if(app==='beam' && s.mode>=2 && s.front)by('hint').textContent+=' Для расходящегося фронта R > 0, для сходящегося R < 0.';
 if(app==='resonator' && s.solid)by('hint').textContent+=' n и nᵍ даны для примера. Подставьте значения для вашего кристалла при рабочей длине волны.';
 if(app==='beat' && s.contrast)by('hint').textContent+=' Согласование учитывает когерентность, перекрытие мод и поляризации. 100 % — идеальный случай.';
 by('math').innerHTML='<div id="working"></div>'+methods.theory(app,s);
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
    if(k==='mode'&&lastResult&&app==='resonator'){
     if(s.mode)put('fsr',lastResult.stats[2][1]*1e6);
     else put('L',lastResult.stats[3][1]*1e-3);
    }
    if(k==='mode'&&lastResult&&app==='beat'){
     if(s.mode)put('freq',lastResult.stats[0][1]*1e12);
     else {
      const first=parse(s.l1)*U.wave[s.l1U];
      const second=parse(s.l2)*U.wave[s.l2U];
      const difference=lastResult.stats[0][1]*1e12;
      const frequency=C/first;
      put('l2',C/(second>first&&difference<frequency?frequency-difference:frequency+difference));
     }
    }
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
function workingValues(args,result){
 const g=result.geometry,layer=result.layer;
 let lines=[];
 if(g){
  const angle=fmt(g.theta/deg,8)+'°';
  const trig=g.transmission?'sin':'cos';
  lines.push('λБ ≈ 2 × '+fmt(g.n)+' × '+fmt(g.period*1e9,9)+' нм × '+trig+'('+angle+') ≈ '+fmt(g.wave*1e9,9)+' нм');
  if(g.ext!==null)lines.push('αБ = arcsin('+fmt(g.n)+' × sin '+angle+') ≈ '+fmt(g.ext/deg,8)+'°');
  if(layer && args.response===2 && Number.isFinite(layer.nu))lines.push('Δn = '+fmt(args.modulation/1e6)+'  ·  ν ≈ '+fmt(layer.nu));
  if(layer?.plot)lines.push('|ξ| на половине высоты ≈ '+fmt(layer.half));
  if(args.change)lines.push('Λзап ≈ '+fmt(g.period*1e9)+' / '+fmt(1+args.strain/100)+' ≈ '+fmt(result.recordPeriod*1e9)+' нм');
 }else if(result.pulse){
  const {source,E}=result.pulse;
  lines=['E ≈ '+fmt(source*1000)+' мДж × '+fmt(args.trans/100)+' ≈ '+fmt(E*1000)+' мДж',
    'S ≈ '+fmt(result.stats[5][1])+' мм²',
    'F₀ ≈ '+(args.shape?1:2)+' × '+fmt(E)+' Дж / '+fmt(result.stats[5][1]/100)+' см² ≈ '+fmt(result.stats[3][1])+' Дж/см²'];
 }else if(app==='beam'){
  lines=['M²λ ≈ '+fmt(args.m)+' × '+fmt(args.wave*1e9)+' нм ≈ '+fmt(args.m*args.wave*1e9)+' нм'];
  if(result.focus){
   const f=result.focus.f;
   lines.push('1/f − 1/R ≈ '+fmt(1/f-(args.curvature?1/args.curvature:0))+' м⁻¹',
     'Dмин ≈ 2 × '+fmt(result.focus.wo*1e6)+' мкм ≈ '+fmt(result.focus.wo*2e6)+' мкм');
  }else lines.push('D(z) ≈ 2 × '+fmt(result.stats[0][1])+' мм ≈ '+fmt(result.value[1])+' мм');
 }else if(app==='beat'){
  lines=['ν₁ ≈ '+fmt(C/args.l1/1e12,10)+' ТГц'];
  if(!args.mode)lines.push('ν₂ ≈ '+fmt(C/args.l2/1e12,10)+' ТГц');
  lines.push('T ≈ 1 / ('+fmt(result.stats[0][1])+' ТГц) ≈ '+fmt(result.stats[1][1])+' пс');
 }else if(app==='resonator'){
  const groupLength=result.stats[3][1]/1000+((args.group||1)-1)*(args.slab||0);
  lines=['Δν ≈ 299 792 458 / (2 × '+fmt(groupLength)+' м) ≈ '+fmt(result.stats[2][1])+' МГц',
    '|H| ≈ '+fmt(Math.abs(result.stats[1][1]),11)+' · '+result.stats[0][1]];
 }
 return '<div class="working">'+methods.card('Подстановка для текущих данных',lines.join('<br>'),'Промежуточные значения округлены только для показа.')+'</div>';
}
function render(){
 by('share').textContent='Скопировать ссылку';
 by('working').innerHTML='';by('share').disabled=true;by('answer').hidden=true;by('error').hidden=true;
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
   if(f.type==='signed')check(val!==0,'Введите ненулевое значение в поле «'+f.label+'».');
   args[k]=val;rows.push([f.label,x,u||'']);
  }
  const result=model.solve(args),{stats,plot,note,links=[]}=result;
  const layer=result.layer;
  const responseRows=layer?[[],['Отклик слоя'],...layer.stats,...(layer.message?[[layer.message]]:[])]:[];
  if(layer?.plot){
   responseRows.push(['Длина волны слева',result.geometry.wave*1e9+layer.lowPm/1000,'нм'],
                     ['Длина волны справа',result.geometry.wave*1e9+layer.highPm/1000,'нм']);
   if(layer.angles)responseRows.push(['Левая граница в стекле',layer.lower/deg,'°'],['Правая граница в стекле',layer.upper/deg,'°']);
  }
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
  lastResult=result;
  by('answer').hidden=false;
  exportData=[...rows,[],['Результат','Значение','Единица'],...stats,...responseRows,[],[plot.x,plot.y],...chart(plot)];
  by('working').innerHTML=workingValues(args,result);by('share').disabled=false;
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
 if(app==='designer' && lastResult?.layer?.plot){
  const half=50*lastResult.layer.peak;
  svg+=line(left,Y(half),right,Y(half),ink,'4 4');
 }
 if(sym||low<0)svg+=line(left,Y(0),right,Y(0),ink,'5 5');
 const groups=[];
 for(const [v,name] of marks){
  svg+=line(X(v),top-4,X(v),bottom,blue,'4 4')+'<circle cx="'+X(v)+'" cy="'+Y(fn(v))+'" r="4" fill="'+blue+'"/>';
  const last=groups.find(g=>Math.abs(g.x-X(v))<(small?37:55));
  if(last)last.name+=' / '+name;else groups.push({x:X(v),name});
 }
 for(const g of groups)svg+=label(Math.min(right-40,Math.max(left+12,g.x)),47,g.name,'middle',blue);
 svgText=svg.replaceAll(ink,'#505363').replaceAll(gray,'#dddfe6').replaceAll(blue,'#263fc4').replaceAll('var(--sheet)','#ffffff')+'</svg>';
 by('chart').innerHTML=svg+'<circle id="cursor" data-probe="" r="5" visibility="hidden" fill="var(--hot)"/></svg>';
 const root=by('chart').firstChild;
 by('probe').textContent='Коснитесь графика для отсчёта';
 function probe(ev){
  const r=this.getBoundingClientRect(),t=Math.max(0,Math.min(1,((ev.clientX-r.left)*W/r.width-left)/(right-left)));
  const v=a+t*(b-a),u=fn(v);
  const cursor=this.querySelector('[data-probe]');
  cursor.setAttribute('cx',X(v));cursor.setAttribute('cy',Y(u));cursor.setAttribute('visibility','visible');
  (this.closest('dialog')?.querySelector('output')||by('probe')).textContent=fmt(v,6)+' '+x.split(', ')[1]+' → '+fmt(u,6)+' '+y.split(', ').slice(1).join(', ');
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
// The plot also changes size on rotation within the single-column layout.
let narrow;
if (typeof ResizeObserver !== 'undefined') new ResizeObserver(([entry])=>{
 const w=entry.contentRect.width;
 if (!w) return;
 const changed=narrow!==undefined && narrow!==(w<510);
 narrow=w<510;
 if(changed)requestAnimationFrame(render);
}).observe(by('chart'));
restore();
