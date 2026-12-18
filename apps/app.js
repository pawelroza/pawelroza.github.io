'use strict';
const by=id=>document.getElementById(id);
const app=document.body.dataset.app, model=models[app],key='lab-v1-'+app;
const fmt=(x,n=7)=>typeof x==='string'?x:(Math.abs(x)>=1e8||(x!==0&&Math.abs(x)<.0001)?x.toExponential(n-1):String(Number(x.toPrecision(n)))).replace('.',',');
const parse=s=>Number(String(s).trim().replace(',','.'));
const baseUnit=f=>Object.keys(U[f.unit]||{})[0]||'';
let s={},exportData,svgText;
function defaults(){
 const init={mode:0,lens:0};
 for(const mode of [0,1,2]){
  for(const f of model.fields({mode,lens:1}).filter(Boolean)){
   if(f.type==='menu')init[f.key]=0;
   else {init[f.key]=String(f.start);init[f.key+'U']=baseUnit(f)}
  }
 }
 return init;
}
function restore(){
 s=defaults();
 let raw=location.hash.slice(1);
 if(!raw)try{raw=localStorage.getItem(key)}catch{}
 const params=new URLSearchParams(raw||'');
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
 by('inputs').replaceChildren();
 for(const f of model.fields(s)){
  const k=f.key,label=document.createElement('label');
  label.textContent=f.label;label.htmlFor=k;
  if(f.type==='menu'){
   label.className='wide';
   const el=document.createElement('select');el.id=k;
   f.options.forEach((v,i)=>el.append(option(v,i,s[k]===i)));
   el.onchange=()=>{s[k]=Number(el.value);build();by(k).focus({preventScroll:true})};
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
  by('inputs').append(label);
 }
 by('hint').textContent=model.hint;by('math').textContent=model.math;
 render();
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
  const {stats,plot,note,links=[]}=model.solve(args);
  check(stats.every(([,v])=>typeof v==='string'||Number.isFinite(v)),'Слишком большой диапазон значений.');
  by('stats').innerHTML=stats.map(([l,v,u])=>'<div class="stat">'+l+'<strong>'+fmt(v)+' <small>'+u+'</small></strong></div>').join('');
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
  by('answer').hidden=true;by('error').hidden=false;by('error').textContent=e.message;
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
