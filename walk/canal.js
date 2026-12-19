import * as T from 'three';
import {
  PI, signs, group, region, fromPhoto, box, cylinder, oval, mesh, ring, rod, tube, pick, rand,
  stone, dark, timber, wood, bamboo, clay, iron, brick, paving, water, leaf, moss
} from './model.js';
import { banks, bridge, bridgeHeight, level } from './navigation.js';
import { roots, leaves, poles, courtyardTree } from './props.js';
import { buildings } from './houses.js';

function quay(parent, rect, id) {
  const [l,r,b,f] = rect;
  const w = r-l, d = f-b;
  const g = group(parent, id, (l+r)/2,0,(b+f)/2);
  box(g, dark,0,-.797,0,w,1.43,d);
  const nx = Math.ceil(w/.924), nz = Math.ceil(d/.615);
  for (let i = 0; i < nx; ++i) for (let j = 0; j < nz; ++j) {
    const tile = box(g,pick(paving),(i+.5)*w/nx-w/2,-.063,(j+.5)*d/nz-d/2,
      w/nx-.014,.121+rand(-.012,.012),d/nz-.014);
    tile.rotation.y = rand(-.01,.01);
  }
  for (const s of signs) {
    masonry(g,0,0,s*d/2,w,.36,4,s < 0 ? PI : 0);
    masonry(g,s*w/2,0,0,d,.36,4,s*PI/2);
  }
  const edge = rect === banks[0] ? group(g,'Canal edge',w/2,0,0,PI/2) : group(g,'Canal edge',0,0,d/2);
  const length = rect === banks[0] ? d : w;
  for (let i=0; i<length*6; i++)
    oval(edge,moss,rand(-length/2,length/2),level+rand(.015,.128),.078,rand(.056,.24),rand(.024,.123),.046,true);
}

function masonry(parent, x, y, z, w, h, rows, yaw) {
  const wall = group(parent,'Hand laid quay stones',x,y,z,yaw);
  const count = Math.ceil(w/.825);
  for (let i = 0; i < rows; ++i) {
    let u = -w/2;
    for (let j = 0; j < count; ++j) {
      const width = j === count-1 ? w/2-u : (w/2-u)/(count-j)*rand(.68,1.31);
      box(wall,pick(brick),u+width/2,-h*(i+.5),-.045,width-.021,h-.014,rand(.18,.27));
      u += width;
    }
  }
}

