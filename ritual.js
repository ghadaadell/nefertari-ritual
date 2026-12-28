const questions = [
  { title: 'What does your skin need most?', options: ['Hydration', 'Softness', 'Natural Glow'], art: 'almond' },
  { title: 'Which area needs extra care?', options: ['Elbows & Knees', 'Arms & Legs', 'Full Body'], art: 'seal' },
  { title: 'How do you prefer to apply body oil?', options: ['Light Application', 'Gentle Massage'], art: 'touch' }
];

const goals = [
  ['The Hydration Ritual', 'After bathing, leave your skin slightly damp before you reach for the oil.'],
  ['The Royal Softness Ritual', 'After bathing, pat your skin dry and warm a few drops of oil between your palms.'],
  ['The Golden Glow Ritual', 'After bathing, warm a few drops between your palms for a light, even sheen.']
];
const areas = [
  'Focus on your elbows and knees, covering the curves with a thin layer of oil.',
  'Work along your arms and legs, starting at your wrists and ankles.',
  'Spread the oil over your body one area at a time, starting with your arms.'
];
const finishes = [
  'Smooth it on with light strokes and let the oil settle before dressing.',
  'Finish with slow, gentle circles, taking a moment to relax your shoulders.'
];

const byId = id => document.getElementById(id);
const scenes = document.querySelectorAll('.scene');
const next = byId('next');
const passage = byId('passage');
const stage = passage.querySelector('.stage');
const slider = passage.querySelector('input');
const choices = byId('choices');
const answers = [];
let current = 0;
let progress = 0;
let drag = null;
let railPointer = null;
let rewind = null;

function display(id, title) {
  for (const scene of scenes) scene.hidden = scene.id !== id;
  ritualSound.button.classList.toggle('paper-sound',id === 'quiz' || id === 'result');
  window.scrollTo(0, 0);
  byId(title).focus({ preventScroll: true });
}

function ask(index) {
  if (index < 0) return display('welcome', 'title');
  const direction = index < current ? -1 : 1;
  current = index;
  const question = questions[index];
  byId('detail').src = 'assets/' + question.art + '.webp';
  byId('detail').style.objectPosition = ['50% 55%', '50% 36%', '52% 83%'][index];
  byId('question').textContent = question.title;
  byId('count').textContent = 'Question ' + (index + 1) + ' of 3';
  document.querySelectorAll('.progress i').forEach((bar, i) => bar.classList.toggle('active', i <= index));
  choices.replaceChildren();
  question.options.forEach((label, i) => {
    const button = document.createElement('label');
    button.className = 'choice';
    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = 'preference';
    radio.checked = answers[index] === i;
    radio.addEventListener('change', () => {
      answers[index] = i;
      next.disabled = false;
    });
    const outline = document.createElementNS('http://www.w3.org/2000/svg','svg');
    outline.setAttribute('class','choice-line');
    outline.setAttribute('aria-hidden','true');
    outline.innerHTML = '<rect x="0" y="0" width="100%" height="100%" rx="4" pathLength="1"/>';
    button.append(label, radio, outline);
    choices.append(button);
  });
  next.disabled = answers[index] === undefined;
  next.textContent = index === 2 ? 'Reveal the mural' : 'Continue';
  display('quiz', 'question');
  animateQuestion(direction);
}

byId('start').onclick = () => ask(0);
byId('back').onclick = () => ask(current - 1);
byId('answers').onsubmit = event => {
  event.preventDefault();
  if (answers[current] === undefined) return;
  if (current < 2) return ask(current + 1);
  setProgress(0);
  display('passage', 'era');
};

