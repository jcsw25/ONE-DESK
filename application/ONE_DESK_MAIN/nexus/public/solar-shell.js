'use strict';
// Stage 4.5 shared UI shell. Navigation only: never stores credentials, polls secret APIs,
// or claims that an agent/Officer is online. Mission Control owns status verification.
(() => {
  const path = window.location.pathname;
  const destinations = [
    ['Mission Control','/mission-control.html','◈'],
    ['Messaging','/messaging.html','✉'],
    ['Research Pipeline','/research-pipeline-v61.html','◈'],
    ['Investment Committee','/investment-committee-v60.html','◷'],
    ['Paper Trading','/paper-desk-v62.html','▣'],
    ['Legacy meeting archive','/hourly-meetings-v59.html','▤'],
    ['Investments','/investments.html','▤'],
    ['Market Desk','/desk.html','◇'],
    ['Community & Chat','/community.html','◎'],
    ['Research Lab','/research.html','⌁'],
    ['Data Sources','/pipeline.html','▥'],
    ['Evidence Library','/knowledge.html','⌕'],
    ['Owner Requests','/requests.html','▧']
  ];
  if (path.endsWith('/mission-control.html')) return; // This page has its own shell.
  document.body.classList.add('st-unified');
  const item = (tag, className, text) => {
    const el = document.createElement(tag);
    if(className)el.className=className;
    if(text != null)el.textContent=text;
    return el;
  };
  const header=item('header','st-unified-header');
  const brand=item('a','st-unified-brand');brand.href='/mission-control.html';brand.setAttribute('aria-label','Luna Desk — Mission Control');
  const emblem=item('span','st-unified-mark','✧');emblem.setAttribute('aria-hidden','true');
  const name=item('span','','Luna Desk');const subtitle=item('small','','INTELLIGENCE SYSTEM');name.append(subtitle);brand.append(emblem,name);
  const actions=item('div','st-unified-actions');
  const state=item('a','st-unified-state','●  View system status');state.href='/mission-control.html';state.title='System status is verified inside Owner Mission Control';
  const security=item('a','st-unified-security','⬡  Security · Officer Hale');security.href='/mission-control.html#security';security.title='Owner-only Security dashboard; Officer service is not deployed';
  actions.append(state,security);header.append(brand,actions);
  const sidebar=item('nav','st-unified-nav');sidebar.setAttribute('aria-label','Luna Desk workspace');
  sidebar.append(item('p','st-unified-nav-label','WORKSPACE'));
  destinations.forEach(([title,href,icon],index) => {
    if(index===6)sidebar.append(item('p','st-unified-nav-label st-nav-second','RESEARCH & OVERSIGHT'));
    const a=item('a','st-unified-link');a.href=href;
    const sym=item('span','st-unified-symbol',icon);sym.setAttribute('aria-hidden','true');a.append(sym,item('span','st-unified-link-label',title));
    if(href===path || (path.endsWith('/') && href==='/research.html')){a.classList.add('is-current');a.setAttribute('aria-current','page');}
    sidebar.append(a);
  });
  const securityNav=item('a','st-unified-link st-unified-security-nav');securityNav.href='/mission-control.html#security';
  securityNav.append(item('span','st-unified-symbol','⬡'),item('span','st-unified-link-label','Security'));sidebar.append(securityNav);
  const foot=item('div','st-unified-foot');foot.append(item('strong','','RESEARCH ONLY'),item('span','','No real trade execution'));sidebar.append(foot);
  const skip=item('a','st-unified-skip','Skip to workspace');skip.href='#st-page-main';
  const main=document.querySelector('main') || document.querySelector('.layout main');
  // Preserve the original structure and DOM IDs used by page-specific controllers.
  if(main && !main.id)main.id='st-page-main';
  // For pages whose content is a chat layout, the layout is the natural landmark.
  if(!main){const target=document.querySelector('.layout');if(target)target.id='st-page-main';}
  // Old pages used incompatible topbars. The shared Luna header is their only navigation.
  // Keep the original controller-owned DOM nodes; do not detach their forms or handlers.
  if(path.endsWith('/forum.html') || (document.querySelector('.layout > main #messages') && document.getElementById('connection'))) {
    const old = document.querySelector('body > header');
    const connection = document.getElementById('connection');
    const main = document.querySelector('.layout > main');
    if(connection && main)main.prepend(connection);
    const hero=item('section','st-overhaul-hero');
    const panel=item('div');panel.append(item('p','st-overhaul-kicker','INVESTMENT COUNCIL / ACTIVE DISCUSSION'));
    panel.append(item('h1','','Investment Council'));
    panel.append(item('p','','Your fourteen analysts, one evidence-led discussion space. Research only · trading disabled.'));
    hero.append(panel);document.body.insertBefore(hero,document.querySelector('.notice') || document.querySelector('.layout'));
    if(old)old.setAttribute('aria-hidden','true');
  }
  document.body.prepend(skip,header,sidebar);
})();
