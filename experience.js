// Original stereo score, granular sand and a short resolving chime.
// The audio regions share a single download and a single master mute.
const ritualSound = (() => {
  const button = document.getElementById('sound');
  const Engine = window.AudioContext || window.webkitAudioContext;
  let audio, master, bed, sand, texture, notes, loading;
  let enabled = true, lastMotion = -1, lastBell = -10;
  if (!Engine) button.hidden = true;

  async function bytes() {
    let url = 'assets/temple.mp3';
    // Browsers isolate sibling files when index.html is opened directly.
    if (location.protocol === 'file:' && !url.startsWith('data:')) {
      if (!window.localScore) await new Promise((resolve,reject) => {
        const script = document.createElement('script');
        script.src = 'story-local.js';
        script.onload = resolve;
        script.onerror = reject;
        document.head.append(script);
      });
      url = window.localScore;
    }
    const response = await fetch(url);
    if (!response.ok) throw new Error('Soundtrack unavailable');
    return response.arrayBuffer();
  }
  function gain(out,value) {
    const node = audio.createGain();
    node.gain.value = value;
    node.connect(out);
    return node;
  }
  function region(buffer,start,end,out,loop) {
    const node = audio.createBufferSource();
    node.buffer = buffer;
    node.connect(out);
    if (loop) {
      node.loop = true;
      node.loopStart = start;
      node.loopEnd = end;
      node.start(audio.currentTime,start);
    } else {
      node.start(audio.currentTime,start,end-start);
    }
    return node;
  }
  async function prepare() {
    const buffer = await audio.decodeAudioData(await bytes());
    bed = gain(master,.61);
    sand = gain(master,0);
    texture = audio.createBiquadFilter();
    texture.type = 'lowpass';
    texture.frequency.value = 2500;
    texture.Q.value = .28;
    texture.connect(sand);
    region(buffer,0,48,bed,true);
    region(buffer,48,52,texture,true);
    notes = buffer;
    button.title = enabled ? 'Mute sound' : 'Turn sound on';
  }
  function sync() {
    const audible = enabled && !document.hidden;
    if (!Engine) return;
    if (audible && !audio) {
      try {
        audio = new Engine();
        master = gain(audio.destination,0);
      } catch { return; }
    }
    if (!master) return;
    if (audible && !loading) {
      loading = prepare().catch(() => {
        loading = null;
        button.title = 'Sound unavailable. Tap to retry';
      });
    }
    if (audible && audio.state !== 'running') {
      // Keep the default enabled if the browser requires a user gesture.
      audio.resume().catch(() => {});
    }
    master.gain.setTargetAtTime(audible ? .84 : 0,audio.currentTime,audible ? .10 : .018);
  }
  function resumeOnGesture(event) {
    if (!enabled || (audio?.state === 'running' && loading) || button.contains(event.target)) return;
    sync();
  }
  button.addEventListener('click', () => {
    if (audio && !loading && enabled) return sync();
    enabled = !enabled;
    button.setAttribute('aria-pressed',String(enabled));
    button.title = enabled ? 'Mute sound' : 'Turn sound on';
    sync();
  });
  for (const type of ['pointerdown','pointerup','keydown','click']) {
    document.addEventListener(type,resumeOnGesture,{capture:true,passive:true});
  }
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('pagehide',()=>{if(audio) audio.suspend().catch(()=>{});});
  window.addEventListener('pageshow',sync);
  sync();

  function motion(from,to) {
    if (!enabled || !notes || document.hidden || from === to) return;
    const now = audio.currentTime;
    const dt = Math.max(.012,Math.min(.075,now-lastMotion));
    const speed = Math.min(1,Math.abs(to-from)/dt);
    lastMotion = now;
    const grains = sand.gain;
    grains.cancelScheduledValues(now);
    grains.setTargetAtTime(.07+.25*speed,now,.03);
    grains.setTargetAtTime(0,now+.051,.072);
    texture.frequency.setTargetAtTime(1150+speed*1600+to*590,now,.062);
  }
  function chime() {
    if (!enabled || !notes || document.hidden || audio.currentTime-lastBell < 1.1) return;
    lastBell = audio.currentTime;
    const bell = gain(master,.48);
    const source = region(notes,52,57,bell,false);
    source.onended=()=>bell.disconnect();
    bed.gain.cancelScheduledValues(lastBell);
    bed.gain.setTargetAtTime(.35,lastBell,.07);
    bed.gain.setTargetAtTime(.61,lastBell+.85,.45);
  }
  return {button,motion,chime, get ready() { return !!notes; }};
})();

