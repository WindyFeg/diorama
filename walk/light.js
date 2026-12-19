import * as T from 'three';
import { Water } from 'three/addons/objects/Water.js';
import { glass, lanternSilk } from './model.js';
import { level } from './navigation.js';
import lime from '../textures/lime.jpg';
import grain from '../textures/grain.jpg';
import mineral from '../textures/mineral.jpg';
import ripples from '../textures/ripples.jpg';
import mist from '../textures/mist.webp';
import backdrop from '../backdrop.glsl';

function haloMap() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(64,64,0,64,64,64);
  for (const [t,a] of [[0,1],[.13,.64],[.29,.28],[.5,.09],[1,0]])
    gradient.addColorStop(t,`rgba(255,255,255,${a})`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0,0,128,128);
  return new T.CanvasTexture(canvas);
}

function skyQuad(clouds) {
  const material = new T.ShaderMaterial({
    depthTest:false, depthWrite:false,
    uniforms: {
      mist:{value:clouds}, resolution:{value:new T.Vector2()}, center:{value:new T.Vector2()},
      time:{value:0}, scale:{value:1}, dusk:{value:0}, night:{value:0},
      street:{value:false}, horizon:{value:.5}, heading:{value:0}
    },
    vertexShader:`varying vec2 vUv;
      void main(){vUv=uv; gl_Position=vec4(position.xy,1.,1.);}`,
    fragmentShader:backdrop
  });
  const sky = new T.Mesh(new T.PlaneGeometry(2,2),material);
  sky.frustumCulled = false;
  sky.renderOrder = -10;
  return sky;
}

export async function lighting(scene, {root, surface, boats}, actor) {
  const loader = new T.TextureLoader();
  const textures = {};
  await Promise.all(Object.entries({lime,grain,mineral,ripples,mist}).map(async ([key,url]) => {
    const tex = textures[key] = await loader.loadAsync(url);
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.anisotropy = 4;
    if (key !== 'ripples' && key !== 'mist') tex.colorSpace = T.SRGBColorSpace;
  }));
  const sky = skyQuad(textures.mist);
  const ambient = new T.HemisphereLight(0xfff5e1,0xacabb2,1.45);
  const sun = new T.DirectionalLight(0xffe3b2,2.75);
  sun.castShadow = true;
  sun.position.set(11,15,5);
  Object.assign(sun.shadow.camera,{left:-15,right:15,bottom:-15,top:15,near:.1,far:51});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(2048,2048);
  sun.shadow.normalBias=.021;
  sun.shadow.bias=-.00028;
  sun.shadow.radius=2;
  scene.add(sky,ambient,sun);

  const canal = new Water(surface.geometry,{
    textureWidth:768,textureHeight:512,waterNormals:textures.ripples,
    sunDirection:sun.position.clone().normalize(), sunColor:0xffe5bb, waterColor:0x377572,
    distortionScale:1.03, alpha:.92
  });
  canal.position.copy(surface.position);
  canal.rotation.copy(surface.rotation);
  canal.receiveShadow = true;
  canal.material.uniforms.size.value = 11;
  canal.material.transparent = true;
  canal.material.fragmentShader = canal.material.fragmentShader.replace('float rf0 = 0.02;', 'float rf0 = 0.27;');
  surface.removeFromParent();
  scene.add(canal);

  const halo = haloMap();
  const shadow = new T.Mesh(new T.PlaneGeometry(1.27,.93),new T.MeshBasicMaterial({
    map:halo,color:0x241810,transparent:true,opacity:.87,depthWrite:false
  }));
  shadow.position.y=.032;
  shadow.rotation.x=-Math.PI/2;
  actor.add(shadow);
  const glow = new T.SpriteMaterial({map:halo, color:0xff8328, transparent:true,
    blending:T.AdditiveBlending, depthWrite:false});
  const lights = [];
  root.traverse(obj => {
    if (obj.material?.userData.finish) obj.material.map = textures[obj.material.userData.finish];
    if (obj.name === 'Silk lantern') {
      const sprite = new T.Sprite(glow);
      sprite.scale.setScalar(3.15);
      obj.add(sprite);
    }
  });
  for (const xyz of [[-2.94,2.15,4.45],[-3.16,2,-2.21],[6.55,2.11,-2.74],[-6.96,2.46,4],
    [6.52,2.32,-6.82],[-6.83,5.25,4],[6.55,5.73,-6.45],[-6.77,4.11,-6.53]]) {
    const lamp = new T.PointLight(0xff9a3d,0,5.23);
    lamp.position.set(...xyz);
    lights.push(lamp);
    scene.add(lamp);
  }
  const fireflies = new T.BufferGeometry();
  const dust = new Float32Array(3*112);
  for (let i=0;i<dust.length;i+=3) {
    dust[i] = T.MathUtils.randFloatSpread(39);
    dust[i+1] = Math.random()*12;
    dust[i+2] = T.MathUtils.randFloatSpread(39);
  }
  fireflies.setAttribute('position',new T.BufferAttribute(dust,3));
  const points = new T.Points(fireflies,new T.PointsMaterial({map:halo,color:0xffcb65,
    size:.21,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
  scene.add(points);
  const uniforms = sky.material.uniforms;
  const gold = new T.Color(0xffae62), blue = new T.Color(0x8cb7f9), rose = new T.Color(0xf2c5c5);
  const water = canal.material.uniforms;
  return function update(camera, walking, time, dusk, night) {
    const dark = .7*dusk + night;
    const flicker = .98 + .037*Math.sin(time*2.5) + .012*Math.cos(time*8.71);
    ambient.intensity = 1.27 - .91*dark;
    ambient.color.set(0xe6f1ff).lerp(rose,dusk).lerp(blue,night);
    sun.color.set(0xffebcd).lerp(gold,dusk).lerp(blue,night);
    sun.intensity = 2.56 - 1.24*dusk - 2.13*night;
    lights.forEach((lamp,i) => lamp.intensity = (i<3 ? 1.45+dark*12 : 5+dark*5)*flicker);
    lanternSilk.emissiveIntensity = (.37+dark*3.84)*flicker;
    glass.emissiveIntensity = .082+dark*.92;
    glow.opacity = (.21+dark*.99)*flicker;
    points.material.opacity = .58+dark*.41;
    points.position.y = .42*Math.sin(time*.59);
    points.rotation.y = time*.021;
    // Continue the canal to the horizon only while walking.
    canal.scale.setScalar(walking ? 18 : 1);
    water.time.value = time*.46;
    water.sunColor.value.copy(sun.color).multiplyScalar(.79-.61*dark);
    water.waterColor.value.set(0x42776c).multiplyScalar(1-.83*dark);
    boats.forEach((boat,i) => {
      boat.position.y = level+.015+.031*Math.sin(time*1.37+i*2);
      boat.rotation.order = 'YXZ';
      boat.rotation.x = .014*Math.cos(time*1.7+i);
      boat.rotation.z = .03*Math.sin(time*1.84-i*3);
    });
    const direction = camera.getWorldDirection(new T.Vector3());
    const h = Math.tan(camera.fov * Math.PI/360);
    uniforms.resolution.value.set(innerWidth, innerHeight);
    uniforms.center.value.y = -(camera.view?.offsetY ?? 0);
    uniforms.scale.value = innerHeight/(2*h*camera.position.length()*28);
    uniforms.time.value = time;
    uniforms.dusk.value = dusk;
    uniforms.night.value = night;
    uniforms.street.value = walking;
    uniforms.horizon.value = .5-direction.y/(2*h);
    uniforms.heading.value = Math.atan2(direction.x, -direction.z);
  };
}
