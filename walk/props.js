import {
  PI, signs, group, box, cylinder, oval, ring, rod, tube, rand, pick,
  leaf, moss, clay, iron, timber, dark, wood, brass, cap, lanternSilk
} from './model.js';

export function lantern(parent, x, y, z, anchor) {
  const lamp = group(parent, 'Silk lantern', x, y, z, 0, anchor);
  const r = anchor ? Math.min(.34, lamp.userData.samBounds[2] / 55) : .24;
  cylinder(lamp, iron, 0, .31, 0, .016, .62);
  oval(lamp, lanternSilk, 0, 0, 0, r, r*1.13, r);
  for (let i = 0; i < 6; i++) {
    const rib = ring(lamp, 0x993e16, 0, 0, 0, r, .008);
    rib.scale.y = 1.13;
    rib.rotation.y = i * PI / 6;
  }
  for (const s of signs) {
    const end = r * s * 1.08;
    cylinder(lamp, timber, 0, end, 0, r*.39, .075);
    cylinder(lamp, brass, 0, end + .03, 0, r*.42, .022);
  }
  cylinder(lamp, 0xb03113, 0, -r-.18, 0, .041, .19, .46);
  oval(lamp, brass, 0, -r-.08, 0, .037, .04, .037);
}

export function leaves(parent, x, y, z, size, n = 12) {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4, d = rand(.13,.85) * size;
    const blade = oval(parent, pick(leaf), x + Math.sin(a)*d, y + size - d, z + Math.cos(a)*d,
      .24*size, .1*size, rand(.44,.82)*size, true);
    blade.rotation.set((d/size-.65)*2.4, a, rand(-.5,.5), 'YXZ');
  }
}

export function pot(parent, x, y, z, size, anchor, nav) {
  const g = group(parent, 'Potted palm', x, y, z, 0, anchor);
  const body = cylinder(g, pick(clay), 0, size*.72, 0, size*.74, size*1.44, 1.29, 14);
  cylinder(g, timber, 0, size*1.44, 0, size*.89, .02);
  cylinder(g, pick(clay), 0, size*1.32, 0, size*1.04, .09, 1, 14);
  if (nav) nav.block(body);
  leaves(g, 0, size*1.52, 0, size*1.25, 19);
  for (let i = 0; i < 7; ++i) {
    const branch = group(g, 'Frond', 0, size*1.46, 0, i*2.4);
    const h = size*rand(1.1, 2.4);
    rod(branch, moss, [0,0,0], [0,h,size*.34], .019);
    oval(branch, pick(leaf), 0, h, size*.35, size*.24, h*.56, size*.1, true).rotation.x = .44;
  }
}

export function courtyardTree(parent,nav) {
  const tree = group(parent,'Courtyard fig',-9.86,0,-3.84,0,[373,159]);
  nav.block(rod(tree,timber,[0,0,0],[.059,4.72,0],.122,.56));
  for (let i=0; i<9; i++) {
    const x = Math.sin(2.4*i)*.64, z = Math.cos(2.4*i)*.88, y = rand(4.93,5.98);
    rod(tree,dark,[0,3.67+i*.1,0],[x,y,z],.064,.27);
    leaves(tree,x,y,z,.679,29);
  }
}

export function vines(parent, x, y, z, width, length, anchor) {
  const g = group(parent, 'Trailing vines', x,y,z,0,anchor);
  for (let i = 0; i < width*9; ++i) {
    const u = rand(-width*.5, width*.5);
    const height = rand(.14,1) * length;
    tube(g, moss, [[u,0,-.13], [u,.08,0], [u+.045,-height*.45,.1], [u,-height,.08]], .011, 7);
    for (let j = -.04; j < height; j += .087) {
      oval(g, pick(leaf), u+rand(-.064,.096), -j, .11+rand(-.045,.045), .074,.1,.024,true)
        .rotation.set(rand(-.72,.2), rand(-1,1), rand(-1,1));
    }
  }
}