// The timeline is a mapping from finger position to light, depth and pose.
// A partial release scrubs this same timeline backwards to the mural.
const vessel = stage.querySelector('.vessel');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const pose = {
  offer: 0, wrist: 0, palm: 0, weight: 0, reach: 0,
  y: 35.9, size: 18.7, tilt: 0, rest: .93, spread: 1, cast: .52,
  frame: 0, front: 120, depth: 1.33, warm: .42, beam: 0, day: 0, grip: 0
};
const handoff = gsap.timeline({paused: true, defaults: {ease: 'sine.inOut'}})
  .to(pose, {offer: -6.7, duration: .15}, 0)
  .to(pose, {offer: 0, duration: .275}, .15)
  .to(pose, {y: 34.66, tilt: -3.1, duration: .079, ease: 'power1.in'}, 0)
  .to(pose, {y: 32.3, tilt: -5, duration: .111, ease: 'sine.out'}, .079)
  .to(pose, {y: 57.65, duration: .65, ease: 'power1.inOut'}, .19)
  .to(pose, {tilt: 3.4, duration: .38}, .19)
  .to(pose, {tilt: -3.2, duration: .27}, .57)
  .to(pose, {size: 33.2, duration: .84}, 0)
  // Open the grip, raise the supporting hand, then let it yield to the weight.
  .to(pose, {wrist: -7.7, duration: .19}, .49)
  .to(pose, {palm: 4.3, duration: .24}, .60)
  .to(pose, {reach: 1, duration: .06}, .525)
  .to(pose, {weight: 1, duration: .115}, .735)
  .to(pose, {wrist: 0, duration: .165}, .795)
  .to(pose, {y: 59.95, palm: 0, tilt: .65, duration: .107}, .84)
  .to(pose, {tilt: 0, duration: .053}, .947)
  .to(pose, {weight: 0, duration: .04}, .96)
  .to(pose, {rest: 0, spread: 1.35, duration: .15}, 0)
  .to(pose, {cast: 0, duration: .28}, 0)
  .to(pose, {front: -20, duration: 1, ease: 'none'}, 0)
  .to(pose, {day: 1, duration: .85}, .08)
  .to(pose, {beam: .52, duration: .32}, .10)
  .to(pose, {beam: 0, duration: .46}, .42)
  .to(pose, {depth: 1, frame: 1, duration: .42}, .155)
  .to(pose, {warm: 0, duration: .505}, .10)
  .to(pose, {grip: 1, duration: .095}, .87);

// The mural uses the original 752 × 940 space. The portrait keeps the same
// left edge and scale but extends to x=1000 so both shoulders stay in frame.
function rotateAt(x, y, degrees) {
  return new DOMMatrix().translate(x, y).rotate(degrees).translate(-x, -y);
}
function makeOffering() {
  const mural = stage.querySelector('img.cover');
  const canvas = stage.querySelector('.offering');
  const ctx = canvas.getContext('2d');
  if (!ctx || typeof DOMMatrix === 'undefined' || typeof Path2D === 'undefined') return () => {};
  const hand = new Path2D(
    'M496 496 L508 470 C520 445 550 445 590 451 ' +
    'C626 457 647 461 672 449 Q685 440 690 447 Q704 437 709 446 ' +
    'Q720 444 720 451 C701 461 684 482 654 491 ' +
    'Q614 497 574 500 Q559 499 555 510 L548 523 Z');
  const cuff = new Path2D('M487 388 H742 V542 H573 L550 514 Q525 505 498 488 L486 508 Z');
  const draw = () => ctx.drawImage(mural,0,0,752,940);
  const stone = new Path2D('M548 478 L609 470 L679 443 L718 430 Q753 445 694 482 Q651 512 564 507 L545 521 Z');
  mural.addEventListener('load', () => setProgress(progress), {once:true});
  return () => {
    ctx.resetTransform();
    ctx.clearRect(0,0,canvas.width,canvas.height);
    if (!pose.offer || reducedMotion.matches || !mural.naturalWidth) return;
    ctx.setTransform(2,0,0,2,-960,-780);
    ctx.save();
    ctx.globalAlpha = Math.min(1, -pose.offer * 2);
    ctx.clip(cuff);
    // Stationary stone behind the raised fingertips, sampled from just below.
    ctx.save();
    ctx.clip(stone);
    ctx.translate(0,-68);
    draw();
    ctx.fillStyle = 'rgba(224,131,39,.16)';
    ctx.fillRect(480,450,260,170);
    ctx.restore();
    // Retain the original cuff as an occluder at the hinge.
    const joint = rotateAt(524,501,pose.offer);
    ctx.transform(joint.a,joint.b,joint.c,joint.d,joint.e,joint.f);
    ctx.clip(hand);
    draw();
    ctx.restore();
  };
}
const offerBottle = makeOffering();

