(()=>{
 const q=s=>document.querySelector(s);
 const header=q('header.top'), index=q('.guide-index'), box=q('.index-box');
 const toggle=q('.open-index'), mobile=matchMedia('(max-width:760px)');
 const filter=q('.find-section input'),nav=q('.section-links');
 const links=[...nav.querySelectorAll('a')], marks=links.map(a=>document.getElementById(a.hash.slice(1)));
 const panels=[...document.querySelectorAll('.reading-section button')];
 const article=q('article');
 const titles=marks.map(h=>h.textContent.trim());
 const label=toggle.querySelector('b'),percent=q('.percent');
 let active=-1, height=0, queued=false;
 function expanded(button,on){
  button.setAttribute('aria-expanded',on);
  document.getElementById(button.getAttribute('aria-controls')).hidden=!on;
  queue();
 }
 function reveal(id){
  const button=document.getElementById(id)?.querySelector('button[aria-expanded=false]');
  if(button)expanded(button,true);
 }
 function follow(){
  if(filter.value||box.offsetHeight===0||active<0)return;
  const r=links[active].getBoundingClientRect(), n=nav.getBoundingClientRect();
  if(r.top<n.top)nav.scrollTop+=r.top-n.top-4;
  else if(r.bottom>n.bottom)nav.scrollTop+=r.bottom-n.bottom+4;
 }
 function fitMenu(){
  if(!index.classList.contains('unfold'))return;
  const extra=window.visualViewport?.height||innerHeight;
  index.classList.toggle("compact",extra-toggle.getBoundingClientRect().bottom<260);
  box.style.maxHeight=Math.max(138,extra-toggle.getBoundingClientRect().bottom-18)+'px';
 }
 function track(){
  queued=false;
  const cut=height+(mobile.matches?90:47);
  const a=article.getBoundingClientRect();
  const reading=Math.max(0,Math.min(1,(cut-a.top)/Math.max(1,a.height-Math.max(0,innerHeight-cut-55))));
  document.body.style.setProperty('--progress',reading);
  const text=Math.round(100*reading)+'%';
  if(percent.textContent!==text)percent.textContent=text;
  let next=0;
  for(let i=0;i<marks.length;i++){
   const top=marks[i].getBoundingClientRect().top;
   if(top<=cut+(mobile.matches?18:6))next=i;
   else break;
  }
  if(Math.abs(document.documentElement.scrollHeight-scrollY-innerHeight)<2)next=marks.length-1;
  if(active!==next){
    links[active]?.removeAttribute('aria-current');
    active=next;
    links[next].setAttribute('aria-current','location');
    label.textContent=titles[next];
    follow();
  }
  fitMenu();
 }
 function queue(){if(!queued){queued=true;requestAnimationFrame(track)}}
 function resize(){
  height=header.offsetHeight;
  document.body.style.setProperty('--bar',height+'px');
  queue();
 }
 function search(){
  const term=filter.value.trim().toLowerCase();
  let count=0;
  links.forEach((a,i)=>{a.hidden=!titles[i].toLowerCase().includes(term);if(!a.hidden)count++});
  q('.not-found').hidden=count>0;
  if(!term)follow();else nav.scrollTop=0;
 }
 function close(){
  toggle.setAttribute('aria-expanded','false');
  index.classList.remove('unfold','compact');
  box.style.removeProperty('max-height');
  filter.value='';search();
 }
 toggle.onclick=()=>{
  if(index.classList.contains('unfold'))return close();
  if(toggle.getBoundingClientRect().bottom>innerHeight-245)window.scrollBy({top:toggle.getBoundingClientRect().top-height-9,behavior:'instant'});
  index.classList.add('unfold');toggle.setAttribute('aria-expanded','true');fitMenu();follow();
 };
 filter.oninput=search;
 filter.onkeydown=e=>{
  if(e.key==='Enter'){e.preventDefault();links.find(a=>!a.hidden)?.click()}
  if(e.key==='Escape'&&filter.value){e.stopPropagation();filter.value='';search()}
 };
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&index.classList.contains('unfold')){close();toggle.focus({preventScroll:true})}});
 document.addEventListener('click',e=>{
  if(index.classList.contains('unfold')&&!index.contains(e.target))close();
  const a=e.target.closest('a[href^="#"]');
  if(!a||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  const id=a.hash.slice(1);
  reveal(id);
  if(nav.contains(a)){
    close();
    const target=document.getElementById(id);
    const destination=target.querySelector('button')||target;
    if(destination===target)target.tabIndex=-1;
    destination.focus({preventScroll:true});
  }
 });
 panels.forEach(b=>b.onclick=()=>expanded(b,b.getAttribute('aria-expanded')!=='true'));
 // Reopen a folded section when navigating with browser history.
 function revealHash(){
  const id=location.hash.slice(1);
  if(document.getElementById(id)?.querySelector('button[aria-expanded=false]')){
   reveal(id);
   document.getElementById(id).scrollIntoView();
  }
 }
 addEventListener('hashchange',revealHash);
 mobile.addEventListener('change',()=>{close();resize()});
 new ResizeObserver(resize).observe(header);
 new ResizeObserver(queue).observe(article);
 addEventListener('scroll',queue,{passive:true});addEventListener('resize',resize);
 window.visualViewport?.addEventListener('resize',fitMenu);
 q('.reader').classList.add('enhanced');
 resize();track();
})();
