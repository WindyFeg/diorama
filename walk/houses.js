import * as T from 'three';
import {
  PI, signs, group, fromPhoto, box, cylinder, mesh, rod, tube, ring, oval, pick, rand,
  plaster, plasterShade, stone, cap, timber, dark, wood, brass, glass, iron, clay, moss
} from './model.js';
import { storey, stair } from './navigation.js';
import { lantern, vines, roots, leaves, pot, table, crate, bicycle, crockery, daybed } from './props.js';

function fanlight(parent, height, r) {
  const arch = group(parent,'Stone arch and fanlight',0,height,.124);
  mesh(arch,new T.CircleGeometry(r,24,0,PI),glass);
  for (let i=0; i<9; i++) {
    const angle = (i+.5)*PI/9, x = Math.cos(angle), y = Math.sin(angle);
    rod(arch,dark,[0,0,.022],[x*r,y*r,.022],.016);
    box(arch,i === 4 ? cap : stone,x*(r+.063),y*(r+.063),.034,(r+.08)*.356,.14,.155)
      .rotation.z = angle-PI/2;
  }
  return arch;
}

function windowFrame(parent, x, y, width, anchor, arched = false, awning = false) {
  const w = width / 2;
  const h = arched ? 1.43 : 1.57;
  const g = group(parent, 'Lattice window', x, y, 0, 0, anchor);
  for (const s of signs) {
    const screen = group(g,s < 0 ? 'Inside screen' : 'Street screen',0,0,s < 0 ? -.18 : 0,s < 0 ? PI : 0);
    box(screen, dark, 0,h/2,.034,width+.1,h+.1,.095);
    box(screen, glass, 0,h/2,.092,width-.07,h-.04,.026);
    for (let i = -2; i <= 2; i++) box(screen, timber, i*width/5,h/2,.122,.035,h,.046);
    for (const t of [.17,.5,.81]) box(screen, timber, 0,h*t,.119,width,.046,.04);
    const shutter = group(g, 'Louvred shutter', s*w,0,.13,-s*.31);
    const u = s*width*.192;
    box(shutter, dark, u,h/2,0,width*.38,h,.068);
    for (let j = 0; j < 12; ++j) {
      box(shutter, timber, u,.101+j*(h-.2)/11,.048,width*.31,.081,.038).rotation.x = .32;
    }
    for (const k of [.2,.8]) box(shutter, iron, u,h*k,.088,width*.3,.035,.025);
  }
  box(g, stone, 0,-.056,.074,width+.34,.139,.28);
  if (arched) fanlight(g,h,w);
  else if (awning) {
    const roof = group(g, 'Window hood', 0,h+.29,0);
    canopy(roof, width+.45, .48);
  } else box(g, timber, 0,h+.059,.06,width+.28,.109,.23);
}

function brickScreen(parent, x) {
  const g = group(parent,'Pierced brick screen',x,.76,0,0,[[886,376],[890,349]]);
  box(g,dark,0,.735,.016,.87,1.47,.043);
  for (let i=0; i<=10; i++) {
    box(g,pick(clay),0,.147*i,.069,.9,.052,.13);
    for (let j=-2; j<=2; j++)
      box(g,pick(clay),.175*j+.048*(i%2),.147*i+.074,.065,.088,.104,.12);
  }
  for (const y of [-.075,1.61]) box(g,stone,0,y,.082,1.07,.14,.29);
  canopy(group(g,'Tile hood',0,1.78),1.18,.38);
}

function canopy(parent, w, depth) {
  const cover = group(parent, 'Slatted awning');
  cover.rotation.x = .26;
  box(cover, dark, 0,0,depth/2,w,.07,depth);
  const n = Math.round(w/.205);
  for (let i = 0; i < n; ++i) {
    const x = (i+.5)*w/n - w/2;
    box(cover, pick([timber,wood,timber,dark]),x,.047,depth/2,w/n-.012,.051,depth*rand(.98,1.034));
  }
  for (const s of signs)
    rod(parent, timber, [s*w*.38,-.36,0],[s*w*.38,-depth*.245,depth*.83],.052);
}

