'use strict';
const C=299792458, pi=Math.PI, deg=pi/180;
function check(ok,msg){if(!ok)throw new Error(msg)}
const U={
 power:{Вт:1,мВт:1e-3,кВт:1e3},energy:{мДж:1e-3,Дж:1,мкДж:1e-6,нДж:1e-9},
 time:{нс:1e-9,мкс:1e-6,мс:1e-3,пс:1e-12,фс:1e-15},
 rate:{Гц:1,кГц:1e3,МГц:1e6},freq:{ТГц:1e12,ГГц:1e9,МГц:1e6},
 len:{мм:.001,см:.01,м:1,мкм:1e-6},wave:{нм:1e-9,мкм:1e-6},
 angle:{'°':deg,рад:1,мрад:1e-3},div:{мрад:.001,'°':deg,рад:1},
 fluence:{'Дж/см²':1e4,'мДж/см²':10,'Дж/м²':1}
};
const field=(key,label,start,unit='',type='positive')=>({key,label,start,unit,type});
const menu=(key,label,options)=>({key,label,options,start:options[0],type:'menu'});
const mode=(...options)=>menu('mode','Что известно',options);
const stat=(label,value,unit='')=>[label,value,unit];
const link=(text,path,state)=>[text,'../'+path+'/#'+new URLSearchParams(state)];
const graph=(x,y,a,b,fn,marks=[],sym=false)=>({x,y,a,b,fn,marks,sym});
const nm=v=>Number((v*1e9).toPrecision(13));
const wave=(start=1064)=>field('wave','Длина волны',start,'wave');
const models={
 pulse:{
  fields:s=>[
   mode('По мощности','По энергии','Найти энергию','Найти диаметр'),
   ...(s.mode===0?[field('power','Мощность перед оптикой',1,'power')]:s.mode===2?[]:[field('energy','Энергия до оптики',10,'energy')]),
   ...(s.mode>=2?[field('flu','Нужная плотность в центре',0.1,'fluence')]:[]),
   ...(s.mode===3?[]:[field('d',s.ellipse?'Диаметр Dₓ на образце':'Диаметр пятна на образце',6.7,'len')]),
   field('rate','Частота повторения',100,'rate'), field('time','Длительность FWHM',19,'time'),
   field('trans','Пропускание оптики, %',100),menu('shape','Профиль пучка',['Гауссов, диаметр 1/e²','Равномерный диск']),
   menu('ellipse','Сечение пятна',['Круг','Эллипс']),
   ...(s.ellipse?[field('aspect','Отношение диаметров Dᵧ / Dₓ',0.75)]:[]),
   menu('temporal','Форма импульса',['Гауссова','Прямоугольная']),menu('curve','График',['Мощность во времени','Плотность по пятну'])],
  hint:'Если измеряли после оптики, оставьте 100 %. Для гауссова пучка берите диаметр по уровню 1/e². FWHM — длительность на половине максимума.',
  solve({mode,power,energy,flu,rate,time,d,shape,temporal,trans=100,curve=0,aspect=1,ellipse=0}){
   check(trans>0&&trans<=100,'Пропускание должно быть больше 0 и не выше 100 %.');
   const T=trans/100,k=shape?1:2;
   if(mode===3)d=2*Math.sqrt(k*T*energy/(pi*flu*aspect));
   const area=pi*d*d*aspect/4;
   check(rate*time<=1+1e-14,'Длительность больше периода повторения.');
   const E=[T*power/rate,T*energy,flu*area/k,T*energy][mode],peak=E/time*(temporal?1:2*Math.sqrt(Math.LN2/pi));
   const scale=time<1e-12?1e15:time<1e-9?1e12:time<1e-6?1e9:time<1e-3?1e6:1e3;
   const t=time*scale,unit=({1e15:'фс',1e12:'пс',1e9:'нс',1e6:'мкс',1e3:'мс'})[scale];
   const source=stat('До оптики',E/T*1000,'мДж'),sample=stat('На образце',E*1e3,'мДж'),diameter=stat(ellipse?'Диаметр Dₓ':'Диаметр пятна',d*1000,'мм');
   return {pulse:{E,source:E/T,rate,flu:k*E/area,d},lead:['Энергия импульса на образце','Пиковая мощность на образце','Энергия импульса до оптики',ellipse?'Диаметр Dₓ на образце':'Диаметр пятна на образце'][mode],value:[sample,stat('',peak/1e6,'МВт'),source,diameter][mode],
   stats:[sample,stat('Пиковая мощность',peak/1e6,'МВт'),stat('Средняя на образце',E*rate,'Вт'),stat('Макс. плотность энергии',k*E/area/1e4,'Дж/см²'),stat('Макс. интенсивность',k*peak/area/1e10,'МВт/см²'),stat(ellipse?'Площадь эллипса':'Площадь круга',area*1e6,'мм²'),source,stat('Мощность до оптики',E*rate/T,'Вт'),diameter,...(ellipse?[stat('Диаметр Dᵧ',d*aspect*1e3,'мм')]:[])],
    plot:curve?graph('x, мм','Плотность энергии, Дж/см²',-d*1e3,d*1e3,x=>k*E/area/1e4*(shape?Number(Math.abs(x)<=d*500):Math.exp(-8*(x/(d*1000))**2)),[[-d*500,'−D/2'],[d*500,'D/2']]):graph('t, '+unit,'Мощность, МВт',-2*t,2*t,x=>peak/1e6*(temporal?Number(Math.abs(x)<=t/2):Math.exp(-4*Math.LN2*(x/t)**2)),[[-t/2,'−τ/2'],[t/2,'τ/2']]),
    note:!temporal&&rate*time>.25?'Возможно перекрытие соседних импульсов. Пиковое значение рассчитано для одиночного импульса.':curve?'Сечение через центр пятна. Метки показывают границы выбранного диаметра.':'На графике показан один импульс после оптики.'};
  }
 },
 beat:{
  fields:s=>[mode('Две длины волны','Первая линия и частота'),field('l1','Первая линия λ₁',839.1,'wave'),
   s.mode?field('freq','Разностная частота',.637542080324,'freq'):field('l2','Вторая линия λ₂',840.6,'wave'),
   menu('contrast','Условия интерференции',['Идеальные, равные мощности','Задать баланс и согласование']),
   ...(s.contrast?[field('ratio','Отношение мощностей P₂ / P₁',1),field('coherence','Степень согласования, %',100,'','zero')]:[])],
  hint:'Для обратного расчёта выберите первую линию и частоту. Любую из линий можно передать в расчёт решётки.',
  solve({mode,l1,l2,freq,ratio=1,coherence=100}){
   check(coherence<=100,'Согласование не может превышать 100 %.');
   const visibility=2*Math.sqrt(ratio)/(1+ratio)*coherence/100;
   const f=mode?freq:C*Math.abs(l2-l1)/(l1*l2);
   check(f>0,'Линии совпадают. Разностная частота равна нулю, период биений бесконечен.');
   const neg=C/l1-f,short=C/(C/l1+f),long=neg>0?C/neg:null,T=1e12/f;
   const lines=mode?[l1,short,...(long?[long]:[])]:[l1,l2];
   const names=mode?['λ₁','λ₂ короче','λ₂ длиннее']:['λ₁','λ₂'];
   return {stats:[stat('Разностная частота',f/1e12,'ТГц'),stat('Период биений',T,'пс'),stat('Длина волны c/Δν',C/f*1e3,'мм'),
   ...(mode?[stat('λ₂ короче',short*1e9,'нм'),long?stat('λ₂ длиннее',long*1e9,'нм'):stat('λ₂ длиннее','Нет решения')]:[stat('Разнос линий',Math.abs(l2-l1)*1e9,'нм'),stat('Частота ν₁',C/l1/1e12,'ТГц'),stat('Частота ν₂',C/l2/1e12,'ТГц')]),stat('Видность биений',visibility*100,'%')],
   plot:graph('t, пс','I / Iср, отн. ед.',0,T*3,x=>1+visibility*Math.cos(2*pi*x/T),[[T,'T'],[2*T,'2T']]),
   note:'За единицу принята средняя интенсивность. На графике три периода, фаза в начале равна нулю. Выберите линию для расчёта отражательной решётки.',
   links:lines.map((l,i)=>link(names[i]+' · '+Number(nm(l).toPrecision(8)).toLocaleString('ru-RU',{maximumSignificantDigits:8})+' нм →','designer',{wave:nm(l)}))};
  }
 },
 designer:{
  fields:s=>[mode('Найти период','Найти длину волны','Найти угол'),menu('kind','Тип решётки',['Отражательная','Пропускающая']),...(s.mode===1?[]:[field('wave','Длина волны считывания λ',839.1,'wave')]),...(s.mode===0?[]:[field('period','Период Λ',300,'wave')]),
   field('n','n стекла при считывании',1.49,'','index'),
   ...(s.mode===2?[]:[menu('side','Где задан угол?',['В стекле','В воздухе']),field('theta','Угол от нормали',0,'angle','zero')])],
  hint:'0° означает падение по нормали. Значение n = 1,49 дано для примера. Подставьте показатель вашего стекла при считывании.',
  solve({mode,wave,period,n,side,theta,kind=0}){
   if(kind===1){
    if(mode===2){
     const u=wave/(2*n*period);
     check(u<1-1e-14,'Увеличьте период. Для прохождения внутри стекла он должен быть больше '+(wave*1e9/(2*n)).toPrecision(7)+' нм.');
     theta=Math.asin(u);
    }else{
     check(theta>0&&theta<pi/2,'Задайте угол больше 0° и меньше 90°. При нормальном падении нет решения первого порядка для ненаклонных штрихов.');
     if(side)theta=Math.asin(Math.sin(theta)/n);
     if(mode===0)period=wave/(2*n*Math.sin(theta));
     else wave=2*n*period*Math.sin(theta);
    }
    const tangent=n*Math.sin(theta),ext=tangent<1-1e-14?Math.asin(tangent):null;
    const minAngle=Math.min(5,theta/deg*.65);
    return {geometry:{theta,ext,wave,period,n,transmission:true},
     lead:['Нужный период решётки','Длина волны Брэгга',ext===null?'Угол внутри стекла':'Угол установки в воздухе'][mode],
     value:[stat('',period*1e9,'нм'),stat('',wave*1e9,'нм'),stat('',(ext??theta)/deg,'°')][mode],
     stats:[stat('Период Λ',period*1e9,'нм'),stat('Длина волны',wave*1e9,'нм'),stat('Частота штрихов',.001/period,'мм⁻¹'),
      stat('Угол в стекле',theta/deg,'°'),ext===null?stat('Ввод из воздуха','Недоступен'):stat('Угол в воздухе',ext/deg,'°'),
      ext===null?stat('Разнос в стекле',2*theta/deg,'°'):stat('Разнос порядков в воздухе',2*ext/deg,'°')],
     plot:mode===0?graph('θ в стекле, °','Требуемый период, нм',minAngle,90,x=>wave*1e9/(2*n*Math.sin(x*deg)),[[theta/deg,'θ']]):graph('θ в стекле, °','Длина волны Брэгга, нм',0,90,x=>2*n*period*1e9*Math.sin(x*deg),[[theta/deg,'θ']]),
     note:'Углы даны от нормали. На графике показаны внутренние углы, включая недоступные из воздуха. Усадка при обработке не учитывается.',
     links:[link('Рассчитать углы записи →','bragg',{kind:'t',unit:'nm',period:nm(period),method:'auto'})]};
   }
   if(mode===2){
    let u=wave/(2*n*period);
    check(u<=1+1e-14,'Для этой длины волны нужен период не менее '+(wave*1e9/(2*n)).toPrecision(7)+' нм.');
    theta=u>1-1e-13?0:Math.acos(u);
   }else{
    check(theta<pi/2,'Угол должен быть меньше 90°.');
    if(side)theta=Math.asin(Math.sin(theta)/n);
    if(mode===0)period=wave/(2*n*Math.cos(theta));
    else wave=2*n*period*Math.cos(theta);
   }
   const sin=n*Math.sin(theta),air=sin<1-1e-14;
   const ext=air?Math.asin(sin):null;
   return {geometry:{theta,ext,wave,period,n},
    lead:['Нужный период решётки','Длина волны отражения',air?'Угол установки в воздухе':'Угол внутри стекла'][mode],
    value:[stat('',period*1e9,'нм'),stat('',wave*1e9,'нм'),stat('',(ext??theta)/deg,'°')][mode],
    stats:[stat('Период Λ',period*1e9,'нм'),stat('Длина волны',wave*1e9,'нм'),stat('Частота штрихов',.001/period,'мм⁻¹'),stat('Угол в стекле',theta/deg,'°'),air?stat('Угол в воздухе',Math.asin(sin)/deg,'°'):stat('Ввод из воздуха','Недоступен'),stat('При нормальном падении',2*n*period*1e9,'нм')],
    plot:mode===0?graph('θ в стекле, °','Требуемый период, нм',0,Math.min(89.99999999999999,Math.max(50,theta/deg+(90-theta/deg)*.2)),x=>wave*1e9/(2*n*Math.cos(x*deg)),[[theta/deg,'θ']]):graph('θ в стекле, °','Длина волны Брэгга, нм',0,90,x=>2*n*period*1e9*Math.cos(x*deg),[[theta/deg,'θ']]),
    note:(air?'':'Из воздуха через плоскую грань этот угол недоступен. Проверьте ввод через призму. ')+'В расчёт записи передаётся период без поправки на усадку.',
    links:[link('Рассчитать углы записи →','bragg',{kind:'r',unit:'nm',period:nm(period),method:'auto'})]};
  }
 }
};