// Only pixels within each anatomical outline move. The two hands use
// independent joints. There is no transformed rectangular crop of the shirt.
function makeHands(photo) {
  const front = stage.querySelector('.catch');
  const grip = front.getContext('2d');
  const W = front.width, H = front.height;
  const surface = () => {
    const el = document.createElement('canvas');
    el.width = W; el.height = H;
    return el.getContext('2d');
  };
  const base = surface();
  if (!base || !grip || typeof DOMMatrix === 'undefined' || typeof Path2D === 'undefined') return () => photo;
  const farHand = new Path2D(
    'M60 719 Q58 695 57 679 L57 662 Q52 639 51 609 Q50 594 65 586 ' +
    'Q59 557 74 548 Q85 543 102 536 Q123 490 151 475 ' +
    'C169 479 161 507 149 520 L150 525 C171 524 172 552 150 560 ' +
    'L151 582 C172 581 175 604 158 613 L160 630 Q165 655 164 694 ' +
    'Q162 718 166 733 L163 747 L83 745 Z');
  const nearHand = new Path2D(
    'M137 770 Q143 745 162 752 L174 756 Q187 752 222 758 ' +
    'Q273 763 335 778 Q366 774 407 784 Q401 774 375 761 ' +
    'C340 743 304 719 300 699 Q300 672 315 675 ' +
    'C334 679 382 709 411 726 Q432 737 450 745 ' +
    'C468 756 497 784 512 802 C527 823 540 866 590 950 ' +
    'L469 950 Q394 924 342 907 Q320 897 290 868 L257 839 ' +
    'Q228 817 194 801 Q157 786 137 770 Z');
  const fingers = new Path2D(
    'M90 540 L121 502 Q150 464 158 480 Q167 497 144 526 L90 554 Z ' +
    'M80 555 Q127 518 157 526 C169 530 167 553 146 559 L94 572 Z ' +
    'M79 586 Q111 574 157 582 C172 584 171 613 153 613 L82 615 Z ' +
    'M86 627 Q111 620 149 629 C169 633 161 650 145 653 L88 657 Z');
  const thumb = new Path2D('M368 702 C337 687 316 669 306 677 C287 699 312 724 365 750 L396 751 Z');
  const cradle = new Path2D('M136 774 Q144 743 172 756 Q192 753 239 760 Q278 762 335 778 L385 792 L385 851 L133 851 Z');

  // The underlay never changes position. Only the small areas hidden under
  // the resting hands need extra texture when the joints lift.
  let backing, far, near;
  function prepare() {
    const still = surface();
    still.drawImage(photo,0,0);
    // Behind the fingertips there is only wall. Keep the wrist anchored.
    still.save();
    still.clip(new Path2D('M91 470 H186 V665 Q169 692 166 715 L161 716 L153 692 L116 668 L110 615 Z'));
    still.drawImage(photo,186,397,109,227,87,447,109,275);
    still.restore();
    // Feather the hidden edges of the stationary underlay into their own
    // surface. The moving layers retain the tight contours of the hands.
    const patch = surface();
    function extend(path,radius,source,dest) {
      patch.globalCompositeOperation = 'source-over';
      patch.clearRect(0,0,W,H);
      patch.save();
      patch.translate(-2*W,0);
      patch.shadowOffsetX = 2*W;
      patch.shadowBlur = radius*2;
      patch.shadowColor = '#000';
      patch.fill(new Path2D(path));
      patch.restore();
      patch.globalCompositeOperation = 'source-in';
      patch.drawImage(photo,...source,...dest);
      still.drawImage(patch.canvas,0,0);
    }
    extend('M289 687 L325 665 L423 731 L421 781 L386 772 L309 729 Z', 4,
      [286,753,85,3], [282,653,141,139]);
    extend('M131 778 Q135 742 167 739 L252 785 L269 818 L256 844 L184 805 Z', 6,
      [134,824,122,22], [104,719,162,143]);
    extend('M257 841 L260 806 L346 862 L463 926 L459 948 L328 935 Z', 4,
      [256,842,226,98], [256,802,226,148]);
    patch.canvas.width = 0;
    backing = still.canvas;
    const cut = (outline, wrist) => {
      const sprite = surface();
      sprite.save();
      sprite.clip(outline);
      sprite.drawImage(photo,0,0);
      sprite.restore();
      if (wrist) {
        const seam = sprite.createLinearGradient(0,705,0,724);
        seam.addColorStop(0,'black');
        seam.addColorStop(1,'transparent');
        sprite.globalCompositeOperation = 'destination-in';
        sprite.fillStyle = seam;
        sprite.fillRect(0,0,W,H);
      }
      return sprite.canvas;
    };
    far = cut(farHand,true);
    near = cut(nearHand,false);
  }
  function place(matrix, texture) {
    base.setTransform(matrix);
    base.drawImage(texture,0,0);
    base.resetTransform();
  }
  function occlude(matrix, outline) {
    grip.save();
    grip.setTransform(matrix);
    grip.clip(outline === fingers ? farHand : nearHand);
    grip.clip(outline);
    grip.drawImage(photo,0,0);
    grip.restore();
  }
  return t => {
    const active = t > .49 && t < 1 && !reducedMotion.matches && photo.naturalWidth;
    stage.classList.toggle('receiving', !!active);
    if (!active) return photo;
    if (!backing) prepare();
    const wrist = rotateAt(119,718,pose.wrist);
    const palm = rotateAt(516,884,pose.palm);
    base.drawImage(photo,0,0);
    base.globalAlpha = Math.min(1, Math.max(Math.abs(pose.wrist),pose.palm) / 1.5);
    base.drawImage(backing,0,0);
    base.globalAlpha = 1;
    place(wrist,far);
    base.shadowBlur = 3;
    base.shadowOffsetY = 3;
    base.shadowColor = 'rgba(66,28,10,' + Math.min(.23,pose.palm * .08) + ')';
    place(palm,near);
    base.shadowColor = 'transparent';

    if (pose.weight > 0) {
      base.save();
      base.setTransform(palm);
      base.clip(nearHand);
      base.translate(237,769);
      base.rotate(.10);
      base.scale(107,17 - 7 * pose.weight);
      const shadow = base.createRadialGradient(0,0,0,0,0,1);
      shadow.addColorStop(0, 'rgba(56,20,2,' + pose.weight * .6 + ')');
      shadow.addColorStop(1, 'rgba(56,20,2,0)');
      base.fillStyle = shadow;
      base.fillRect(-1,-1,2,2);
      base.restore();
    }
    grip.clearRect(0,0,W,H);
    if (t > .58) occlude(palm,thumb);
    if (t > .735) occlude(palm,cradle);
    if (t > .785) occlude(wrist,fingers);
    return base.canvas;
  };
}