function foundation(parent) {
  const g = group(parent, 'Cutaway riverbed');
  const [l,,b,f] = banks[0], [,r] = banks[1];
  const w = r-l, d = f-b;
  box(g,0x594535,(l+r)/2,-2.236,(b+f)/2,w,1.622,d);
  box(g,paving[1],(l+r)/2,-1.325,(b+f)/2,w,.215,d);
  for (const s of signs) {
    masonry(g,(l+r)/2,-2.42,s < 0 ? b : f,w,.31,2,s < 0 ? PI : 0);
    masonry(g,s < 0 ? l : r,-2.42,(b+f)/2,d,.31,2,s*PI/2);
    const front = group(g,'Sediment strata',(l+r)/2,-1.52,s < 0 ? b : f,s < 0 ? PI : 0);
    const side = group(g,'Sediment strata',s < 0 ? l : r,-1.52,(b+f)/2,s*PI/2);
    for (const cut of [front, side]) {
      for (let i = 0; i < 190; ++i) {
        const x = rand(-9.79,9.79);
        const y = -.29 + Math.sin(x*.63)*.123 + rand(-.47,.28);
        oval(cut,pick(brick),x,y,.007,rand(.033,.185),rand(.025,.11),.058,true);
      }
    }
  }
  // The vertical faces are the exposed sides of the water volume.
  const side = new T.MeshStandardMaterial({ name:'Canal cut', color:0x527761, transparent:true,
    opacity:.54, roughness:.29, side:T.DoubleSide });
  const edges = [[[-1.87,b],[2.28,b]],[[-1.87,f],[r,f]],[[r,-1.82],[r,f]]];
  for (const [[x1,z1],[x2,z2]] of edges) {
    const geo = new T.PlaneGeometry(Math.hypot(x2-x1,z2-z1),.84);
    mesh(g,geo,side,(x1+x2)/2,level-.42,(z1+z2)/2).rotation.y = x1===x2 ? PI/2 : 0;
  }
  for (const [x,z,yaw,anchor] of [[-2.06,f,0,[303,548]],[r,-4.03,PI/2,[[868,472],[861,481]]],
    [-1.86,4.35,PI/2],[7.86,-1.79,0]]) {
    const drain = group(g,'Drain outlet',x,-.563,z,yaw,anchor);
    cylinder(drain,iron,0,0,.195,.163,.51,1,16).rotation.x = PI/2;
    ring(drain,stone,0,0,.45,.163,.036);
    cylinder(drain,0x1b1a14,0,0,.451,.14,.015,1,16).rotation.x = PI/2;
  }
  const beam = group(g,'Buried retaining timber',-8.91,-1.23,f+.098,0,[[157,514],[126,505]]);
  box(beam,dark,0,0,0,2.48,.195,.085);
  for (const s of signs) cylinder(beam,iron,s*.92,0,.049,.052,.034).rotation.x = PI/2;
  for (const [x,y,z,anchor] of [[r,-1.688,-1.88,[765,566]], [r,-1.88,3.19,[[675,599],[666,604]]],
    [5.69,-2.15,f,[444,636]], [r,-2.51,6.93,[597,663]]])
    fromPhoto(oval(g,pick(brick),x,y,z,.192,.127,.158,true),anchor);

  // The exposed underwater slice contains discarded pots, a plank and cobbles.
  for (const [x,z,tilt,anchor] of [[7.47,f-.27,.48,[[477,602],[472,609]]],[r-.27,6.66,1.37,[580,608]]]) {
    const jar = group(g,'Sunken earthenware',x,-1.014,z,rand(-PI,PI),anchor);
    jar.rotation.x = tilt;
    oval(jar,clay[0],0,0,0,.235,.28,.235);
    cylinder(jar,clay[1],0,.271,0,.117,.142,1.19,15);
    ring(jar,clay[3],0,.342,0,.132,.032).rotation.x = PI/2;
    cylinder(jar,dark,0,.343,0,.123,.014);
  }
  fromPhoto(box(g,timber,5.34,-.97,f-.226,.862,.129,.292),[[430,594],[431,602]]).rotation.z = -.36;
  for (const [u,v] of [[391,583],[500,623],[607,610],[658,568],[640,585]]) {
    const a = (u-512)/20.5;
    const x = Math.min(r-.14,f-.14+a);
    fromPhoto(oval(g,pick(brick),x,-1.063,x-a,.287,.252,.246,true),[u,v]);
  }
}

function footbridge(parent, nav) {
  const { start,end,z,width } = bridge;
  const g = group(parent,'Arched crossing',0,0,z);
  const step = (end-start)/24;
  for (let i = 0; i < 24; i++) {
    const x = start + step*i;
    const y = bridgeHeight(x), dy = bridgeHeight(x+step) - y;
    box(g,pick([timber,wood,wood]),x+.5*step,y+dy*.5-.058,0,
      Math.hypot(step,dy)-.007,.116,width).rotation.z = Math.atan2(dy,step);
  }
  for (const s of signs) {
    const edge = s*width*.47;
    for (const h of [-.195,.46,.91]) {
      const path = [];
      for (let i = 0; i <= 8; i++) {
        const x = start+3*i*step;
        path.push([x,bridgeHeight(x)+h,edge]);
      }
      tube(g,h < 0 ? dark : timber,path,h < 0 ? .135 : .054,22);
    }
    for (let i = 0; i <= 6; i++) {
      const x = start+4*i*step, y = bridgeHeight(x);
      nav.block(box(g,dark,x,y+.388,edge,.128,1.354,.128));
      box(g,bamboo,x,y+1.071,edge,.165,.062,.165);
    }
  }
}

// Inverse of the reference isometric projection, in metres at water level.
function onWater([u,v,w,h]) {
  const a = (u+w*.5-512)/20.5, b = (v+h*.5-426)/9.1;
  return [(a+b)/2,(b-a)/2];
}

