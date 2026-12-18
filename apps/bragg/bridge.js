(()=>{
 const keys=['kind','layout','unit','method','medium','doseMode',...fields.map(row=>row[0])],key='lab-v1-bragg';
 function query(){
  return new URLSearchParams(keys.map(k=>[k,$(k).value])).toString();
 }
 const original=refresh;
 refresh=function(){
  original();
  $('share').textContent='Скопировать ссылку';
  try{localStorage.setItem(key,query())}catch{}
  if(location.hash)try{history.replaceState(null,'','#'+query())}catch{}
 };
 function load(){
  let saved='';
  try{saved=localStorage.getItem(key)||''}catch{}
  const incoming=new URLSearchParams(location.hash.slice(1));
  const params=new URLSearchParams(location.hash.slice(1)||saved);
  if(!params.has('kind'))params.set('kind','r');
  if(incoming.has('period')&&!incoming.has('z')){
   for(const [k,v] of new URLSearchParams(saved))if(!params.has(k)&&!['kind','layout','unit','method'].includes(k))params.set(k,v);
  }
  if(!params.has('layout'))params.set('layout','two');
  if(!params.has('doseMode'))params.set('doseMode','power');
  if(!params.has('contrast'))params.set('contrast','100');
  if(location.hash){
   for(const [k,,v] of fields)$(k).value=String(v);
   $('method').value='auto';
   $('unit').value='um';
   $('medium').value='ba';
  }
  for(const k of keys){
   const el=$(k),v=params.get(k);
   if(v===null||v.length>36)continue;
   if(el.tagName==='SELECT'?[...el.options].some(o=>o.value===v):/^[\d+.,eE -]*$/.test(v))el.value=v;
  }
  doseKind=$('doseMode').value;last=$('unit').value;refresh();
 }
 $('share').onclick=async()=>{
  const url=location.href.split('#')[0]+'#'+query();
  try{await navigator.clipboard.writeText(url);$('share').textContent='Ссылка скопирована'}catch{prompt('Ссылка на расчёт',url)}
 };
 $('reset').addEventListener('click',()=>history.replaceState(null,'',location.pathname));
 $('csv').onclick=()=>{
  const rows=[['Входные данные','Значение'],...keys.filter(k=>{
   if(['mirror','wide','diameter','level'].includes(k))return isLloyd();
   if(['width','depth','dia'].includes(k))return transmission()&&!isLloyd();
   if(k==='D'&&$('doseMode').value==='density')return false;
   if(k==='layout')return transmission();
   if(k==='L')return !isLloyd();
   return !transmission()||!['T','h','beam','l','r','A','B','c','gap','medium','method'].includes(k)
  }).map(k=>[$(k).parentNode.firstChild.textContent.trim(),$(k).tagName==='SELECT'?$(k).selectedOptions[0].textContent:$(k).value]),[],['Результаты']];
  for(const id of ['title','aim','metrics','status','choice','setting','fit','report','place','time']){
   const element=$(id);
   if(!element.textContent.trim())continue;
   if(element.querySelector('tr')){
    for(const row of element.querySelectorAll('tr'))rows.push([...row.cells].map(cell=>cell.textContent.trim()));
   }
   for(const value of element.querySelectorAll('span > b')){
    rows.push([value.parentNode.firstChild.textContent.trim(),value.textContent.trim()]);
   }
   const rest=element.cloneNode(true);
   rest.querySelectorAll('table,.grid,button,span:has(> b)').forEach(item=>item.remove());
   const description=rest.textContent.trim();
   if(description)rows.push([description]);
  }
  const csv=rows.map(row=>row.map(x=>'"'+(/^[\s]*[=+@-]/.test(x)?"'":'')+x.replaceAll('"','""')+'"').join(';')).join('\r\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));a.download='bragg.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
 };
 addEventListener('hashchange',load);load();
})();