// A low-resolution alpha mask shapes the incoming light. The photograph stays
// at its original resolution. A fixed seed keeps each grain in place on pause.
function makeVeil() {
  const canvas = stage.querySelector('.veil');
  const photo = stage.querySelector('.now img');
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};
  const renderHands = makeHands(photo);
  const W = canvas.width, H = canvas.height;
  const mask = document.createElement('canvas');
  mask.width = 188;
  mask.height = 235;
  const alpha = mask.getContext('2d');
  const feather = alpha.createLinearGradient(-34, 0, 34, 0);
  for (const stop of [0, .12, .36, .56, .73, .90, 1]) {
    feather.addColorStop(stop, 'rgba(0,0,0,' + stop * stop * (3 - 2 * stop) + ')');
  }
  const warmth = ctx.createLinearGradient(0, 0, W, H);
  warmth.addColorStop(0, '#eebe72');
  warmth.addColorStop(1, '#bc6419');
  const glow = document.createElement('canvas');
  glow.width = glow.height = 32;
  const g = glow.getContext('2d');
  const light = g.createRadialGradient(16,16,0,16,16,16);
  light.addColorStop(0, '#fff8cc');
  light.addColorStop(.16, '#ffe792dc');
  light.addColorStop(.48, '#f4ac4d46');
  light.addColorStop(1, '#fca34900');
  g.fillStyle = light;
  g.fillRect(0,0,32,32);
  let seed = 208;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const grains = Array.from({length: 350}, () => ({
    y: random(), delay: random(), drift: random() - .5, phase: random() * Math.PI * 2,
    size: 2 + 14 * random() ** 4
  }));
  photo.addEventListener('load', () => setProgress(progress), {once:true});
  return t => {
    const portrait = renderHands(t);
    const visible = !reducedMotion.matches && t > 0 && t < 1 && photo.naturalWidth > 0;
    stage.classList.toggle('painting', visible);
    if (!visible) return;
    const centre = (pose.front - 50) / 140 * 1.94 + .5;
    const edge = y => centre + (.5-y)*.29 - .093*Math.sin(y*Math.PI)
      + .021*Math.sin(y*12 + t*7) + .009*Math.sin(y*27 - t*11);
    alpha.clearRect(0,0,188,235);
    alpha.fillStyle = feather;
    for(let row = 0; row < 235; row++) {
      const x = edge(row/235) * 188;
      alpha.setTransform(1,0,0,1,x,0);
      alpha.fillRect(-380,row,760,1);
    }
    alpha.resetTransform();
    ctx.clearRect(0,0,W,H);
    const zoom = pose.depth;
    // The 1000 × 940 portrait sits inside the 1000 × 1250 stage.
    ctx.drawImage(portrait, 250*(1-zoom), (H-940*zoom)/2, W*zoom, 940*zoom);
    if (pose.warm) {
      ctx.globalCompositeOperation = 'soft-light';
      ctx.globalAlpha = pose.warm;
      ctx.fillStyle = warmth;
      ctx.fillRect(0,0,W,H);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(mask,0,0,W,H);
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = pose.beam * .30;
    // Warm penumbra along the irregular edge of the mural.
    for (let j=0;j<64;j++) {
      const y = j/64;
      const x = edge(y)*W;
      ctx.drawImage(glow,x-108,y*H-68,216,136);
    }
    for(const grain of grains) {
      const age = (grain.delay + t*2.5) % 1;
      const opacity = Math.sin(age * Math.PI);
      const y = grain.y + .05 - age*.115;
      const x = W*(edge(y) + grain.drift * (.06 + age*.4) + .021*Math.cos(grain.phase+age*4));
      const radius = grain.size;
      ctx.globalAlpha = Math.min(1,pose.beam*1.95*opacity);
      ctx.drawImage(glow,x-radius,y*H-radius,radius*2,radius*2);
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  };
}
const paintVeil = makeVeil();

function setProgress(value) {
  const from = progress;
  progress = Math.max(0, Math.min(1, value));
  stage.classList.toggle('at-rest',progress === 0);
  stage.style.setProperty('--air',Math.max(0,1-progress*3));
  if (!passage.hidden) ritualSound.motion(from,progress);
  handoff.progress(progress);
  offerBottle();
  paintVeil(progress);
  const simple = reducedMotion.matches;
  const frame = simple ? progress : pose.frame;
  const scale = 1 - .248 * frame;
  const y = simple ? 35.9 + (57.4824 - 35.9) * progress : 50 + (pose.y - 50)*scale;
  // The centre of the glass sits at 39% of the image because the cord extends right.
  // Translate in vessel units to avoid reflow. The stage and artwork retain their aspect ratios.
  // Guide the base over the palm before closing the grip. At 84% the bottle
  // is within 18 source pixels of its resting point and stops sliding sideways.
  const u = Math.max(0, (progress - .55) / .45);
  const travel = simple ? progress : progress + .45 * u * u * (1 - u) * (3 - 2 * u);
  const xOffset = -39 - (45.4 * travel + 7.688 * frame) * 100 / 33.2;
  const yOffset = -50 + (y - 35.9) * 100 / (33.2 * 391 / 234 * .8);
  vessel.style.transform = 'translate3d(' + xOffset + '%,' + yOffset + '%,0) rotate(' + (simple ? 0 : pose.tilt) + 'deg) scale(' + pose.size * scale / 33.2 + ')';
  const style = passage.style;
  style.setProperty('--inset', (simple ? Math.min(progress * 6,1) : frame) * 12.4 + '%');
  style.setProperty('--enlarge', 1 + frame * .22);
  const angle = simple ? 0 : pose.offer;
  const a = angle * Math.PI / 180;
  const heel = 51 - Math.min(progress, .12) * 210;
  style.setProperty('--heel-x', (524 + heel*Math.cos(a) + 46*Math.sin(a)) / 7.52 + '%');
  style.setProperty('--heel-y', (501 + heel*Math.sin(a) - 46*Math.cos(a)) / 9.4 + '%');
  style.setProperty('--heel-angle', (3 + angle) + 'deg');
  for (const key of ['day', 'warm', 'grip', 'reach', 'rest', 'cast', 'spread']) style.setProperty('--' + key, pose[key]);
  style.setProperty('--depth', simple ? 1 : pose.depth);
  style.setProperty('--beam', simple ? 0 : pose.beam);
  style.setProperty('--front', pose.front + '%');
  style.setProperty('--glint', (76 - progress * 166) + '%');
  style.setProperty('--progress', progress * 100 + '%');
  slider.value = Math.round(progress * 100);
  const complete = progress === 1 && railPointer === null && !drag;
  if (passage.classList.contains('complete') !== complete) {
    if (complete && !passage.hidden) ritualSound.chime();
    byId('era').textContent = complete ? 'Modern Purity.' : 'Ancient Secrets.';
    byId('hint').hidden = complete;
    byId('show').hidden = !complete;
    passage.classList.toggle('complete', complete);
  }
  const hint = progress === 0 ? 'Slide the bottle left to reveal your ritual.' : progress >= .9 ? 'Release to reveal your ritual.' : 'Keep sliding left to finish.';
  if (byId('hint').textContent !== hint) byId('hint').textContent = hint;
}
reducedMotion.addEventListener('change', () => setProgress(progress));

function stopRewind() {
  rewind?.kill();
  rewind = null;
}
function settleSwipe() {
  stopRewind();
  if (progress === 1 || progress === 0) return setProgress(progress);
  // Match the visible whole-percent value of both the range and the swipe.
  const target = Number(slider.value) >= 90 ? 1 : 0;
  if (reducedMotion.matches) return setProgress(target);
  const playhead = { value: progress };
  rewind = gsap.to(playhead, {
    value: target, duration: target ? .26 : .26 + .58 * progress,
    ease: target ? 'sine.out' : 'power2.inOut',
    onUpdate: () => setProgress(playhead.value),
    onComplete: () => { rewind = null; setProgress(target); }
  });
}

stage.onpointerdown = event => {
  if (drag || railPointer !== null || event.button !== 0) return;
  stopRewind();
  drag = { id: event.pointerId, start: event.clientX, offset: progress, distance: stage.clientWidth * .454 };
  stage.setPointerCapture(event.pointerId);
};
stage.onpointermove = event => {
  if (event.pointerId !== drag?.id) return;
  const fraction = drag.offset + (drag.start - event.clientX) / drag.distance;
  setProgress(fraction > .995 ? 1 : fraction < .005 ? 0 : fraction);
};
slider.onpointerdown = event => {
  if (drag || railPointer !== null || event.button !== 0) {
    event.preventDefault();
    return;
  }
  stopRewind();
  railPointer = event.pointerId;
};
function releaseSwipe(event) {
  if (event.pointerId === drag?.id) drag = null;
  else if (event.pointerId === railPointer) railPointer = null;
  else return;
  settleSwipe();
}
// Track release outside the native range too, including an interrupted touch.
window.addEventListener('pointerup', releaseSwipe, true);
window.addEventListener('pointercancel', releaseSwipe, true);
stage.onlostpointercapture = releaseSwipe;
window.addEventListener('blur', () => {
  if (!drag && railPointer === null) return;
  drag = null;
  railPointer = null;
  settleSwipe();
});
slider.oninput = () => {
  stopRewind();
  setProgress(Number(slider.value) / 100);
};
slider.onkeydown = event => {
  stopRewind();
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    setProgress((Math.round(progress * 100) + (event.key === 'ArrowLeft' ? 5 : -5)) / 100);
  }
};
byId('revisit').onclick = () => {
  stopRewind();
  ask(2);
};
byId('return').onclick = () => display('passage', 'era');
byId('show').onclick = () => {
  if (progress !== 1) return;
  const [goal, area, finish] = answers;
  byId('ritual').textContent = goals[goal][0];
  const steps = [goals[goal][1], areas[area], finishes[finish]];
  byId('routine').replaceChildren(...steps.map(step => {
    const item = document.createElement('li');
    item.textContent = step;
    return item;
  }));
  ritualCard.reset();
  display('result', 'ritual');
};
byId('again').onclick = () => {
  answers.length = 0;
  setProgress(0);
  display('welcome', 'title');
};
