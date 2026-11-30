// A winding submarine canyon and enclosed caverns below the original reef.
// Positive density is rock. Meshing and diver collision use the same field.
export const canyon = {
  waypoint: [108, -96, 4],
  view: [104, -47, -43, 108, -84, 6],
};
export const cave = {
  waypoint: [123, -90, 22],
  view: [115, -88, 22, 128, -92, 19],
};
export const chamber = {
  waypoint: [131, -96, 6],
  view: [130, -92, 22, 131, -96, 5],
};
export const megalodonRoute = new Float32Array([106.5, -83, 3, 7.5, .35, .038, 1, 1.47]);
// X/Z centreline. Its ends shoal into the seabed instead of closing as a bore.
const course = [[103,-64],[108,-48],[102,-30],[104,-10],[111,12],[106,33],[111,50],[109,66]];
const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
const smooth = (a,b,v) => {const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};
const lengths=[0];
for(let i=1;i<course.length;i++) lengths.push(lengths[i-1]+Math.hypot(course[i][0]-course[i-1][0],course[i][1]-course[i-1][1]));
const total=lengths[lengths.length-1];
function closestChannel(x,z) {
  let distance=Infinity,along=0;
  for(let i=1;i<course.length;i++) {
    const a=course[i-1],b=course[i],dx=b[0]-a[0],dz=b[1]-a[1];
    const t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz),0,1);
    const d=Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz);
    if(d<distance){distance=d;along=lengths[i-1]+t*(lengths[i]-lengths[i-1]);}
  }
  return [distance,along];
}
const passages=[
  [117,-89,22,126,-91,24,4.0],
  [126,-91,24,131,-94,15,4.7],
  [130,-99,-7,126,-101,-15,4.4],
];
function capsule(x,y,z,p) {
  const ax=x-p[0],ay=(y-p[1])*1.1,az=z-p[2];
  const bx=p[3]-p[0],by=(p[4]-p[1])*1.1,bz=p[5]-p[2];
  const t=clamp((ax*bx+ay*by+az*bz)/(bx*bx+by*by+bz*bz),0,1);
  return Math.hypot(ax-bx*t,ay-by*t,az-bz*t)-p[6];
}
function channelData(x,z) {
  const [distance,along]=closestChannel(x,z);
  const shoal=smooth(0,24,Math.min(along,total-along));
  return {distance,along,bed:-55-shoal*(68+3.1*Math.sin(along*.047)+1.6*Math.sin(along*.113)),
    bank:19+1.15*Math.sin(along*.073)+.65*Math.sin(along*.181)};
}
export function density(x,y,z) {return densityAt(x,y,z,channelData(x,z));}
function densityAt(x,y,z,channel) {
  const {distance,along,bed,bank}=channel,depth=-y;
  const terraces=-1.2*smooth(65,71,depth)+.9*smooth(76,82,depth)-.8*smooth(98,104,depth);
  const width=bank-clamp(depth-43,0,88)*.067+terraces;
  const strata=.6*Math.sin(y*.31+along*.069)+.45*Math.sin(y*.69+along*.17);
  const fractured=.48*Math.sin(x*.49+z*.27)*Math.sin(y*.39-z*.11);
  let d=Math.max(distance-width+strata+fractured,bed-y);
  // Keep a generous, uncut support bank beneath the existing Kestrel.
  const shelf=9-Math.hypot(Math.max(Math.abs(x-70.5)-19.5,0),Math.max(Math.abs(z-88.5)-7,0));
  d=Math.max(d,shelf);
  if(x>110 && z> -33 && z<40 && y< -76 && y> -113) {
    for(const p of passages)d=Math.min(d,capsule(x,y,z,p));
    const relief=.25*Math.sin(x*.41+z*.23)*Math.sin(y*.37);
    // A high hall and a lower side chamber, both enclosed by real rock.
    const hall=(Math.hypot((x-131)/11.5,(y+95)/11.8,(z-6)/18)-1)*11.5+relief;
    const side=(Math.hypot((x-126)/12.2,(y+102)/8.8,(z+16)/12.5)-1)*8.8+relief;
    d=Math.min(d,hall,side);
    // Columns join floor and roof; tapered formations grow from the cave floor.
    for(const p of [[134,6,1.35],[128,-13,1.3]]) {
      const radius=p[2]+.16*Math.sin(y*.62)+.2*Math.cos(y*.27);
      d=Math.max(d,radius-Math.hypot(x-p[0],z-p[1]));
    }
    for(const p of [[125,3,-105,5.2,1.55],[136,-2,-104,3.8,1.2],[121,-19,-109,3.8,1.45]]) {
      const h=y-p[2],radius=p[4]*(1-clamp(h/p[3],0,1));
      d=Math.max(d,Math.min(radius-Math.hypot(x-p[0],z-p[1]),h,p[3]-h));
    }
  }
  return d;
}
export function inDeepRegion(x,z) {return x>75 && x<145 && z> -90 && z<99;}
export function lampWanted(x,y,z,wasOn) {return y<(wasOn?-45:-49);}
export function carveUpper(field,nx,ny,nz,x0,y0,z0,spacing) {
  for(let iz=1;iz<nz-1;iz++) {
    const z=z0+iz*spacing;if(z< -89||z>98)continue;
    for(let ix=1;ix<nx-1;ix++) {
      const x=x0+ix*spacing;if(x<76||x>144)continue;
      const channel=channelData(x,z);
      for(let iy=0;iy<ny-1;iy++) {
        const i=ix+nx*(iy+ny*iz);
        field[i]=Math.min(field[i],densityAt(x,y0+iy*spacing,z,channel));
      }
    }
  }
}
export function clearFootprint(strands,weeds,props,chunks,solids) {
  const trim=records=>{
    let write=0;
    for(let i=0;i<records.length;i+=12) {
      if(inDeepRegion(records[i],records[i+2])&&density(records[i],records[i+1]-.6,records[i+2])<-.35)continue;
      if(write!==i)for(let j=0;j<12;j++)records[write+j]=records[i+j];
      write+=12;
    }
    records.length=write;
  };
  for(const cells of [strands,weeds,...props,...chunks])for(const records of cells)trim(records);
  for(const records of solids.slice(0,4))if(records)trim(records);
}
export function buildDeepTerrain(surfaceNets) {
  // All axes align with the original .75 m lattice, including the join at -56 m.
  const spacing=.75,origin=[75,-135.5,-90],nx=96,ny=110,nz=252;
  const field=new Float32Array(nx*ny*nz);
  for(let z=0;z<nz;z++)for(let x=0;x<nx;x++) {
    const wx=origin[0]+x*spacing,wz=origin[2]+z*spacing,channel=channelData(wx,wz);
    for(let y=0;y<ny;y++)field[x+nx*(y+ny*z)]=densityAt(wx,origin[1]+y*spacing,wz,channel);
  }
  const mesh=surfaceNets(field,nx,ny,nz),count=mesh.nv;
  const vb=new ArrayBuffer(count*16),v=new Float32Array(vb),n=new Int8Array(vb),e=.12;
  for(let i=0;i<count;i++) {
    const x=origin[0]+mesh.pos[i*3]*spacing,y=origin[1]+mesh.pos[i*3+1]*spacing,z=origin[2]+mesh.pos[i*3+2]*spacing;
    v[i*4]=x;v[i*4+1]=y;v[i*4+2]=z;
    const dx=density(x-e,y,z)-density(x+e,y,z),dy=density(x,y-e,z)-density(x,y+e,z),dz=density(x,y,z-e)-density(x,y,z+e),length=Math.hypot(dx,dy,dz);
    const normal=length>1e-7?[dx/length,dy/length,dz/length]:[0,1,0];
    for(let k=0;k<3;k++)n[i*16+12+k]=Math.round(normal[k]*127);
    n[i*16+15]=127;
  }
  const indices=[];
  for(let i=0;i<mesh.ni;i+=3) {
    const a=mesh.idx[i],b=mesh.idx[i+1],c=mesh.idx[i+2];
    if(Math.min(v[a*4+1],v[b*4+1],v[c*4+1])>= -56)continue;
    const u=[v[b*4]-v[a*4],v[b*4+1]-v[a*4+1],v[b*4+2]-v[a*4+2]];
    const w=[v[c*4]-v[a*4],v[c*4+1]-v[a*4+1],v[c*4+2]-v[a*4+2]];
    if(Math.hypot(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0])>1e-8)indices.push(a,b,c);
  }
  return {vb,ib:new Uint32Array(indices),nv:count};
}
export function collide(state,ix,iy,iz,vx,vy,vz) {
  if(state[iy]>-51.5)return;
  if(!inDeepRegion(state[ix],state[iz])){state[iy]=Math.max(-52,state[iy]);return;}
  const e=.12;
  for(let pass=0;pass<5;pass++) {
    const x=state[ix],y=state[iy],z=state[iz],d=density(x,y,z)+.58;if(d<=0)break;
    let nx=density(x+e,y,z)-density(x-e,y,z),ny=density(x,y+e,z)-density(x,y-e,z),nz=density(x,y,z+e)-density(x,y,z-e);
    const length=Math.hypot(nx,ny,nz);if(length<1e-7){state[iy]+=.3;continue;}
    nx/=length;ny/=length;nz/=length;
    const step=Math.min(3,d/(length/(2*e)));
    state[ix]-=nx*step;state[iy]-=ny*step;state[iz]-=nz*step;
    const inward=Math.max(0,state[vx]*nx+state[vy]*ny+state[vz]*nz);
    state[vx]-=nx*inward;state[vy]-=ny*inward;state[vz]-=nz*inward;
  }
}
