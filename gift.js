// The gift is an optional part of the existing result, with no persistent personal data.
(() => {
  const $ = id => document.getElementById(id);
  const gift=$('gift'), stage=gift.querySelector('.gift-stage');
  const layer = name => stage.querySelector('.'+name);
  const letter=layer('letter'),tray=layer('tray'),lid=layer('outside'),lining=layer('lining');
  const key=$('gift-key'), lock=$('lock'), input=$('recipient'), form=$('engrave');
  const goods=layer('goods'), items=Array.from(goods.children);
  const details=[
    'A rose-scented bar for the cleansing step of your bath ritual.',
    'A light vanilla fragrance to finish your ritual.',
    'A rich cream for the areas you want to give extra care.',
    'The 125 ml body oil at the heart of your personalized ritual.'
  ];
  let active, opening, suppressClick=false;
  const simple=()=>matchMedia('(prefers-reduced-motion: reduce)').matches || !window.gsap;
  const focus = el => el.focus({preventScroll:true});
  const jump = (el,block='center') => el.scrollIntoView({behavior:simple()?'instant':'smooth',block});
  function setState(next){
    gift.dataset.state=next;
    $('seal-hit').hidden=$('unseal').hidden=next!=='sealed';
    form.hidden=next!=='name';
    key.hidden=$('unlock-hint').hidden=next!=='key';
    goods.hidden=$('unboxed').hidden=next!=='open';
  }
  function selectItem(i){
    items.forEach((btn,j)=>btn.setAttribute('aria-pressed',String(i===j)));
    $('gift-item').textContent=items[i].getAttribute('aria-label');
    $('gift-detail').textContent=details[i];
  }
  items.forEach((el,i)=>el.onclick=()=>selectItem(i));
  function clearMotion(){
    opening?.kill();
    opening=null;
    gift.classList.remove('turning');
    const parts=[letter,tray,lid,lining,key,lock];
    if(window.gsap)gsap.killTweensOf(parts);
    parts.forEach(el=>el.removeAttribute('style'));
    active=null;
  }
  function reset(){
    clearMotion(); input.value='';input.setCustomValidity('');
    $('dedication').textContent=''; $('gift-message').textContent='';
    suppressClick=false;setState('sealed');
  }
  const discover=$('to-gift'), restart=$('again'), footer=gift.querySelector('footer');
  function hideGift(){
    reset();
    gift.hidden=true;
    discover.setAttribute('aria-expanded','false');
    // Keep the existing restart action accessible without opening the gift.
    discover.after(restart);
  }
  restart.addEventListener('click',hideGift);
  $('return').addEventListener('click',hideGift);
  discover.onclick=()=>{
    gift.hidden=false;
    discover.setAttribute('aria-expanded','true');
    footer.append(restart);
    jump(gift,'start');
    focus($('gift-title'));
  };
  $('to-ritual').onclick=()=>{jump($('result'),'start');focus($('ritual'))};
  $('replay-gift').onclick=()=>{reset();jump(gift,'start');focus($('unseal'))};
  function askName(){
    clearMotion();setState('name');focus(input);
    requestAnimationFrame(()=>jump(form,'nearest'));
  }
  $('unseal').onclick=$('seal-hit').onclick=$('rename').onclick=askName;
  input.oninput=()=>input.setCustomValidity('');
  form.onsubmit=e=>{
    e.preventDefault();
    const name=input.value.replace(/[\u202a-\u202e\u2066-\u2069]/g,'').trim();
    if(!name){input.setCustomValidity('Please enter a name.');input.reportValidity();return}
    input.blur();
    const txt=$('dedication');
    txt.textContent='For \u2068'+name+'\u2069,';
    setState('key');
    txt.setAttribute('font-size','72');
    const length=txt.getComputedTextLength();
    if(length>525)txt.setAttribute('font-size',String(72*525/length));
    $('gift-message').textContent='For '+name+', your secret awaits. Drag the key to the lock or tap it.';
    focus(key);
    if(!simple())gsap.fromTo(letter,{opacity:0,yPercent:6,rotationX:-38,transformPerspective:600},{opacity:1,rotationX:0,yPercent:0,duration:.6,ease:'power2.out'});
    jump(stage);
  };
  function finish(){
    clearMotion();
    const startY=stage.getBoundingClientRect().top;
    setState('open');selectItem(3);
    const shift=stage.getBoundingClientRect().top-startY;
    if(!simple()&&shift)window.scrollBy(0,shift);
    $('gift-message').textContent='Your vanilla box is open.';
    focus(items[3]);jump(stage,'start');
  }
  function unlock(){
    if(gift.dataset.state!=='key'||opening)return;
    active=null;
    gift.classList.add('turning');
    ritualSound.chime();
    if(simple()){finish();return}
    const k=key.getBoundingClientRect(),l=lock.getBoundingClientRect();
    const left=Number(gsap.getProperty(key,'x')),top=Number(gsap.getProperty(key,'y'));
    const dx=l.left+l.width/2-k.left-k.width/2;
    const dy=l.top+l.height/2-k.top-k.height/2;
    gsap.killTweensOf([key,letter]);
    key.style.pointerEvents='none';
    opening=gsap.timeline({onComplete:finish});
    opening.to(key,{x:left+dx,y:top+dy,rotation:75,scale:.58,duration:.36,ease:'power2.inOut'})
      .to(key,{rotation:134,scale:.38,opacity:0,duration:.32})
      .to([letter,lock],{opacity:0,duration:.26},'<')
      .set(lid,{opacity:1,transformPerspective:1200,filter:'brightness(1)'})
      .set(tray,{opacity:1})
      .set(lining,{opacity:1,transformPerspective:1200,rotationX:90})
      .to(lid,{rotationX:90,filter:'brightness(.86)',duration:.53,ease:'power2.in'})
      .set(lid,{opacity:0})
      .fromTo(lining,{filter:'brightness(.55)'},{rotationX:0,filter:'brightness(1)',duration:.65,ease:'power2.out'});
  }
  // Keep drag coordinates in viewport pixels, even when the phone rotates.
  key.onpointerdown=e=>{
    if(active||opening||e.button!==0)return;
    suppressClick=false;
    active={id:e.pointerId,x:e.clientX,y:e.clientY};
    key.setPointerCapture(e.pointerId);
    if(window.gsap)gsap.killTweensOf(key);
  };
  key.onpointermove=e=>{
    if(!active||active.id!==e.pointerId)return;
    const dx=e.clientX-active.x,dy=e.clientY-active.y;
    if(Math.hypot(dx,dy)>7)suppressClick=true;
    if(window.gsap)gsap.set(key,{x:dx,y:dy,rotation:Math.min(54,Math.max(-4,dy*.4)),scale:1.06});
    else key.style.translate=dx+'px '+dy+'px';
  };
  function drop(e){
    if(!active||active.id!==e.pointerId)return;
    active=null;
    const k=key.getBoundingClientRect(),l=lock.getBoundingClientRect();
    const distance=(x,y)=>Math.hypot(x-l.left-l.width/2,y-l.top-l.height/2);
    if(e.type==='pointerup' && suppressClick && Math.min(distance(e.clientX,e.clientY),distance(k.left+k.width/2,k.top+k.height/2))<Math.max(34,l.width*.91)){
      unlock();return;
    }
    if(simple())key.removeAttribute('style');
    else gsap.to(key,{x:0,y:0,scale:1,rotation:-4,duration:.32,ease:'power2.out'});
  }
  key.onpointerup=key.onpointercancel=key.onlostpointercapture=drop;
  key.onclick=e=>{if(!suppressClick||e.detail===0)unlock();suppressClick=false};
  hideGift();
})();
