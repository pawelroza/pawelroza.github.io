(() => {
 'use strict';
 const $=id=>document.getElementById(id);
 function status(node,text){node.textContent=text;node.hidden=!text}
 if($('blind')){
 const files=[$('before'),$('after')];
 const tracks=[...document.querySelectorAll('#blind audio')];
 const vote=$('vote'), reply=$('response'), mix=$('mix');
 let answer, urls=[];
 files.forEach(el=>el.addEventListener('change',()=>{
   mix.disabled=files.some(input=>!input.files.length);status(reply,'');
 }));
 function release(){
   urls.forEach(url=>URL.revokeObjectURL(url));urls=[];
   for(const audio of tracks){audio.pause();audio.removeAttribute('src');audio.load()}
 }
 tracks.forEach((audio,i)=>{
   audio.addEventListener('playing',()=>tracks[1-i].pause());
   audio.addEventListener('error',()=>{
     if(audio.hasAttribute('src')){
       status(reply,'Не удалось открыть аудио. Попробуйте файлы MP3 или WAV.');
       vote.querySelector('button').disabled=true;
     }
   });
 });
 mix.onclick=()=>{
   const [a,b]=files.map(el=>el.files[0]);
   if(!a||!b)return;
   if(a.name===b.name&&a.size===b.size&&a.lastModified===b.lastModified){
     status(reply,'Выберите две разные записи.');return;
   }
   const first=Math.random()<.5?1:0;
   answer=first?'А':'Б';
   urls=(first?[b,a]:[a,b]).map(file=>URL.createObjectURL(file));
   tracks.forEach((audio,i)=>audio.src=urls[i]);
   $('pick').hidden=$('fileHint').hidden=true;
   vote.reset();vote.hidden=$('restart').hidden=false;
   for(const c of vote.elements)c.disabled=false;
   vote.querySelector('button').hidden=false;
   status(reply,'');
 };
 vote.onsubmit=e=>{
   e.preventDefault();
   const data=new FormData(vote);
   const best=data.get('best'),guess=data.get('guess');
   const verdict=guess==='same'?'':guess===answer?'Вы угадали. ':'На этот раз наоборот. ';
   status(reply,verdict+'После разминки сделана запись '+answer+'. '+(best==='same'?'Вы не услышали разницы.':'Вам больше понравилась запись '+best+'.'));
   vote.querySelector('button').hidden=true;
   for(const c of vote.elements)c.disabled=true;
 };
 $('restart').onclick=()=>{
   release();files.forEach(input=>input.value='');
   $('pick').hidden=$('fileHint').hidden=false;
   mix.disabled=vote.hidden=$('restart').hidden=true;status(reply,'');
 };
 addEventListener('pagehide',()=>tracks.forEach(audio=>audio.pause()));
 }
 if(!$('spectrum'))return;
 // Voice analyser. No recording, audio output, storage or remote processing.
 const canvas=$('graph'), ctx=canvas.getContext('2d');
 const mic=$('micBtn'),hold=$('hold'),overlay=$('overlay'),clear=$('clear'),note=$('micStatus');
 let engine,stream,analyser,source,time,freq,reference,held=false,frame=0,last=0,token=0,bin=1;
 const columns=144,bands=120;
 const history=new Uint8Array(columns*bands);
 let column=0,historyMode=false;
 function addColumn(){
   for(let j=0;j<bands;j++){
     const lo=Math.floor(j*5000/bands/bin),hi=Math.ceil((j+1)*5000/bands/bin);
     let level=-95;
     for(let k=lo;k<hi&&k<freq.length;k++)level=Math.max(level,freq[k]);
     history[column*bands+j]=Math.round(255*Math.min(1,(level+95)/74));
   }
   column=(column+1)%columns;
 }
 const raster=document.createElement('canvas');
 raster.width=columns;raster.height=bands;
 const buffer=raster.getContext('2d');
 function showHistory(w,h){
   if(!buffer)return;
   const pixels=buffer.createImageData(columns,bands);
   for(let x=0;x<columns;x++)for(let y=0;y<bands;y++){
     pixels.data[4*((bands-y-1)*columns+x)+3]=history[((x+column)%columns)*bands+y];
   }
   buffer.putImageData(pixels,0,0);
   buffer.globalCompositeOperation='source-in';
   buffer.fillStyle=getComputedStyle(canvas).getPropertyValue('--blue');
   buffer.fillRect(0,0,columns,bands);
   buffer.globalCompositeOperation='source-over';
   ctx.drawImage(raster,0,0,w,h);
 }
 function mode(historyView){
   historyMode=historyView;
   $('spectrumMode').setAttribute('aria-pressed',String(!historyMode));
   $('historyMode').setAttribute('aria-pressed',String(historyMode));
   $('hz').hidden=historyMode;$('historyCaption').hidden=!historyMode;
   overlay.hidden=historyMode||!analyser;clear.hidden=historyMode||!reference;
   canvas.setAttribute('aria-label',historyMode?'Спектрограмма до 5 килогерц':'Спектр голоса до 5 килогерц');
   if(analyser)status(note,held?'График остановлен. Микрофон включён.':reference&&!historyMode?'Пунктиром показан сохранённый спектр.':'');
   draw();
 }
 $('spectrumMode').onclick=()=>mode(false);
 $('historyMode').onclick=()=>mode(true);
 const diffs=new Float32Array(2048);
 function pitch(data,sr){
   let energy=0;
   for(const v of data)energy+=v*v;
   if(energy/data.length<.00008)return null;
   // Cumulative mean normalized difference, voiced range roughly 65–500 Hz.
   const stop=Math.min(Math.floor(sr/65),diffs.length-1,Math.floor(data.length/2));
   const start=Math.floor(sr/500),windowLength=Math.min(1536,data.length-stop);
   let sum=0;
   for(let lag=1;lag<=stop;lag++){
     let d=0;
     for(let j=0;j<windowLength;j++){const v=data[j]-data[j+lag];d+=v*v}
     sum+=d;diffs[lag]=sum?d*lag/sum:1;
     const k=lag-1;
     if(k>=start && diffs[k]<.15 && diffs[k]<=diffs[lag] && diffs[k]<diffs[k-1]){
       const delta=.5*(diffs[k-1]-diffs[lag])/(diffs[k-1]+diffs[lag]-2*diffs[k]);
       return Math.round(sr/(k+delta));
     }
   }
   return null;
 }
 function draw(){
   const w=canvas.clientWidth,h=canvas.clientHeight,r=Math.min(devicePixelRatio||1,3);
   if(w<1 || !ctx)return;
   if(canvas.width!==Math.round(w*r)||canvas.height!==Math.round(h*r)){
     canvas.width=Math.round(w*r);canvas.height=Math.round(h*r);
   }
   ctx.setTransform(r,0,0,r,0,0);ctx.clearRect(0,0,w,h);
   if(historyMode){showHistory(w,h);return}
   function curve(data,color,dash){
     if(!data)return;
     ctx.lineWidth=1.6;ctx.strokeStyle=getComputedStyle(canvas).getPropertyValue(color);
     ctx.setLineDash(dash);ctx.beginPath();
     for(let i=0;i<Math.min(data.length,Math.ceil(5000/bin)+1);i++){
       const y=h*(1-Math.max(0,Math.min(1,(data[i]+95)/85)));
       ctx.lineTo(i*bin*w/5000,y);
     }
     ctx.stroke();
   }
   curve(reference,'--sub',[4,3]);curve(freq,'--blue',[]);
 }
 function step(now){
   if(!analyser || held)return;
   frame=requestAnimationFrame(step);
   if(now-last<45)return;
   last=now;analyser.getFloatFrequencyData(freq);addColumn();draw();
   analyser.getFloatTimeDomainData(time);
   $('pitch').textContent=(pitch(time,engine.sampleRate)||'—')+' Гц';
 }
 function stop(){
   token++;cancelAnimationFrame(frame);
   stream?.getTracks().forEach(t=>t.stop());
   source?.disconnect();analyser?.disconnect();engine?.close().catch(()=>{});
   source=analyser=engine=stream=time=null;held=false;
   mic.disabled=false;mic.textContent='Включить микрофон';
   hold.hidden=overlay.hidden=true;hold.textContent='Заморозить';
   status(note,freq?'Микрофон выключен. Можно посмотреть последний график.':'');
 }
 mic.onclick=async()=>{
   if(engine){stop();return}
   const Audio=window.AudioContext||window.webkitAudioContext;
   if(!Audio||!navigator.mediaDevices?.getUserMedia){
     status(note,'Откройте страницу по HTTPS в браузере с поддержкой микрофона.');return;
   }
   const request=++token;
   mic.textContent='Отменить';status(note,'Разрешите браузеру доступ к микрофону.');
   try{
     engine=new Audio();
     const trackRequest=navigator.mediaDevices.getUserMedia({audio:{autoGainControl:false,noiseSuppression:false,echoCancellation:false}});
     const ready=engine.resume().catch(()=>{});
     const media=await trackRequest;
     if(request!==token){media.getTracks().forEach(t=>t.stop());return}
     stream=media;await ready;
     if(request!==token)return;
     if(engine.state!=='running')throw Error('audio suspended');
     stream.getAudioTracks()[0].onended=()=>{if(token===request)stop()};
     source=engine.createMediaStreamSource(stream);analyser=engine.createAnalyser();
     analyser.fftSize=4096;analyser.smoothingTimeConstant=.7;
     const spacing=engine.sampleRate/analyser.fftSize;
     if(bin!==spacing){reference=null;clear.hidden=true}
     bin=spacing;
     time=new Float32Array(analyser.fftSize);freq=new Float32Array(analyser.frequencyBinCount);freq.fill(-100);
     source.connect(analyser);
     mic.textContent='Выключить микрофон';hold.hidden=false;overlay.hidden=historyMode;history.fill(0);column=0;
     status(note,reference&&!historyMode?'Пунктиром показан сохранённый спектр.':'');frame=requestAnimationFrame(step);
   }catch(e){
     if(request!==token)return;
     stop();
     status(note,e.name==='NotAllowedError'?'Нет доступа к микрофону. Разрешите его в настройках сайта и попробуйте ещё раз.':'Микрофон недоступен. Проверьте подключение и повторите попытку.');
   }
 };
 hold.onclick=()=>{
   held=!held;
   hold.textContent=held?'Продолжить':'Заморозить';
   if(held)cancelAnimationFrame(frame);else frame=requestAnimationFrame(step);
   status(note,held?'График остановлен. Микрофон включён.':reference?'Пунктиром показан сохранённый спектр.':'');
 };
 overlay.onclick=()=>{
   reference=freq.slice();clear.hidden=false;
   if(held)hold.click();
   status(note,'Пунктиром показан сохранённый спектр. Теперь произнесите другую гласную.');draw();
 };
 clear.onclick=()=>{reference=null;clear.hidden=true;status(note,held?'График остановлен. Микрофон включён.':'');draw()};
 new ResizeObserver(draw).observe(canvas);
 new MutationObserver(draw).observe(document.documentElement,{attributes:true,attributeFilter:['data-tone']});
 new IntersectionObserver(([entry])=>{if(!entry.isIntersecting&&engine)stop()}).observe($('spectrum'));
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&engine)stop()});
 addEventListener('pagehide',()=>{if(engine)stop()});
})();