function doorway(parent, x, nav, anchor) {
  const door = group(parent, 'Open double doors', x,0,0,0,anchor);
  for (const s of signs) {
    box(door, timber, s*.79,1.18,0,.13,2.36,.28);
    const panel = group(door, 'Panelled door', s*.74,0,-.12,-s*1.53);
    nav.block(box(panel, dark, -s*.353,1.16,0,.706,2.32,.061));
    for (const h of [.45,1.25,1.96]) {
      for (const side of signs) box(panel, timber, -s*.353,h,side*.037,.543,.53,.036);
    }
    for (const side of signs) ring(panel, brass, -s*.54,1.13,side*.089,.072,.014);
  }
  box(door, dark, 0,2.42,.02,1.84,.18,.33);
  box(door, glass, 0,2.62,.038,1.56,.24,.09);
  for (let i = -4; i <= 4; i++) box(door, timber, i*.17,2.62,.113,.035,.25,.05);
  box(door, timber, 0,2.78,.02,1.79,.11,.26);
  box(door, stone, 0,.045,.01,1.65,.09,.39);
}

function wall(parent, w, mat, nav, entrance = null, anchor) {
  function panel(x, width) {
    nav.block(box(parent, mat, x,storey/2,-.091,width,storey,.182));
    box(parent, stone, x,.154,-.077,width,.306,.236);
  }
  if (entrance === null) panel(0,w);
  else {
    const l = entrance-.78, r = entrance+.78;
    panel((l-w/2)/2,l+w/2);
    panel((r+w/2)/2,w/2-r);
    nav.block(box(parent, mat, entrance,(storey+2.39)/2,-.091,1.56,storey-2.39,.182));
    doorway(parent, entrance, nav,anchor);
  }
  box(parent, stone, 0,storey-.135,-.048,w+.08,.19,.28);
  box(parent, cap, 0,storey-.029,-.042,w+.14,.07,.335);
}

function gable(parent, depth, rise, ventRef, rectangular) {
  const shape = new T.Shape();
  shape.moveTo(-depth/2-.16,0);
  shape.lineTo(0,rise);
  shape.lineTo(depth/2+.16,0);
  shape.closePath();
  const geo = new T.ExtrudeGeometry(shape,{depth:.16,bevelEnabled:false});
  mesh(parent, geo, plaster, 0,0,-.16);
  const vent = group(parent, 'Attic vent', 0,rise*.37,.042,0,ventRef);
  if (rectangular) {
    box(vent,dark,0,0,0,.46,.73,.106);
    for (const s of signs) box(vent,stone,0,s*.38,.02,.55,.085,.132);
    for (let i=-2; i<=2; i++) box(vent,timber,i*.085,0,.061,.028,.678,.047);
    return;
  }
  cylinder(vent, dark, 0,0,0,.299,.066,1,24).rotation.x = PI/2;
  ring(vent, cap, 0,0,.02,.341,.052);
  for (let i = -2; i <= 2; i++) box(vent, timber, 0,.105*i,.05,.55-.04*Math.abs(i),.041,.043);
}

