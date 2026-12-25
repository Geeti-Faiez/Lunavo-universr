(() => {
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(pointer: fine)').matches;
const add = (parent, tag, props) => parent.appendChild(Object.assign(document.createElement(tag), props));
const small = matchMedia('(max-width: 768px)').matches;
let mx = 0, my = 0, px = -99, py = -99, rx = -99, ry = -99;

const art = document.querySelector('.home-img');
const roles = ['Graphic Designer','Motion Graphic Designer','Painter','Front-End Developer']
  .map(t => add(art, 'span', {className:'role', textContent:t}));
add(document.querySelector('.home'), 'div', {className:'marquee', ariaHidden:'true'})
  .innerHTML = '<span>' + 'Design · Motion · Painting · Web · '.repeat(8) + '</span>';

document.querySelector('.home .btn').addEventListener('click', e => { e.preventDefault(); navLinks[4].click(); });

menuIcon.tabIndex = 0; menuIcon.setAttribute('role','button'); menuIcon.setAttribute('aria-label','Menu');
menuIcon.onkeydown = e => { if (e.key === 'Enter') menuIcon.click(); };

let dot, ring;
if (fine && !calm) {
  dot = add(document.body,'div',{id:'dot'}); ring = add(document.body,'div',{id:'ring'});
  addEventListener('pointermove', e => {
    px = e.clientX; py = e.clientY; mx = px/innerWidth - .5; my = py/innerHeight - .5;
    ring.classList.toggle('big', !!e.target.closest('a,button,input,textarea'));
  });
  document.querySelectorAll('.services-box,.img-box,.portfolio-carousel').forEach(el => {
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--ry', ((e.clientX-r.left)/r.width-.5)*12+'deg');
      el.style.setProperty('--rx', (.5-(e.clientY-r.top)/r.height)*12+'deg');
    });
    el.addEventListener('pointerleave', () => { el.style.removeProperty('--rx'); el.style.removeProperty('--ry'); });
  });
  document.querySelectorAll('.btn,.sci a').forEach(el => {
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      el.style.transform = `translate(${(e.clientX-r.left-r.width/2)*.2}px,${(e.clientY-r.top-r.height/2)*.2}px)`;
    });
    el.addEventListener('pointerleave', () => el.style.transform = '');
  });
}