// q = z + i zR. Propagation and thin lens in SI units.
function lens([x,y],f){
 const u=(f-x)**2+y*y;
 return [f*(x*(f-x)-y*y)/u, y*f*f/u];
}
const radius=([x,y],wl)=>Math.sqrt(wl/pi/y)*Math.hypot(x,y);
const shift=([x,y],d)=>[x+d,y];
const focusFields=s=>[menu('lens','Линза',['Без линзы','Тонкая линза']),...(s.lens?[field('f','Фокусное расстояние',200,'len','signed'),field('pos','Положение линзы',100,'len','zero')]:[])];
models.beam={
 fields:s=>[mode('Размер на расстоянии','По расходимости','Пятно в фокусе','Подобрать линзу'),wave(),field('m','Качество пучка M²',1,'','index'),
   ...(s.mode>=2?[field('diam','Диаметр пучка на линзе',2,'len'),s.mode===2?field('f','Фокусное расстояние',200,'len'):field('target','Нужный диаметр в фокусе',.1,'len'),
   menu('front','Фронт на линзе',['Плоский','Сферический']),
   ...(s.front?[field('curvature','Радиус фронта R до линзы',1000,'len','signed')]:[])]:[
   s.mode?field('div','Полуугол',.34,'div'):field('w','Радиус w₀',1,'len'),
   field('z','Расстояние от перетяжки',500,'len','zero'),...focusFields(s)])],
 hint:'Для гауссова профиля диаметр измеряют на уровне 1/e². При M² > 1 используется диаметр по второму моменту. Если M² неизвестно, единица даёт оценку для идеального пучка.',
 solve({mode,m,wave,w,div,z,lens:has,f,pos,diam,target,curvature}){
  let wl=m*wave;
  if(mode>=2){
   w=diam/2;
   const zr=pi*w*w/wl;
   const incidentPower=curvature?1/curvature:0;
   if(mode===3){
    check(target<diam,'Для фокусировки выберите диаметр меньше входного пучка.');
    const ratio=target/diam;
    const power=incidentPower+Math.sqrt(1-ratio*ratio)/(zr*ratio);
    check(power>0,'Заданное пятно требует нулевой или отрицательной оптической силы. Уменьшите диаметр или измените фронт.');
    f=1/power;
   }
   const convergence=1/f-incidentPower;
   check(convergence>0,'За линзой нет действительной перетяжки. Уменьшите фокусное расстояние или проверьте знак R.');
   const out=lens([0,zr],1/convergence),dist=-out[0],wo=Math.sqrt(wl*out[1]/pi),angle=wl/(pi*wo);
   const spot=stat('Диаметр в фокусе',2*wo*1e6,'мкм'),fl=stat('Фокусное расстояние',f*1000,'мм');
   return {lead:mode===2?'Минимальный диаметр пятна':'Фокусное расстояние линзы',value:mode===2?spot:fl,
    stats:[stat('От линзы до пятна',dist*1000,'мм'),mode===2?fl:spot,stat('Длина Рэлея',out[1]*1000,'мм'),stat('Диаметр в плоскости f',2*radius(shift(out,f),wl)*1e6,'мкм'),stat('Полуугол после линзы',angle*1e3,'мрад'),stat('Радиус в фокусе',wo*1e6,'мкм')],
    focus:{wo,dist,f},plot:graph('От линзы, мм','Радиус пучка ±w, мм',0,dist*2000,x=>radius(shift(out,x/1e3),wl)*1e3,[[0,'Линза'],[dist*1000,'Пятно']],true),
    note:(angle>.15?'Большая расходимость. Точность параксиального расчёта ограничена. ':'')+'Минимум диаметра и плоскость геометрического фокуса f могут не совпадать. На графике расстояния отсчитываются от линзы.',
    links:[link('Плотность энергии в фокусе →','pulse',{d:wo*2000,shape:0})]};
  }
  if(mode)w=wl/(pi*div);
  const zr=pi*w*w/wl,q=[0,zr];
  const out=has?lens([pos,zr],f):q,loc=(has?pos:0)-out[0],wo=Math.sqrt(wl*out[1]/pi);
  const at=x=>radius(has&&x>=pos?shift(out,x-pos):[x,zr],wl);
  const end=Math.max(z===0&&(!has||pos===0)?zr:0,z,has?pos:0,loc>0&&loc<=5*Math.max(z,pos||0)?loc*1.25:0);
  const marks=[[z*1000,'z']];if(has)marks.push([pos*1000,'Линза']);
  const angle=wl/(pi*wo);
  return {lead:'Диаметр в заданной плоскости',value:stat('',2*at(z)*1000,'мм'),stats:[stat('Радиус при z',at(z)*1000,'мм'),stat('Диаметр при z',2*at(z)*1000,'мм'),stat('Исходный w₀',w*1000,'мм'),stat(has?'Новый радиус w₀':'Радиус перетяжки',wo*1e6,'мкм'),stat('Длина Рэлея',out[1]*1000,'мм'),stat('Полуугол',angle*1000,'мрад'),...(has?[stat('От линзы до перетяжки',-out[0]*1000,'мм'),stat('Радиус на линзе',at(pos)*1000,'мм')]:[])],
  plot:graph('z, мм','Радиус пучка ±w, мм',0,end*1000,x=>at(x/1000)*1000,marks,true),
  note:(has?'Длина Рэлея и полуугол указаны для пучка после линзы. '+(out[0]>0?'Перетяжка мнимая и расположена перед линзой. ':'')+(z<pos?'Плоскость наблюдения перед линзой. ':''):'')+(angle>.15||wl/(pi*w)>.15?'Большая расходимость. Параксиальное приближение может быть неточным.':''),
  links:[link('Диаметр при z → импульс','pulse',{d:at(z)*2000})]};
 }
};
// Matrix product in traversal order. The reference plane is just after mirror 1.
function roundTrip(L,r1,r2,f,pos){
 const gap=d=>[1,d,0,1],power=p=>[1,0,-p,1];
 const leg=[gap(pos),power(f?1/f:0),gap(L-pos)];
 return [...leg,power(r2?2/r2:0),...leg.reverse(),power(r1?2/r1:0)].reduce(
  ([a,b,c,d],[A,B,C,D])=>[A*a+B*c,A*b+B*d,C*a+D*c,C*b+D*d],[1,0,0,1]);
}
models.resonator={
 fields:s=>[mode('Длина резонатора','Межмодовый интервал'),
  s.mode?field('fsr','Межмодовый интервал',.0005,'freq'):field('L','Длина L',300,'len'),
  wave(),field('r1','Радиус R₁',0,'len','any'),field('r2','Радиус R₂',500,'len','any'),...focusFields(s),
  menu('solid','Среда между зеркалами',['Воздух','Плоскопараллельный элемент']),
  ...(s.solid?[field('slab','Толщина элемента',50,'len'),field('start','Начало от З₁',100,'len','zero'),
    field('phase','Фазовый показатель n',1.8,'','index'),field('group','Групповой показатель nᵍ',1.82,'','index')]:[])],
 hint:'R = 0 обозначает плоское зеркало, R > 0 — вогнутое, R < 0 — выпуклое. Для тепловой линзы укажите её эквивалентный фокус и расстояние от зеркала 1.',
 solve({mode,L,fsr,wave,r1,r2,lens:has,f,pos,slab=0,start=0,phase=1,group=1}){
  const extra=(group-1)*slab;
  if(mode)L=C/(2*fsr)-extra;
  check(L>0&&start+slab<=L+1e-14,'Элемент должен помещаться между зеркалами. Проверьте длину или межмодовый интервал.');
  // Coordinates use [height, n·angle]. Flat interfaces have unit matrix.
  const inside=x=>Math.max(0,Math.min(x-start,slab));
  const reduced=x=>x-(1-1/phase)*inside(x);
  const physical=u=>u+(phase-1)*Math.max(0,Math.min(u-start,slab/phase));
  const length=reduced(L);
  if(!has){pos=0;f=0}
  check(pos<=L,'Линза должна находиться внутри резонатора.');
  const lensAt=reduced(pos);
  const [a,b,c,d]=roundTrip(length,r1,r2,f,lensAt),h=(a+d)/2;
  const stable=Math.abs(h)<1-1e-12,border=Math.abs(Math.abs(h)-1)<=1e-12;
  const stats=[stat('Режим',stable?'Устойчив':border?'Граница':'Неустойчив'),stat('Полуслед матрицы',h),stat('Интервал мод',C/(2*(L+extra))*1e-6,'МГц'),stat('Длина L',L*1000,'мм')];
  if(slab)stats.push(stat('Групповая длина',(L+extra)*1000,'мм'),stat('Приведённая длина',length*1000,'мм'));
  if(!stable){
   return {stats,plot:graph('Длина L, мм','Полуслед матрицы',Math.max(start+slab,pos)*1000,2*L*1000,x=>{const [A,,,D]=roundTrip(reduced(x/1e3),r1,r2,f,lensAt);return (A+D)/2},[[L*1e3,'L']]),
    note:(border?'Граничный или вырожденный случай. Размер моды однозначно не определяется. ':'Устойчивой гауссовой моды нет. ')+'На графике устойчивости полуслед должен лежать строго между −1 и +1. На графике перемещается З₂, остальные элементы закреплены.'};
  }
  const q=[(a-d)/(2*c),Math.sqrt(1-h*h)/Math.abs(c)],q2=has?lens(shift(q,lensAt),f):q;
  const at=x=>radius(x>=pos?shift(q2,reduced(x)-lensAt):shift(q,reduced(x)),wave);
  const candidates=[Math.min(pos,Math.max(0,physical(-q[0]))),Math.min(L,Math.max(pos,physical(lensAt-q2[0])))];
  const waist=at(candidates[0])<at(candidates[1])?candidates[0]:candidates[1];
  stats.push(stat('Радиус на З₁',at(0)*1e3,'мм'),stat('Радиус на З₂',at(L)*1e3,'мм'),stat('Мин. радиус',at(waist)*1e6,'мкм'),stat('Положение минимума',waist*1000,'мм'));
  if(has)stats.push(stat('Радиус на линзе',at(pos)*1e3,'мм'));
  return {stats,plot:graph('z от З₁, мм','Радиус моды ±w, мм',0,L*1000,x=>at(x/1000)*1000,[[0,'З₁'],[L*1e3,'З₂'],...(has?[[pos*1e3,'Линза']]:[]),...(slab?[[start*1e3,'Вход'],[(start+slab)*1e3,'Выход']]:[])],true),
   note:'Положение минимума отсчитывается от первого зеркала. На графике показан один проход резонатора.'};
 }
};