function tileRoof(parent, w, depth, height, anchor) {
  const g = group(parent, 'Double pitch tiled roof', 0,height,0,0,anchor);
  const inn = parent.name === 'Riverside inn', tea = parent.name === 'Tea house';
  const merchant = parent.name === 'Merchant house';
  const rise = depth*.28, run = depth/2 + .54, length = Math.hypot(run,rise+.15);
  const width = height === storey ? w-.14 : w+.51;
  const cols = Math.round(width/.215), rows = Math.round(length/.33);
  for (const s of signs) {
    const end = group(g, 'Gable', s*w/2,0,0,s*PI/2);
    let ventRef;
    if (s < 0 && inn) {
      fromPhoto(end,[[211,164],[155,186],[172,198],[213,208]]);
      ventRef = [206,196];
    }
    if (s > 0 && tea) ventRef = [867,203];
    if (s < 0 && merchant) ventRef = [441,147];
    gable(end,depth,rise,ventRef,merchant);
    const slope = group(g, 'Fired tile slope',0,rise,0,s < 0 ? PI : 0);
    slope.rotation.order = 'YXZ';
    slope.rotation.x = Math.atan2(rise+.15,run);
    box(slope, timber, 0,-.038,length/2,width,.176,length);
    for (let i = 0; i < cols; ++i) {
      const x = (i+.5)*width/cols - width/2;
      for (let j = 0; j < rows; j++) {
        const tile = cylinder(slope, pick(clay), x,.061,(j+.5)*length/rows, width/cols*.516,
          length/rows+.022,.87,8);
        tile.rotation.x = PI/2;
      }
      if (i%2 === 0) box(slope, dark, x,-.16,length-.36,.123,.15,.8);
    }
    for (const k of signs) {
      box(slope, stone, k*width/2,.052,length/2,.14,.31,length+.14);
      const verge = box(slope, cap, k*width/2,.226,length/2,.17,.058,length+.15);
      const tuft = group(slope,'Ridge moss',k*(width/2-.2),.178,rand(.5,length-.39));
      if (s > 0 && inn && k < 0) fromPhoto(tuft,[272,205]);
      if (s > 0 && inn && k > 0) fromPhoto(verge,[[335,124],[348,138],[422,199]]);
      if (s > 0 && tea && k < 0) fromPhoto(tuft,[706,190]);
      if (s > 0 && tea && k > 0) fromPhoto(verge,[820,217]);
      for (let i = 0; i < 35; i++) {
        const u = -k*rand(0,.32);
        oval(tuft,moss,u,0,rand(-.42,.42),rand(.061,.14),.042,.117,true);
      }
      leaves(tuft,0,.029,0,.119);
    }
    box(slope, stone, 0,-.042,length,width+.25,.166,.093);
  }
  const ridge = group(g,'Capped ridge',0,rise+.11);
  for (let i=0; i<cols; i+=2) {
    const x = width*(i/cols-.5);
    rod(ridge,stone,[x,0,0],[Math.min(x+2*width/cols,width/2),0,0],.187,.91,12);
  }
  for (const s of signs) {
    tube(g, cap, [[s*(width/2-.52),rise+.216,0],[s*width/2,rise+.255,0],
      [s*(width/2+.172),rise+.397,0]],.083);
  }
}

function railing(parent, x, y, z, w, stonework, nav, yaw = 0, anchor) {
  const g = group(parent, stonework ? 'Stone balustrade' : 'Carved timber rail',x,y,z,yaw,anchor);
  const mat = stonework ? stone : timber;
  nav.block(box(g, mat, 0,.92,0,w,.121,.154));
  box(g, mat, 0,.165,0,w,.127,.14);
  const n = Math.round(w/.226);
  for (let i = 0; i <= n; ++i) {
    const u = w*i/n-w/2;
    const post = i % 7 === 0 || i === n;
    if (post) {
      box(g, mat, u,.48,0,.127,.96,.16);
      box(g, stonework ? cap : wood,u,.987,0,.175,.065,.19);
    } else {
      cylinder(g, mat, u,.534,0,stonework ? .069 : .036,.68,1,6);
      if (stonework) {
        cylinder(g, stone, u,.382,0,.09,.26,.44,7);
        cylinder(g, stone, u,.69,0,.04,.29,2.2,7);
      }
    }
  }
}

function cornice(parent, w, depth) {
  const g = group(parent,'Carved eaves',0,2.989,depth || .167,0,depth ? [690,217] : [[543,169],[593,153]]);
  for (const s of signs) box(g,s < 0 ? stone : cap,0,s*.211,0,w+.235,.087,.332);
  box(g,dark,0,0,-.067,w,.368,.127);
  for (let i=0; i<3; i++) {
    const x = (i-1)*w/3;
    for (const s of signs) box(g,stone,x+s*(w/6-.083),0,.056,.159,.399,.171);
    for (let j=-2; j<=2; j++) {
      const u = x+j*(w/3-.19)/5;
      cylinder(g,stone,u,-.088,.054,.084,.179,.46,8);
      cylinder(g,cap,u,.088,.054,.04,.179,2.1,8);
    }
  }
}

