/* mm, nm and degrees at the form boundary. Internally angles are in radians.
   The recorded-layer estimate is deliberately distinct from measured diffusion. */
const Diffuser = (() => {
  'use strict';
  const {PI, sin, cos, tan, asin, atan, exp, sqrt, hypot, acos, min, max, abs, LN2} = Math;
  const rad = PI/180;
  const profiles = {
    gauss:'Гаусс по углу', flat:'Супергаусс 4-го порядка',
    spectrum:'Гаусс по sin θ', disk:'Автокорреляция диска'
  };
  const uh = 0.4039727532995173; // normalized overlap of two equal disks = 1/2
  const factor = {spectrum:sqrt(LN2)/2, disk:uh};
  const corr = {spectrum:4*sqrt(LN2)/PI, disk:1.02899396996219};
  const fail = (id,message) => { throw Object.assign(new Error(message), {field:id}) };
  const defaults = {
    mode:'angle', shape:'circle', profile:'gauss', width:'spot',
    L:'1000', wx:'100', wy:'50', ax:'6', ay:'3', div:'0',
    scheme:'gap', goal:'diam', pupil:'spectrum', write:'325', read:'532',
    R:'150', focal:'100', dx:'10', dy:'5', bx:'6', by:'12',
    compare:'no', depth:'1', nw:'1.52', nr:'1.49',
    stop:'100', power:'', C0:'1', Cgoal:'0.1',
    dose:'off', source:'meter', flux:'', area:'', irr:'', time:'60', H:''
  };
  const options = {
    mode:['angle','spot','design','check'],shape:['circle','ellipse'],width:['spot','cone'],
    profile:Object.keys(profiles),scheme:['gap','lens','grain'],goal:['diam','length'],
    pupil:['spectrum','disk'],compare:['yes','no'],dose:['off','time','energy'],source:['meter','area']
  };
  function parse(raw,id,label,zero=false,empty=false,hi=1e8){
    const t=String(raw[id]??'').trim().replace(',','.');
    if (empty && !t) return null;
    const x=Number(t);
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(t) || !Number.isFinite(x)
      || !(x>=1e-8||zero&&x===0) || x>hi)
      fail(id, label+' — введите '+(zero?'неотрицательное':'положительное')+' число до '+hi.toLocaleString('ru-RU')+'.');
    return x;
  }
  function root(lo,hi,positive){
    for(let i=0;i<64;i++){
      const x=(lo+hi)/2;
      if(positive(x))hi=x; else lo=x;
    }
    return (lo+hi)/2;
  }
  function profile(kind,u){
    if (kind==='disk') {
      const v=uh*u;
      return v>=1?0:2*(acos(v)-v*sqrt(1-v*v))/PI;
    }
    const a=u*u;
    return exp(-LN2*(kind==='flat'?a*a:a));
  }
  const sinLaw = kind => kind==='spectrum'||kind==='disk';
  const project = (kind,a) => sinLaw(kind)?sin(a):a;
  function widthFromAngle(kind,angle,L){
    const h=angle/2;
    const half=root(0,h,t=>profile(kind, project(kind,t)/project(kind,h))*cos(t)**3<=.5);
    return 2*L*tan(half);
  }
  function angleFromWidth(kind,width,L,definition,id){
    const h=atan(width/(2*L));
    if (definition==='cone')return 2*h;
    const at = project(kind,h), c=cos(h)**3;
    if(profile(kind,at/project(kind,PI/2))*c<=.5)
      fail(id,'Для этой ширины потребовался бы полный угол 180° или больше. Увеличьте расстояние до экрана или уменьшите пятно.');
    return 2*root(h,PI/2,t=>profile(kind,at/project(kind,t))*c>=.5);
  }
  // Gauss–Legendre on [0,1]. Independent of DOM and CSS.
  function gaussianRule(n){
    const rule=[];
    for(let i=0;i<n/2;i++){
      let z=cos(PI*(i+.75)/(n+.5)),dp;
      for(let j=0;j<20;j++){
        let f=1,g=0;
        for(let k=1;k<=n;k++){const a=f; f=((2*k-1)*z*f-(k-1)*g)/k; g=a}
        dp=n*(z*f-g)/(z*z-1);
        const d=f/dp;
        z-=d;
        if(abs(d)<1e-15)break;
      }
      const weight=1/((1-z*z)*dp*dp);
      rule.push([(1-z)/2,weight],[(1+z)/2,weight]);
    }
    return rule;
  }
  const quad=gaussianRule(64);
  function distribution(kind,angles,L){
    const [sx,sy]=angles.map(a=>project(kind,a/2));
    function intensity(t,cx,cy){
      return profile(kind,project(kind,t)*hypot(cx/sx,cy/sy));
    }
    function E(x,y){
      const r=hypot(x,y);
      if(!r)return 1;
      const t=atan(r/L);
      return intensity(t,x/r,y/r)*cos(t)**3;
    }
    // Remap the azimuth for eccentric spots. Resolve narrow beams before integration.
    function solidAngle(cap){
      let sum=0;
      const short=min(sx,sy),long=max(sx,sy);
      // Split at the azimuth where the disk-overlap support meets the stop.
      // Concentrate nodes near the narrow axis for large aspect ratios.
      const edge=uh*sin(cap);
      const split=kind==='disk'&&short<edge&&edge<long ?
        2/PI*asin(sqrt((edge**2-short**2)/(long**2-short**2))) : 1;
      const segments=split===1?[[0,1]]:[[0,split],[split,1]];
      for(const [a,b] of segments)for(const [v0,w0] of (sx===sy?[[.5,1]]:quad)){
        const skew=long>short*6;
        const u=a+(b-a)*(skew?v0*v0:v0),w=w0*(b-a)*(skew?2*v0:1);
        const phi=PI/2*u;
        const s=hypot(short*cos(phi),long*sin(phi));
        const cut=s*(kind==='disk'?1/uh:kind==='flat'?3:8);
        const end=min(cap,sinLaw(kind)?asin(min(1,cut)):cut);
        let radial=0;
        for(const [v,b] of quad){
          const t=v*end;
          radial+=b*profile(kind,project(kind,t)/s)*sin(t);
        }
        sum+=w*radial*end*sx*sy/(s*s);
      }
      return 2*PI*sum;
    }
    const omega=solidAngle(PI/2);
    function capture(diameter){
      const r=diameter/2;
      const part=min(1,solidAngle(atan(r/L))/omega);
      const edge=min(E(r,0),E(0,r));
      return {part,edge,mean:min(1,part*omega/PI*(L/r)**2)};
    }
    return {E,intensity,omega,capture};
  }

  // Optional comparison, weak axial volume, Gaussian angular components.
  // Average sinc² over the longitudinal mismatch via its triangular transform.
  // Only needed up to the first half maximum (phase <= 4 rad).
  function volumeHalf(a,write,read,d,nw,nr){
    const k=2*PI*d/read;
    const thin=2*sqrt(LN2)*a*read/write;
    function envelope(s){
      const mu=k*s*s/(nr+sqrt(nr*nr-s*s));
      const sigma=k*s*a/(nw*sqrt(2));
      const lim=min(1,9/sigma);
      let value=0;
      for(const [v,w] of quad){
        const t=v*lim;
        value+=w*(1-t)*cos(mu*t)*exp(-.5*(sigma*t)**2);
      }
      return exp(-LN2*(s/thin)**2)*2*lim*value;
    }
    const upper=min(thin,sqrt(8*nr/k));
    return asin(root(0,upper,s=>envelope(s)<=.5));
  }

  function solve(raw){
    const p={...defaults,...raw};
    for (const [k,v] of Object.entries(options))if(!v.includes(p[k]))fail(k,'Неизвестный режим. Сбросьте параметры.');
    const {mode,shape,scheme,goal,width}=p;
    const ellipse=shape==='ellipse',design=mode==='design',record=design||mode==='check';
    const grain=scheme==='grain',lens=scheme==='lens',findLength=design&&goal==='length'&&!grain;
    const kind=record?p.pupil:p.profile, notes=[];
    const num=(key,label,...args)=>parse(p,key,label,...args);
    const pair=fn=>{const x=fn('x');return [x,ellipse?fn('y'):x]};
    const L=num('L','Расстояние до экрана');
    const div=!record&&kind==='gauss'?num('div','Расходимость',true,true,179.999)*rad:0;
    const requested=mode==='angle'?pair(i=>num('w'+i,'Ширина по '+i.toUpperCase())):null;
    const anglesIn=(mode==='spot'||design)?pair(i=>num('a'+i,'Полный угол по '+i.toUpperCase(),false,false,179.999)*rad):null;
    let angles, intrinsic, rec=null;
    if(record){
      const needsWrite=!grain||(kind==='spectrum'&&p.compare==='yes');
      // In thin mode the measured transverse correlation already fixes the
      // spatial spectrum. A hidden recording wavelength must not affect it.
      const write=needsWrite?num('write','Длина волны записи',false,false,1e6)*1e-6:null;
      const read=num('read','Длина волны считывания',false,false,1e6)*1e-6;
      const C=factor[kind],B=corr[kind];
      let ratio=null,length=null,diam=null,b;
      if(grain){
        b=design?anglesIn.map(x=>C*B*read*1000/sin(x/2)):
          pair(i=>num('b'+i,'Ширина автоковариации'));
        if(write)ratio=b.map(v=>B*write*1000/v);
      }else{
        if(design)ratio=anglesIn.map(x=>sin(x/2)*write/(C*read));
        if(findLength){
          length=num('dx','Размер по X')/ratio[0];
        }else{
          if(!lens&&String(p.R).trim()&&Number(String(p.R).trim().replace(',','.'))===0)
            fail('R','При контакте R = 0 геометрическая оценка не работает. Выберите «По размеру спекла» и задайте измеренную ширину автоковариации.');
          length=lens?num('focal','Фокусное расстояние'):num('R','Расстояние от матового стекла');
        }
        diam=design?ratio.map(v=>v*length):pair(i=>num('d'+i,'Освещённый размер по '+i.toUpperCase()));
        if(!design)ratio=diam.map(v=>v/length);
        if(max(...ratio)>1)fail(design?'ax':lens?'focal':'R','Размер освещённой области превышает '+(lens?'фокусное расстояние.':'зазор.')+' Параксиальная модель непригодна. Используйте измеренный спекл или измерьте пятно на экране.');
        if(max(...ratio)>.3)notes.push('Большая апертура. При D/'+(lens?'f':'R')+' > 0,3 параксиальная оценка требует проверки по измеренному размеру спекла.');
        b=ratio.map(v=>B*write*1000/v);
      }
      const s=b.map(v=>C*B*read*1000/v);
      if(max(...s)>=1)fail(design?'ax':'read','Полумаксимум модели не достигается в передней полусфере. Проверьте геометрию, размер спекла и длины волн.');
      angles=s.map(v=>2*asin(v));
      intrinsic=angles.slice();
      if(max(...angles)>20*rad||(write&&max(...ratio)>1))
        notes.push('Широкое рассеяние. Скалярный спектр без угловых коэффициентов даёт только ориентир. Проверьте индикатрису на рабочей длине волны.');
      if(grain)notes.push('По одной ширине корреляции нельзя восстановить весь спектр. Результат зависит от выбранной модели поля.');
      let volume=null;
      if(kind==='spectrum'&&p.compare==='yes'){
        const d=num('depth','Толщина слоя',false,false,1e4);
        const nw=num('nw','n при записи',false,false,10),nr=num('nr','n при считывании',false,false,10);
        if(min(nw,nr)<1)fail(nw<1?'nw':'nr','Для стекла укажите показатели преломления не меньше 1.');
        const valid=max(...ratio)<=.4 && max(...angles)<=30*rad;
        volume={d,nw,nr, valid, rows:valid?[.5,1,2].map(m=>({
          d:d*m,angles:ratio.map(v=>2*volumeHalf(v/4,write,read,d*m,nw,nr))
        })):[]};
      }
      rec={write,read,diam,length,b,ratio,findLength,volume,B,C};
    }else{
      if(requested){
        angles=requested.map((v,i)=>angleFromWidth(kind,v,L,width,i?'wy':'wx'));
        if(min(...angles)<=div)fail('div','Расходимость входного пучка уже достигает нужного угла. Уменьшите её или увеличьте размер пятна.');
        intrinsic=angles.map(v=>sqrt((v-div)*(v+div)));
      }else{
        intrinsic=anglesIn;
        angles=anglesIn.map(v=>hypot(v,div));
      }
      if(div>0&&max(...angles)>15*rad)
        fail('div','Сложение расходимостей доступно до 15° полного угла. Обнулите расходимость и задайте измеренный суммарный угол.');
    }
    const hi=max(...angles),lo=min(...angles);
    if(lo<1e-6*rad||hi>=PI)fail('ax','Укажите полный угол не меньше 0,000001° и меньше 180°.');
    if(hi/lo>100)fail('ay','Отношение углов превышает 100. Проверьте обе оси и единицы измерения.');
    const cone=angles.map(a=>2*L*tan(a/2));
    const spot=angles.map(a=>widthFromAngle(kind,a,L));
    const dist=distribution(kind,angles,L);
    const stop=num('stop','Диаметр приёмника',false,true);
    const power=num('power','Рассеянная мощность',true,true);
    const aperture=stop===null?null:dist.capture(stop);
    const lead=mode==='angle'?intrinsic.map(v=>v/rad):
      design?(grain?rec.b:findLength?[rec.length]:rec.diam):
      record?angles.map(v=>v/rad):width==='cone'?cone:spot;
    if(!lead.every(v=>Number.isFinite(v)&&v>0))fail('L','Проверьте диапазон входных значений.');
    return {mode,record,ellipse,design,scheme,kind,width,L,div,angles,intrinsic,rec,cone,spot,
      dist,aperture,stop,power,notes,lead};
  }
  function exposure(p){
    if(p.dose==='off')return null;
    const val=(k,label)=>parse(p,k,label);
    const irradiance=p.source==='area'?val('flux','Мощность на образце')/val('area','Площадь засветки'):val('irr','Облучённость');
    const seconds=p.dose==='time'?val('H','Доза')/irradiance:val('time','Время');
    return {irradiance, seconds, H:irradiance*seconds};
  }
  function contrast(p){
    const c=parse(p,'C0','Исходный контраст'),target=parse(p,'Cgoal','Целевой контраст');
    const exact=(c/target)**2;
    if (exact>1e12)fail('Cgoal','Слишком много реализаций. Проверьте контраст.');
    const N=max(1,Math.ceil(exact-4*Number.EPSILON*exact));
    return {N,c:c/sqrt(N)};
  }
  return {rad, defaults, options, profiles, solve, exposure, contrast, distribution, volumeHalf, profile, widthFromAngle,angleFromWidth};
})();
if(typeof module!=='undefined')module.exports=Diffuser;
