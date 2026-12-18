(() => {
  'use strict';
  const find = (selector, node = document) => node.querySelector(selector);
  const app = document.body.dataset.app;
  const phone = matchMedia('(max-width:780px)');
  const panel = find('#diagram') || find('#answer');
  const error = find('#error');
  const result = () => error && !error.hidden ? error : panel;
  const shortcut = document.createElement('button');
  shortcut.className = 'quick-result';
  shortcut.innerHTML = '<span><span></span><strong></strong></span><span class="jump"></span>';
  document.body.append(shortcut);
  const label = find('span span', shortcut);
  const value = find('strong', shortcut);
  const jump = find('.jump', shortcut);
  const text = el => el.textContent.trim();
  const firstText = el => text(el.firstChild);
  let reading = false;
  function direction() {
    if (!phone.matches) return;
    const end = document.documentElement.scrollHeight - window.innerHeight;
    reading = result().getBoundingClientRect().top <= Math.min(140, window.innerHeight * .25)
      || (end > 0 && window.scrollY >= end - 2);
    const caption = reading ? 'К вводу ↑' : shortcut.classList.contains('warn') ? 'Причина ↓' : 'Результат ↓';
    if (jump.textContent !== caption) jump.textContent = caption;
  }
  function preview() {
    if (!phone.matches) return;
    const warning = result() === error ? error : find('#aim .error, #status .error');
    const lead = find('#lead');
    let name, line;
    if (warning) {
      name = 'Проверьте параметры';
      line = text(warning).split(/\.\s/)[0];
    } else if (app === 'bragg') {
      const angles = find('#aim .grid')?.children;
      if (angles && document.body.classList.contains('lloyd')) {
        name = firstText(angles[0]);
        line = text(find('b', angles[0]));
      } else if (angles) {
        name = 'Зеркала · левое / правое';
        line = [0,1].map(i => text(find('b', angles[i]))).join(' / ');
      } else {
        name = 'Схема записи';
        line = text(find('#title'));
      }
    } else if (lead && find('strong', lead)) {
      name = text(lead.firstChild);
      line = text(find('strong', lead));
    } else {
      const stats = find('#stats').children;
      const inverse = find('#mode')?.value === '1';
      if (!stats.length) return;
      if (app === 'beat' && inverse) {
        name = 'Вторая линия λ₂ · нм';
        line = [3,4].map(i => text(find('strong', stats[i])).replace(/ нм$/, '')).join(' / ');
      } else {
        const stat = stats[inverse ? 3 : 0];
        name = firstText(stat);
        line = text(find('strong', stat));
      }
    }
    shortcut.classList.toggle('warn', Boolean(warning));
    label.textContent = name;
    value.textContent = line;
    direction();
  }
  shortcut.onclick = () => {
    const target = reading ? (find('#kinds') || find('#tasks') || find('#inputs')) : result();
    target.tabIndex = -1;
    target.focus({preventScroll:true});
    target.scrollIntoView({block:'start'});
  };
  const observer = new MutationObserver(preview);
  for (const id of ['#aim','#status','#stats','#error']) {
    const node = find(id);
    if (node) observer.observe(node, {childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
  }
  window.addEventListener('scroll', direction, {passive:true});
  window.addEventListener('resize', preview);
  // Some mobile keyboards shrink only the visual viewport, leaving fixed UI behind them.
  const viewport = window.visualViewport;
  function keyboard() {
    const inset = phone.matches && viewport.scale === 1 && document.activeElement.matches('#inputs input')
      ? Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop) : 0;
    shortcut.style.bottom = Math.round(inset) + 'px';
  }
  if (viewport) {
    viewport.addEventListener('resize', keyboard);
    viewport.addEventListener('scroll', keyboard);
    document.addEventListener('focusin', keyboard);
    document.addEventListener('focusout', keyboard);
  }
  preview();

  // Keep the original SVG intact for download. The dialog owns its own copy.
  const viewer = document.createElement('dialog');
  if (!viewer.showModal) return;
  viewer.className = 'viewer';
  viewer.setAttribute('aria-label','Просмотр схемы или графика');
  viewer.innerHTML = '<div class="tools"><button aria-label="Уменьшить">−</button><button class="fit">Целиком</button><button aria-label="Увеличить">+</button><button class="close" autofocus>Закрыть</button></div><div class="pan" tabindex="0"></div><output></output>';
  document.body.append(viewer);
  const [minus,fit,plus,close] = viewer.querySelectorAll('button');
  const pan = find('.pan', viewer);
  const readout = find('output', viewer);
  let scale = 1;
  function zoom(next) {
    const cx = (pan.scrollLeft + pan.clientWidth / 2) / pan.scrollWidth;
    const cy = (pan.scrollTop + pan.clientHeight / 2) / pan.scrollHeight;
    scale = Math.max(1, Math.min(5, next));
    const svg = pan.firstChild;
    if (!find('[data-probe]', svg)) {
      readout.textContent = scale > 1
        ? 'Сдвиньте схему пальцем или нажмите «Целиком».'
        : 'Нажмите «+», чтобы рассмотреть детали.';
    }
    const bounds = svg.viewBox.baseVal;
    const fitWidth = Math.min(pan.clientWidth, pan.clientHeight * bounds.width / bounds.height);
    svg.style.width = fitWidth * scale + 'px';
    pan.scrollLeft = cx * pan.scrollWidth - pan.clientWidth / 2;
    pan.scrollTop = cy * pan.scrollHeight - pan.clientHeight / 2;
    minus.disabled = scale === 1;
    plus.disabled = scale === 5;
  }
  minus.onclick = () => zoom(scale / 1.4);
  plus.onclick = () => zoom(scale * 1.4);
  fit.onclick = () => zoom(1);
  close.onclick = () => viewer.close();
  viewer.onclose = () => pan.replaceChildren();
  window.addEventListener('resize', () => {
    if (viewer.open) zoom(pan.clientWidth > pan.clientHeight ? 1 : scale);
  });
  function enlarge(box) {
    const source = find('svg', box);
    if (!source) return;
    const copy = source.cloneNode(true);
    copy.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
    viewer.classList.toggle('bench-figure', box.id.startsWith('fig'));
    const chart = box.id === 'chart';
    if (chart) readout.textContent = text(find('#probe'));
    if (chart) copy.onpointermove = copy.onpointerdown = source.onpointerdown;
    pan.replaceChildren(copy);
    viewer.showModal();
    zoom(1);
    if (pan.clientWidth < 620 && !chart) {
      zoom(Math.min(2.4, 710 / pan.clientWidth));
    }
  }
  for (const id of ['fig1','fig2','sketch','chart']) {
    const box = document.getElementById(id);
    if (!box) continue;
    const button = document.createElement('button');
    button.className = 'expand';
    button.setAttribute('aria-haspopup','dialog');
    button.innerHTML = '<svg width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" fill="none" stroke-width="1.5" aria-hidden="true"><path d="M1 6V1H6M10 1H15V6M15 10V15H10M6 15H1V10"/></svg>' + (id === 'chart' ? 'График' : 'Увеличить схему');
    button.setAttribute('aria-label', id === 'chart' ? 'Увеличить график' : 'Увеличить схему');
    button.onclick = () => enlarge(box);
    if (id === 'chart') find('#answer .bar .actions').prepend(button);
    else {
      box.after(button);
      box.addEventListener('click', event => { if (event.target.closest('svg')) enlarge(box) });
    }
  }
})();