// WebGL scene: particles, orbit rings, floating solid. Skipped if unavailable.
let draw = () => {};
try {
  if (navigator.connection?.saveData) throw 0;
  const renderer = new THREE.WebGLRenderer({alpha:true, antialias:!small});
  renderer.setPixelRatio(small ? 1 : Math.min(devicePixelRatio, 1.5));
  renderer.domElement.id = 'space';
  document.querySelector('.bars-box').after(renderer.domElement);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(55, 1, .1, 100);
  cam.position.z = 12;
  const count = small ? 220 : 1100;
  const pts = new THREE.BufferGeometry().setAttribute('position',
    new THREE.Float32BufferAttribute(Array.from({length:count*3}, () => (Math.random()-.5)*30), 3));
  const stars = new THREE.Points(pts, new THREE.PointsMaterial({color:0x8fffc4, size:.04, transparent:true, opacity:.7}));
  const group = new THREE.Group();
  [3.4, 4.3, 5.2].forEach((r,i) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r,.012,6,small ? 72 : 160),
      new THREE.MeshBasicMaterial({color:i%2 ? 0x5aa8ff : 0x5dff9b, transparent:true, opacity:.3}));
    ring.rotation.set(1.2+i*.25, i*.3, 0); group.add(ring);
  });
  const gem = new THREE.Mesh(new THREE.IcosahedronGeometry(.8),
    new THREE.MeshStandardMaterial({color:0x123b3a, metalness:.8, roughness:.2, flatShading:true}));
  gem.position.set(-7,-3,-1);
  const green = new THREE.PointLight(0x5dff9b,2), blue = new THREE.PointLight(0x5aa8ff,2);
  green.position.set(-4,2,4); blue.position.set(-10,-5,2);
  // studio environment painted on a canvas, for reflections
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const x = c.getContext('2d'); x.fillStyle = '#06101a'; x.fillRect(0,0,512,256);
  [[100,70,'#5dff9b'],[360,90,'#5aa8ff'],[250,20,'#ffffff']].forEach(([u,v,col]) => {
    const g = x.createRadialGradient(u,v,0,u,v,90); g.addColorStop(0,col); g.addColorStop(1,'transparent');
    x.fillStyle = g; x.fillRect(0,0,512,256); });
  const tex = new THREE.CanvasTexture(c); tex.mapping = THREE.EquirectangularReflectionMapping;
  const env = new THREE.PMREMGenerator(renderer).fromEquirectangular(tex).texture;
  gem.material.envMap = env;
  const glass = new THREE.MeshStandardMaterial({color:0x9fdcff, metalness:1, roughness:.08, envMap:env, transparent:true, opacity:.45});
  const orbs = (small ? [[6,3.5,.5]] : [[6,3.5,.6],[-3,4,.35],[7,-3.5,.9]]).map(([a,b,r]) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r,32,24), glass); m.position.set(a,b,-2); scene.add(m); return m; });
  const lamp = new THREE.PointLight(0xffffff,.8); lamp.position.z = 4;
  scene.add(stars, group, gem, green, blue, lamp);
  const size = () => { renderer.setSize(innerWidth, innerHeight); cam.aspect = innerWidth/innerHeight;
    cam.updateProjectionMatrix(); group.position.x = innerWidth < 768 ? 0 : 3.5; };
  addEventListener('resize', () => { size(); if (calm) renderer.render(scene, cam); }); size();
  draw = t => {
    stars.rotation.y = t*.00002; group.rotation.z = t*.00008;
    gem.rotation.x = gem.rotation.y = t*.0003;
    cam.position.x += (mx*1.5 - cam.position.x)*.04;
    cam.position.y += (-my - cam.position.y)*.04;
    orbs.forEach((m,i) => m.position.y += Math.sin(t*.0008+i*2)*.003);
    lamp.position.set(mx*14, -my*9, 4);
    renderer.render(scene, cam);
  };
} catch (e) { console.warn('3D background unavailable'); }

// scroll-driven 3D: cards rise and unfold as they enter each section
if (!calm) sections.forEach(sec => {
  const items = sec.querySelectorAll('.services-box,.resume-list .resume-item,.portfolio-box,.contact-box');
  const update = () => {
    const left = Math.min(1, Math.max(0, sec.scrollHeight - sec.clientHeight - sec.scrollTop) / 200);
    items.forEach(el => {
      const top = el.getBoundingClientRect().top - (parseFloat(el.style.translate.split(' ')[1]) || 0);
      const k = Math.min(1, Math.max(0, (top - innerHeight*.7) / (innerHeight*.3))) * left;
      el.style.rotate = `x ${k*(small ? 14 : 28)}deg`; el.style.translate = `0 ${k*40}px`;
    });
  };
  let queued;
  sec.addEventListener('scroll', () => queued ||= requestAnimationFrame(() => { queued = 0; update(); }), {passive:true});
  new MutationObserver(update).observe(sec, {attributes:true});
});
let last = 0;
const frame = t => {
  if (small && !calm && t - last < 32) return requestAnimationFrame(frame);
  last = t;
  const radius = art.firstElementChild.offsetWidth/2;
  roles.forEach((el,i) => {
    const a = (calm ? .8 : t*.00025) + i*Math.PI/2;
    el.style.transform = `translate(-50%,-50%) translate(${Math.cos(a)*radius*.85}px,${Math.sin(a)*radius}px)`;
  });
  if (dot) { rx += (px-rx)*.15; ry += (py-ry)*.15;
    dot.style.transform = `translate(${px}px,${py}px)`; ring.style.transform = `translate(${rx}px,${ry}px)`; }
  draw(t);
  if (!calm) requestAnimationFrame(frame);
};
requestAnimationFrame(frame);
})();
