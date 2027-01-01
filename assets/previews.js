const deck=document.querySelector('.showcase');
const frames=[...deck.querySelectorAll('figure')],dots=[...deck.querySelectorAll('button')];
function display(i){
 frames.forEach((f,j)=>{f.className='frame f'+((3+j-i)%3);dots[j].setAttribute('aria-pressed',j===i)});
}
dots.forEach((b,i)=>b.onclick=()=>display(i));
frames.forEach((f,i)=>f.onclick=()=>display(f.classList.contains('f0')?(i+1)%3:i));
