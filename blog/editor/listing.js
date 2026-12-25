// The catalog is static HTML. Change only the cards inside its marked region.
const start='<!-- articles:start -->',end='<!-- articles:end -->';
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
async function thumbnail(source){
 if(!source)return '';
 if(source==='https://pavelrozanov.com/blog/reader/orator.webp'||source==='/blog/reader/orator.webp')
  return '<img class="etch" src="/blog/reader/orator.webp" alt="" width="1536" height="1024" loading="lazy">';
 if(!/^data:image\/(?:png|webp|jpeg);base64,/i.test(source))return '';
 const image=new Image();image.src=source;await image.decode();
 const ratio=Math.min(1,1080/image.naturalWidth,760/image.naturalHeight);
 const canvas=document.createElement('canvas');
 canvas.width=Math.max(1,Math.round(image.naturalWidth*ratio));
 canvas.height=Math.max(1,Math.round(image.naturalHeight*ratio));
 canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
 return '<img src="'+canvas.toDataURL('image/webp',.84)+'" alt="" width="'+canvas.width+'" height="'+canvas.height+'" loading="lazy">';
}
export async function updateListing(index,html,href,now=new Date()){
 const a=index.indexOf(start),b=index.indexOf(end);
 if(a<0||b<=a||index.lastIndexOf(start)!==a||index.lastIndexOf(end)!==b)throw Error('Не удалось прочитать каталог. Обновите редактор.');
 const template=document.createElement('template');
 template.innerHTML=index.slice(a+start.length,b);
 const cards=[...template.content.querySelectorAll('article')];
 const older=cards.find(card=>card.querySelector('h2 a')?.getAttribute('href')===href);
 const doc=document.createElement('template');doc.innerHTML=html;
 const find=s=>doc.content.querySelector(s);
 if(!find('article')||find('meta[name=robots][content*="noindex"]'))throw Error('Для публикации нужна готовая статья.');
 const title=find('.hero h1').textContent.trim(),deck=find('.hero .deck')?.textContent.trim();
 const kind=find('article').dataset.kind;
 if(!title||!['Ресерч','Экспириенс','Эссе','Пятничный отчёт'].includes(kind))throw Error('Проверьте название и тип статьи.');
 const words=[...doc.content.querySelectorAll('article section:not(#sources) > :is(p,h2,h3,ul,blockquote)')].map(el=>el.textContent).join(' ').trim().split(/\s+/).length;
 const minutes=Math.max(1,Math.ceil(words/210));
 const image=await thumbnail(find('.hero img')?.getAttribute('src'));
 const date=older?.querySelector('time')?.dateTime||new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Minsk'}).format(now);
 const visible=new Date(date+'T12:00Z').toLocaleDateString('ru-RU',{year:'numeric',month:'long',day:'numeric',timeZone:'UTC'}).replace(/\s+г\.$/,'');
 const card=`<article data-kind="${kind}">
   <div class="copy">
    <div class="details"><span class="kind">${kind}</span><time datetime="${escape(date)}">${escape(visible)}</time><span class="minutes">${minutes} мин чтения</span></div>
    <h2><a href="${escape(href)}">${escape(title)}</a></h2>
    ${deck?'<p>'+escape(deck)+'</p>':''}
    <div class="actions">
     <span class="read" aria-hidden="true"><span>Читать статью</span><svg class="icon"><use href="#arrow"/></svg></span>
     <button hidden class="keep" aria-label="Сохранить на потом" aria-pressed="false"><svg aria-hidden="true" class="icon"><use href="#bookmark"/></svg></button>
    </div>
   </div>
   ${image}
  </article>`;
 const output=cards.map(item=>item===older?card:item.outerHTML);
 if(!older)output.unshift(card);
 return index.slice(0,a+start.length)+'\n  '+output.join('\n  ')+'\n'+index.slice(b);
}
