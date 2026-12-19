import * as T from 'three';
import { environmentControls } from '../controls.js';
import { batch } from './model.js';
import { town } from './canal.js';
import { lighting } from './light.js';
import { traveller, loadCharacter } from './character.js';
import { Navigation } from './navigation.js';

const canvas = document.querySelector('canvas');
const walkButton = document.querySelector('#walk');
const scene = new T.Scene();
const camera = new T.PerspectiveCamera(18,1,.044,320);
const nav = new Navigation();
const actor = new T.Group();
const keys = new Set();
const joystick = new T.Vector2();
const clamp = T.MathUtils.clamp;
const home = { yaw:.787, pitch:.427, zoom:1 };
const orbit = {...home};
const follow = { yaw:0, pitch:.285, zoom:1 };
const spawn = new T.Vector3(-2.84,0,7.29);
let walking = false, dirty = true, fit, avatar;

function resize() {
  const w = innerWidth, h = innerHeight;
  const bottom = document.querySelector('.modes').getBoundingClientRect().top;
  fit = Math.max(22.45/Math.max(.35,bottom/h-.102), 32.8*h/w)/(2*Math.tan(Math.PI/20));
  camera.aspect = w/h;
  camera.fov = walking ? 62 : 18;
  if (walking) camera.clearViewOffset();
  else camera.setViewOffset(w,h,0,(h-bottom)*.395,w,h);
  camera.updateProjectionMatrix();
  dirty = true;
}

function setWalking(value) {
  walking = value;
  document.body.classList.toggle('walking', walking);
  walkButton.ariaPressed = String(walking);
  walkButton.title = walking ? 'Back to overview (Esc)' : 'Walk around (W)';
  walkButton.querySelector('span').textContent = walking ? 'Overview' : 'Walk';
  keys.clear();
  joystick.set(0,0);
  resize();
}

function reset() {
  if (walking) {
    actor.position.copy(spawn);
    actor.rotation.y = Math.PI;
    Object.assign(follow,{yaw:0,pitch:.285,zoom:1});
  } else Object.assign(orbit,home);
  dirty = true;
}

function zoom(factor) {
  const view = walking ? follow : orbit;
  view.zoom = clamp(view.zoom*factor,.67,walking ? 4 : 4.9);
  dirty = true;
}

function controls() {
  const pointers = new Map();
  walkButton.onclick = () => setWalking(!walking);
  document.querySelector('#reset').onclick = reset;
  const span = () => {
    const [a,b] = pointers.values();
    return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
  };
  canvas.onpointerdown = e => {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,e);
  };
  canvas.onlostpointercapture = e => pointers.delete(e.pointerId);
  canvas.onpointermove = e => {
    const prev = pointers.get(e.pointerId);
    if (!prev) return;
    const before = pointers.size === 2 && span();
    pointers.set(e.pointerId,e);
    if (before) return zoom(span()/before);
    const view = walking ? follow : orbit;
    view.yaw -= (e.clientX-prev.clientX)*.0062;
    view.pitch = clamp(view.pitch+(e.clientY-prev.clientY)*.004,
      walking ? -.13 : .035,walking ? 1.02 : 1.51);
    dirty = true;
  };
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    zoom(Math.exp(-e.deltaY*(e.deltaMode ? .04 : .0015)));
  },{passive:false});
  window.onkeydown = e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'Escape') return setWalking(false);
    if (e.key === 'Home') return reset();
    if (e.key === '+' || e.key === '=') return zoom(1.15);
    if (e.key === '-') return zoom(1/1.15);
    if (/^Key[WASD]$/.test(e.code) && !walking) setWalking(true);
    if (/^Arrow/.test(e.key)) {
      e.preventDefault();
      if (!walking) {
        if (e.key === 'ArrowLeft') orbit.yaw += .1;
        if (e.key === 'ArrowRight') orbit.yaw -= .1;
        if (e.key === 'ArrowDown') orbit.pitch = Math.max(.035,orbit.pitch-.065);
        if (e.key === 'ArrowUp') orbit.pitch = Math.min(1.51,orbit.pitch+.065);
        dirty = true;
      }
    }
    keys.add(e.code);
  };
  window.onkeyup = e => keys.delete(e.code);
  window.onblur = () => keys.clear();
  const stick = document.querySelector('#stick');
  function steer(e) {
    const {left,top,width} = stick.getBoundingClientRect();
    joystick.set(e.clientX-left-width/2,e.clientY-top-width/2).divideScalar(32).clampLength(0,1);
    stick.firstElementChild.style.transform = `translate(${joystick.x*32}px,${joystick.y*32}px)`;
  }
  stick.onpointerdown = e => {
    stick.setPointerCapture(e.pointerId);
    steer(e);
  };
  stick.onpointermove = e => { if (stick.hasPointerCapture(e.pointerId)) steer(e); };
  stick.onlostpointercapture = () => {
    joystick.set(0,0);
    stick.firstElementChild.style.transform = '';
  };
}

