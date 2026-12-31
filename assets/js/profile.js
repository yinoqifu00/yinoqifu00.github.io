(() => {
  const get = s => document.querySelector(s);
  const root = document.documentElement;
  const theme = get('.theme');
  theme.setAttribute('aria-pressed',String(root.dataset.theme === 'dark'));
  theme.addEventListener('click', () => {
    const dark = root.dataset.theme !== 'dark';
    root.dataset.theme = dark ? 'dark' : 'light';
    theme.setAttribute('aria-pressed',String(dark));
    try {localStorage.setItem('profile-theme',root.dataset.theme)} catch {}
  });

  const nav = get('#navigation'), toggle = get('.toggle');
  const menu = open => {
    nav.classList.toggle('open',open);
    toggle.setAttribute('aria-expanded',String(open));
  };
  toggle.addEventListener('click', () => menu(!nav.classList.contains('open')));
  document.addEventListener('click', event => {
    if (!toggle.contains(event.target)) menu(false);
  });
  document.addEventListener('keydown', event => {
    if(event.key === 'Escape' && nav.classList.contains('open')){
      menu(false);toggle.focus();
    }
  });
  const tabs = [...nav.querySelectorAll('a')];
  const sections = tabs.map(a=>document.getElementById(a.hash.slice(1)));
  let previous;
  function markSection(){
    let active=0;
    sections.forEach((s,i)=>{if(s.getBoundingClientRect().top <= 112)active=i});
    if(scrollY + innerHeight >= root.scrollHeight-3){
      const experience=['#experience','#-educations','#-internships'].includes(location.hash);
      active=sections.length-(experience && get('#experience').getBoundingClientRect().top>=0 ? 2:1);
    }
    if(previous===active)return;
    tabs.forEach((a,i)=>i===active?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'));
    previous=active;
  }
  addEventListener('scroll',markSection,{passive:true});
  addEventListener('resize',markSection);
  addEventListener('hashchange',markSection);
  markSection();

  const filters = [...document.querySelectorAll('.filters button')];
  const papers = [...document.querySelectorAll('.paper-box')];
  function filter(topic){
    filters.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.topic===topic)));
    let count=0;
    for(const paper of papers){
      paper.hidden = topic!=='all' && !paper.dataset.topics.split('|').includes(topic);
      if(!paper.hidden) count++;
    }
    get('#filter-status').textContent=count+(count===1?' publication':' publications');
    markSection();
  }
  filters.forEach(b=>b.addEventListener('click',()=>filter(b.dataset.topic)));
  // A news link should always find its paper, even with a different topic selected.
  document.querySelectorAll('.news a').forEach(a=>a.addEventListener('click',()=>{
    if(document.getElementById(a.hash.slice(1))?.hidden)filter('all');
  }));
  const preview=get('#preview');
  const figure=preview.querySelector('img');
  function openFigure(link){
    const isQR=link.classList.contains('wechat');
    const title=isQR?'WeChat':link.closest('article').querySelector('h3').textContent;
    get('#caption').textContent=title;
    preview.classList.toggle('qr-view',isQR);
    figure.src=link.href;
    figure.alt=title;
    preview.showModal();
  }
  if(preview.showModal){
    document.querySelectorAll('.thumbnail,.wechat,.socials a[href="#wechat"]').forEach(a=>{
      a.setAttribute('aria-haspopup','dialog');
      a.addEventListener('click',e=>{
        if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
        e.preventDefault();
        openFigure(a.hash==='#wechat'?get('#wechat'):a);
      });
    });
    preview.querySelector('button').addEventListener('click',()=>preview.close());
    preview.addEventListener('click',e=>{if(e.target===preview)preview.close()});
  }
})();