function boat(parent, name, anchor, yaw, maxZ) {
  const bounds = region(...anchor);
  const [cx,cz] = onWater(bounds);
  const x = Math.max(-.76,cx), z = Math.max(maxZ,cz);
  const g = group(parent,name,x,level+.019,z,yaw,anchor);
  const length = T.MathUtils.clamp(Math.hypot(bounds[2],bounds[3])/29,3.18,4.94);
  const beam = length*.133;
  function at(t,s,k) {
    const half = (.051 + .949*(1-Math.pow(Math.abs(t),1.84))) * beam;
    return [s*half*(.53+.47*k), -.21 + .602*k + .267*t*t, t*length*.5];
  }
  // Each plank is a closed strip; the boat remains hollow from above.
  for (let j = 0; j < 4; ++j) {
    const strake = group(g,j === 3 ? 'Gunwales' : 'Hull strake');
    for (const s of signs) {
      const vertices = [], indices = [];
      for (let i = 0; i <= 18; i++) {
        const t = i/9-1;
        for (const [k, offset] of [[0,0],[1,0],[1,-.052],[0,-.052]]) {
          const p = at(t,s,(j+k)/4);
          p[0] += s*offset;
          vertices.push(...p);
        }
        if (i === 18) break;
        for (let k = 0; k < 4; k++) {
          const q = i*4+k, r = i*4+(k+1)%4;
          indices.push(q,r,q+4,r,r+4,q+4);
        }
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(vertices,3));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      const mat = [0x442f22,0x815438,0x583425,0x98633d][j];
      mesh(strake,geo,mat).material.side = T.DoubleSide;
      if (j === 3) {
        const edge = Array.from({length:13}, (_,i) => at(i/6-1,s,1));
        tube(strake,wood,edge,.043,24);
      }
    }
  }
  const keel = group(g,'Keel and bottom planking');
  for (let i = -8; i <= 8; i++) {
    const t = i/9;
    const [r,y,z] = at(t,1,.42);
    const [base,h] = at(t,1,0);
    box(keel,dark,0,h,z,base*2,.081,length/18+.021);
    box(g,timber,0,y,z,r*2,.065,length/18-.004);
    if (i%2 === 0) for (const s of signs)
      rod(g,dark,at(t,s,.13),at(t,s,.914),.034);
  }
  for (const t of [-.8,-.44,.045,.51,.824]) {
    const [r,y,z] = at(t,1,.87);
    box(g,wood,0,y,z,r*2,.058,length*.067);
  }
  for (const s of signs) {
    const stem = rod(g,dark,at(s,0,.03),at(s,0,1.17),.063);
    if (s < 0 && name === 'Ferry') fromPhoto(stem,[610,359]);
    rod(keel,dark,at(s,0,0),at(.89*s,0,0),.089);
  }
  const oar = group(g,'Bamboo oar',0,0,0,0,name === 'Sampan • east' ? [575,528] : null);
  rod(oar,bamboo,[-.3,.489,-1.21],[.39,.483,1.29],.029);
  oval(oar,wood,.43,.483,1.39,.119,.032,.387).rotation.y = .27;
  return g;
}

function riverGarden(parent, x, z, anchor) {
  const g = group(parent,'Water lilies',x,level+.019,z,0,anchor);
  for (let i = 0; i < 17; i++) {
    const u = rand(-.78,.78), v = rand(-.46,.46);
    const r = rand(.092,.202);
    cylinder(g,pick(leaf),u,rand(0,.042),v,r,.019,1,9).rotation.z=rand(-.1,.1);
    if (i%6) continue;
    for (let j = 0; j < 8; j++) {
      const a = j*PI/4;
      oval(g,0xffddc7,u+.05*Math.sin(a),.112,v+.05*Math.cos(a),.034,.079,.03,true)
        .rotation.set(.85,a,0,'YXZ');
    }
    oval(g,0xf0b547,u,.134,v,.046,.043,.046);
  }
}

