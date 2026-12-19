import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { group, box, oval, cylinder, ring, rod, signs, brass, timber } from './model.js';

export function traveller() {
  const model = new T.Group();
  const body = group(model,'Traveller');
  const indigo = 0x175653, jade = 0x287669, hair = 0x221b1c, skin = 0xb7734e;
  cylinder(body,jade,0,.981,0,.207,.531,.84,16);
  cylinder(body,indigo,0,.713,0,.261,.321,.77,16);
  cylinder(body,0xae4a22,0,.866,0,.214,.088,.99,16);
  oval(body,skin,0,1.365,0,.173,.187,.154);
  oval(body,hair,0,1.396,-.049,.184,.19,.149);
  oval(body,hair,0,1.299,-.18,.097,.106,.084);
  const limbs = [];
  for (const s of signs) {
    const arm = group(body,'Arm',s*.21,1.161,0);
    arm.rotation.z = s*.142;
    cylinder(arm,jade,0,-.22,0,.079,.477,.83);
    oval(arm,skin,0,-.495,0,.058,.083,.06);
    const leg = group(body,'Leg',s*.105,.713,0);
    cylinder(leg,0x283136,0,-.29,0,.082,.599,1.14);
    oval(leg,timber,0,-.631,.035,.089,.087,.15);
    limbs.push({s,arm,leg});
    oval(body,hair,s*.059,1.37,.143,.013,.019,.011);
    rod(body,0x932e1f,[s*.306,1.49,0],[s*.069,1.212,.128],.012);
  }
  const hat = group(body,'Woven conical hat',0,1.461,0);
  cylinder(hat,0xe4ad56,0,.145,0,.42,.29,.015,30);
  for (let i = 0; i < 5; ++i)
    ring(hat,i ? 0xc08b42 : 0x86502b,0,i*.055,0,.416-i*.079,i ? .005 : .014).rotation.x = Math.PI/2;
  box(body,timber,0,1.023,-.202,.312,.314,.123);
  box(body,0xbc7036,0,1.113,-.271,.321,.139,.039);
  box(body,brass,0,1.049,-.296,.052,.072,.015);
  let phase = 0;
  return {
    model,
    animate(dt, speed) {
      phase += dt*speed*4.56;
      const swing = Math.sin(phase)*Math.min(1,speed);
      for (const {s,arm,leg} of limbs) {
        leg.rotation.x = s*swing*.56;
        arm.rotation.x = -s*swing*.52;
      }
      body.position.y = Math.abs(swing)*.052;
    }
  };
}

export async function loadCharacter(file) {
  if (!file || !/\.glb$/i.test(file.name)) throw Error('Choose a self-contained .glb character.');
  const bytes = await file.arrayBuffer();
  const header = new DataView(bytes);
  if (bytes.byteLength < 20 || header.getUint32(0,true) !== 0x46546c67 || header.getUint32(4,true) !== 2)
    throw Error('This file is not a glTF 2.0 binary.');
  const json = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,header.getUint32(12,true))));
  if ([...json.images ?? [], ...json.buffers ?? []].some(item => item.uri && !item.uri.startsWith('data:')))
    throw Error('Embed the textures and buffers in the GLB first.');
  const manager = new T.LoadingManager();
  manager.setURLModifier(url => {
    if (!/^(data:|blob:)/.test(url)) throw Error('External resources are disabled.');
    return url;
  });
  const {scene,animations} = await new GLTFLoader(manager).parseAsync(bytes,'');
  scene.traverse(obj => {
    if (obj.isLight) obj.visible = false;
    if (obj.isMesh) obj.castShadow = obj.receiveShadow = true;
  });
  const bounds = new T.Box3().setFromObject(scene,true);
  const size = bounds.getSize(new T.Vector3());
  if (!Number.isFinite(size.length()) || size.y < 1e-6) throw Error('No character mesh found.');
  const model = new T.Group(), pivot = new T.Group();
  pivot.add(scene);
  pivot.position.set(-(bounds.min.x+bounds.max.x)/2, -bounds.min.y, -(bounds.min.z+bounds.max.z)/2);
  model.add(pivot);
  model.scale.setScalar(1.73/size.y);
  const mixer = new T.AnimationMixer(scene);
  const idle = animations.find(clip => /idle|stand|breath/i.test(clip.name));
  const walk = animations.find(clip => /walk|locomotion|run/i.test(clip.name)) ??
    animations.find(clip => clip !== idle);
  // The controller owns horizontal movement, including for root-motion clips.
  for (const clip of [idle,walk]) {
    if (!clip) continue;
    for (const track of clip.tracks) {
      if (!/(root|hips|pelvis|armature)\.position$/i.test(track.name) || track.getValueSize() !== 3) continue;
      for (let i = 3; i < track.values.length; i+=3) {
        track.values[i] = track.values[0];
        track.values[i+2] = track.values[2];
      }
    }
  }
  let current;
  return {
    model,
    animate(dt,speed) {
      const next = speed > 0 ? walk ?? idle : idle;
      if (next !== current) {
        if (current) mixer.clipAction(current).fadeOut(.16);
        if (next) mixer.clipAction(next).reset().fadeIn(.16).play();
        current = next;
      }
      mixer.update(dt);
    },
    dispose() {
      mixer.stopAllAction();
      mixer.uncacheRoot(scene);
      const textures = new Set();
      scene.traverse(obj => {
        obj.geometry?.dispose();
        for (const m of [obj.material].flat()) if (m) {
          for (const v of Object.values(m)) if (v?.isTexture) textures.add(v);
          m.dispose();
        }
      });
      for (const map of textures) {
        map.dispose();
        map.image?.close?.();
      }
    }
  };
}