function characterInput(land) {
  const file = document.querySelector('#file');
  const status = document.querySelector('#status');
  let timer, request = 0;
  function say(text) {
    clearTimeout(timer);
    status.textContent = text;
    status.hidden = false;
    timer = setTimeout(() => status.hidden=true,4200);
  }
  async function load(source, position) {
    const id = ++request;
    say('Loading character…');
    try {
      const next = await loadCharacter(source);
      if (id !== request) return next.dispose();
      avatar.model.removeFromParent();
      avatar.dispose?.();
      avatar = next;
      actor.add(avatar.model);
      if (position) actor.position.copy(position);
      setWalking(true);
      say(`${source.name} · ${matchMedia('(pointer: coarse)').matches ? 'Use the stick' : 'WASD'} to move, drag to look`);
    } catch (error) {
      if (id === request) say(error.message.length < 84 ? error.message : 'Cannot open this GLB. Use an uncompressed, embedded character.');
    }
  }
  document.querySelector('#character').onclick = () => file.click();
  file.onchange = () => {
    if (file.files.length) load(file.files[0]);
    file.value = '';
  };
  window.ondragover = e => {
    e.preventDefault();
    document.body.classList.add('dropping');
  };
  window.ondragleave = e => { if (!e.relatedTarget) document.body.classList.remove('dropping'); };
  window.ondrop = e => {
    e.preventDefault();
    document.body.classList.remove('dropping');
    const ray = new T.Raycaster();
    ray.setFromCamera({x:2*e.clientX/innerWidth-1,y:1-2*e.clientY/innerHeight},camera);
    const p = ray.intersectObject(land).find(hit => hit.object.isMesh)?.point;
    const height = p ? nav.canStand(p.x,p.z,p.y) : null;
    load(e.dataTransfer.files[0],height === null ? null : p.setY(height));
  };
}

function updateView(dt) {
  let speed = 0;
  actor.visible = true;
  if (!walking) {
    const focus = new T.Vector3(-.18,1.29,-.45);
    camera.position.setFromSphericalCoords(fit/orbit.zoom,Math.PI/2-orbit.pitch,orbit.yaw).add(focus);
    camera.lookAt(focus);
  } else {
    const down = (a,b) => Number(keys.has(a)||keys.has(b));
    const movement = new T.Vector3(joystick.x+down('KeyD','ArrowRight')-down('KeyA','ArrowLeft'),0,
      joystick.y+down('KeyS','ArrowDown')-down('KeyW','ArrowUp'));
    movement.clampLength(0,1).applyAxisAngle(new T.Vector3(0,1,0),follow.yaw);
    const prev = actor.position.clone();
    movement.multiplyScalar(dt*(down('ShiftLeft','ShiftRight') ? 4.23 : 2.14));
    nav.move(actor.position,movement.x,movement.z);
    const delta = actor.position.clone().sub(prev);
    speed = delta.length()/Math.max(dt,.001);
    if (speed > .01) actor.rotation.y = Math.atan2(delta.x,delta.z);
    const focus = actor.position.clone();
    focus.y += 1.17;
    const dir = new T.Vector3().setFromSphericalCoords(1,Math.PI/2-follow.pitch,follow.yaw);
    let dist = nav.cameraDistance(focus,dir,3.76/follow.zoom);
    actor.visible = dist > 1.37;
    if (!actor.visible) {
      focus.y += .36;
      dist = 0;
    }
    camera.position.copy(focus).addScaledVector(dir,Math.max(.01,dist-.04));
    camera.lookAt(focus);
  }
  avatar.animate(dt,speed);
}

async function start() {
  document.body.classList.add('town');
  canvas.ariaLabel = 'Hội An in 3D. Drag to orbit. Press W to walk, WASD to move, Escape to return.';
  const renderer = new T.WebGLRenderer({canvas,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const model = town(nav);
  scene.add(model.root,actor);
  const light = await lighting(scene,model,actor);
  batch(model.land);
  model.boats.forEach(batch);
  avatar = traveller();
  actor.add(avatar.model);
  actor.position.copy(spawn);
  actor.rotation.y = Math.PI;
  const state = environmentControls();
  window.onresize = () => {
    renderer.setSize(innerWidth,innerHeight,false);
    resize();
  };
  window.onresize();
  controls();
  characterInput(model.land);
  let last = performance.now(), time = 0, dusk = 0, night = 0;
  renderer.setAnimationLoop(now => {
    const dt = clamp((now-last)/1000,0,.09);
    last = now;
    const d = Number(state.mode===1), n = Number(state.mode===2);
    if (state.paused && !dirty && !walking && Math.abs(d-dusk)+Math.abs(n-night)<.0001) return;
    if (!state.paused) time += dt;
    const blend = state.reduced ? 1 : 1 - Math.exp(-dt*4.2);
    dusk += (d-dusk)*blend;
    night += (n-night)*blend;
    updateView(dt);
    light(camera,walking,time,dusk,night);
    renderer.render(scene,camera);
    if (!canvas.dataset.ready) canvas.dataset.ready = 'true';
    dirty = false;
  });
}

start().catch(error => {
  console.error(error);
  document.querySelector('#error').hidden = false;
});
