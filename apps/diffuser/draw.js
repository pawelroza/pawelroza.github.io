/* Parameterized optics diagrams. All drawing dimensions are local to the SVG.
   The cone is schematic. The map and both plotted profiles are sampled from E. */
const Figures = (() => {
  const B='var(--info)', T='var(--teal)', F='var(--fg)', M='var(--muted)', S='var(--sheet)', D='var(--line)', A='var(--hot)';
  const {min,max,cos,sin,PI,hypot}=Math;
  const n=(v,p=4)=> (Math.abs(v)>0 && (Math.abs(v)<.001 || Math.abs(v)>=1e5)
    ? v.toExponential(p-1) : String(+v.toPrecision(p))).replace('.',',');
  const d=x=>+x.toFixed(2);
  const text=(x,y,t,c=F,size=15,anchor='middle',bold=500)=>`<text x="${x}" y="${y}" font-weight="${bold}" fill="${c}" font-size="${size}" text-anchor="${anchor}">${t}</text>`;
  const path=(p,c=B,w=1.6,fill='none',op=1,ds='')=>`<path d="${p}" stroke="${c}" stroke-width="${w}" fill="${fill}" opacity="${op}" stroke-dasharray="${ds}"/>`;
  const line=(x,y,u,v,...args)=>path(`M${d(x)} ${d(y)}L${d(u)} ${d(v)}`,...args);
  const rect=(x,y,w,h,fill=S,c='none',r=0,op=1)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${c}" opacity="${op}"/>`;
  const circle=(x,y,r,fill,c='none',w=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${c}" stroke-width="${w}"/>`;
  const arrow=(x,y,a=0,c=B,s=1)=>`<path transform="translate(${x} ${y}) rotate(${a}) scale(${s})" fill="${c}" d="M-6 -4L5 0L-6 4Z"/>`;
  const setup=(w,h,label,body)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}" fill="none" stroke-linecap="round" stroke-linejoin="round" font-family="Arial,sans-serif">${rect(0,0,w,h,S)}${body}</svg>`;
  function dim(x,u,y,label,c=M){
    return path(`M${x} ${y-6}v12m0 -6H${u}m0 -6v12`,c,1.1)+arrow(x+4,y,180,c,.7)+arrow(u-4,y,0,c,.7)
      +text((x+u)/2,y+21,label,c,16,'middle',600);
  }
  function vdim(x,y,v,c){
    return line(x,y,x,v,c,1.3)+line(x-5,y,x+5,y,c,1.3)+line(x-5,v,x+5,v,c,1.3)
      +arrow(x,y+4,270,c,.72)+arrow(x,v-4,90,c,.72);
  }
  function plate(x,y,h,color,rough=false){
    let out=rect(x-6,y-h/2,12,h,color,color,2,.13)+rect(x-6,y-h/2,12,h,'none',color,2);
    if(rough)for(let k=-h/2+5;k<h/2-2;k+=5)out+=line(x-4,y+k,x+4,y+k-3,color,.9,'none',.72);
    return out;
  }
  // The colored lines are angular half-maximum rays. A second pair marks E=E0/2.
  function screen(r,i){
    const t=r.angles[i],L=r.L,a=r.spot[i],b=r.cone[i];
    const x=120,y=129,u=463,h=31+47*Math.sqrt(t/PI),g=h*a/b;
    let out=text(54,24,'Пучок',M,15)+text(x+35,24,'Диффузор',F,16,'middle',600)+text(u,24,'Экран',F,16,'middle',600);
    out+=line(x+35,32,x,48,M,1);
    for(let k=0;k<11;k++){
      const v=h*(1.22-k*.1);
      out+=path(`M${x} ${y}L${u} ${d(y-v)}V${d(y+v)}Z`,'none',0,B,.026);
    }
    out+=rect(12,y-11,x-12,22,B,'none',1,.065);
    for(let k of [-10,0,10])out+=line(12,y+k,x,y+k,B,k?1:2.4)+arrow(49,y+k,0,B,k?.7:1);
    out+=line(x,y,u+7,y,M,1,'none',.8,'5 5');
    for(let sign of [-1,1]){
      out+=line(x,y,u,y+sign*h,B,2.1)+arrow(x+200,y+sign*h*200/(u-x),sign*Math.atan(h/(u-x))*180/PI,B,.85);
      if(h-g>1.2)out+=line(x,y,u,y+sign*g,T,1.55,'none',1,'4 4');
    }
    const tx=201,dh=h*(tx-x)/(u-x);
    out+=path(`M${tx} ${y-dh}Q${tx+6} ${y} ${tx} ${y+dh}`,B,1.6);
    out+=line(tx+2,y-dh-3,tx+19,68,M,1)+text(tx+24,60,'Θ = '+n(t/Diffuser.rad)+'°',B,17,'middle',700);
    out+=plate(x,y,152,B,true)+rect(u-3,y-91,6,182,D,'none',2);
    // Screen strip follows the actual normalized plane irradiance.
    for(let j=-88;j<=88;j+=2){
      const q=j*b/(2*h);
      const e=r.dist.E(i===0?q:0,i===0?0:q);
      out+=rect(u-4,y+j-1,8,2.3,T,'none',0,e);
    }
    out+=circle(x,y,4.2,B,S,1.3)+vdim(490,y-g,y+g,T);
    for(let sign of [-1,1]){
      out+=circle(u-1,y+sign*h,4,B,S,1.2)+line(u+4,y+g*sign,490,y+g*sign,T,1,'none',.8,'3 3');
    }
    out+=text(551,y-9,'Пятно ½',T,15,'middle',600)+text(551,y+14,n(a)+' мм',T,n(a).length>7?13:16,'middle',700);
    out+=dim(x,u,226,'L = '+n(L)+' мм');
    return setup(612,258,'Ход лучей до экрана и полная ширина по оси '+(i?'Y':'X'),out);
  }

  function record(r,i){
    const {rec:k,scheme}=r, lens=scheme==='lens', grain=scheme==='grain';
    const y=128, D0=k.diam?.[i], b=k.b[i], L=k.length;
    const h=grain?33:min(65,24+92*Math.sqrt(k.ratio[i])*.72);
    let out='';
    if(!grain){
      out+=text(9,24,'Лазер',F,15,'start',600)+text(9,46,n(k.write*1e6)+' нм',B,14,'start',600);
      out+=rect(6,y-16,54,32,'var(--bg)',M,5)+rect(60,y-8,6,16,B);
      out+=line(66,y,102,y,B,3)+arrow(82,y,0,B,.7);
      if(!lens){
        out+=text(123,24,'Линза',M)+line(123,32,103,87,M,1);
        out+=path('M103 91Q88 128 103 165Q118 128 103 91Z',B,1.5,B,.36);
        out+=path(`M102 124L231 ${y-h}V${y+h}L102 132Z`,'none',0,B,.12);
        for(let j of [-1,0,1])out+=line(102,y+j*4,231,y+j*h,B,1.45);
      }else{
        out+=plate(103,y,75,B,true)+text(137,24,'Рассеиватель',F,14,'middle',600)+line(137,31,104,86,M,1);
        for(let j=-4;j<=4;j++)out+=line(103,y+((j*5)%4)*3,231,y+h*j/4,B,1.2,'none',.6);
      }
    }else{
      out+=text(22,24,'Размер спекла',F,16,'start',600)+text(22,47,'На входе в слой',M,14,'start');
      out+=text(22,105,'b = '+n(b)+' мкм',B,18,'start',700);
      out+=text(22,134,'Ширина пика',M,16,'start')+text(22,155,'автоковариации',M,16,'start')+text(22,176,'на уровне ½',M,16,'start');
      out+=line(185,y,225,y,M,1.2)+arrow(222,y,0,M);
    }
    const x=231,u=404,play=grain?260:u;
    if(!grain){
      out+=text(x+33,24,lens?'Зрачок линзы':'Матовое стекло',F,15,'middle',600);
      if(lens){
        out+=path(`M231 49Q205 128 231 207Q257 128 231 49Z`,T,1.6,T,.27);
        out+=line(x-11,49,x-11,y-h,F,4)+line(x-11,y+h,x-11,207,F,4);
      }else out+=plate(x,y,160,M,true);
      out+=rect(x-4,y-h,8,h*2,B,'none',2,.25)+vdim(209,y-h,y+h,B);
      for(const sign of [-1,1])out+=line(209,y+sign*h,x,y+sign*h,B,.95,'none',.85,'3 3');
      out+=line(209,y+h+6,194,203,M,.85);
      out+=text(191,220,'D = '+n(D0)+' мм',B,15,'middle',700);
      out+=path(`M${x+6} ${y-h}L${u} ${y-29}V${y+29}L${x+6} ${y+h}Z`,'none',0,T,.085);
      for(let j=-2;j<=2;j++){
        for(const target of [-1,-.38,.31,1]){
          out+=line(x+6,y+j*h/2,u-5,y+29*target,T,1.15,'none',.46);
        }
        out+=circle(x+6,y+j*h/2,1.9,T);
      }
      out+=dim(x,u,237,(lens?'f':'R')+' = '+n(L)+' мм');
    }else{
      out+=text(309,24,'Увеличенный фрагмент',M,14);
      for(let j=-5;j<=5;j++){
        out+=line(266,y+j*5,410,y+35*Math.sin(j*5),T,1.2,'none',.65);
      }
      out+=plate(play,y,153,M,true)+text(260,225,'Рассеиватель',M,14);
    }
    out+=plate(grain?416:u,y,163,T)+text(grain?413:u,225,'ФТР',T,16,'middle',700);
    // Covariance cross-section (not a synthetic speckle photograph).
    const x0=532,y0=178;
    out+=text(x0,24,'Спекл',F,16,'middle',600)+text(x0,45,'Корреляция',M,14);
    out+=line(457,y0,607,y0,M,1)+line(x0,y0+2,x0,63,D,1);
    out+=line(460,124,604,124,M,1,'none',.75,'3 4')+text(448,128,'½',M,14);
    const v=j=>{
      if(r.kind==='spectrum')return Math.exp(-Math.LN2*(j/29)**2);
      const z=1.61633994831*j/29;
      let a=1,sum=1;
      for(let m=1;m<=14;m++){a*=-z*z/(4*m*(m+1));sum+=a}
      return sum*sum;
    };
    let p='';
    for(let j=-73;j<=73;j++)p+=(p?'L':'M')+(x0+j)+' '+d(y0-108*v(j));
    out+=path(p+'V178H459Z','none',0,B,.08)+path(p,B,2.4);
    out+=line(x0-29,124,x0+29,124,B,2.2);
    for(const sign of [-1,1])out+=circle(x0+sign*29,124,3.8,B,S,1);
    out+=text(x0,204,'b = '+n(b)+' мкм',B,16,'middle',700)+text(x0,225,'Уровень ½',M,14);
    return setup(620,269,'Осевой способ записи и ширина корреляции спекла',out);
  }


  // Sample irradiance on a calibrated square grid. Embed the data layer in SVG
  // so the plot stays self-contained on download and in the touch viewer.
  function heat(r,span){
    const c=document.createElement('canvas'),s=332;
    c.width=c.height=s;
    const ctx=c.getContext('2d'),im=ctx.createImageData(s,s);
    const colors=[[12,19,53],[34,52,157],[47,117,211],[65,200,203],[171,235,219],[254,245,196]];
    for(let j=0;j<s/2;j++)for(let i=0;i<s/2;i++){
      const e=r.dist.E((1-(2*i+1)/s)*span,(1-(2*j+1)/s)*span);
      const h=min(4.999999,e*5),l=Math.floor(h),t=h-l;
      for(let k=0;k<4;k++){
        const a=k===3?255:colors[l][k]*(1-t)+colors[l+1][k]*t;
        im.data[(j*s+i)*4+k]=im.data[(j*s+s-1-i)*4+k]=
        im.data[((s-1-j)*s+i)*4+k]=im.data[((s-j)*s-1-i)*4+k]=a;
      }
    }
    ctx.putImageData(im,0,0);
    return c.toDataURL('image/png');
  }
  function chart(r,compact){
    const W=compact?352:734,H=compact?628:356;
    const cy=compact?151:158,cx=compact?176:155,R=compact?123:128;
    const span=max(...r.spot)*.98;
    const cap=r.stop!==null?r.stop/2/span:0;
    let out=`<image href="${heat(r,span)}" x="${cx-R}" y="${cy-R}" width="${2*R}" height="${2*R}"/>`;
    const white='#ffffff';
    for(let u=-3;u<=3;u++){
      const q=R*u/4,op=u===0?.52:.16;
      out+=line(cx-R,cy+q,cx+R,cy+q,white,.7,'none',op)+line(cx+q,cy-R,cx+q,cy+R,white,.7,'none',op);
    }
    const half=r.spot.map(a=>a/2/span*R);
    let p='';
    for(let j=0;j<104;j++){
      const t=2*PI*j/104;
      const X=half[0]*cos(t),Y=half[1]*sin(t);
      let lo=0,hi=2;
      for(let k=0;k<18;k++){
        const s=(lo+hi)/2;
        if(r.dist.E(X*span/R*s,Y*span/R*s)>.5)lo=s; else hi=s;
      }
      p+=(p?'L':'M')+d(cx+X*lo)+' '+d(cy-Y*lo);
    }
    out+=path(p+'Z','#131d53',1.8);
    if(cap>0&&cap<=1)out+=`<circle cx="${cx}" cy="${cy}" r="${d(cap*R)}" stroke="white" stroke-width="1.8" stroke-dasharray="6 4"/>`;
    out+=text(cx+R-11,cy-7,'X',white,14,'middle',700)+text(cx+10,cy-R+17,'Y',white,14,'middle',700);
    out+=text(cx,cy-R-10,'Облучённость на экране',F,16,'middle',600);
    out+=text(cx,cy+R+21,'Поле '+n(2*span)+' × '+n(2*span)+' мм',M,14);
    out+=line(cx-125,cy+R+42,cx-99,cy+R+42,B,2.4)+text(cx-92,cy+R+47,'Уровень ½',F,14,'start');
    if(r.stop){
      if(cap<=1)out+=line(cx+3,cy+R+42,cx+30,cy+R+42,M,1.8,'none',1,'5 4');
      out+=text(cx+(cap<=1?36:0),cy+R+47,cap<=1?'Приёмник':'Приёмник шире',M,14,'start');
    }
    const l=compact?41:356,t=compact?372:58,w=compact?298:358,h=compact?182:212;
    const x=q=>l+w*(q/span+1)/2,y=v=>t+h*(1-v);
    out+=text(l-22,t-24,'E / E₀',M,14,'start',600);
    for(let j=0;j<=4;j++){
      const v=j/4;
      out+=line(l,y(v),l+w,y(v),j===2?M:D,j===2?1.2:1,'none',1,j===2?'4 5':'');
      out+=text(l-8,y(v)+5,n(v),M,13,'end');
      out+=line(l+w*v,t,l+w*v,t+h,D,1);
    }
    for(const i of [0,1]){
      if(i&&!r.ellipse)break;
      const color=i?T:B, key=l+w-(r.ellipse&&!i?123:49);
      out+=line(key,t-28,key+23,t-28,color,2.6,'none',1,i?'5 4':'')+text(key+31,t-23,i?'Y':'X',color,15,'start',700);
      const wide=r.spot[i]/2;
      let curve='';
      const samples=[...new Set([...Array.from({length:301},(_,j)=>span*(j-150)/150),...Array.from({length:161},(_,j)=>wide*(j-80)/32).filter(q=>Math.abs(q)<span)])].sort((a,b)=>a-b);
      for(const q of samples)curve+=(curve?'L':'M')+d(x(q))+' '+d(y(r.dist.E(i?0:q,i?q:0)));
      if(!i)out+=path(curve+`V${t+h}H${l}Z`,'none',0,B,.08);
      out+=path(curve,color,2.4,'none',1,i?'5 4':'');
      for(const sign of [-1,1]){
        const a=x(sign*wide);
        out+=line(a,y(.5),a,t+h,color,1.1,'none',.8,'4 4')+circle(a,y(.5),4,color,S,1.3);
      }
    }
    for(const a of [-1,0,1])out+=text(x(a*span),t+h+23,n(a*span),M,14,a===0?'middle':a<0?'start':'end');
    out+=text(l+w/2,t+h+46,'От центра пятна, мм',M,15);
    out+=`<path data-probe="" stroke="${A}" stroke-width="1.6" visibility="hidden"/>`;
    const probe=function(event){
      const box=this.getBoundingClientRect();
      const xx=(event.clientX-box.left)*W/box.width,yy=(event.clientY-box.top)*H/box.height;
      const point=xx>=cx-R&&xx<=cx+R&&yy>=cy-R&&yy<=cy+R;
      const lineProbe=xx>=l-7&&xx<=l+w+7&&yy>=t-12&&yy<=t+h+12;
      if(!point&&!lineProbe)return;
      const cursor=this.querySelector('[data-probe]');
      const output=this.closest('dialog')?.querySelector('output')||document.getElementById('probe');
      cursor.setAttribute('visibility','visible');
      if(point){
        const X=(xx-cx)/R*span,Y=(cy-yy)/R*span;
        cursor.setAttribute('d',`M${xx-8} ${yy}h16 M${xx} ${yy-8}v16`);
        cursor.setAttribute('stroke','#ff9761');
        output.textContent=`X ${n(X)} · Y ${n(Y)} мм · E/E₀ ${n(100*r.dist.E(X,Y))} %`;
      }else{
        const q=max(l,min(l+w,xx)),v=((q-l)*2/w-1)*span;
        cursor.setAttribute('d',`M${q} ${t}v${h}`);
        cursor.setAttribute('stroke',A);
        output.textContent=`${n(v)} мм · X ${n(100*r.dist.E(v,0))} %`+(r.ellipse?` · Y ${n(100*r.dist.E(0,v))} %`:'');
      }
    };
    return {svg:setup(W,H,'Карта облучённости и поперечные сечения',out),probe,span};
  }
  return {screen,record,chart,n};
})();