function balcony(parent, w, nav, right, depth) {
  const g = group(parent,'Gallery',0,storey,0,0,right ? [737,334] : [357,307]);
  nav.block(box(g, stone, 0,-.118,depth/2,w,.236,depth), true);
  railing(g, 0,0,depth-.073,w-.105,right,nav,0,
    right ? [[716,329],[672,315],[759,337],[652,312]] : [[319,317],[391,293]]);
  for (const s of signs) railing(g, s*(w/2-.076),0,depth/2,depth,right,nav,PI/2);
  for (let j = 0; j <= 3; j++) {
    const x = (j/3-.5)*(w-.28);
    const post = group(g, 'Gallery column',x,0,depth-.15);
    if (!right && j < 2) fromPhoto(post,j ? [332,284] : [298,303]);
    nav.block(box(post, right ? stone : timber, 0,1.6,0,.143,3.2,.143));
    for (const y of [.1,2.93,3.09]) box(post, cap, 0,y,0,.22,.142,.22);
    rod(post, dark, [0,-.19,0],[0,-.91,-depth+.171],.082);
  }
  box(g, dark, 0,3.171,depth/2,w+.28,.2,depth+.19);
  lantern(g, -w*.33,2.58,depth, right ? [660,252] : [316,268]);
  lantern(g, w*.33,2.58,depth, right ? [790,281] : [391,245]);
  vines(g,w*.34,.21,depth,.74,.98);
}

function porch(parent, w, nav) {
  const g = group(parent,'Waterside tea porch');
  for (let i = 0; i < 13; i++) box(g, pick([timber,wood]),0,.042,.087+i*.177,w,.083,.168);
  canopy(group(g,'Porch roof',0,3.27,0,0,[701,374]),w+.46,2.62);
  for (const [x,anchor] of [[-w/2+.14,[629,404]],[-.97,[669,417]],[.97,[754,438]],[w/2-.14]]) {
    nav.block(fromPhoto(box(g, timber,x,1.41,2.14,.147,2.82,.147),anchor));
    box(g, stone,x,.183,2.14,.23,.31,.23);
  }
  for (const s of signs) {
    const x = s*(w*.25+.454);
    railing(g,x,.07,2.14,w*.5-1.13,false,nav,0,s < 0 ? [[647,434],[648,412]] : [777,455]);
    const opening = s < 0 ? 1.32 : 0;
    railing(g,s*(w/2-.14),.07,1.12+opening/2,2.11-opening,false,nav,PI/2,s < 0 ? [646,391] : null);
    const dock = group(g,'Mooring platform',x,0,2.57);
    for (let i=-1; i<=1; i++) box(dock,wood,0,-.047,i*.198,2.09,.092,.19);
    for (const k of signs) {
      cylinder(dock,timber,k*.822,-.62,.16,.089,1.08);
      box(dock,dark,k*.822,-.154,-.077,.14,.134,.81);
    }
  }
  lantern(g, -w*.43,2.02,2.32,[619,378]);
  lantern(g, w*.38,2.02,2.32,[742,410]);
  const steps = group(g,'Water steps',0,0,2.32,0,[688,449]);
  for (let i = 0; i < 3; i++) box(steps,stone,0,-.071-i*.143,i*.208,1.99,.16,.238);
  bicycle(g, w*.29,2.56,nav);
  crate(g,-w*.37,.09,1.71,nav,[[686,431],[696,429]]);
  crate(g,-2.51,0,2.585,nav,[[619,456],[628,455]]);
  crate(g,-1.597,0,2.585,nav,[645,457]);
  pot(g,w*.37,.09,.43,.29,null,nav);
  vines(g,-w*.26,2.69,2.58,1.34,.54);
}