// Uniform, lossless, unslanted volume phase grating. Lengths in SI.
// The coupling is frozen at Bragg. xi is the phase mismatch over the layer.
function sinc(x) {
  return Math.abs(x) < 1e-6 ? 1 - x*x/6 : Math.sin(x)/x;
}

function diffraction(transmission, coupling, xi, weak) {
  if (weak) return sinc(xi)**2;
  if (transmission) return (coupling*sinc(Math.hypot(coupling,xi)))**2;
  const delta = coupling**2 - xi**2;
  if (delta > 1600) return 1;
  const r = Math.sqrt(Math.abs(delta));
  const term = delta > 1e-10 ? Math.sinh(r)/r : sinc(r);
  const power = (coupling*term)**2;
  return power/(1+power);
}

function layerResponse(g, {thickness:d, modulation=0, pol=0, response, scan=0}) {
  const {n,period:L,wave:lambda,theta:t,transmission:tr}=g;
  const weak=response===1, cos=Math.cos(t), sin=Math.sin(t);
  const dn=modulation*1e-6;
  const polar=pol ? Math.abs(Math.cos(2*t)) : 1;
  const nu=pi*dn*d*polar/(lambda*cos);
  const Q=2*pi*lambda*d/(n*L*L);
  const count=d/L;
  const stats=[stat('Активный слой',d*1000,'мм'),
    tr ? stat('Параметр Q',Q) : stat('Периодов по толщине',count)];
  const warnings=[];
  const stop=message=>({stats,message,nu,Q});
  if (tr ? Q<10 : count<10)
    return stop('Слой слишком тонкий для надёжной двухволновой оценки. Для него нужен расчёт с несколькими порядками дифракции (RCWA).');
  if (!weak && dn>=n) return stop('Амплитуда Δn должна быть значительно меньше показателя стекла.');
  if (!weak && dn/n>.01) warnings.push('Велика модуляция Δn/n. Приближение слабого изменения показателя может быть неточным.');
  if (!weak && tr && Q<10*nu) warnings.push('Сильная связь при данном Q. Стоит проверить вклад высших порядков методом RCWA.');
  if (!weak && polar<1e-12) {
    stats.push(stat('Эффективность при Брэгге',0,'%'));
    return stop('При 45° связь для p-поляризации обращается в ноль. Ширина пика не определена.');
  }
  const eta=x=>diffraction(tr,nu,x,weak);
  const peak=eta(0);
  if (!weak) {
    stats.push(stat('Эффективность при Брэгге',peak*100,'%'));
    if (tr && nu>=pi-1e-12)
      return stop('Перемодуляция. При ν ≥ π центр может стать минимумом. Показана эффективность в точке Брэгга, единая ширина не приводится.');
    if (tr && nu>pi/2+1e-12) warnings.push('Первый максимум по толщине пройден. Ширина относится только к центральному лепестку, боковые могут быть выше.');
  }
  // Solve directly on the connected central lobe, independently of plot sampling.
  let lo=0,hi=weak?pi:tr?Math.sqrt(pi*pi-nu*nu):Math.hypot(pi,nu);
  for(let i=0;i<64;i++){
    const mid=(lo+hi)/2;
    if(eta(mid)>peak/2)lo=mid;
    else hi=mid;
  }
  const half=(lo+hi)/2;
  const scale=tr ? pi*d/(L*cos) : 2*pi*n*d/lambda;
  const frac=half/(scale*(tr?sin:cos));
  const angular=half/scale;
  const pm=lambda*1e12;
  const lowPm=-pm*frac/(tr?1:1+frac),highPm=pm*frac/(tr?1:1-frac);
  if(!(frac>0 && frac<1))return stop('Полоса выходит за пределы применимости приближения вблизи Брэгга.');
  if(frac>.025)warnings.push('Широкая полоса. Дисперсия и изменение связи по спектру могут существенно изменить результат.');
  const center=tr?sin:cos;
  const joined=!tr && cos+angular>=1;
  const lower=tr?Math.asin(sin-angular):joined?-Math.acos(cos-angular):Math.acos(cos+angular);
  const upper=tr?Math.asin(sin+angular):Math.acos(cos-angular);
  const angles=Number.isFinite(lower)&&Number.isFinite(upper)&&upper>lower;
  const accessible=angles && n*Math.max(Math.abs(Math.sin(lower)),Math.abs(Math.sin(upper)))<1-1e-14;
  stats.push(stat('Полоса Δλ · FWHM',highPm-lowPm,'пм'));
  if (angles) {
    stats.push(stat('Δθ в стекле · FWHM',(upper-lower)*1000,'мрад'),
      accessible?stat('Δα в воздухе · FWHM',1000*(Math.asin(n*Math.sin(upper))-Math.asin(n*Math.sin(lower))),'мрад'):stat('Полоса в воздухе','Вне апертуры'));
    if(joined)warnings.push('Угловая полоса проходит через нормаль. Указана полная ширина от отрицательного угла до положительного.');
    if(upper-lower>.15) warnings.push('Большая угловая ширина. Связь фиксирована при угле Брэгга.');
  }else warnings.push('Угловые границы выходят за допустимый диапазон. Показан спектр.');
  const height=weak?'Отклик, % от пика':'Эффективность, %';
  let plot;
  if(scan===1 && angles){
    const l=1000*(lower-t),r=1000*(upper-t);
    const span=Math.max(-l,r)+0.65*(r-l);
    const start=Math.max(-1000*(pi/2+t),-span,!tr&&!joined?-t*1000:-Infinity);
    const end=Math.min(1000*(pi/2-t),span);
    const atAngle=x=>scale*(center-(tr?Math.sin(t+x/1000):Math.cos(t+x/1000)));
    plot=graph('θ − θБ в стекле, мрад',height,start,end,
      x=>100*eta(atAngle(x)),[[l,'½'],[0,'Б'],[r,'½']]);
    if(joined&&t>1e-9)plot.marks.splice(1,0,[-2000*t,'Б']);
  } else {
    const span=highPm*2.35;
    plot=graph('λ − λБ, пм',height,Math.max(-pm*.95,-span),span,
      x=>100*eta(scale*center*x/(tr?pm:pm+x)),[[lowPm,'½'],[0,'Б'],[highPm,'½']]);
  }
  return {stats,nu,Q,half,lowPm,highPm,lower,upper,peak,angles,accessible,plot,
    message:warnings.join(' '), angularScan:scan===1&&angles};
}

