(()=>{
 const root=document.documentElement;
 const set=t=>root.dataset.theme=t;
 set(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');
 try{const t=localStorage.getItem('pr-theme');if(['dark','light'].includes(t))set(t)}catch{}
 addEventListener('DOMContentLoaded',()=>{
  const b=document.getElementById('theme');
  const paint=()=>{b.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7">'+(root.dataset.theme==='dark'?'<circle cx="12" cy="12" r="4"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4M4 4l3 3m10 10 3 3M4 20l3-3M17 7l3-3"/>':'<path d="M21 14A9 9 0 0110 3a8 8 0 0011 11Z"/>')+'</svg>'; b.title=root.dataset.theme==='dark'?'Светлая тема':'Тёмная тема'};
  paint(); b.onclick=()=>{set(root.dataset.theme==='dark'?'light':'dark');paint();try{localStorage.setItem('pr-theme',root.dataset.theme)}catch{}};
 });
})();