function floorboards(parent, w, d, nav, opening) {
  const g = group(parent,'Floorboards');
  const left = -w/2+.08;
  function section(start, end, right = -left) {
    const count = Math.ceil((end-start)/.34), step = (end-start)/count;
    const x = (left+right)/2;
    for (let j=0; j<count; j++)
      box(g,pick([wood,timber]),x,.012,start+(j+.5)*step,right-left,.042,step-.008);
    if (parent.position.y > 0)
      nav.block(box(g,dark,x,-.092,(start+end)/2,right-left,.183,end-start),true);
  }
  if (!opening) return section(-d/2+.08,d/2-.08);
  const {top,toe,edge} = opening;
  section(-d/2+.08,top);
  section(top,toe,edge);
  section(toe,d/2-.08);
  railing(g,edge,0,(top+toe)/2,toe-top,false,nav,PI/2);
  railing(g,(edge-left)/2,0,toe,-left-edge,false,nav);
}

function timberStairs(parent, w, {edge,top,toe,count}, nav) {
  const g = group(parent,'Timber stairs',edge);
  const width = w/2-.18-edge, step = (toe-top)/count;
  for (let i=0; i<count; i++) {
    const z = toe-(i+.5)*step, y = storey*(i+1)/count;
    nav.block(box(g,timber,width/2,y/2,z,width,y,step),true);
    box(g,wood,width/2,y-.029,z,width+.038,.058,step+.041);
    if (i%2 === 0) cylinder(g,dark,0,y+.395,z,.042,.84);
  }
  nav.block(rod(g,dark,[0,.89,toe],[0,storey+.89,top],.059));
}

// Left, centre and right openings on each storey, in the source image.
const facades = {
  'Riverside inn': [
    [[[311,388],[313,357],[311,415]], [[328,383],[347,382],[338,343]], [[372,360],[359,369],[383,362]]],
    [[317,288], [[353,264],[342,271],[365,260]], [389,257]]
  ],
  'Workshop': [
    [[454,349], [475,344], [494,358]]
  ],
  'Merchant house': [
    [[[550,291],[548,314]], [569,305], [[588,305],[599,284]]],
    [[544,217], [568,208], [[592,199],[591,228]]]
  ],
  'Tea house': [
    [[687,397], [730,420], [770,413]],
    [[[692,278],[691,251]], [734,291], [[771,305],[772,284],[782,301]]]
  ]
};

