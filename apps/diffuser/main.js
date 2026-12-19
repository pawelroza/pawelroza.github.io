(() => {
  'use strict';
  const $ = id=>document.getElementById(id);
  const {defaults,rad,profiles}=Diffuser, {n}=Figures;
  const key='lab-v1-diffuser';
  const names={angle:'Подобрать угол',spot:'Рассчитать пятно',design:'Подобрать запись',check:'Проверить запись'};
  const intros={
    angle:'Задайте нужный или измеренный размер пятна и расстояние до экрана. Получите полный угол рассеяния в воздухе.',
    spot:'Введите полный угол из паспорта диффузора или измеренную ширину индикатрисы. Узнайте размер пятна и долю мощности в приёмнике.',
    design:'Задайте требуемый угол рассеяния при считывании. Подберите геометрию однопучковой записи или необходимый размер спекла.',
    check:'Укажите диаметр засветки матового стекла и зазор до образца или измеренный размер спекла. Получите оценку угла и пятна при считывании.'
  };
  const clean=v=>String(v).replace(',','.');
  const escape=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const format=(x,p=5)=>n(x,p);
  let s, result, axis=0, chart, auxiliary;
  const compact=()=> $('chart').clientWidth<555;
  const labelNames={};
  function state(){
    const q=new URLSearchParams();
    for(const k of Object.keys(defaults)) if(s[k]!==defaults[k]||k==='mode')q.set(k,clean(s[k]));
    return q.toString();
  }
  function save(){
    const raw=state();
    try{localStorage.setItem(key,raw)}catch{}
    if(location.hash)try{history.replaceState(null,'','#'+raw)}catch{}
    $('share').textContent='Скопировать ссылку';
  }
  function restore(){
    let q=location.hash.slice(1);
    if(!q)try{q=localStorage.getItem(key)||''}catch{}
    s={...defaults};
    const params=new URLSearchParams(q);
    for(const k of Object.keys(defaults)){
      if(!params.has(k))continue;
      const v=params.get(k),list=Diffuser.options[k];
      if(list?list.includes(v):v.length<=30&&/^[\d+.,eE -]*$/.test(v))s[k]=v;
    }
    axis=0; build();
  }
  function menu(k,name,options){
    labelNames[k]=name;
    return `<label class="wide" for="${k}">${name}<select id="${k}">`+Object.entries(options)
      .map(([v,title])=>`<option value="${v}" ${s[k]===v?'selected':''}>${title}</option>`).join('')+'</select></label>';
  }
  function field(k,name,unit='',placeholder=''){
    const v=escape(String(s[k]).replace('.',','));
    labelNames[k]=name+(unit?', '+unit:'');
    return `<label for="${k}">${name}<span class="input"><input id="${k}" inputmode="decimal" autocomplete="off" maxlength="30" value="${v}" placeholder="${placeholder}" aria-label="${labelNames[k]}">${unit?'<span>'+unit+'</span>':''}</span></label>`;
  }
  function pair(k,name,unit){
    return s.shape==='circle'?field(k+'x',name,unit):`<div class="duo">${field(k+'x',name+' X',unit)}${field(k+'y',name+' Y',unit)}</div>`;
  }
  const note=t=>`<p class="field-note wide">${t}</p>`;
  const chips=(k,values)=>`<div class="picks wide">`+values.map(v=>`<button data-k="${k}" data-value="${v}" type="button" aria-label="Выбрать ${v} нм">${v} нм</button>`).join('')+'</div>';
  function fold(id,title,content,isOpen){
    const was=$(id);
    return `<details id="${id}" class="wide" ${(was?was.open:isOpen)?'open':''}><summary>${title}</summary><div class="inside">${content}</div></details>`;
  }
  function panel(){
    const design=s.mode==='design',record=design||s.mode==='check',angle=s.mode==='angle';
    const grain=s.scheme==='grain',lens=s.scheme==='lens';
    let html=`<div class="shape duo" role="group" aria-label="Форма пятна"><button data-shape="circle" aria-pressed="${s.shape==='circle'}">Круг</button><button data-shape="ellipse" aria-pressed="${s.shape==='ellipse'}">Эллипс</button></div>`;
    if(!record){
      if(angle)html+=pair('w',s.width==='spot'?'Ширина пятна ½':'Проекция угла','мм');
      else html+=pair('a','Полный угол Θ','°');
      html+=field('L','От диффузора до экрана L','мм');
      html+=menu('width','Как определена ширина', {spot:'Половина пика на экране',cone:'Проекция угла рассеяния'});
      html+=note(s.width==='spot'?'Полная ширина по уровню 50 % от максимума облучённости.':'Расстояние между лучами на границах полного угла FWHM.');
      html+=menu('profile','Индикатриса рассеяния',profiles);
      if(s.profile==='gauss')html+=field('div','Расходимость на входе, FWHM','°','0')
        +note('Введите полный угол. Если расходимость уже включена в измерение, оставьте 0.');
    }else{
      if(design)html+=pair('a','Нужный угол Θ','°')+note('Полный угол по уровню ½ для параллельного считывающего пучка. При переходе от пятна переносится угол самого диффузора.');
      html+=menu('scheme','Способ расчёта',{gap:'Зазор после матового стекла',lens:'Зрачок и фокус линзы',grain:'По размеру спекла'});
      html+=menu('pupil',grain?'Модель корреляции':'Засветка апертуры',grain?{spectrum:'Гауссова',disk:'От равномерного диска'}:{spectrum:'Гаусс · D по уровню 1/e²',disk:'Равномерная · полный D'});
      if(!grain){
        if(design)html+=menu('goal','Что подобрать',{diam:lens?'Размер зрачка D':'Размер засветки D',length:lens?'Фокусное расстояние f':'Зазор R'});
        if(!design||s.goal==='diam')html+=lens?field('focal','Фокусное расстояние f','мм'):field('R','От матового стекла до слоя R','мм');
        if(!design)html+=pair('d',lens?'Зрачок D':'Засветка D','мм');
        if(design&&s.goal==='length')html+=field('dx',(lens?'Зрачок D':'Засветка D')+(s.shape==='ellipse'?' по X':''),'мм');
        html+=note(lens?'Слой в задней фокальной плоскости. D относится к освещённому зрачку.':'D измеряют на матовом стекле. При тесном контакте выберите расчёт по размеру спекла.');
        html+=field('write','Лазер записи λз','нм')+chips('write',[325,355,405]);
      }else{
        if(!design)html+=pair('b','Спекл b','мкм');
        html+=note('b — полная ширина автоковариации интенсивности на уровне ½ в плоскости записи. В тонкой модели длина волны записи уже учтена в b.');
      }
      html+=field('read','Длина волны считывания λч','нм')+chips('read',[450,532,633,1064]);
      html+=field('L','От образца до экрана L','мм');
      if(s.pupil==='spectrum'){
        let vol=menu('compare','Модель для сравнения',{no:'Только тонкая запись',yes:'Сравнить с объёмной'});
        if(grain&&s.compare==='yes')vol+=field('write','Лазер записи λз','нм')+note('Для объёмной оценки нужен угловой спектр при записи. Его ширина зависит от λз даже при известном b.');
        if(s.compare==='yes')vol+=field('depth','Активная толщина d','мм')+`<div class="duo">${field('nw','n при записи')}${field('nr','n при чтении')}</div>`+note('Укажите показатели на своих длинах волн. Подбор геометрии остаётся в тонком приближении.');
        html+=fold('volumePanel','Толщина слоя',vol,s.compare==='yes');
      }
      let dose=menu('dose','Задача',{off:'Не рассчитывать',energy:'Доза за время',time:'Время по дозе'});
      if(s.dose!=='off'){
        dose+=menu('source','Что измерено',{meter:'Облучённость',area:'Мощность и площадь'});
        dose+=s.source==='meter'?field('irr','Облучённость на образце','мВт/см²'):field('flux','Мощность на образце','мВт')+field('area','Площадь засветки образца','см²');
        dose+=s.dose==='time'?field('H','Нужная доза','мДж/см²'):field('time','Время записи','с');
        dose+=note('Используйте значения после рассеивателя. Мощность лазера до оптики для расчёта не подходит.');
      }
      html+=fold('dosePanel','Экспозиция при записи',dose,s.dose!=='off');
    }
    html+=fold('stopPanel','Приёмник и мощность',field('stop','Диаметр приёмника','мм','Без приёмника')+
      field('power','Рассеянная мощность','мВт','Неизвестна')+
      note('Круглый приёмник по центру экрана. Укажите мощность в передней полусфере без нулевого порядка.'),!record);
    html+=fold('contrastPanel','Контраст спеклов',`<div class="duo">${field('C0','Исходный C₁')}${field('Cgoal','Целевой C')}</div>`+
      note('Введите доли единицы. Усредняются независимые картины при считывании.')+'<p class="inline-result" id="contrastInline"></p>',false);
    return html;
  }
  function build(){
    if(s.shape==='circle')axis=0;
    for(const el of $('tasks').children)el.setAttribute('aria-pressed',el.dataset.mode===s.mode);
    $('intent').textContent=intros[s.mode];
    $('inputs').innerHTML=panel();
    $('inputs').querySelectorAll('details').forEach(el=>{
      if((el.id==='volumePanel'&&s.compare==='yes')||(el.id==='dosePanel'&&s.dose!=='off'))el.open=true;
    });
    render();
  }
  function setPair(k,arr){
    s[k+'x']=String(+arr[0].toPrecision(9));
    if(s.shape==='ellipse')s[k+'y']=String(+arr[1].toPrecision(9));
  }
  function switchTask(mode){
    if(mode===s.mode)return;
    const r=result;
    if(r){
      if(r.record){
        if(r.rec.diam){
          setPair('d',r.rec.diam);
          s[r.scheme==='lens'?'focal':'R']=String(+r.rec.length.toPrecision(9));
        }
        setPair('b',r.rec.b);
      }
      if(mode==='angle'||mode==='spot'){
        if(r.record){s.profile=r.kind;s.width='spot';s.div='0'}
        setPair('a',r.intrinsic.map(x=>x/rad));
        setPair('w',s.width==='spot'?r.spot:r.cone);
      }else{
        if(!r.record)s.pupil=r.kind==='disk'?'disk':'spectrum';
        setPair('a',r.intrinsic.map(x=>x/rad));
      }
    }
    s.mode=mode; build();
  }
  const btn=(mode,title)=>`<button class="primary" data-go="${mode}">${title} →</button>`;
  function warning(t){return `<p class="caution">${t}</p>`}
  function stat(t,val,unit=''){
    return `<div class="stat">${t}<strong>${val}${unit?` <small>${unit}</small>`:''}</strong></div>`;
  }
  function stats(list){return '<div class="layer-stats">'+list.join('')+'</div>'}
  const join=(r,a,p=5)=>a.slice(0,r.ellipse?2:1).map(v=>format(v,p)).join(' × ');
  const degree=(r,a,p=5)=>a.slice(0,r.ellipse?2:1).map(v=>format(v/rad,p)+'°').join(' × ');
  const pct=v=>format(v*100,4)+' %';
  function lead(r){
    const k=r.rec;
    const g=r.scheme==='grain',l=r.scheme==='lens';
    const unit=r.design?(g?' мкм':' мм'):r.mode==='spot'?' мм':'°';
    const what=r.mode==='angle'?'Полный угол диффузора при считывании':r.mode==='spot'?
      (s.width==='spot'?'Ширина пятна на половине максимума':'Проекция угла на экран'):
      r.design?(g?'Нужная ширина корреляции b':k.findLength?(l?'Фокусное расстояние f':'Зазор от матового стекла R'):(l?'Освещённый зрачок D':'Размер засветки на матовом стекле D')):'Полный угол рассеяния · оценка';
    const value=unit==='°'?degree(r,r.lead.map(a=>a*rad)):join(r,r.lead)+unit;
    let foot='';
    if(!r.record){
      foot=r.mode==='angle'?`При L = ${format(r.L)} мм полуширина углового распределения ${degree(r,r.intrinsic.map(a=>a/2))} от оси.`
        :`На расстоянии ${format(r.L)} мм. Полный угол на выходе ${degree(r,r.angles)}.`;
    }else{
      foot=r.design?`Целевой угол ${degree(r,r.angles)} при ${format(k.read*1e6)} нм.`:
        `При считывании на ${format(k.read*1e6)} нм пятно на экране будет примерно ${join(r,r.spot)} мм по уровню ½.`;
      if(r.design&&r.ellipse&&k.findLength)foot+=` Для общей плоскости подберите D по Y равным ${format(k.diam[1])} мм.`;
    }
    $('lead').innerHTML=`<div>${what}${r.ellipse&&r.lead.length>1?' · X × Y':''}</div><strong>${value}</strong><p>${foot}</p>`;
    $('warnings').innerHTML=(r.record?'<p class="model">Оценка для тонкой слабой записи. Для ФТР-стекла проверьте результат по измеренной индикатрисе.</p>':'')+r.notes.map(warning).join('');
    $('axis').hidden=!r.ellipse;
    const rows=[];
    if(r.record){
      if(!g)rows.push(stat(l?'Зрачок D':'Засветка D',join(r,k.diam),'мм'),stat(l?'Фокус f':'Зазор R',format(k.length),'мм'));
      rows.push(stat('Спекл b по уровню ½',join(r,k.b),'мкм'));
      rows.push(stat('Полный угол Θ',degree(r,r.angles)));
    }else{
      rows.push(stat('Угол на выходе',degree(r,r.angles)));
      if(r.div)rows.push(stat('Угол диффузора',degree(r,r.intrinsic)));
    }
    rows.push(stat('Пятно по уровню ½',join(r,r.spot),'мм'),stat('Проекция угла',join(r,r.cone),'мм'));
    $('stats').innerHTML=rows.join('');
    $('screenTitle').textContent=r.record?'Пятно после записи · тонкая модель':'Считывание на плоском экране';
    $('recordBox').hidden=!r.record;
    $('next').innerHTML=r.record?(r.design?btn('check','Проверить геометрию'):btn('design','Подобрать под угол'))+btn('spot','К расчёту пятна'):
      (r.mode==='spot'?btn('angle','Найти угол по размеру'):btn('spot','Проверить пятно'))+btn('design','Подобрать запись');
  }
  function figures(r){
    for(const b of $('axis').children)b.setAttribute('aria-pressed',Number(b.dataset.axis)===axis);
    $('fig1').innerHTML=r.record?Figures.record(r,axis):'';
    $('geometry').textContent=(!r.record?'':r.scheme==='grain'?'При малом зазоре определите b на месте слоя. Схема условная.':
      r.scheme==='lens'?'Поставьте образец в заднюю фокальную плоскость. D задаётся на зрачке линзы. Ход лучей условный.':
      'Поставьте матовое стекло перед пластиной. D измеряется на матовой поверхности, R — от неё до слоя. Схема без масштаба.');
    $('fig2').innerHTML=Figures.screen(r,axis);
    $('screenNote').textContent=`${r.ellipse?(axis?'По Y. ':'По X. '):''}Проекция угла даёт ${format(r.cone[axis])} мм. С учётом наклона лучей на уровне ½ получается ${format(r.spot[axis])} мм. Углы и поперечные размеры на схеме показаны условно.`;
  }
  function paintChart(){
    if(!result||!$('chart').clientWidth)return;
    chart=Figures.chart(result,compact());
    $('chart').innerHTML=chart.svg;
    const svg=$('chart').firstElementChild;
    svg.onpointermove=svg.onpointerdown=chart.probe;
    $('probe').textContent='Коснитесь карты или графика для отсчёта';
  }


  function collect(r){
    const a=r.aperture,P=r.power;
    let rows=[];
    if(a){
      rows.push(stat('Доля мощности',pct(a.part)),stat('Минимум / пик',pct(a.edge)),stat('Среднее / пик',pct(a.mean)));
      if(P!==null)rows.push(stat('На приёмнике',format(a.part*P),'мВт'));
    }
    if(P!==null)rows.push(stat('В центре',format(100*P/(r.L*r.L*r.dist.omega)),'мВт/см²'));
    $('collection').innerHTML=rows.length?`<h2>${a?'Приёмник ⌀ '+format(r.stop)+' мм':'Облучённость'}</h2>${stats(rows)}<p>Доля относится к рассеянному свету в передней полусфере. Прямой пучок исключён.</p>`:'';
    const v=r.rec?.volume;
    $('thick').innerHTML=!v?'':!v.valid?
      warning('Сравнение с объёмным слоем недоступно при D/Z > 0,4 или Θ > 30°. Основной результат относится к тонкой записи.'):
      `<h2>Влияние толщины</h2><p>Оценка по первому приближению Борна. Показаны полные углы при считывании. Эта поправка не входит в основной расчёт и карту пятна.</p>
      <table><thead><tr><th>Толщина</th><th>Угол X</th>${r.ellipse?'<th>Угол Y</th>':''}</tr></thead><tbody>`+
      [{d:0,angles:r.angles},...v.rows].map(row=>`<tr class="${row.d===v.d?'current':''}"><td>${row.d?format(row.d)+' мм':'Тонкий слой'}</td><td>${format(row.angles[0]/rad)}°</td>${r.ellipse?'<td>'+format(row.angles[1]/rad)+'°</td>':''}</tr>`).join('')+
      '</tbody></table><p>Результат чувствителен к толщине и к отклику материала. Для сильной модуляции модель неприменима.</p>';
    $('exposure').innerHTML='';
    auxiliary={};
    if(r.record&&s.dose!=='off'){
      try{
        const dose=Diffuser.exposure(s);
        auxiliary.dose=dose;
        $('exposure').innerHTML='<h2>Экспозиция на образце</h2>'+stats([
          stat('Средняя доза',format(dose.H),'мДж/см²'),stat('Время',format(dose.seconds),'с'),stat('Облучённость',format(dose.irradiance),'мВт/см²')
        ])+'<p>Оптимум дозы определяют по серии образцов после одинаковой термообработки.</p>';
      }catch(e){
        auxiliary.doseError=e.message;
        mark(e);
        $('exposure').innerHTML=warning('Экспозиция не рассчитана. '+escape(e.message));
      }
    }
    try{
      const c=Diffuser.contrast(s);
      auxiliary.contrast=c;
      $('contrastInline').textContent=`Число независимых картин — ${c.N}. Контраст после усреднения ≈ ${format(c.c)}.`;
      $('contrastInfo').innerHTML=`<h2>Спекл-контраст</h2><p>При C₁ = ${format(Number(clean(s.C0)))} и цели C ≤ ${format(Number(clean(s.Cgoal)))} минимальное число независимых картин — <b>${c.N}</b>. Повторные кадры неизменной картины не снижают спекл-контраст.</p>`;
    }catch(e){
      auxiliary.contrastError=e.message;
      mark(e);
      $('contrastInline').textContent=e.message;
      $('contrastInfo').innerHTML=warning('Контраст не рассчитан. '+escape(e.message));
    }
  }
  function working(r){
    const rows=[];
    for(const i of (r.ellipse?[0,1]:[0])){
      const k=r.rec;
      const string=[];
      if(r.ellipse)string.push(i?'Ось Y':'Ось X');
      if(k){
        const q=k.ratio?.[i];
        if(k.diam&&r.design){
          const z=r.scheme==='lens'?'f':'R';
          string.push(`q ≈ sin(${format(r.angles[i]/rad/2)}°) × ${format(k.write*1e6)} / (${format(k.C)} × ${format(k.read*1e6)}) ≈ ${format(q)}`);
          string.push(k.findLength&&!i?
            `${z} ≈ ${format(k.diam[i])} / ${format(q)} ≈ ${format(k.length)} мм`:
            `D ≈ ${format(q)} × ${format(k.length)} ≈ ${format(k.diam[i])} мм`);
        }else if(k.diam)string.push(`q ≈ ${format(k.diam[i])} / ${format(k.length)} ≈ ${format(q)}`);
        else if(r.design)string.push(`b ≈ ${format(k.C*k.B)} × ${format(k.read*1000)} / sin(${format(r.angles[i]/rad/2)}°) ≈ ${format(k.b[i])} мкм`);
        else string.push(`b ≈ ${format(k.b[i])} мкм`);
        if(k.diam)string.push(`b ≈ ${format(k.B)} × ${format(k.write*1000)} / ${format(q)} ≈ ${format(k.b[i])} мкм`);
        string.push(k.diam?
          `sin(Θ/2) ≈ ${format(k.C)} × ${format(q)} × ${format(k.read*1e6)} / ${format(k.write*1e6)}`:
          `sin(Θ/2) ≈ ${format(k.C*k.B)} × ${format(k.read*1000)} / ${format(k.b[i])}`);
      }
      string.push(`Θ ≈ ${format(r.angles[i]/rad,7)}°`);
      if(r.div)string.push(`Θдифф ≈ √(Θ² − ${format(r.div/rad)}²) ≈ ${format(r.intrinsic[i]/rad)}°`);
      string.push(`Wугол ≈ 2 × ${format(r.L)} × tan(${format(r.angles[i]/rad/2)}°) ≈ ${format(r.cone[i],7)} мм`);
      string.push(`E/E₀ = 0,5 при θ ≈ ${format(Math.atan(r.spot[i]/(2*r.L))/rad,6)}°`);
      string.push(`W½ ≈ ${format(r.spot[i],7)} мм`);
      rows.push('<div class="eq">'+string.join('<br>')+'</div>');
    }
    if(auxiliary.dose){
      const m=auxiliary.dose;
      rows.push(`<div class="eq">H ≈ ${format(m.irradiance)} мВт/см² × ${format(m.seconds)} с ≈ ${format(m.H)} мДж/см²</div>`);
    }
    $('working').innerHTML=`<h3>Подстановка для текущих данных</h3><p>Модель индикатрисы — ${profiles[r.kind].toLowerCase()}.</p>`+rows.join('');
  }
  function mark(e){
    const field=$(e.field);
    if(!field)return;
    field.setAttribute('aria-invalid','true');
    const box=field.closest('details');
    if(box&&e.field!=='C0'&&e.field!=='Cgoal')box.open=true;
  }
  function render(){
    save();
    $('inputs').querySelectorAll('[aria-invalid]').forEach(x=>x.removeAttribute('aria-invalid'));
    try{
      result=Diffuser.solve(s);
      $('error').hidden=true;
      $('answer').hidden=false;
      $('share').disabled=false;
      lead(result);
      figures(result);
      collect(result);
      working(result);
      paintChart();
    }catch(e){
      if(!e.field)throw e;
      result=null;
      $('share').disabled=true;
      $('working').innerHTML='';
      $('answer').hidden=true;
      $('error').hidden=false;
      $('error').textContent=e.message;
      $('contrastInline').textContent='';
      mark(e);
    }
  }
  function download(name,content,type){
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([content],{type}));a.download=name;
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
  }
  $('csv').onclick=()=>{
    const r=result;
    if(!r)return;
    const rows=[['Диффузор',names[r.mode]],['Форма',r.ellipse?'Эллипс':'Круг']];
    for(const el of $('inputs').querySelectorAll('input,select')){
      if(!el.value.trim()) continue;
      const value=Number(clean(el.value));
      rows.push([labelNames[el.id],el.tagName==='SELECT'?el.selectedOptions[0].textContent:
        Number.isFinite(value)?value:'Ошибка ввода']);
    }
    rows.push([],['Индикатриса',profiles[r.kind]],['Основной расчёт',r.record?'Тонкая слабая запись':'Экран'],['Значения','X','Y']);
    const add=(name,arr)=>rows.push([name,...arr.slice(0,r.ellipse?2:1)]);
    add('Угол диффузора, град',r.intrinsic.map(a=>a/rad));
    add('Суммарный угол, град',r.angles.map(a=>a/rad));
    add('Ширина E/E0 = 0,5, мм',r.spot); add('Проекция угла, мм',r.cone);
    if(r.record){
      const k=r.rec;
      if(k.diam){
        add('D, мм',k.diam);rows.push([r.scheme==='lens'?'f, мм':'R, мм',k.length]);
      }
      add('Спекл b, мкм',k.b);
      if(k.volume?.valid)for(const row of k.volume.rows)add('Объём, угол при d = '+format(row.d)+' мм, град',row.angles.map(a=>a/rad));
      if(k.volume&&!k.volume.valid)rows.push(['Ограничение','Вне области объёмной оценки']);
    }
    for(const t of r.notes)rows.push(['Ограничение',t]);
    if(r.aperture){
      rows.push(['Доля мощности, %',100*r.aperture.part],['Минимум / пик, %',100*r.aperture.edge],['Среднее / пик, %',100*r.aperture.mean]);
      if(r.power!==null)rows.push(['На приёмнике, мВт',r.power*r.aperture.part]);
    }
    if(r.power!==null)rows.push(['E0, мВт/см²',100*r.power/(r.L*r.L*r.dist.omega)]);
    if(auxiliary.dose)rows.push(['H, мДж/см²',auxiliary.dose.H],['t, с',auxiliary.dose.seconds],['E, мВт/см²',auxiliary.dose.irradiance]);
    if(auxiliary.contrast)rows.push(['Число реализаций',auxiliary.contrast.N],['Контраст после усреднения',auxiliary.contrast.c]);
    for(const err of [auxiliary.doseError,auxiliary.contrastError])if(err)rows.push(['Уточните',err]);
    rows.push([],['Координата, мм','E(X,0) / E0','E(0,Y) / E0']);
    for(let i=-500;i<=500;i++){
      const v=i*chart.span/500;
      rows.push([v,r.dist.E(v,0),r.dist.E(0,v)]);
    }
    const csv=rows.map(row=>row.map(v=>'"'+(typeof v==='number'?String(+v.toPrecision(14)).replace('.',','):v.replaceAll('"','""'))+'"').join(';')).join('\r\n');
    download('diffuser.csv','\uFEFF'+csv,'text/csv;charset=utf-8');
  };
  $('svg').onclick=()=>{
    let y=104;
    const images=[];
    for(const key of ['fig1','fig2','chart']){
      const svg=$(key).querySelector('svg');
      if(!svg)continue;
      const copy=svg.cloneNode(true),b=svg.viewBox.baseVal;
      const h=750*b.height/b.width;
      copy.querySelector('[data-probe]')?.remove();
      copy.setAttribute('x',25);copy.setAttribute('y',y);
      copy.setAttribute('width',750);copy.setAttribute('height',h);
      images.push(copy.outerHTML); y+=h+20;
    }
    const h1=escape($('lead').firstChild.textContent),value=escape($('lead').querySelector('strong').textContent);
    const title='Диффузор · '+(result.record?'тонкая запись · ':'')+(result.ellipse?'сечение '+(axis?'Y':'X')+' · ':'')+profiles[result.kind];
    let out=`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="${y}" viewBox="0 0 800 ${y}" font-family="Arial,sans-serif"><rect width="800" height="${y}" fill="#fdfdfa"/><text x="35" y="30" font-size="16" fill="#585966">${title}</text><text x="35" y="56" font-size="17">${h1}</text><text x="35" y="87" font-size="26" fill="#263fc4" font-weight="700">${value}</text>${images.join('')}</svg>`;
    for(const [k,v] of Object.entries({info:'#263fc4',teal:'#007b75',line:'#d0d2d8',fg:'#191919',muted:'#585966',sheet:'#fdfdfa',bg:'#f3f2ee',hot:'#a73e26'}))
      out=out.replaceAll('var(--'+k+')',v);
    download('diffuser.svg',out,'image/svg+xml;charset=utf-8');
  };
  $('share').onclick=async()=>{
    const url=location.href.split('#')[0]+'#'+state();
    try{await navigator.clipboard.writeText(url);$('share').textContent='Ссылка скопирована'}catch{prompt('Ссылка на расчёт',url)}
  };
  $('print').onclick=()=>window.print();
  $('reset').onclick=()=>{
    s={...defaults};axis=0;history.replaceState(null,'',location.pathname);
    $('inputs').replaceChildren(); build();
  };
  $('tasks').onclick=e=>{if(e.target.dataset.mode)switchTask(e.target.dataset.mode)};
  $('axis').onclick=e=>{if(e.target.dataset.axis){axis=Number(e.target.dataset.axis);figures(result)}};
  $('next').onclick=e=>{
    if(!e.target.dataset.go)return;
    switchTask(e.target.dataset.go);$('tasks').scrollIntoView({block:'start'});
  };
  $('inputs').onclick=e=>{
    const {shape,k,value}=e.target.dataset;
    if(shape){s.shape=shape;build()}
    if(k){s[k]=value;$(k).value=value;render()}
  };
  $('inputs').oninput=e=>{
    if(e.target.tagName!=='INPUT')return;
    s[e.target.id]=e.target.value;
    render();
  };
  $('inputs').onchange=e=>{
    if(e.target.tagName!=='SELECT')return;
    const id=e.target.id;
    if(result&&id==='scheme'&&s.mode==='check'){
      if(e.target.value==='grain')setPair('b',result.rec.b);
      else if(s.scheme==='grain'){
        const z=Number(clean(e.target.value==='gap'?s.R:s.focal));
        const write=Number(clean(s.write));
        if(z>0&&write>0)setPair('d',result.rec.b.map(v=>result.rec.B*write*.001*z/v));
      }
    }
    if(result&&id==='goal'&&s.mode==='design'){
      if(e.target.value==='length')setPair('d',result.rec.diam);
      else s[s.scheme==='gap'?'R':'focal']=String(+result.rec.length.toPrecision(9));
    }
    if(result&&id==='width'&&s.mode==='angle')setPair('w',e.target.value==='spot'?result.spot:result.cone);
    s[id]=e.target.value;
    build();
    $(id)?.focus({preventScroll:true});
  };
  window.addEventListener('hashchange',restore);
  window.addEventListener('DOMContentLoaded',()=>{
    const zoom=document.querySelector('#answer .bar .expand');
    if(zoom){
      zoom.lastChild.textContent='Увеличить график';
      $('probe').after(zoom);
    }
  });
  restore();
  if(typeof ResizeObserver!=='undefined'){
    let was=compact();
    new ResizeObserver(()=>{
      if(result&&was!==compact()){was=compact();requestAnimationFrame(paintChart)}
    }).observe($('chart'));
  }
})();
