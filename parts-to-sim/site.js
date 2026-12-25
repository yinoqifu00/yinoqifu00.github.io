'use strict';
const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const icon = name => '<svg aria-hidden="true"><use href="#' + name + '"/></svg>';
const demos = [
  ['piano', 'Grand piano', 'The lid and key cover lift to reveal the keyboard. Each of the 88 keys can move independently.'],
  ['robot', 'Humanoid robot', 'The shoulders, elbows, wrists, and grippers move together across a system of 55 revolute joints.'],
  ['convertible', 'Classic convertible', 'The doors, hood, and trunk open before the view shifts to the chassis and cockpit controls.'],
  ['rover', 'Planetary rover', 'The solar panels fold and unfold above the six wheels as the camera moves around the rover.'],
  ['arm', 'Robotic arm', 'The fingers curl as the arm bends. The joint annotations trace the motion from shoulder to fingertips.'],
  ['mecha', 'Winged robot', 'The shoulders, hips, neck, and wings move around seven labeled pivots.'],
  ['oscilloscope', 'Oscilloscope', 'The close-up highlights the individual axes of the rotary knobs and the motion of the switches.']
];
const media = (i, suffix) => 'media/' + demos[i][0] + suffix;
const wrap = n => (n + demos.length) % demos.length;
const small = matchMedia('(max-width: 700px)');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const stage = $('#models');
const player = $('#player');
let center = 1;
let playing = !reduce.matches;
let visible = true;
let selected = -1;

function updateMotion() {
  $('.motion').innerHTML = icon(playing ? 'pause' : 'play');
  $('.motion').setAttribute('aria-label', (playing ? 'Pause' : 'Play') + ' previews');
  for (const v of stage.querySelectorAll('video')) {
    if (playing && visible && !document.hidden && !$('#viewer').open) {
      v.play().catch(() => {});
    } else v.pause();
  }
}
function renderStage(index) {
  center = wrap(index);
  const indices = small.matches ? [center] : [wrap(center-1), center, wrap(center+1)];
  const group = indices.map(i => {
    const [id, name] = demos[i];
    const el = document.createElement('button');
    el.className = 'model';
    el.dataset.id = id;
    el.setAttribute('aria-label', 'Watch full demo of ' + name);
    el.innerHTML = '<span class="model-art"><video playsinline muted loop preload="none" aria-hidden="true" poster="' + media(i,'.jpg') + '"></video></span><span class="model-name">' + icon('play') + name + '</span>';
    const v = el.querySelector('video');
    v.muted = true;
    v.src = media(i, '-preview.mp4');
    el.onclick = () => {
      chooseVideo(i, true);
      if (location.hash !== '#demos') location.hash = 'demos';
      else $('#demos').scrollIntoView();
      player.focus({preventScroll:true});
    };
    return el;
  });
  stage.querySelectorAll('video').forEach(v => v.pause());
  stage.replaceChildren(...group);
  all('.dots button').forEach((dot, i) => dot.setAttribute('aria-current', String(i === center)));
  updateMotion();
}
demos.forEach(([id, name], i) => {
  const dot = document.createElement('button');
  dot.setAttribute('aria-label', 'Show ' + name);
  dot.title = name;
  dot.onclick = () => renderStage(i);
  $('.dots').append(dot);
  const pick = document.createElement('button');
  pick.innerHTML = '<img loading="lazy" alt="" src="' + media(i, '.jpg') + '"><span>' + name + '</span>';
  pick.onclick = () => chooseVideo(i, true);
  $('.selector').append(pick);
});
$('.motion').onclick = () => {playing = !playing; updateMotion();};
$('.previous').onclick = () => renderStage(center - 1);
$('.next').onclick = () => renderStage(center + 1);
small.addEventListener('change', () => renderStage(center));
document.addEventListener('visibilitychange', updateMotion);
$('.showcase').addEventListener('keydown', e => {
  if (!['ArrowRight','ArrowLeft'].includes(e.key)) return;
  e.preventDefault();
  renderStage(center + (e.key === 'ArrowRight' ? 1 : -1));
  $('.dots [aria-current=true]').focus({preventScroll:true});
});
let touch;
stage.addEventListener('touchstart',e => {touch = e.touches.length === 1 ? e.touches[0] : null;}, {passive:true});
stage.addEventListener('touchend', e => {
  if (!touch) return;
  const dx = e.changedTouches[0].clientX - touch.clientX;
  const dy = e.changedTouches[0].clientY - touch.clientY;
  touch = null;
  if (Math.abs(dx)>45 && Math.abs(dx)>Math.abs(dy)*1.5) renderStage(center + (dx<0?1:-1));
}, {passive:true});
renderStage(center);
new IntersectionObserver(([entry]) => {visible = entry.isIntersecting; updateMotion();}).observe(stage);