// Local +Z faces the canal; the west row is rotated a quarter turn.
function house(parent, nav, id, x, z, w, d, roofAnchor) {
  const right = id === 'Tea house', short = id === 'Workshop', rear = id === 'Merchant house';
  const gallery = id === 'Riverside inn';
  const g = group(parent,id,x,0,z,right ? 0 : PI/2);
  const mat = short || rear ? plasterShade : plaster;
  const depth = right ? .97 : gallery ? 1.16 : 0;
  const flight = right || rear ? {edge:w/2-1.36, top:-d/2+1.03, toe:right ? 1.32 : 1.13, count:16} : null;
  if (!short) nav.addUpperFloor(g,w,d,depth,flight);
  for (let i = 0; i < (short ? 1 : 2); i++) {
    const frameRefs = facades[id][i];
    const floor = group(g, i ? 'Upper floor' : 'Ground floor',0,i*storey);
    const front = group(floor, 'Canal facade',0,0,d/2);
    wall(front,w,mat,nav,!i || depth ? 0 : null,frameRefs[1]);
    const back = group(floor, 'Rear facade',0,0,-d/2,PI);
    wall(back,w,mat,nav,i ? null : 0);
    for (const s of signs) {
      windowFrame(back,s*w*.31,.68,.87,null,false,true);
      const side = group(floor,'Gable wall',s*w/2,0,0,s*PI/2);
      const entry = gallery && i && s < 0;
      wall(side,d,mat,nav,entry ? -1.89 : null,[[162,262],[171,263],[168,295]]);
      if (entry) {
        canopy(group(side,'Stair hood',-1.89,2.92,0,0,[160,233]),1.685,.527);
        windowFrame(side,d*.222,.79,.857,[[238,281],[222,279],[253,286],[234,250]],false,true);
      } else if ((rear && s > 0) || (right && s < 0)) {
        windowFrame(side,-d*.239,.785,.855,null,false,true);
        windowFrame(side,d*.222,.79,.857,null,false,true);
      } else if (right) {
        fromPhoto(side,i ? [877,323] : [862,444]);
        const refs = i ? [[840,287],[834,294],[854,285],[841,260]] :
          [[837,397],[849,398],[828,407],[836,373]];
        windowFrame(side,-d*.239,.785,.855,refs,false,true);
        if (i) windowFrame(side,d*.222,.79,.857,[[892,267],[894,240]],false,true);
        else brickScreen(side,d*.222);
      }
    }
    for (const s of signs)
      windowFrame(front,s*w*.321,.683,short ? .74 : .98,frameRefs[s+1],!!i && !gallery);
    if (i && !depth) windowFrame(front,0,.683,.985,frameRefs[1],true);
    if (i && right) {
      const arch = fanlight(front,2.39,.789);
      arch.position.z = .184;
      arch.scale.y = .49;
    }
    if (i && !gallery) cornice(front,w,depth);
    floorboards(floor,w,d,nav,i ? flight : null);
    if (i) daybed(floor,-w/2+1.07,nav);
    else if (rear) crockery(floor,-w/2+.448,nav);
    else table(floor,-w*.282,.035,.15,nav);
    if (flight) {
      if (!i) timberStairs(floor,w,flight,nav);
    } else {
      crockery(floor,w*.5-.448,nav);
      crate(floor,w*.327,.035,-d*.247,nav);
      pot(floor,w*.35,.035,d*.316,.35,null,nav);
    }
    lantern(floor,0,2.62,.13);
    for (let j = -2; j <= 2; j++) {
      if (!i && flight && j*w/5 >= flight.edge) continue;
      box(floor, dark, j*w/5,3.044,0,.145,.19,d);
    }
    if (i || short) nav.block(box(floor, dark, 0,storey-.092,0,w-.16,.183,d-.16),true);
    if (i) continue;
    if (depth) balcony(front,w,nav,right,depth);
    lantern(back,.96,2.56,.44);
    rod(back,dark,[.96,2.99,0],[.96,2.99,.54],.045);
    if (right) porch(front,w,nav);
    else {
      if (!gallery)
        canopy(group(front,'Shop canopy',0,3.05,0,0,short ? [483,322] : [[568,276],[607,254]]),w+.14,1.09);
      const columns = gallery ? [null,[[429,304],[427,348]]] :
        short ? [[451,378],[[525,330],[514,325]]] : [[554,317],null];
      for (const s of signs) {
        const post = group(front,'Shop post',s*(w/2-.164),0,.9,0,columns[(s+1)/2]);
        nav.block(box(post,gallery ? plasterShade : timber,0,1.48,0,.159,gallery ? 3.25 : 2.78,.164));
        for (const y of [.171,2.674]) box(post,stone,0,y,0,.232,.291,.238);
      }
      lantern(front, -w*.334,2.361,1.03, gallery ? [324,361] : short ? [457,321] : null);
      if (gallery) lantern(front,w*.334,2.36,1.03,[391,335]);
      if (gallery) crate(front,1.49,0,.55,nav,[377,396]);
      pot(front,w*.392,0,.49,.326,gallery ? [[423,395],[423,415]] :
        short ? [514,369] : [[614,321],[593,326]],nav);
      pot(front,-w*.411,0,.48,.26,gallery ? [314,443] : rear ? [[544,338],[544,361]] : [449,399],nav);
      const step = group(front,'Worn threshold',0,0,.41,0,gallery ? [366,430] : rear ? [[575,340],[564,347]] : null);
      for (let k=-1; k<=1; k++) box(step,stone,k*.657,.039,0,.645,.078,.83);
      vines(front,-w*.422,3.12,1.04,.63,1.12);
    }
  }
  const h = short ? storey : storey*2;
  tileRoof(g,w,d,h,roofAnchor);
  vines(g, w*.272,h+.016,d/2+.506,w*.29,rand(.51,1.25));
  if (!short) {
    vines(g,-w*.463,h,d/2+.505,w*.108,2.985,right ? [[664,231],[648,280]] : null);
    vines(g,.027,h,-d/2-.574,1.39,1.27);
    const corner = group(g,'Creeper',right ? w/2 : -w/2,0,d/2,right ? PI/4 : -PI/4);
    if (gallery) fromPhoto(corner,[[248,355],[250,381]]);
    if (right) fromPhoto(corner,[[827,369],[787,474]]);
    roots(corner,0,3.33,0,3.03,true);
    roots(corner,0,6.58,0,3.09,true);
    vines(corner,0,6.55,.036,.61,3.6);
    vines(corner,0,3.32,.03,.67,1.59);
    leaves(corner,0,.06,0,.41);
  }
}

