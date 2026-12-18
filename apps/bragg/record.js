const $=id=>document.getElementById(id),groups=[
['Стекло и стенд',['glass','n стекла при записи',''],['L','Плечо L, см',22],['a','Коэффициент a',1.4835694],['b','b, нм²',4341.674]],
['Апертура торца',['T','Ширина T, мм',6],['h','Глубина h, мм',10],['beam','Пучок D, мм',2]],
['Призмы и иммерсия',['l','n левой призмы',1.4438],['r','n правой призмы',1.4467],['A','A слева, °',45],['B','A справа, °',45],['c','n жидкости при λ',''],['gap','Толщина слоя, мкм','']],
['Экспозиция',['p','P слева, мкВт',20],['u','P справа, мкВт',20],['D','Пятно дозы, мм',20],['F','Средняя доза, мДж/см²',10],['contrast','Согласование, %',100]]]
const hints=['При пустом n используем дисперсию из исходного расчёта. Оба плеча стола одинаковы.','Пример размеров. T — чистая ширина между рабочими гранями. h — от торца до центра записи. D измеряется в воздухе поперёк пучка.','A — острый угол между входной и контактной гранями. Для бензилового спирта n²⁰ᴰ ≈ 1,539 при 589 нм. На 325 нм введите отдельное значение. Пустое поле n жидкости оставляет проверку жидкости открытой. Толщина указана для одного слоя с каждой стороны.','Замените примеры измерениями.']
const fields=[['mirror','Длина зеркала',100],['diameter','Диаметр пучка',30],['wide','Ширина образца',10],['level','Глубина',0],['width','Ширина',25],['depth','Глубина',2],['dia','Диаметр',2],['period','',1],['z','',325],...groups.flatMap(g=>g.slice(1))];
$('extra').innerHTML=groups.map(([name,...rows],i)=>'<details id="group'+i+'" '+(i===2&&window.innerWidth>780?'open':'')+'><summary>'+name+'</summary>'+rows.map(([k,label,v])=>'<label>'+label+'<input autocomplete="off" inputmode="decimal" id="'+k+'" value="'+v+'"></label>').join('')+(i===2?'<label>Контакт<select id="medium"><option value="ba">Бензиловый спирт</option><option value="other">Другая жидкость</option><option value="air">Воздух</option><option value="direct">Без прослойки</option></select></label>':'')+'<small>'+hints[i]+'</small></details>').join('')
$('group3').insertAdjacentHTML('afterbegin','<label>Входные данные<select id="doseMode"><option value="power">Мощности и диаметр</option><option value="density">Облучённости на образце</option></select></label>');
$('group3').prepend($('group3').querySelector('summary'));
const {PI,sin,cos,tan,asin,sqrt,abs,min,max}=Math,R=PI/180,as=x=>asin(x)/R,fmt=(v,n=3)=>v.toFixed(n).replace('.',','),ang=x=>fmt(x)+'°',cards=a=>a.map(([name,v])=>'<span>'+name+'<b>'+v+'</b></span>').join('');
const f=x=>fmt(abs(x)<.00005?0:x,4)+'°',valid=x=>Number.isFinite(x)&&x>0;
const names={edge:'Один полированный торец',face:'Противоположные грани',prism:'Две контактные призмы'};
function solve(input,unit,method){
let medium=input.medium||'ba',label={ba:'Бензиловый спирт',air:'Воздух',other:'Иммерсионная жидкость',direct:'Прямой оптический контакт'}[medium];
let {period,z,glass,L,l,r,A,B,c,a,b,T,h,beam}=input;
if(!valid(period)||!valid(z))throw 'Введите положительный период или частоту и длину волны записи.';
let m=glass===null?a+b/z**2:glass;
if(!Number.isFinite(m)||m<=1)throw 'Уточните показатель стекла или коэффициенты дисперсии.';
let P=unit==='um'?period*1000:unit==='freq'?1e6/period:period,u=z/(2*P),s=u/m;
if(!(s>0&&s<=1+1e-14))throw 'Период недостижим в этом стекле. При λ = '+fmt(z,2)+' нм минимальный период равен '+fmt(z/(2*m),6)+' нм.';
if(s>1-1e-14)s=1;
let theta=as(s),q=s===1?0:sqrt(max(0,(m-u)*(m+u))),alpha=u<1?as(u):null;
if(medium==='air') c=1;
if(medium==='direct') c=null;
let missing=c===null&&medium!=='direct',pass=medium==='direct'||(!missing&&valid(c)&&c>=1&&c>q);
let angle=(medium==='direct'||!pass)?null:as(q/c),gap=input.gap;
let shift=angle!==null&&Number.isFinite(gap)&&gap>=0?gap*tan(angle*R):null;
let layer={medium,label,c,missing,pass,angle,gap,shift};
let options={edge:{},prism:{},face:{}};
let g0=q<1?90-as(q):null;
options.edge=u<1?{g:alpha,msg:'Нужен полированный торец под 90° к рабочей грани.'}:{reason:'При вводе из воздуха требуется Λ > '+fmt(z/2,4)+' нм.'};
options.face=q<1?{g:g0,msg:'Без призм, угол к каждой нормали '+f(90-g0)+'.'}:{reason:'Для прямого ввода из воздуха нужно q < 1. Сейчас q = '+fmt(q,6)+'.'};
function arm(N,A,side){
if(!valid(N)||N<=1||!valid(A)||A>=90)throw 'Проверьте показатели и острые углы граней обеих призм.';
if(q>=N)throw side+' призма не подходит. Требуется n > '+fmt(q,6)+'.';
let r=as(q/N),j=r-A,h=N*sin(j*R);
if(abs(h)>=1)throw side+' призма не допускает ввода из воздуха через заданную грань.';
let e=as(h),g=90-A-e;if(!(g>0&&g<90))throw side+' призма требует изменения угла граней или разводки пучков.';
return {N,A,r,j,e,g}}
try{
if(q>=max(l,r))throw 'Для обеих призм требуется n > '+fmt(q,6)+'. Введены '+fmt(l,4)+' и '+fmt(r,4)+'. Изменение угла граней не поможет.';
let left=arm(l,A,'Левая'),right=arm(r,B,'Правая');
if(!missing&&!pass)throw 'Проверьте контактный слой. Требуется n ≥ 1 и n > '+fmt(q,6)+'.';
options.prism={left,right,msg:missing?'Углы рассчитаны при условии n жидкости > '+fmt(q,6)+'. Введите n при записи для проверки.':'Геометрия допускает ввод через заданные границы.'}
}catch(e){options.prism={reason:String(e)}}
// Prefer verified access over a missing liquid index or a clipped end face.
const edgeKnown=alpha!==null&&[h,T,beam].every(valid);
const edgeFits=edgeKnown&&2*h*tan(theta*R)+beam/cos(alpha*R)<=T+1e-10
  &&(!valid(L)||h*tan(theta*R)<10*L/sqrt(2));
const preference=[
  ...(!missing?['prism']:[]),
  ...(edgeFits?['edge']:[]),
  'face','prism','edge'
];
const preferred=preference.find(k=>!options[k].reason);
if(edgeKnown&&!edgeFits)options.edge.msg+=' Для заданных размеров не хватает ширины торца или места на столе.';
let key=method==='auto'?preferred:method;
let base={layer,options,preferred,key,z,P,theta,m,q,L,u};
if(!key||options[key].reason)return {...base,blocked:true};
let armset=options[key],left=armset.left||{g:armset.g},right=armset.right||{g:armset.g},beta=left.g+right.g,psi=(left.g-right.g)/2,d=valid(L)?L/sqrt(2):NaN,H=d/tan(beta*R/2);
let fit=null
if(key==='edge'&&[h,T,beam].every(valid)){
let offset=h*tan(theta*R),width=2*offset+beam/cos(alpha*R),back=offset/tan(alpha*R);
fit={T,h,beam,offset,width,back,maxD:max(0,(T-2*offset)*cos(alpha*R)),maxH:max(0,(T-beam/cos(alpha*R))/(2*tan(theta*R))),entry:d+H-back/10,center:d+H+(h-back)/10,works:width<=T+1e-10,room:!valid(L)||back<10*H}
}
return {...base,left,right,beta,psi,d,H,fit}
}
const blue='#263fc4',teal='#087d72',navy='#191919',gray='#585966',amber='#a05714',faint='#c7d7e1';
function canvas(h){
let buf='<svg xmlns="http://www.w3.org/2000/svg" width="900" height="'+h+'" viewBox="0 0 900 '+h+'" style="font-family:Arial,sans-serif;background:white"><rect width="900" height="'+h+'" fill="white"/>';
const poly=(a,c,s=c,w=1)=>buf+='<polygon points="'+a.join(' ')+'" fill="'+c+'" stroke="'+s+'" stroke-width="'+w+'"/>',line=([x,y],[u,v],c=navy,w=2,d='')=>buf+='<line x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+v+'" stroke="'+c+'" stroke-width="'+w+'" stroke-dasharray="'+d+'"/>',txt=(x,y,t,c=navy,z=17,a='middle',bold=0)=>buf+='<text x="'+x+'" y="'+y+'" text-anchor="'+a+'" fill="'+c+'" font-size="'+z+'" font-weight="'+(bold?700:400)+'">'+t+'</text>',dot=([x,y],c=navy,r=5)=>buf+='<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>',
arrow=(p,q,c,f=.57,w=3)=>{line(p,q,c,w);let x=p[0]+(q[0]-p[0])*f,y=p[1]+(q[1]-p[1])*f,a=Math.atan2(q[1]-p[1],q[0]-p[0]),u=cos(a),v=sin(a);poly([[x+7*u,y+7*v],[x-6*u-5*v,y-6*v+5*u],[x-6*u+5*v,y-6*v-5*u]],c)},
arc=(p,r,b,e,c)=>{let pt=a=>[p[0]+r*cos(a*R),p[1]+r*sin(a*R)];buf+='<path d="M'+pt(b)+' A '+r+' '+r+' 0 0 1 '+pt(e)+'" stroke="'+c+'" stroke-width="2" fill="none"/>'};
return {poly,line,txt,dot,arrow,arc,end:()=>buf+'</svg>'}}
function plan({L,d,H,beta,psi,w,z,transmission=false}){
let {poly,line,txt,dot,arrow,arc,end}=canvas(484),k=340/max(L,(d+H)/sqrt(2)),a=L*k,b=(d+H)*k/sqrt(2),X=87,Y=81,O=[X,Y],U=[X+a,Y],V=[X,Y+a],M=[X+a/2,Y+a/2],P=[X+b,Y+b],pt=(p,l,u)=>[p[0]+l*cos(u*R),p[1]+l*sin(u*R)];
line(U,V,faint,1.6,'6 5');line(O,P,gray,1.6,'6 5');
arrow(O,U,teal);arrow(O,V,blue);arrow(V,P,blue);arrow(U,P,teal);
let tilt=45-beta/2;for(let [p,u] of [[U,(90-tilt)/2],[V,(90+tilt)/2]]){line(pt(p,-22,u),pt(p,22,u),navy,7)}
poly([[X-11,Y-11],[X+11,Y-11],[X+11,Y+11],[X-11,Y+11]],'#e4f0f8',navy,2);line([X-11,Y-11],[X+11,Y+11]);
txt(X-18,Y-19,'O',navy,18,'middle',1);if(a>85){txt(X+a/2,Y-13,'L',teal);txt(X-14,Y+a/2,'L',blue)}txt(U[0]+10,Y-29,'Зп',teal,18,'middle',1);txt(X-28,V[1]+14,'Зл',blue,18,'middle',1);
if(a>85){dot(M,gray,4);txt(M[0]+10,M[1]-12,'M',gray)}dot(P,navy);txt(P[0]+13,P[1]+22,'P',navy,18,'middle',1);
if(a>100)txt(X+a/4-10,Y+a/4+14,'d',gray);
if(b-a/2>90){if(beta>23)txt((M[0]+P[0])/2-12,(M[1]+P[1])/2+16,'H',gray);arc(P,58,225-beta/2,225+beta/2,amber);if(beta>27)txt(P[0]-38,P[1]-22,'β',amber,19);else txt(P[0]-60,P[1]-12,'β',amber,18)}
line([503,40],[503,449],faint,1);txt(539,53,'Вид сверху',navy,22,'start',1);txt(539,84,'Запись '+fmt(z,2)+' нм',gray,17,'start');
let rows=[['Зеркало Зл',ang((135-beta/2)/2)],['Зеркало Зп',ang((45+beta/2)/2)],[transmission?'Входная грань':'Стекло',ang(transmission?135:45+psi)],['Плечо L',fmt(L)+' см'],['OP',fmt(d+H)+' см'],['Угол β',ang(beta)]];
rows.forEach(([s,v],i)=>{let y=131+37*i;txt(539,y,s,gray,17,'start');txt(856,y,v,navy,18,'end',1);line([539,y+10],[856,y+10],faint,1)});
txt(539,373,'Зл — левое зеркало',blue,17,'start',1);txt(539,401,'Зп — правое зеркало',teal,17,'start',1);txt(539,438,'Углы от горизонтали по часовой.',gray,16,'start');return end()}
function block({left,right,theta,q,P,beta,layer}){
let {poly,line,txt,dot,arrow,arc,end}=canvas(460),h=38,mid=315,sy=h/tan(theta*R);
let size=max(...[left,right].map(v=>sy+138*cos(v.r*R)+138*sin(v.r*R)/tan(v.A*R))),k=min(1,222/size);
h*=k;sy*=k;
let liquid=layer.medium!=='direct',w=liquid?min(16,layer.angle===null?16:37/max(1e-8,tan(layer.angle*R))):0;
let lift=layer.angle===null?0:w*tan(layer.angle*R);
for(let s of [-1,1])if(liquid){
let gx=450+s*h,px=gx+s*w;
poly([[gx,85],[px,85],[px,374],[gx,374]],'#ffda83','#c18926',1);
line([px,85],[450+s*99,57],amber,1.3);
}
if(liquid)txt(450,52,layer.label+'   × 2',amber,16,'middle',1);
poly([[450-h,63],[450+h,63],[450+h,374],[450-h,374]],'#f7edd6','#c4a26c',1.5);
for(let x=450-h+6;x<450+h-2;x+=6)line([x,275],[x,356],'#c7964c',1.1);
for(let [s,v,c,name] of [[-1,left,blue,'Левая призма'],[1,right,teal,'Правая призма']]){
let W=450+s*(h+w),U=[W,mid-sy-lift],G=[450+s*h,mid-sy],x=138*k*sin(v.r*R),y=138*k*cos(v.r*R),E=[W+s*x,U[1]-y],top=E[1]-x/tan(v.A*R),extra=min(290-x, (374-E[1])*tan(v.A*R)),outer=W+s*(x+extra),base=E[1]+extra/tan(v.A*R);
poly([[W,top],[outer,base],[outer,374],[W,374]],s<0?'#e1edfc':'#dbf2ee',c,1.4);
let len=min((E[1]-47)/cos(v.g*R),(s<0?E[0]-36:864-E[0])/sin(v.g*R));
let src=[E[0]+s*len*sin(v.g*R),E[1]-len*cos(v.g*R)];
line([E[0]+s*80*cos(v.A*R),E[1]-80*sin(v.A*R)],[E[0]-s*60*cos(v.A*R),E[1]+60*sin(v.A*R)],gray,1.5,'5 4');
line([W+s*104,U[1]],[W,U[1]],gray,1.5,'5 4');
arrow(src,E,c);arrow(E,U,c,.52);if(liquid)line(U,G,c,2.7,layer.missing?'3 3':'');line(G,[450,mid],c,3);dot(E,c,4);
txt(450+s*304,30,name,c,19,'middle',1);
txt(450+s*354,258,'ε = '+ang(v.e),c,17);txt(450+s*354,288,'r = '+ang(v.r),c,17);txt(450+s*354,318,'γ = '+ang(v.g),c,17);
}
dot([450,mid],amber,5);txt(450,24,'Стекло',navy,19,'middle',1);
txt(450,409,'Внутри стекла угол между пучками равен '+ang(2*theta),navy,18,'middle',1);txt(450,440,'Период Λ = '+fmt(P,3)+' нм. '+(liquid?(layer.missing?'Пунктир в жидкости условный. Уточните n при записи.':'Толщина слоя иммерсии показана условно.'):'Штриховка показывает плоскости решётки.'),gray,16);
return end()}
function edgePlot({P,z,m,theta,beta,fit}){
let a=beta/2,{poly,line,txt,dot,arrow,arc,end}=canvas(408),X=326,Y=201;
let span=min(294,77/max(1e-14,tan(theta*R))),dy=span*tan(theta*R),C=X+span;
let half=fit?max(36,min(107,span*fit.T/(2*fit.h))):max(76,dy+24),th=max(dy+13,half),exit=min(823,C+min(145,span*.7));
let w=fit?span*fit.beam/(2*fit.h*cos(a*R)):0;let len=min(279,(115-dy)/max(1e-15,tan(a*R))),xb=X-len;
txt(28,32,'Запись  '+fmt(z,1)+' нм',navy,20,'start',1);txt(873,32,'Период  '+fmt(P,3)+' нм',navy,20,'end',1);
line([28,47],[872,47],faint,1);
poly([[X,Y-th],[837,Y-th],[837,Y+th],[X,Y+th]],'#f2f7fb','#b5c9db',1.3);
for(let s of [-1,1])line([X,Y+s*th],[837,Y+s*th],navy,3);
line([X,Y-th],[X,Y+th],amber,4);
line([25,Y],[844,Y],gray,1.3,'7 5');
txt(29,78,'Воздух',gray,17,'start',1);txt(X+19,78,'Стекло    n = '+fmt(m,5),navy,17,'start',1);
if(fit&&fit.works&&w<70&&dy+w<=th+.1){
for(let sign of [-1,1]){
let y=Y+sign*dy,ys=y+sign*len*tan(a*R),col=sign===1?'#195bbb16':'#00857718';
if(abs(ys-Y)+w<146)poly([[xb,ys-w],[X,y-w],[C,Y-w],[C,Y+w],[X,y+w],[xb,ys+w]],col,'none',0)
else poly([[X,y-w],[C,Y-w],[C,Y+w],[X,y+w]],col,'none',0)
}}
for(let k=-4;k<=4;k++)line([C-min(51,span*.46),Y+k*5],[C+min(51,span*.46),Y+k*5],'#bf7924',1.7)
for(let [s,col] of [[-1,teal],[1,blue]]){
let y=Y+s*dy,E=[X,y],p=[xb,y+s*len*tan(a*R)];
line([X-min(190,len),y],[X+min(95,span),y],gray,1.15,'4 4');
arrow(p,E,col,.47,3.4);arrow(E,[C,Y],col,.54,3.4);line([C,Y],[exit,Y-s*(exit-C)*tan(theta*R)],col,2.4,'6 4');dot(E,col,4.2);
let rad=min(106,len*.72);if(s<0)arc(E,rad,180,180+a,col);else arc(E,rad,180-a,180,col)
txt(26,s<0?102:310,(s<0?'Зп   +':'Зл   −')+ang(a),col,17,'start',1)
}
dot([C,Y],amber,5);txt(C+10,Y-35,'C',amber,17,'start',1);
let g=792;arrow([g,Y-th-15],[g,Y-10],amber,.68,2.6);line([g,Y+8],[g,Y+th-9],amber,1.6,'4 4');txt(g,78,'K',amber,18,'middle',1)
line([X,324],[C,324],gray,1.4);for(let x of [X,C])line([x,319],[x,329],gray,1.4);
txt(X-12,329,'Входной торец',amber,16,'end',1);txt((X+C)/2,348,fit?'h = '+fmt(fit.h,2)+' мм':'Глубина h',navy,16);
line([28,364],[872,364],faint,1);
txt(28,391,'В воздухе  '+ang(beta),navy,18,'start',1);txt(450,391,'В стекле  '+ang(2*theta),navy,18,'middle',1);txt(872,391,'θ = '+ang(theta),navy,18,'end',1);
return end()}
function facePlot({theta,beta,P,z,m}){
let {poly,line,txt,dot,arrow,arc,end}=canvas(378),C=[450,201],g=beta/2,h=min(104,72*tan(theta*R)),sy=h/tan(theta*R);
txt(28,34,'Ввод через рабочие грани',navy,20,'start',1);txt(872,34,'Λ = '+fmt(P,3)+' нм',navy,20,'end',1)
poly([[450-h,61],[450+h,61],[450+h,309],[450-h,309]],'#f2f7fb',navy,2);
for(let i=-4;i<=4;i++)line([450+6*i,154],[450+6*i,258],'#c78c34',1.5);
for(let [s,col] of [[-1,blue],[1,teal]]){
let E=[450+s*h,201-sy],l=min(273,(E[1]-62)/max(1e-15,cos(g*R)));
line([450+s*367,E[1]],E,gray,1.5,'5 5');arrow([E[0]+s*l*sin(g*R),E[1]-l*cos(g*R)],E,col);
arrow(E,C,col);dot(E,col,4);txt(450+s*298,262,'i = '+ang(90-g),col,18,'middle',1)}
dot(C,amber,5);txt(450,349,'Угол пучков в воздухе '+ang(beta)+'    /    в стекле '+ang(theta*2),navy,18,'middle',1);return end()}
function fallback(v){
let {poly,line,txt,dot,arrow,arc,end}=canvas(315)
txt(450,45,'Требуемые направления в стекле',navy,21,'middle',1)
let c=[450,210],t=v.theta*R;line([450,58],[450,248],gray,1.5,'5 4');
for(let [s,col] of [[-1,blue],[1,teal]]){arrow([450+s*145*sin(t),210-145*cos(t)],c,col);txt(450+s*253,139,'θ = '+ang(v.theta),col,19,'middle',1)}
dot(c,amber,4);txt(450,282,'Угол между пучками '+ang(v.theta*2)+'. Показаны только внутренние лучи.',navy,18);return end()}
function layerSummary(v,input){
let {q,layer:l,options,z,key,blocked}=v,fr=x=>fmt(x,6),good=x=>valid(x)&&x>1&&x>q;
let row=(name,n,status)=>'<tr><td>'+name+'</td><td>'+n+'</td><td>'+status+'</td></tr>';
let arm=(name,n,A)=>{
let reason='Проверьте n и A';
if(valid(n)&&n>1&&valid(A)&&A<90){
if(!good(n))reason='n ≤ q';
else{let h=n*sin((as(q/n)-A)*R),g=abs(h)>=1?NaN:90-A-as(h);reason=abs(h)>=1?'Нет ввода':g<=0||g>=90?'Проверьте грань':'Проходит'}}
return row(name,valid(n)?fr(n):'—',reason)};
let lim=q>1&&valid(input.A)&&input.A<90&&valid(input.B)&&input.B<90?[input.A,input.B].map(A=>Math.hypot(q,(q-1)/tan(A*R))):null;
let note=lim?'Для положительного угла γ в этой разводке требуется n левой призмы > '+fr(lim[0])+' и правой > '+fr(lim[1])+'. Это нижняя граница. Калькулятор отдельно проверяет ввод через наклонные грани.':'';
return '<details '+(key==='prism'||blocked?'open':'')+'><summary>Призмы и иммерсия при '+fmt(z,2)+' нм</summary><p>'+(key!=='prism'&&!blocked?'Проверка альтернативы с призмами. В показанной схеме иммерсия не нужна. ':'')+'Для параллельных поверхностей необходимо n > q = '+fr(q)+' во всех промежуточных средах.</p><table><thead><tr><th>Среда</th><th>n при записи</th><th>Проверка</th></tr></thead><tbody>'+arm('Левая призма',input.l,input.A)+row(l.label,l.medium==='direct'?'—':valid(l.c)?fr(l.c):'—',l.medium==='direct'?'Нет слоя':l.missing?'Уточните n':l.pass?'Проходит':'Нет ввода')+arm('Правая призма',input.r,input.B)+'</tbody></table><p>'+note+'</p>'+(l.angle===null?'':'<p>Требуемый угол в прослойке к нормали '+f(l.angle)+'. '+(l.shift===null?'Введите толщину слоя для расчёта смещения.':'За один слой луч смещается вдоль грани на '+fmt(l.shift,3)+' мкм.')+'</p>')+(l.medium==='ba'?'<p>Справочное n²⁰ᴰ = 1,539 соответствует линии D натрия. При записи задайте n для своей длины волны.</p>':'')+'</details>'
}
function result(v,input){
$('layers').innerHTML=layerSummary(v,input);
let {key,options,preferred,blocked,P,z,m,theta,q,left,right,beta,psi,fit,d,H,L}=v;
$('alternatives').innerHTML=['prism','edge','face'].map(k=>'<p><b>'+names[k]+'</b> '+(options[k].reason||options[k].msg)+' '+(options[k].reason?'':'<button type="button" data-type="'+k+'">Показать</button>')+'</p>').join('');
$('group1').className=key==='edge'?'':'inactive';$('group2').className=key==='prism'?'':'inactive';
$('scheme').textContent=blocked?'ПРОВЕРКА ГЕОМЕТРИИ':$('method').value==='auto'?'АВТОМАТИЧЕСКИЙ ВЫБОР':'РУЧНОЙ ВЫБОР';
$('title').textContent=blocked?'Ввод невозможен в выбранной схеме':names[key];
if(blocked){
$('fig2').innerHTML=fallback(v);$('exp2').disabled=false;
$('status').innerHTML='<div class="error">'+(key?options[key].reason:'Уточните параметры призм и контактного слоя.')+(preferred?' <button data-type="'+preferred+'">Перейти к схеме «'+names[preferred]+'»</button>':'')+'</div>';return}
let edge=key==='edge',prism=key==='prism',a=45+psi,alpha=beta/2,straight=beta>=180-1e-8;
$('fig2').innerHTML=edge?edgePlot(v):prism?block(v):facePlot(v);$('exp2').disabled=false;
$('metrics').innerHTML=cards([[edge?'От нормали торца':'К плоскости в стекле',f(edge?alpha:theta)],['Между лучами в воздухе',f(beta)],['Между лучами в стекле',f(2*theta)],['Частота',fmt(1e6/P,2)+' мм⁻¹']]);
$('status').innerHTML='<div class="note">'+(edge?'Оба пучка входят в один полированный торец. Рабочие грани показаны тёмными горизонтальными линиями. Через них решётку считывают на отражение. K направлен поперёк пластины.':prism?'Каждая призма контактирует со своей рабочей гранью стекла. Проверяйте n при длине волны записи.':'Каждый пучок входит из воздуха через свою рабочую грань. Угол к её нормали равен '+f(90-alpha)+'.')+'</div>';
$('choice').textContent=(edge?'Узел на рисунке повёрнут относительно плана стола. C — центр записи. Показаны оси пучков. Размеры и шаг штриховки условны. ':'Рисунок показывает центральные лучи. ')+(!prism&&options.prism.reason?'Для схемы с призмами есть ограничение. '+options.prism.reason:'');
if(prism&&v.layer.medium!=='direct'&&v.layer.gap!==null&&!(v.layer.gap>=0&&Number.isFinite(v.layer.gap)))
 $('status').innerHTML+='<div class="error">Толщина прослойки должна быть неотрицательной. Смещение не рассчитано.</div>';
if(prism&&v.layer.missing)$('status').innerHTML+='<div class="error">Углы условные. Для жидкости требуется n > '+fmt(q,6)+' при '+fmt(z,2)+' нм. Уточните n жидкости и её пропускание.</div>';
if(edge){
if(!fit)$('fit').innerHTML='<div class="error">Углы определены. Для проверки апертуры введите T, h и D больше нуля.</div>';
else $('fit').innerHTML='<div class="'+(fit.works&&fit.room?'ok':'error')+'">'+(fit.works?'По заданным размерам пучки проходят по ширине торца.':'При выбранной глубине оба пучка целиком не помещаются. Увеличьте ширину торца либо уменьшите D или h.')+' Нужно '+fmt(fit.width,3)+' мм при T = '+fmt(fit.T,3)+' мм.'+(fit.room?'':' Торец оказался до базы зеркал. Увеличьте L или уменьшите h.')+'</div><p>Центры на торце располагаются на ±'+fmt(fit.offset,3)+' мм от середины. При h = '+fmt(fit.h,3)+' мм максимальный диаметр D равен '+fmt(fit.maxD,3)+' мм. При D = '+fmt(fit.beam,3)+' мм максимальная глубина равна '+fmt(fit.maxH,3)+' мм. Проверка относится к сечению на рисунке.</p>'
}
$('setpanel').hidden=false;
$('aim').innerHTML=straight?'<p>Направьте пучки навстречу друг другу вдоль одной оси.</p>':'<div class="grid">'+cards([['Левое зеркало Зл',f((135-alpha)/2)],['Правое зеркало Зп',f((45+alpha)/2)],['Рабочие грани',f(a)]])+'</div><p>Углы поверхностей на виде сверху. От горизонтали вправо по часовой стрелке. <a href="#setpanel" id="moreAngles">Все углы ↓</a></p>';
if(edge&&(!fit||!fit.works||!fit.room))$('aim').innerHTML='<div class="error">'+(!fit?'Проверьте размеры торца и пучка.':!fit.works?'Пучки не помещаются на торце. Нужна ширина не менее '+fmt(fit.width,3)+' мм при заданной глубине.':'Для этой глубины увеличьте плечо стенда.')+' Ниже показаны геометрические углы.</div>'+$('aim').innerHTML;
if(!straight&&$('moreAngles'))$('moreAngles').onclick=e=>{e.preventDefault();$('setpanel').scrollIntoView({behavior:'smooth'})};
let rows=straight?[]:[['Зеркальная поверхность',(135-alpha)/2,(45+alpha)/2],['Луч от зеркала',45-alpha,45+alpha]];
if(prism&&v.layer.angle!==null)rows.push(['В прослойке к нормали',v.layer.angle,v.layer.angle]);if(prism)rows.push(['Входная грань призмы',a+left.A,a-right.A],['Падение к нормали ε',left.e,right.e],['Пучок в призме у стекла',left.r,right.r]);
if(edge)rows.push(['От нормали торца в воздухе',-alpha,alpha],['От нормали торца в стекле',-theta,theta]);
if(!edge&&!prism)rows.push(['К нормали рабочей грани',90-alpha,90-alpha])
rows.push(['К рабочей плоскости в воздухе',left.g,right.g])
let panel='<table><thead><tr><th>Вид сверху</th><th>Зл, слева</th><th>Зп, справа</th></tr></thead><tbody>'+rows.map(([t,l,r])=>'<tr><td>'+t+'</td><td>'+f(l)+'</td><td>'+f(r)+'</td></tr>').join('')+'</tbody></table>';
$('setting').innerHTML=panel+(straight?'<p class="error">Точно встречные пучки. Разведите их с двух сторон по одной оси. Треугольная схема с раздельными трассами в этом пределе вырождается.</p>':'<p class="note">Зл находится внизу слева, Зп вверху справа. Поверхности зеркал, лучи и грани отсчитывайте от горизонтали вправо по часовой стрелке. Учитывайте ноль своего столика. Ориентация прямой задана с точностью до 180°.</p><p><b>Рабочие грани под '+f(a)+'.</b> '+(edge?'Плоскость входного торца под 135°. Его нормаль совпадает с диагональю OP и направлена под 45°. От этой нормали минус означает поворот против часовой стрелки.':prism?'Поверните сборку от OP на '+f(abs(psi))+(abs(psi)<.00005?'':psi<0?' против часовой стрелки':' по часовой стрелке')+'. Положительный ε отсчитывается от внутренней нормали к входной грани слева по часовой стрелке, справа против.':'Плоскости решётки параллельны рабочим граням.')+'</p>');
$('report').textContent='Λ = '+fmt(P,5)+' нм. Запись '+fmt(z,3)+' нм. Стекло n = '+fmt(m,7)+'. '+(prism?'Слева n = '+fmt(left.N,6)+', A = '+f(left.A)+'. Справа n = '+fmt(right.N,6)+', A = '+f(right.A)+'. '+(v.layer.label+(v.layer.c===null?'.':' n = '+fmt(v.layer.c,6)+'.')):'Призмы сняты.');
if(!straight){
$('bench').hidden=false;
if(Number.isFinite(H)){
$('fig1').innerHTML=plan(v);$('exp1').disabled=false;
$('place').textContent='O — делитель. P — пересечение продолжений осей в воздухе. '+(edge&&fit&&fit.room?'От O вдоль диагонали OP до входного торца '+fmt(fit.entry,4)+' см, до центра записи C '+fmt(fit.center,4)+' см.':prism?'Реальное положение центра записи зависит от размеров призм и толщины образца.':'Преломление сдвигает центр записи относительно P.')
}else $('place').textContent='Укажите положительную длину плеча L для разметки стола.'
}}
// Collimated plane wave centred on the 90° mirror / sample junction.
// Distances along the entrance face are measured outwards from that junction.
function lloydGeometry(input,unit){
 const {z,period,glass,a,b,mirror,wide,diameter,level}=input;
 if(!valid(z)||!valid(period))throw 'Укажите положительный период или частоту и длину волны записи.';
 const P=unit==='um'?period*1000:unit==='freq'?1e6/period:period;
 const s=z/(2*P),m=glass===null?a+b/z**2:glass;
 if(!valid(m)||m<=1)throw 'Проверьте показатель стекла на длине волны записи.';
 if(!(s>0&&s<1))throw 'Для зеркала Ллойда в воздухе нужен период строго больше '+fmt(z/2,4)+' нм. На границе луч скользит вдоль образца.';
 if(![mirror,wide,diameter].every(valid)||!Number.isFinite(level)||level<0)throw 'Длина зеркала, ширина образца и диаметр пучка должны быть положительными. Для поверхности введите глубину 0.';
 const alpha=as(s),theta=as(s/m),slope=tan(alpha*R),c=cos(alpha*R);
 const byMirror=mirror*slope,byBeam=diameter/(2*c),surface=min(wide,byMirror,byBeam);
 // The mirror clips only the reflected wave. Propagate both intervals separately.
 const offset=level*tan(theta*R);
 const direct=min(wide,byBeam);
 const overlap=max(0,min(surface,direct-2*offset));
 const neededM=wide/slope,neededD=2*wide*c;
 if(![P,alpha,theta,byMirror,byBeam,offset,neededM,neededD].every(Number.isFinite))throw 'Проверьте порядок величин и единицы измерения.';
 return {z,P,m,mirror,wide,diameter,level,alpha,theta,byMirror,byBeam,surface,offset,overlap,neededM,neededD};
}
function lloydPlot(v){
 const {alpha,theta,z,P}=v;
 const {poly,line,txt,dot,arrow,arc,end}=canvas(460);
 const X=607,Y=322,k=tan(alpha*R),r=min(318,97/k),h=r*k;
 const A=[X-r,Y],C=[X,Y-h],J=[X,Y];
 txt(26,33,'Зеркало Ллойда',navy,22,'start',1);
 txt(874,33,'λ = '+fmt(z,1)+' нм     Λ = '+fmt(P,2)+' нм',gray,18,'end');
 line([26,49],[874,49],faint,1);
 poly([[X,88],[827,88],[827,Y],[X,Y]],'#eef2fc',faint,1.4);
 line([X,88],J,navy,3);txt(715,75,'Образец',navy,18,'middle',1);
 line([60,Y],J,navy,5);
 for(let i=70;i<X;i+=16)line([i,Y+3],[i-11,Y+14],gray,1.3);
 txt(270,361,'Отражающая поверхность',navy,17,'middle',1);
 line([X-20,Y],[X-20,Y-20],gray,1.3);line([X-20,Y-20],[X,Y-20],gray,1.3);
 txt(X+14,Y+27,'90°',navy,17,'start',1);
 line([53,Y-h],[818,Y-h],gray,1.2,'6 5');
 const d=min(X-70,(Y-h-88)/k),e=min(X-r-70,(Y-88)/k);
 const B=[X-d,C[1]-k*d],D=[A[0]-e,Y-k*e];
 const centreLen=min(X-70,(Y-88)/k);
 line([X-centreLen,Y-centreLen*k],J,gray,1.2,'3 6');
 arrow(B,C,blue,.44,3.8);arrow(D,A,teal,.5,3.8);
 arrow(A,C,teal,.57,3.8);dot(A,teal,4.7);
 const out=min(191,(Y-C[1]-1)/tan(theta*R), (C[1]-92)/tan(theta*R));
 if(out>0){
  line(C,[X+out,C[1]+out*tan(theta*R)],blue,2.7);
  line(C,[X+out,C[1]-out*tan(theta*R)],teal,2.7);
 }
 for(let i=-3;i<=3;i++)line([X+18,C[1]+5*i],[X+79,C[1]+5*i],amber,1.6);
 dot(C,amber,5);dot(J,navy,4);
 if(h>30&&r>28){
  const rad=min(77,d*.62,r*.63);
  arc(C,rad,180,180+alpha,blue);arc(C,rad,180-alpha,180,teal);
  if(rad>30&&alpha>7){
   txt(X-rad-21,C[1]-8,'α',blue,16,'middle',1);
   txt(X-rad-21,C[1]+19,'α',teal,16,'middle',1);
  }
 }
 txt(715,121,'θ = '+f(theta),navy,16,'middle',1);
 txt(715,146,'K  ↕',amber,17,'middle',1);
 line([26,380],[874,380],faint,1);
 line([30,407],[69,407],blue,4);txt(81,413,'Прямой луч',blue,18,'start',1);
 line([280,407],[319,407],teal,4);txt(331,413,'После отражения',teal,18,'start',1);
 txt(873,413,'α = '+f(alpha),navy,19,'end',1);
 txt(26,445,'Один широкий пучок. Два параллельных луча показаны до отражения. Схема без масштаба.',gray,16,'start');
 return end();
}
function lloydWidths(v){
 const {level,wide,byBeam,byMirror,surface,overlap,offset}=v;
 const {poly,line,txt,end}=canvas(320);
 const left=228,span=480,p=x=>left+span*min(1,x/wide);
 txt(26,35,'От стыка вдоль образца',navy,21,'start',1);
 txt(875,35,'Ширина '+fmt(wide,3)+' мм',navy,18,'end');
 line([left,77],[p(wide),77],gray,1.2);
 for(let j=0;j<=4;j++){
  const x=p(wide*j/4);line([x,73],[x,282],faint,1.1,'4 4');
  txt(x,66,fmt(wide*j/4,2),gray,15);
 }
 const rows=[['По зеркалу',0,byMirror,teal],['По пучку',0,byBeam,blue],['На поверхности',0,surface,amber],['При h = '+fmt(level,2)+' мм',offset,overlap,navy]];
 rows.forEach(([label,x0,w,color],i)=>{
  const y=108+48*i;
  txt(26,y+6,label,navy,17,'start');
  line([left,y],[p(wide),y],faint,16);
  if(w>0)line([p(x0),y],[p(x0+w),y],color,16);
  txt(875,y+6,fmt(w,3)+' мм',color,18,'end',1);
 });
 txt(26,303,'Длины полос ограничены шириной образца. Справа указаны расчётные значения.',gray,16,'start');
 return end();
}
function recordLloyd(input){
 const v=lloydGeometry(input,$('unit').value);
 const {alpha,theta,z,P,m,wide,byBeam,byMirror,surface,overlap,offset,level,neededM,neededD}=v;
 $('scheme').textContent='ПРОПУСКАЮЩАЯ РЕШЁТКА';
 $('title').textContent='Зеркало Ллойда';
 $('aim').innerHTML='<div class="grid">'+cards([['Поворот сборки',f(alpha)],['К нормали зеркала',f(90-alpha)],['Между лучами',f(2*alpha)]])+'</div><p>Ноль столика — луч перпендикулярен образцу и параллелен зеркалу. Поверните всю сборку на <b>'+f(alpha)+'</b> так, чтобы часть пучка попала на зеркало.</p>';
 $('status').innerHTML='<p>Закрепите зеркало под 90° к рабочей грани. Направьте центр широкого коллимированного пучка на их стык. Угол луча к плоскости зеркала равен α.</p>';
 $('fig2').innerHTML=lloydPlot(v);$('exp2').disabled=false;
 $('metrics').innerHTML=cards([['В стекле от нормали',f(theta)],['Между лучами в стекле',f(2*theta)],['Частота',fmt(1e6/P,2)+' мм⁻¹'],['Ширина на глубине h',fmt(overlap,3)+' мм']]);
 const limits=[];
 if(byMirror<wide-1e-10)limits.push('увеличьте длину зеркала до '+fmt(neededM,3)+' мм или больше');
 if(byBeam<wide-1e-10)limits.push('расширьте пучок минимум до '+fmt(neededD,3)+' мм');
 $('fit').innerHTML='<div class="'+(limits.length?'error':'ok')+'">На поверхности перекрывается '+fmt(surface,3)+' из '+fmt(wide,3)+' мм. '+(limits.length?'Для полной ширины '+limits.join(' и ')+'.':'По геометрии пучки покрывают всю ширину.')+'</div>'+(overlap>0?'<p>На глубине '+fmt(level,3)+' мм область перекрытия лежит от '+fmt(offset,3)+' до '+fmt(offset+overlap,3)+' мм от стыка.</p>':'<div class="error">На этой глубине общей освещённой полосы уже нет. Уменьшите h или увеличьте перекрытие на входе.</div>');
 $('choice').textContent='Пучок показан двумя лучами. Для максимального контраста ориентируйте линейную поляризацию перпендикулярно плоскости рисунка (s).';
 $('setpanel').hidden=false;
 const rows=[['В воздухе от нормали образца','+'+f(alpha),'−'+f(alpha)],['В стекле от нормали образца','+'+f(theta),'−'+f(theta)],['Падение от нормали зеркала','—',f(90-alpha)]];
 $('setting').innerHTML='<table><thead><tr><th>Отсчёт</th><th>Прямой</th><th>Отражённый</th></tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(t=>'<td>'+t+'</td>').join('')+'</tr>').join('')+'</tbody></table><p>Знак «+» соответствует повороту по часовой стрелке на схеме. При зеркальном расположении установки знаки меняются.</p>';
 $('report').textContent='λ = '+fmt(z,3)+' нм. Λ = '+fmt(P,5)+' нм. Показатель стекла n = '+fmt(m,7)+'.';
 $('bench').hidden=false;$('fig1').innerHTML=lloydWidths(v);$('exp1').disabled=false;
 $('place').textContent='Для полной ширины на поверхности нужны зеркало длиной не менее '+fmt(neededM,3)+' мм и пучок диаметром не менее '+fmt(neededD,3)+' мм. Это геометрическая оценка в плоскости лучей, без учёта профиля интенсивности и фасок.';
}