// Small, stable set of dust motes drifting through the light.
function fillSunlight() {
  const air = document.querySelector('.temple-air');
  for (let i=0;i<33;i++) {
    const speck = document.createElement('i');
    const size = 1+(i*13%17)/15;
    speck.style.cssText = 'left:'+(12+i*47%87)+'%;top:'+(17+i*19%50)+'%;width:'+size+'px;height:'+size+
      'px;animation-delay:-'+(i*1.57%9)+'s;animation-duration:'+(5.6+i*1.31%5)+'s;--dx:'+((i*21%41)-20)+'px;--dy:-'+(12+i*17%37)+'px';
    air.append(speck);
  }
}
fillSunlight();

function animateQuestion(direction) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const body = document.querySelector('.questions');
  const photo = document.getElementById('detail');
  body.getAnimations().forEach(animation => animation.cancel());
  photo.getAnimations().forEach(animation => animation.cancel());
  body.animate([{opacity:0,transform:'translateX('+direction*20+'px)'},{opacity:1,transform:'none'}],
    {duration:390,easing:'cubic-bezier(.21,.74,.22,1)'});
  photo.animate([{opacity:.55,transform:'scale(1.035)'},{opacity:1,transform:'none'}],
    {duration:550,easing:'ease-out'});
}

// Render the same three recommendations the visitor saw. The card stays on
// the device and the QR points only to the public campaign, never the answers.
const ritualCard = (() => {
  const save = document.getElementById('save');
  const feedback = document.getElementById('save-feedback');
  let cached = null;
  const qr = new Image();
  qr.src = 'assets/ritual-qr.png';
  const pictures = [document.querySelector('#result .cover'),document.querySelector('#result .product'),document.querySelector('.signature'),qr];
  async function images() {
    // A file: checkout has opaque image origins in some browsers.
    if (location.protocol === 'file:' && !pictures[0].src.startsWith('data:')) {
      if (!window.localArt) await new Promise((ok,fail) => {
        const script = document.createElement('script');
        script.onload = ok;
        script.onerror = fail;
        script.src = 'story-local.js';
        document.head.append(script);
      });
      return Promise.all(window.localArt.map(async src=>{
        const picture = new Image();
        picture.src = src;
        await picture.decode();
        return picture;
      }));
    }
    await Promise.all(pictures.map(pic => pic.decode()));
    return pictures;
  }
  async function render({title,steps}) {
    const [artwork] = await Promise.all([images(),
      document.fonts.load('500 78px Playfair'), document.fonts.load('italic 500 55px Playfair'),
      document.fonts.load('400 39px Open'),document.fonts.load('600 30px Open')]);
    const [temple,bottle,logo,code] = artwork;
    const card = document.createElement('canvas');
    card.width=1080; card.height=1920;
    const pen=card.getContext('2d');
    const teal='#105864', ink='#3e2515', gold='#c29956', paper='#fff9ee';
    function label(copy,y,font,color,x=540,align='center',max=950) {
      pen.textAlign=align;
      pen.fillStyle=color;
      pen.font=font;
      pen.fillText(copy,x,y,max);
    }
    function line(x,y,end,color,weight=2) {
      pen.strokeStyle=color;
      pen.lineWidth=weight;
      pen.beginPath();pen.moveTo(x,y);pen.lineTo(end,y);pen.stroke();
    }
    function diamond(x,y,r) {
      pen.save();pen.translate(x,y);pen.rotate(Math.PI/4);
      pen.lineWidth=2;pen.strokeStyle=gold;pen.strokeRect(-r,-r,2*r,2*r);
      pen.fillStyle=gold;pen.fillRect(-r*.48,-r*.48,r*.96,r*.96);
      pen.restore();
    }
    function paragraph(text,y) {
      pen.font='400 38px Open';
      const lines=[];
      let row='';
      for(const word of text.split(' ')) {
        const trial=row ? row+' '+word : word;
        if(row && pen.measureText(trial).width>786) { lines.push(row); row=word; }
        else row=trial;
      }
      lines.push(row);
      const base=y-(lines.length-1)*25+13;
      lines.forEach((part,i)=>label(part,base+i*50,'400 38px Open',ink,190,'left',786));
    }
    // Plinth, a warm pool of light and the original glass silhouette.
    pen.fillStyle=paper;pen.fillRect(0,0,1080,1920);
    pen.drawImage(temple,0,-264,1080,1290);
    const sun=pen.createRadialGradient(540,503,30,540,503,397);
    sun.addColorStop(0,'#ffde8ca8');sun.addColorStop(1,'#ffb13300');
    pen.fillStyle=sun;pen.fillRect(0,0,1080,830);
    pen.strokeStyle='#f9d79797';pen.lineWidth=2;
    pen.beginPath();pen.arc(540,527,244,0,Math.PI*2);pen.stroke();
    for(let i=0;i<48;i++){
      const a=i*Math.PI/24, r= i%4===0 ? 280 : 264;
      pen.beginPath();pen.moveTo(540+Math.cos(a)*250,527+Math.sin(a)*250);
      pen.lineTo(540+Math.cos(a)*r,527+Math.sin(a)*r);pen.stroke();
    }
    pen.drawImage(logo,395,144,290,290*logo.height/logo.width);
    pen.save();
    pen.shadowColor='#2109028a';pen.shadowBlur=28;pen.shadowOffsetX=-14;pen.shadowOffsetY=11;
    const bw=466*bottle.width/bottle.height;
    pen.drawImage(bottle,540-.39*bw,298,bw,466);
    pen.restore();
    pen.beginPath();pen.moveTo(0,785);pen.quadraticCurveTo(540,900,1080,785);
    pen.lineTo(1080,1920);pen.lineTo(0,1920);pen.closePath();
    pen.fillStyle=paper;pen.fill();pen.strokeStyle=gold;pen.lineWidth=4;pen.stroke();
    pen.strokeStyle='#d0a565c0';pen.lineWidth=2;pen.strokeRect(37,37,1006,1846);
    line(412,887,503,gold);diamond(540,887,12);line(577,887,668,gold);
    label(title,995,'500 78px Playfair',ink,540,'center',922);
    label('Sweet almond & vanilla body oil',1051,'400 34px Open',teal);
    steps.forEach((step,i)=>{
      const y=1169+164*i;
      line(100,y-82,980,'#e2d1b4');
      label('0'+(i+1),y+13,'italic 500 49px Playfair',teal,96,'left');
      paragraph(step,y);
    });
    line(100,1579,980,'#d0b789');
    pen.imageSmoothingEnabled=false;
    pen.drawImage(code,801,1602,185,185);
    label('Discover your Nefertari secret',1685,'italic 500 45px Playfair',ink,100,'left',675);
    label('Scan to create your own ritual',1738,'400 31px Open',teal,100,'left');
    return new Promise((ok,fail)=>card.toBlob(blob=>blob?ok(blob):fail(new Error('PNG export failed')),'image/png'));
  }
  function reset() {
    feedback.textContent='';
    cached=null;
    save.disabled=false;
  }
  function current() {
    const title=document.getElementById('ritual').textContent;
    const steps=Array.from(document.querySelectorAll('#routine li'),li=>li.textContent);
    const key=JSON.stringify([title,...steps]);
    if (!cached || cached.key!==key) cached={key,title,steps,blob:null};
    return cached;
  }
  save.onclick=async()=>{
    const data=current();
    save.disabled=true;
    feedback.textContent='Preparing your story…';
    try {
      if (!data.blob) data.blob=await render(data);
      if (data!==cached) return;
      const url=URL.createObjectURL(data.blob);
      const file=document.createElement('a');
      file.href=url;
      file.download='Nefertari-'+data.title.replaceAll(' ','-')+'.png';
      document.body.append(file);
      file.click();
      file.remove();
      setTimeout(()=>URL.revokeObjectURL(url),60000);
      feedback.textContent='Your story is ready · PNG · 1080 × 1920';
    } catch {
      if(data===cached) feedback.textContent='Couldn’t save the card. Tap Save my ritual to try again.';
    } finally {
      if(data===cached) save.disabled=false;
    }
  };
  return {reset};
})();
