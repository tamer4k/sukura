(()=>{
 const cells=[...document.querySelectorAll('.handset')],tabs=[...document.querySelectorAll('[data-switch]')],filters=[...document.querySelectorAll('.filter-dock button')];
 const stage=document.querySelector('.phones'),featured=document.querySelector('.retouch');
 let current=0,touch=null;
 function choose(i){
  current=i;
  cells.forEach((el,j)=>{
   el.classList.remove('front','left','right');
   el.classList.add(['front','left','right'][(3+j-i)%3]);
   el.querySelector('.choose').hidden=i===j;
   el.querySelector('.open-app').tabIndex=i===j?0:-1;
   tabs[j].setAttribute('aria-pressed',j===i)
  });
  filters.forEach(btn=>btn.disabled=i!==0)
 }
 tabs.forEach((btn,i)=>{
  btn.onclick=()=>choose(i);
  cells[i].querySelector('.choose').onclick=()=>choose(i);
 });
 filters.forEach((button,j)=>button.onclick=()=>{
  featured.dataset.tone=j;
  filters.forEach((b,k)=>b.setAttribute('aria-pressed',k===j))
 });
 stage.addEventListener('touchstart',e=>{touch=e.touches.length===1?e.touches[0]:null},{passive:true});
 stage.addEventListener('touchend',e=>{
  if(!touch)return;
  const dx=e.changedTouches[0].clientX-touch.clientX,dy=e.changedTouches[0].clientY-touch.clientY;
  if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.6)choose((current+(dx>0?1:2))%3);
  touch=null
 },{passive:true});
})();
