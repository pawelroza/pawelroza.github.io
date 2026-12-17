// Restore an explicit preference before rendering. CSS handles the system default.
try{
  const mode=localStorage.getItem('pr-theme');
  if(mode==='light'||mode==='dark')document.documentElement.dataset.theme=mode;
}catch{}
document.addEventListener('DOMContentLoaded',()=>{
  const q = s => document.querySelector(s);
  const addr = q('#email').textContent.trim();
  const statusLine = q('output');
  const texts = [...document.querySelectorAll('[data-en]')].map(el=>[el,el.textContent]);
  const langs = [...document.querySelectorAll('.language-switch button')];
  const themeButton = q('#theme-toggle');
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
  function isDark(){return document.documentElement.dataset.theme ? document.documentElement.dataset.theme==='dark' : systemTheme.matches;}
  function refreshThemeButton(){
    const dark=isDark(), en=document.documentElement.lang==='en';
    themeButton.setAttribute('aria-pressed',String(dark));
    themeButton.setAttribute('aria-label',en?'Dark theme':'Тёмная тема');
    themeButton.title=dark?(en?'Switch to light theme':'Светлая тема'):(en?'Switch to dark theme':'Тёмная тема');
  }
  themeButton.onclick=()=>{
    const mode=isDark()?'light':'dark';
    document.documentElement.dataset.theme=mode;
    try{localStorage.setItem('pr-theme',mode)}catch{}
    refreshThemeButton();
  };
  if(systemTheme.addEventListener)systemTheme.addEventListener('change',refreshThemeButton);
  else if(systemTheme.addListener)systemTheme.addListener(refreshThemeButton);
  function setLanguage(lang){
    document.documentElement.lang=lang;
    texts.forEach(([el,ru])=>el.textContent=lang==='en'?el.dataset.en:ru);
    document.title=q('h1').textContent;
    langs.forEach(b=>b.setAttribute('aria-pressed',String(b.lang===lang)));
    statusLine.textContent='';
    refreshThemeButton();
    const vcf=['BEGIN:VCARD','VERSION:3.0',lang==='en'?'N:Rozanov;Pavel;;;':'N:Розанов;Павел;;;','FN:'+document.title,'EMAIL;TYPE=INTERNET:'+addr,'URL:https://pavelrozanov.com/','END:VCARD',''].join('\r\n');
    q('#save').href='data:text/vcard;charset=utf-8,'+encodeURIComponent(vcf);
  }
  langs.forEach(b=>b.onclick=()=>setLanguage(b.lang));
  setLanguage(new URLSearchParams(location.search).get('lang')==='en'?'en':'ru');
  q('#copy').onclick=async()=>{
    const en=document.documentElement.lang==='en';
    try{
      await navigator.clipboard.writeText(addr);
      statusLine.textContent=en?'Email copied':'Адрес скопирован';
    }catch{
      const r=document.createRange();r.selectNodeContents(q('#email'));
      const sel=getSelection();sel.removeAllRanges();sel.addRange(r);
      statusLine.textContent=en?'Select Copy to finish':'Адрес выделен. Выберите «Копировать»';
    }
  };
});