export function town(nav) {
  T.MathUtils.seededRandom(397);
  const root = new T.Group();
  root.name = 'Hoi An';
  const land = group(root,'Old town');
  foundation(land);
  quay(land,banks[0],'West quay');
  quay(land,banks[1],'East quay');
  buildings(land,nav);
  footbridge(land,nav);
  poles(land,nav);
  courtyardTree(land,nav);
  for (const [x,z,ry,anchor] of [[-5.1,9.49,0],[-8.54,9.49,0],[9.1,-1.78,0],[10.27,-3.6,PI/2],
    [-2.45,9.43,0,[[280,490],[269,498]]],[-1.887,7.69,PI/2,[[307,482],[313,464]]]]) {
    const plant = group(land,'Bank plants',x,.026,z,ry,anchor);
    roots(plant,0,0,0,1.92);
    leaves(plant,0,0,0,.46,19);
    for (let i = 0; i < 6; i++)
      leaves(plant,rand(-.79,.79),0,rand(-.14,.037),rand(.118,.24),8);
  }
  for (const [x,z,anchor] of [[1.36,8.18,[364,514]],[1.72,6.85,[401,504]],
    [8.84,.49,[684,512]],[-1.34,1.69,[404,426]],[1.39,-3.51],[3.9,8.7]])
    riverGarden(land,x,z,anchor);
  const bucket = group(land,'Quayside bucket',3.117,0,-2.069,0,[611,439]);
  nav.block(cylinder(bucket,timber,0,.212,0,.201,.424,1.19,15));
  for (const s of signs) ring(bucket,iron,0,.212+s*.153,0,.222+s*.016,.018).rotation.x = PI/2;
  cylinder(bucket,dark,0,.422,0,.196,.009);
  tube(bucket,iron,[[-.229,.359,0],[-.145,.613,0],[.145,.613,0],[.229,.359,0]],.015);
  for (const anchor of [[538,372],[544,389],[475,402],[466,422],[499,425],[596,439],
    [615,492],[379,531],[672,530],[637,552],[552,565]]) {
    const bounds = region(...anchor);
    const [x,z] = onWater(bounds);
    const chip = group(land,'Driftwood',Math.max(-1.67,x),level+.018,z,rand(-.45,1.4),anchor);
    box(chip,pick([wood,bamboo,timber]),0,0,0,bounds[2]/39,.051,bounds[3]/39);
  }
  for (let i = 0; i < 85; i++) {
    const x = rand(-1.59,10.12), z = rand(-1.56,9.17);
    if (i%4===0) leaves(land,x,-1.18,z,.35,6);
    oval(land,pick([...brick,...clay]),x,-1.14,z,rand(.094,.43),rand(.1,.31),rand(.12,.38),true);
  }
  const boats = [
    boat(root,'Sampan • west',[407,466],-.035,3.8),
    boat(root,'Sampan • east',[593,497],1.29,1.84),
    boat(root,'Ferry',[592,381],.24,-2.62)
  ];
  for (const [x,z,index,tip] of [[-1.72,6.78,0,2.44],[-1.72,2.36,0,-2.44],[-1.72,-3.85,2,-1.58]]) {
    const post = group(land,'Mooring bollard',x,0,z);
    cylinder(post,timber,0,-.397,0,.098,1.512);
    for (let i = 0; i < 4; ++i) ring(post,bamboo,0,.16+.037*i,0,.101,.019).rotation.x=PI/2;
    const end = boats[index].localToWorld(new T.Vector3(0,.622,tip));
    tube(land,bamboo,[[x,.246,z],[(end.x+x)/2,.053,(end.z+z)/2],end.toArray()],.017);
  }
  const surface = mesh(root,new T.PlaneGeometry(12.12,19.8),water,4.19,level,-.45);
  surface.name = 'Canal surface';
  // These regions are reflections of the pole and facades, not solid objects.
  fromPhoto(surface,[[505,479],[490,471],[531,414]]);
  surface.rotation.x = -PI/2;
  // Include projecting trim at eye level without blocking the path underneath it.
  const overhangs = new Set(['Silk lantern','Lattice window','Slatted awning','Trailing vines']);
  land.traverse(obj => {
    if (overhangs.has(obj.name)) nav.block(obj,true);
  });
  return {root, land, boats, surface};
}