// Full-length clips use the original two synchronized views.
function chooseVideo(i, play) {
  const [,name,caption] = demos[i];
  if (selected !== i) {
    selected = i;
    player.pause();
    player.poster = media(i, '-full.jpg');
    player.src = media(i, '.mp4');
    player.setAttribute('aria-label',name + ' simulation with annotated joints');
    $('.legend h3').textContent = name;
    $('.legend p').textContent = caption;
    all('.selector button').forEach((el,k) => el.setAttribute('aria-pressed',String(k === i)));
  }
  if (play) {
    const pick = $('.selector [aria-pressed=true]');
    const selector = $('.selector');
    selector.scrollLeft = pick.getBoundingClientRect().left - selector.getBoundingClientRect().left + selector.scrollLeft - (selector.clientWidth - pick.offsetWidth)/2;
    player.play().catch(() => {});
  }
}
chooseVideo(center, false);
$('.resources a[href="#demos"]').addEventListener('click',() => chooseVideo(center, true));
new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) player.pause();
}).observe(player);


// Select a comparison panel with pointer or keyboard.
const tabs = all('[role=tab]');
tabs.forEach((tab, i) => {
  tab.onclick = () => {
    tabs.forEach(t => {
      const selectedTab = t === tab;
      t.setAttribute('aria-selected', String(selectedTab));
      t.tabIndex = selectedTab ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !selectedTab;
    });
  };
  tab.onkeydown = e => {
    const targets = {ArrowLeft: i-1, ArrowRight:i+1, Home:0, End:tabs.length-1};
    if (!(e.key in targets)) return;
    e.preventDefault();
    const next = tabs[(targets[e.key]+tabs.length)%tabs.length];
    next.focus();
    next.click();
  };
});

// The browser dialog handles focus trapping and Escape.
const viewer = $('#viewer');
const scroller = $('.scroll');
const large = $('.scroll img');
function zoom(toggle, e) {
  let x = .5, y = .5;
  if (e && e.target === large) {
    x = e.offsetX / large.clientWidth;
    y = e.offsetY / large.clientHeight;
  }
  scroller.classList.toggle('expanded', toggle);
  $('.zoom-level').textContent = toggle ? 'Fit to screen' : 'Zoom in';
  if (toggle) {
    scroller.scrollLeft = large.clientWidth*x-scroller.clientWidth/2;
    scroller.scrollTop = large.clientHeight*y-scroller.clientHeight/2;
  } else scroller.scrollTo(0,0);
}
all('figure img').forEach(img => {
  const button = document.createElement('button');
  button.className = 'figure-open';
  button.type = 'button';
  button.setAttribute('aria-label','Expand figure. ' + img.alt);
  button.setAttribute('aria-haspopup','dialog');
  img.replaceWith(button);
  button.append(img);
  button.insertAdjacentHTML('beforeend',icon('enlarge'));
  button.onclick = () => {
    large.src = img.src;
    large.alt = img.alt;
    viewer.showModal();
    zoom(false);
    updateMotion();
  };
});
$('.zoom-level').onclick = large.onclick = e => zoom(!scroller.classList.contains('expanded'),e);
$('.close').onclick = () => viewer.close();
viewer.addEventListener('click', e => {
  if (e.target === viewer) viewer.close();
});
viewer.addEventListener('close',updateMotion);

// Keep the current section reachable in the scrolling mobile navigation.
const sections = all('.section');
const links = all('.jump a:not(.home)');
const nav = $('.jump');
let previousSection = -2;
function trackSection() {
  let active = -1;
  for (const [i, section] of sections.entries()) {
    if (section.getBoundingClientRect().top <= innerHeight*.34) active = i;
  }
  if (scrollY + innerHeight >= document.documentElement.scrollHeight-3) active = sections.length-1;
  if (active === previousSection) return;
  previousSection = active;
  links.forEach((link,i) => {
    if (active === i) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  });
  const el = links[active];
  nav.scrollLeft = !el ? 0 : el.offsetLeft - (nav.clientWidth-el.clientWidth)/2;
}
window.addEventListener('scroll',trackSection,{passive:true});
window.addEventListener('resize',trackSection);
trackSection();

const copyCitation = $('#copy-citation');
if (copyCitation) {
  const citation = $('#bibtex code');
  const label = copyCitation.querySelector('span');
  let resetCopyLabel;
  copyCitation.hidden = false;
  copyCitation.addEventListener('click', async () => {
    clearTimeout(resetCopyLabel);
    try {
      await navigator.clipboard.writeText(citation.textContent);
      label.textContent = 'Copied';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(citation);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      label.textContent = 'Selected';
    }
    resetCopyLabel = setTimeout(() => { label.textContent = 'Copy'; }, 2200);
  });
}

// Preserve table values and their headings when metrics stack on mobile.
for (const table of all('.table-wrap table')) {
  const headings = Array.from(table.tHead.rows[0].cells, c => c.textContent);
  for (const row of table.tBodies[0].rows) {
    for (const cell of row.cells) cell.dataset.label = headings[cell.cellIndex];
  }
}