const isLloyd=()=>transmission()&&$('layout').value==='lloyd';
const transmission=()=>$('kind').value==='t';
const reflectInfo=$('intent').innerHTML;
function setRecordingKind(){
 const t=transmission();
 $('tasks').hidden=$('group1').hidden=$('group2').hidden=$('alternativesPanel').hidden=$('reflectionMath').hidden=t;
 const ll=isLloyd();
 $('transmissionModes').hidden=!t;
 $('through').hidden=$('throughMath').hidden=!t||ll;
 $('lloydInputs').hidden=$('lloydMath').hidden=!ll;
 $('lloyd').setAttribute('aria-pressed',String(ll));
 $('twoPaths').setAttribute('aria-pressed',String(!ll));
 $('benchTitle').textContent=ll?'Ширина области записи':'Разметка стола';
 document.body.classList.toggle('lloyd',ll);
 const density=$('doseMode').value==='density';
 const unit=density?', мкВт/см²':', мкВт';
 $('p').parentNode.firstChild.textContent=(ll?'Прямой луч':density?'I слева':'P слева')+unit;
 $('u').parentNode.firstChild.textContent=(ll?'После зеркала':density?'I справа':'P справа')+unit;
 $('D').parentNode.hidden=density;
 $('group0').querySelector('summary').textContent=ll?'Показатель стекла':'Стекло и стенд';
 $('kindTitle').textContent=t?'Запись пропускающей решётки':'Запись решётки';
 $('reflect').setAttribute('aria-pressed',String(!t));
 $('transmit').setAttribute('aria-pressed',String(t));
 $('intent').innerHTML=ll?'Один пучок освещает зеркало и образец. Задайте период и длину волны записи, чтобы получить угол поворота сборки и ширину перекрытия.':t?'Два пучка входят симметрично через одну рабочую грань из воздуха. Задайте период и длину волны записи или <a href="../designer/#kind=1">рассчитайте период по углу считывания →</a>.':reflectInfo;
 $('short').textContent=t?'500 нм':'177,46 нм';
 $('uv').textContent=t?'2 мкм':'110 нм';
}
$('lloyd').onclick=()=>{$('layout').value='lloyd';refresh()};
$('twoPaths').onclick=()=>{$('layout').value='two';refresh()};
$('reflect').onclick=()=>{$('kind').value='r';refresh()};
$('transmit').onclick=()=>{$('kind').value='t';refresh()};
function recordTransmission(input){
 // Same symmetric interference geometry as for edge entry, but the entry face
 // is now the working face. The grating vector lies parallel to it.
 const v=solve({...input,T:input.width,h:input.depth,beam:input.dia},$('unit').value,'edge');
 if(v.blocked)throw 'Для симметричной записи через плоскую грань из воздуха нужен период больше '+fmt(v.z/2,4)+' нм. Измените период или уменьшите длину волны записи.';
 v.transmission=true;
 const {beta,theta,P,z,m,fit,L,H,d}=v,alpha=beta/2,ml=(135-alpha)/2,mr=(45+alpha)/2;
 $('scheme').textContent='ПРОПУСКАЮЩАЯ РЕШЁТКА';
 $('title').textContent='Симметричная запись через одну грань';
 $('aim').innerHTML='<div class="grid">'+cards([['Левое зеркало Зл',f(ml)],['Правое зеркало Зп',f(mr)],['Входная грань',f(135)]])+'</div><p>Углы поверхностей от горизонтали вправо по часовой стрелке. Нормаль к пластине направлена под 45°.</p>';
 $('status').innerHTML='<p>Направьте пучки под углами <b>±'+f(alpha)+'</b> к нормали в воздухе. В стекле углы составят ±'+f(theta)+'. Призмы и иммерсия в этой схеме не нужны.</p>';
 $('metrics').innerHTML=cards([['От нормали в воздухе',f(alpha)],['Между лучами в воздухе',f(beta)],['Между лучами в стекле',f(2*theta)],['Частота',fmt(1e6/P,2)+' мм⁻¹']]);
 $('fig2').innerHTML=edgePlot(v).replace('Входной торец','Рабочая грань');
 $('exp2').disabled=false;
 $('choice').textContent='Янтарная вертикальная линия — входная рабочая грань. Штрихи перпендикулярны ей. Вектор K параллелен поверхности. Масштаб условный.';
 if(!fit||!fit.works||!fit.room){
  $('aim').innerHTML='<div class="error">'+(!fit?'Введите положительные размеры для проверки апертуры.':!fit.works?'Пучки не помещаются на входной грани. Нужна ширина не менее '+fmt(fit.width,3)+' мм.':'Увеличьте плечо стенда или уменьшите глубину.')+' Ниже показаны геометрические углы.</div>'+$('aim').innerHTML;
 }
 if(fit)$('fit').innerHTML='<p>Центры пучков на входе расположены в ±'+fmt(fit.offset,4)+' мм от середины. Минимальная ширина грани '+fmt(fit.width,3)+' мм при заданной ширине '+fmt(fit.T,3)+' мм.</p>';
 $('setpanel').hidden=false;
 const rows=[['Зеркальная поверхность',ml,mr],['Луч от зеркала',45-alpha,45+alpha],['В воздухе от нормали',-alpha,alpha],['В стекле от нормали',-theta,theta]];
 $('setting').innerHTML='<table><thead><tr><th>Вид сверху</th><th>Зл</th><th>Зп</th></tr></thead><tbody>'+rows.map(([t,l,r])=>'<tr><td>'+t+'</td><td>'+f(l)+'</td><td>'+f(r)+'</td></tr>').join('')+'</tbody></table><p>Зл — нижнее левое зеркало, Зп — верхнее правое. Поворот от нормали по часовой стрелке положительный.</p>';
 $('report').textContent='Период '+fmt(P,5)+' нм. Запись '+fmt(z,3)+' нм. Стекло n = '+fmt(m,7)+'.';
 if(valid(L)&&valid(H)){
  $('bench').hidden=false;$('fig1').innerHTML=plan(v);$('exp1').disabled=false;
  $('place').textContent='P — пересечение продолжений осей в воздухе.'+(fit&&fit.room?' От делителя O по диагонали OP до входной грани '+fmt(fit.entry,4)+' см, до центра записи '+fmt(fit.center,4)+' см.':'');
 }else $('report').textContent+=' Укажите положительную длину плеча для разметки стола.';
}
function refresh(){
setRecordingKind();
$('aim').innerHTML='';
for(const btn of document.querySelectorAll('#tasks button'))btn.setAttribute('aria-pressed',String(btn.dataset.method===$('method').value));

const input=Object.fromEntries(fields.map(([k])=>{
 const text=$(k).value.trim().replace(',','.');
 if(!text&&['c','gap','glass'].includes(k))return [k,null];
 const value=Number(text);
 const numeric=/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(text);
 return [k,numeric&&(value===0||abs(value)>=1e-12&&abs(value)<=1e12)?value:NaN];
}));
input.medium=$('medium').value||'ba'
$('c').disabled=['air','direct'].includes(input.medium);$('gap').disabled=input.medium==='direct'
const {p,u,D,F,contrast}=input;
const density=$('doseMode').value==='density';
const area=density?1:PI*(D/20)**2;
const mean=(p+u)/area;
const visibility=2*sqrt(p*u)/(p+u)*contrast/100;
const minutes=F*1000/mean/60;
const doseOK=[p,u,F,mean,minutes].every(valid)&&(density||valid(D))&&contrast>=0&&contrast<=100;
$('time').innerHTML=doseOK?'<div class="grid">'+cards([
 ['Облучённость',fmt(mean,4)+' мкВт/см²'],['Время',minutes<0.01?Number((minutes*60).toPrecision(5)).toLocaleString('ru-RU',{maximumSignificantDigits:5})+' с':fmt(minutes,3)+' мин'],
 ['Видность',fmt(100*visibility,2)+' %'],['Доза в максимуме',fmt(F*(1+visibility),3)+' мДж/см²']
 ])+'</div><p>Средняя доза по полосам '+fmt(F,3)+' мДж/см². В минимуме '+fmt(F*(1-visibility),3)+' мДж/см².</p>':'<p class="error">Уточните входные данные. Согласование должно быть от 0 до 100 %.</p>';
$('labelperiod').textContent=$('unit').value==='freq'?'Частота, мм⁻¹':$('unit').value==='um'?'Период Λ, мкм':'Период Λ, нм';
for(let k of ['layers','setting','report','fig1','fig2','metrics','fit','choice','status','place','alternatives','scheme'])$(k).innerHTML='';
$('exp1').disabled=$('exp2').disabled=true;$('bench').hidden=$('setpanel').hidden=true
const solution=$('recordWorking');
solution.innerHTML='';
try{
 if(isLloyd())recordLloyd(input);
 else if(transmission())recordTransmission(input);
 else result(solve(input,$('unit').value,$('method').value),input);
 const n=input.glass??(input.a+input.b/input.z**2);
 const period=$('unit').value==='um'?input.period*1000:$('unit').value==='freq'?1e6/input.period:input.period;
 const theta=as(min(1,input.z/(2*n*period)));
 const steps=['sin θ ≈ '+fmt(input.z,3)+' / (2 × '+fmt(n,7)+' × '+fmt(period,5)+')',
   'θ ≈ '+f(theta)+' · 2θ ≈ '+f(2*theta)];
 if(doseOK)steps.push('t ≈ 1000 × '+fmt(F,4)+' / '+fmt(mean,5)+' ≈ '+fmt(minutes*60,3)+' с');
 solution.innerHTML=methods.card('Подстановка для текущих данных',steps.join('<br>'),'Длины волн и период в нм. Угол θ — половина угла между волнами в стекле. Время рассчитано по средней дозе при заданных условиях засветки.');
 const target=$(isLloyd()?'lloydMath':transmission()?'throughMath':'reflectionMath');
 target.querySelector('summary').after(solution);
}
catch(e){$('title').textContent='Проверьте исходные данные';$('status').innerHTML='<div class="error"></div>';$('status').firstChild.textContent=String(e)}
}
let last='um'
function periodSet(v,unit){last=$('unit').value=unit;$('period').value=String(v).replace('.',',');$('method').value='auto';refresh()}
$('inputs').addEventListener('input',ev=>{if(ev.target.id!=='unit'&&ev.target.id!=='doseMode')refresh()});
$('unit').onchange=()=>{
let v=Number($('period').value.trim().replace(',','.')),k=$('unit').value;
if(valid(v)){let nm=last==='um'?v*1000:last==='freq'?1e6/v:v;let next=k==='um'?nm/1000:k==='freq'?1e6/nm:nm;$('period').value=String(Number(next.toPrecision(13))).replace('.',',')}
last=k;refresh()};
$('method').onchange=refresh;
for(const btn of document.querySelectorAll('#tasks button'))btn.onclick=()=>{
 $('method').value=btn.dataset.method;
 if(['prism','edge'].includes(btn.dataset.method))$('group'+(btn.dataset.method==='edge'?1:2)).open=true;
 refresh()
};
$('one').onclick=()=>periodSet(1,'um');$('short').onclick=()=>periodSet(transmission()?500:177.462324392,'nm');$('uv').onclick=()=>periodSet(transmission()?2000:110,'nm');
let doseKind='power';
$('doseMode').onchange=()=>{
 const next=$('doseMode').value;
 const D=Number($('D').value.replace(',','.'));
 const area=PI*(D/20)**2;
 if(next!==doseKind){
  for(const id of ['p','u']){
   const value=Number($(id).value.replace(',','.'));
   $(id).value=valid(D)&&valid(value)?String(Number((next==='density'?value/area:value*area).toPrecision(12))).replace('.',','):'';
  }
  doseKind=next;
 }
 refresh();
};
$('medium').onchange=refresh;$('reset').onclick=()=>{doseKind=$('doseMode').value='power';$('layout').value='two';$('kind').value='r';$('medium').value='ba';fields.forEach(([k,label,v])=>$(k).value=String(v));periodSet(1,'um')};
for(let id of ['alternatives','status'])$(id).onclick=ev=>{if(ev.target.dataset.type){$('method').value=ev.target.dataset.type;refresh();$('diagram').scrollIntoView({behavior:'smooth'})}}
for(let i of [1,2])$('exp'+i).onclick=()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([$('fig'+i).innerHTML],{type:'image/svg+xml;charset=utf-8'}));a.download=isLloyd()?(i===1?'Ллойд_перекрытие.svg':'Ллойд_схема.svg'):i===1?'Схема_стенда.svg':'Ход_лучей.svg';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)};
function recordingMethods(){
 const {card,references}=methods;
 const waves=card('Период при записи','K = k₁ − k₂<br>Λ = 2π / |K|<br>sin θ = λ / (2 n Λ)',
  'Две когерентные плоские волны. λ в вакууме, 2θ — угол между волнами в стекле. Λ задаётся до обработки. Вектор K нормален плоскостям модуляции. В воздухе n = 1.');
 const glass=card('Материал образца','n = a + b / λ²',
  'λ в нанометрах. Коэффициенты a = 1,4835694 и b = 4341,674 нм², углы 45° и показатели призм 1,4438 и 1,4467 взяты из исходного файла «Расчет отражалки.xlsx». Диапазон применимости коэффициентов не задан. Измеренное n в поле «n стекла» имеет приоритет. Размеры и доза — примеры.');
 const edge=card('Вход через одну грань','sin α = n sin θ = λ / (2 Λ)<br>Wмин = 2 h tan θ + D / cos α',
  'α и θ отсчитываются от нормали к входной грани. Для конечной апертуры Λ > λ/2. Оси пересекаются на глубине h, их центры на входе смещены на ±h tan θ. Диаметр D задан поперёк пучка в воздухе. Проверяется сечение в плоскости лучей до центра записи.');
 const bench=card('План стола','β = γл + γп<br>ψ = (γл − γп) / 2<br>d = L / √2<br>OP = d + d / tan(β/2)<br>Зл = (135° − β/2) / 2<br>Зп = (45° + β/2) / 2',
  'Два взаимно перпендикулярных плеча одинаковой длины L. Углы поверхностей зеркал отсчитываются по часовой стрелке от горизонтали вправо. O — делитель, P — пересечение продолжений осей в воздухе. При вводе через одну грань γл = γп = α. Расстояние от O до входа равно OP − h tan θ / tan α в общих единицах. Размеры призм в плане опущены.');
 const dose=card('Экспозиция и видность','S = π (D / 2)²<br>Iᵢ = Pᵢ / S<br>t = F / (I₁ + I₂)<br>V = 2 μ √(I₁ I₂) / (I₁ + I₂)<br>Fмакс, мин = F (1 ± V)',
  'Для расчёта по мощностям обе волны равномерно освещают общий круг на образце. При прямом вводе облучённостей площадь не используется. При F в мДж/см² и I в мкВт/см² время в секундах равно 1000 F / (I₁ + I₂). Согласование μ от 0 до 1 учитывает поляризацию и когерентность. Это падающая доза без поправки на поглощение по глубине и фотохимическую кинетику.');
 const sources=['holography','refraction','geometry','interference','dose'];
 const origin='<p>Границы пятен, разметка стола и проверки апертур выведены для изображённой установки методами геометрической оптики. Зазоры, фаски, расходимость и второе поперечное сечение требуют отдельной проверки.</p>';
 $('lloydMath').insertAdjacentHTML('beforeend',waves+
   card('Зеркало Ллойда','α = arcsin [λ / (2 Λ)]<br>sin θ = sin α / n',
    'Пучок коллимирован, зеркало под 90° к образцу, центр пучка направлен на стык. α — угол от нормали образца и одновременно угол скольжения по зеркалу. Для конечной ширины требуется Λ > λ/2.')+
   card('Общая ширина на глубине h','A = min(W, D / (2 cos α))<br>B = min(A, M tan α)<br>x = h tan θ<br>W(h) = max(0, min(B, A − 2x))',
    'W — ширина образца, M — рабочая длина зеркала. На входе прямой пучок занимает [0, A], отражённый — [0, B]. В глубине они занимают [−x, A − x] и [x, B + x] до ограничения краями образца. Вводите h в пределах стекла. Профиль принят равномерным.')+
   glass+dose+origin+references(['lloyd','mirror',...sources]));
 $('throughMath').insertAdjacentHTML('beforeend',waves+
   card('Пропускающая геометрия','K ∥ поверхности<br>угол между лучами 2α',
    'Оба луча входят через рабочую грань. Их углы противоположны по знаку, штрихи перпендикулярны грани. На плане рабочая грань под 135°, нормаль под 45°.')+
   edge+bench+glass+dose+origin+references([...sources,'moser']));
 $('reflectionMath').insertAdjacentHTML('beforeend',waves+
   card('Отражательная геометрия','K ⟂ рабочей грани<br>q = n cos θ<br>i = arcsin q<br>γ = 90° − i',
    'Прямой ввод через противоположные рабочие грани из воздуха возможен при q < 1. i отсчитывается от нормали рабочей грани. При торцевой записи входной торец перпендикулярен рабочим граням. По нормали после обработки λБ = 2 nсч Λготовой.')+
   edge+
   card('Призмы и иммерсия','nп sin r = nж sin iж = q<br>ε = arcsin [nп sin(r − A)]<br>γ = 90° − A − ε<br>Δx = t tan iж',
    'A — угол между входной и контактной гранями. r и iж — углы к нормали контакта. ε — знаковый угол к нормали входа. Для каждой стороны требуется nп > q, nж > q и 0° < γ < 90°. При q > 1 дополнительно nп > √[q² + (q − 1)² cot² A]. Смещение Δx вдоль грани указано за один плоскопараллельный слой толщиной t. Клин, мениск, переотражения и поглощение исключены. Для бензилового спирта 1,539 относится к 589 нм при 20 °C. При записи в УФ нужны отдельные данные.')+
   bench+glass+dose+origin+references([...sources,'alcohol','benzyl','moser','reflection']));
}
recordingMethods();
$('reflectionMath').insertAdjacentHTML('beforeend','<div id="recordWorking" class="working"></div>');
refresh();