export function roots(parent, x, y, z, height, corner = false) {
  const g = group(parent, 'Exposed fig roots', x,y,z);
  for (let i = 0; i < 10; ++i) {
    const offset = rand(-1,1)*(corner ? .53 : 1.18);
    const end = height*(corner ? 1.09 : rand(.65,1.26));
    const path = [0,.15,.35,.54,.75,1].map(t => {
      const u = t*(offset*t+.12*Math.sin(i+9*t));
      return [u,-end*t,.048+.033*Math.cos(i*.3+t*11)-(corner ? Math.abs(u) : 0)];
    });
    tube(g, pick([timber,dark]),path,rand(.008,.029),14);
  }
}

export function bicycle(parent, x, z, nav) {
  const g = group(parent, 'Roadster bicycle', x,0,z,0,[724,443]);
  const r = .32;
  for (const s of signs) {
    const wheel = group(g, 'Spoked wheel', s*.56, r+.028, 0,0,s < 0 ? [698,478] : null);
    ring(wheel, 0x281f19, 0,0,0,r,.031);
    ring(wheel, cap, 0,0,0,r-.031,.009);
    for (let i = 0; i < 10; i++) {
      const u = Math.cos(i*PI/10)*r, v = Math.sin(i*PI/10)*r;
      rod(wheel, iron, [-u,-v,0], [u,v,0], .005);
    }
    oval(wheel, brass, 0,0,0, .05,.05,.05);
    tube(wheel,iron,Array.from({length:9},(_,j) =>
      [.374*Math.cos(j*.32+.28),.374*Math.sin(j*.32+.28),0]),.021);
    rod(g,iron,[-.03,.33,.07*s],[.052*s-.03,.33+.134*s,.07*s],.014);
    box(g,dark,.052*s-.03,.33+.134*s,.137*s,.08,.036,.142);
    rod(g,iron,[-.56,.35+s*.043,.047],[-.03,.33+s*.105,.047],.008);
  }
  const a = [-.56,.35,0], b = [.56,.35,0], c = [-.03,.33,0],
    seat = [-.18,.88,0], bar = [.43,.88,0];
  for (const [p,q] of [[a,c],[a,seat],[seat,c],[seat,bar],[c,bar],[bar,b],[bar,[.39,1.06,0]]])
    rod(g, 0x813c22, p, q, .026);
  ring(g, iron, -.03,.33,.046,.105,.019);
  oval(g, dark, -.18,.92,0, .14,.052,.1);
  tube(g, iron, [[.24,1.1,-.28],[.39,1.06,0],[.24,1.1,.28]], .02);
  box(g,timber,-.56,.75,0,.45,.045,.26);
  rod(g,iron,a,[-.72,.75,0],.017);
  rod(g,iron,c,[-.143,0,-.176],.016);
  nav.block(g);
}

export function crate(parent, x, y, z, nav, anchor) {
  const c = group(parent, 'Slatted crate', x,y,z,rand(-.08,.08),anchor);
  nav.block(box(c, dark, 0,.29,0,.69,.58,.57));
  for (const s of signs) {
    for (let i = 0; i < 4; i++) {
      box(c, wood, 0,.085+i*.14,s*.29,.7,.13,.025);
      box(c, wood, s*.35,.085+i*.14,0,.025,.13,.57);
    }
    box(c, timber, 0,.295,s*.318,.82,.079,.03).rotation.z = .62;
  }
  for (let i = 0; i < 5; i++) box(c, wood, -.28+i*.14,.59,0,.133,.03,.57);
}