// Paired views of image-conditioned samples, with a four-view detail dialog.
const sampleList = [
  ['wooden-camera','Wooden camera'], ['locomotive','Locomotive'],
  ['gramophone','Gramophone'], ['rover','Planetary rover'],
  ['upright-piano','Upright piano'], ['toy-robot','Toy robot'],
  ['motorbike','Motorbike'], ['turntable','Turntable'],
  ['microscope','Microscope'], ['trumpet','Trumpet'],
  ['arcade-stick','Arcade stick'], ['lantern','Lantern'],
  ['electric-guitar','Electric guitar'], ['power-drill','Power drill'],
  ['handcart','Handcart'], ['compact-camera','Compact camera'],
  ['keyboard','Keyboard'], ['tv-remote','TV remote'],
  ['utility-trailer','Utility trailer'], ['acoustic-guitar','Acoustic guitar'],
  ['pedal-bin','Pedal bin'], ['box-camera','Box camera'],
  ['keypad','Keypad'], ['round-bin','Round bin']
];
const sampleViews = [
  ['input','Input image'], ['normals','Surface normals'],
  ['joints','Joint axes'], ['structure','Kinematic tree']
];
const sampleGrid = $('#sample-grid');
const sampleViewer = $('#sample-viewer');
const sampleMore = $('.more-samples');
const sampleModes = all('.sample-mode button');
const sampleImage = (id, k) => 'figures/samples/' + id + '-' + sampleViews[k][0] + '.webp';
let currentSample = 0;
let currentMode = 0;
const initialCount = 12;

function displaySample(index) {
  currentSample = (index + sampleList.length) % sampleList.length;
  const [id, label] = sampleList[currentSample];
  $('#sample-heading').textContent = label;
  $('.sample-counter').textContent = (currentSample + 1) + ' / ' + sampleList.length;
  const views = sampleViews.map(([,caption], k) => {
    const panel = document.createElement('div');
    const img = new Image();
    img.alt = label + ', ' + caption.toLowerCase();
    img.src = sampleImage(id, k);
    const text = document.createElement('span');
    text.textContent = caption;
    panel.append(img, text);
    return panel;
  });
  $('.four-views').replaceChildren(...views);
  if (!sampleViewer.open) sampleViewer.showModal();
}
function fillPair(button, i) {
  const [id, label] = sampleList[i];
  const pair = button.querySelector('.pair');
  pair.replaceChildren(...[0,1].map(offset => {
    const k = 2*currentMode + offset;
    const img = new Image();
    img.loading = 'lazy';
    img.alt = sampleViews[k][1];
    img.src = sampleImage(id, k);
    return img;
  }));
  button.setAttribute('aria-label', label + '. ' + sampleModes[currentMode].textContent.trim() + '. View all four images');
}
sampleList.forEach(([,label], i) => {
  const button = document.createElement('button');
  button.className = 'sample';
  button.hidden = i >= initialCount;
  button.setAttribute('aria-haspopup','dialog');
  button.innerHTML = '<span class="pair"></span><span class="object-name">' + label + '</span>' + icon('enlarge');
  button.onclick = () => displaySample(i);
  fillPair(button, i);
  sampleGrid.append(button);
});
sampleModes.forEach((mode, i) => mode.onclick = () => {
  if (i === currentMode) return;
  currentMode = i;
  sampleModes.forEach((el,k) => el.setAttribute('aria-pressed',String(i===k)));
  all('.sample').forEach(fillPair);
});
sampleMore.onclick = () => {
  const expand = sampleMore.getAttribute('aria-expanded') === 'false';
  const top = sampleMore.getBoundingClientRect().top;
  sampleMore.setAttribute('aria-expanded',String(expand));
  sampleMore.querySelector('span').textContent = expand ? 'Show fewer samples' : 'Show all ' + sampleList.length + ' samples';
  const buttons = all('.sample');
  buttons.slice(initialCount).forEach(button => button.hidden = !expand);
  if (expand) {
    buttons[initialCount].focus({preventScroll:true});
    if (top > innerHeight*.6) buttons[initialCount].scrollIntoView({block:'center'});
  } else if (sampleMore.getBoundingClientRect().top < 70) {
    sampleMore.scrollIntoView({block:'center'});
  }
};
$('.sample-close').onclick = () => sampleViewer.close();
$('.sample-back').onclick = () => displaySample(currentSample - 1);
$('.sample-next').onclick = () => displaySample(currentSample + 1);
sampleViewer.addEventListener('keydown', e => {
  if (!['ArrowLeft','ArrowRight'].includes(e.key)) return;
  e.preventDefault();
  displaySample(currentSample+(e.key==='ArrowLeft'?-1:1));
});
sampleViewer.addEventListener('click', e => {
  if (e.target !== sampleViewer) return;
  const rect = sampleViewer.getBoundingClientRect();
  if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) sampleViewer.close();
});