function staircase(parent, nav) {
  const {top,toe,z,width,count} = stair;
  const g = group(parent,'Exterior stone stair',0,0,z,0,[212,369]);
  const step = (toe-top)/count, rise = storey/count;
  for (let i = 0; i < count; ++i) {
    const x = toe-step*(i+.5), height = (i+1)*rise;
    nav.block(box(g, stone,x,height/2,0,step+.003,height,width),true);
    box(g, cap,x,height-.034,0,step+.046,.068,width+.025);
  }
  nav.block(box(g, plaster,-9.073,storey/2,0,1.194,storey,width),true);
  railing(g,-9.073,storey,width/2,1.194,true,nav,0,[124,313]);
  railing(g,-9.6,storey,0,width,true,nav,PI/2);
  const parapet = group(g,'Stair parapet',0,0,width/2,0,[144,345]);
  const profile = new T.Shape();
  profile.moveTo(top,0);
  profile.lineTo(toe,0);
  profile.lineTo(toe,.731);
  profile.lineTo(top,storey+.731);
  profile.closePath();
  const panel = new T.ExtrudeGeometry(profile,{depth:.212,bevelEnabled:false});
  nav.block(mesh(parapet,panel,plasterShade,0,0,-.106));
  box(parapet,cap,(top+toe)/2,storey/2+.738,0,
    Math.hypot(toe-top,storey)+.26,.168,.281).rotation.z = -Math.atan2(storey,toe-top);
  const cellar = group(parapet,'Cellar entrance',-7.935,0,.124,0,[[171,418],[173,449]]);
  box(cellar,dark,0,1.018,0,1.11,2.036,.082);
  for (let i = -3; i <= 3; ++i) box(cellar,timber,i*.14,.983,.053,.131,1.92,.025);
  for (const y of [.269,1.68]) box(cellar,iron,0,y,.079,.984,.088,.03);
  ring(cellar,brass,.263,.97,.102,.077,.017);
  box(cellar,stone,0,2.108,.017,1.32,.18,.25);
  box(cellar,cap,0,.068,.093,1.27,.14,.31);
  const grille = group(g,'Cellar vent',-9.13,1.946,width/2+.037,0,[131,375]);
  box(grille,dark,0,0,0,.58,.676,.09);
  for (let i = -1; i <= 1; ++i) box(grille,stone,i*.143,0,.07,.042,.686,.053);
  vines(parapet,-7.05,2.98,.13,.56,2.62);
}

export function buildings(root, nav) {
  house(root,nav,'Riverside inn',-6.92,4,6.2,5.44,[304,176]);
  house(root,nav,'Workshop',-6.92,-1.57,4.94,5.16);
  house(root,nav,'Merchant house',-6.92,-6.535,4.95,5.44,[492,121]);
  house(root,nav,'Tea house',6.55,-6.63,6.22,4.74,[793,185]);
  staircase(root,nav);
}