export function table(parent, x, y, z, nav) {
  const g = group(parent, 'Tea table', x,y,z);
  nav.block(cylinder(g, wood, 0,.72,0,.57,.076,1,20));
  cylinder(g, dark, 0,.36,0,.097,.72,1.29);
  cylinder(g, dark, 0,.04,0,.34,.08);
  oval(g, 0x46706a, .1,.88,.04,.136,.117,.136);
  cylinder(g, brass, .1,1,.04,.068,.035);
  ring(g, 0x46706a, .22,.91,.04,.079,.018);
  rod(g, 0x46706a, [-.01,.88,.04],[-.13,.96,.04],.04,.63);
  for (const s of signs) {
    cylinder(g, cap, 0,.81,s*.29,.043,.1,1.24);
    const seat = group(g, 'Stool', 0,0,s*.91);
    nav.block(cylinder(seat, timber, 0,.45,0,.24,.06));
    for (let j = 0; j < 3; j++) {
      const a = j*PI*2/3;
      cylinder(seat, wood, .15*Math.sin(a),.21,.15*Math.cos(a),.035,.42);
    }
  }
}

export function daybed(parent, x, nav) {
  const g = group(parent,'Carved daybed',x,0,.22);
  for (const s of signs) {
    for (const end of signs) {
      const h = end < 0 ? .94 : .66;
      box(g,dark,s*.637,h/2,end*1.02,.086,h,.086);
      oval(g,brass,s*.637,h,end*1.02,.062,.045,.062);
    }
    box(g,timber,0,s < 0 ? .69 : .48,s*1.02,1.26,s < 0 ? .4 : .18,.064);
    box(g,timber,s*.632,.36,0,.084,.17,2.03);
  }
  nav.block(box(g,wood,0,.41,0,1.34,.134,2.09));
  box(g,0xdfc9a1,0,.52,0,1.24,.123,1.97);
  cylinder(g,0x548e83,0,.683,-.725,.122,1.17,1,18).rotation.z = PI/2;
  box(g,0x923d2c,0,.606,.456,1.28,.047,.986);
  for (const z of [.033,.084,.826,.887]) box(g,0xf0b763,0,.632,z,1.28,.009,.017);
}

export function crockery(parent, x, nav) {
  const g = group(parent,'Pottery shelves', x,0,0,-Math.sign(x)*PI/2);
  for (const s of signs) nav.block(box(g,timber,s*.93,1.07,0,.084,2.14,.39));
  for (let i = 0; i < 4; i++) {
    const y = i*.55+.26;
    nav.block(box(g,wood,0,y,0,1.92,.07,.45));
    for (let j = -2; j <= 2; j++) {
      const vase = group(g,'Glazed jar',j*.34,y+.041,rand(-.038,.038));
      const mat = pick([0x4e8481,0x356779,0xe4d1aa,0x8d452c]);
      const h = rand(.095,.147);
      oval(vase, mat,0,h,0,.118,h,.118);
      cylinder(vase,mat,0,h*2,0,.056,.126,1.18);
      cylinder(vase,brass,0,h*2+.063,0,.072,.015);
    }
  }
}

export function poles(parent, nav) {
  const line = group(parent, 'Canal power lines');
  const ends = [[-2.18, 1.58, [441,242]], [2.54,-3.88,[638,167]], [-2.13,-8.58]];
  for (const [x,z,anchor] of ends) {
    const pole = group(line, 'Utility pole', x,0,z,0,anchor);
    nav.block(cylinder(pole, timber, 0,3.38,0,.105,6.76,.72));
    cylinder(pole, iron, 0,.41,0,.125,.82);
    for (const y of [5.81,6.35]) {
      box(pole, dark, 0,y,0,1.34,.066,.088);
      for (const s of signs) {
        cylinder(pole, cap, s*.54,y+.076,0,.054,.098);
        cylinder(pole, iron, s*.54,y+.144,0,.066,.029);
      }
    }
  }
  for (let i = 1; i < ends.length; i++) {
    const [x,z] = ends[i-1], [u,v] = ends[i];
    for (const s of signs) for (const y of [5.96,6.5]) {
      tube(line, iron, [[x+s*.54,y,z],[(x+u)/2+s*.54,y-.45,(z+v)/2],[u+s*.54,y,v]], .011);
    }
  }
}