const braggGeometry=models.designer.solve;
const geometryInputs=models.designer.fields;
models.designer.fields=s=>[
  ...geometryInputs(s),
  menu('response','Толщина и отклик',['Только условие Брэгга','Полоса слабой решётки','Полоса и эффективность']),
  ...(s.response ? [field('thickness','Толщина слоя d по нормали',1,'len')] : []),
  ...(s.response===2 ? [field('modulation','Амплитуда Δn, в единицах 10⁻⁶',100),
    menu('pol','Поляризация к плоскости падения',['s · перпендикулярная','p · параллельная'])] : []),
  ...(s.response ? [menu('scan','Ось графика',['Длина волны','Угол в стекле'])] : []),
  menu('change','Период после обработки',['Без изменения','Учесть изменение периода']),
  ...(s.change ? [field('strain','Изменение Λ, % (усадка со знаком −)',0,'','any')] : [])
];
models.designer.solve=args=>{
  const result=braggGeometry(args);
  const g=result.geometry;
  const factor=1+(args.strain??0)/100;
  check(factor>0,'Изменение периода должно быть больше −100 %.');
  const original=g.period/factor;
  result.recordPeriod=original;
  if(args.change)result.stats.push(stat('Период для записи',original*1e9,'нм'));
  result.links=[link('Рассчитать углы записи →','bragg',{kind:g.transmission?'t':'r',unit:'nm',period:nm(original),method:'auto'})];
  result.note=(g.ext===null?'Через плоскую грань из воздуха угол недоступен. ':'')+
    (args.mode===1?'Уточните n на найденной длине волны. ':'')+
    'В расчёт записи передаётся Λ = '+Number(nm(original).toPrecision(8)).toLocaleString('ru-RU',{maximumSignificantDigits:8})+' нм.';
  if(args.response){
    result.layer=layerResponse(g,args);
    if(result.layer.plot)result.plot=result.layer.plot;
  }
  return result;
};
