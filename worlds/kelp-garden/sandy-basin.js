// First western exploration pocket. Coordinates are metres in the original world.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};
export const site={waypoint:[-155,-34,0],view:[-135,-28,0,-155,-37,0]};
export function weight(x,z){return smooth(104,126,-x)*(1-smooth(178,186,-x))*(1-smooth(24,43,Math.abs(z)));}
export function floor(x,z){return -42+1.25*Math.sin(x*.072+z*.031)+.65*Math.cos(z*.15-x*.025)+.24*Math.sin(x*.49+z*.22+.65*Math.sin(z*.16));}
// Run before meshing, collision compression and vegetation generation.
export function carve(field,nx,ny,nz,x0,y0,z0,spacing){
 for(let iz=1;iz<nz-1;iz++){
  const z=z0+iz*spacing;if(Math.abs(z)>=43)continue;
  for(let ix=1;ix<nx-1;ix++){
   const x=x0+ix*spacing,w=weight(x,z);if(w<=0)continue;
   const h=floor(x,z);
   for(let iy=0;iy<ny-1;iy++){
    const i=ix+nx*(iy+ny*iz),d=h-(y0+iy*spacing);
    field[i]+=(d-field[i])*w;
   }
  }
 }
}
// Deterministic thinning prevents flickering or changing the original RNG sequence.
export function thin(strands,weeds,props,chunks,solids){
 const trim=(records,keep)=>{
  let write=0;
  for(let i=0;i<records.length;i+=12){
   const x=records[i],z=records[i+2],w=weight(x,z);
   const h=Math.sin(x*127.1+z*311.7)*43758.5453,r=h-Math.floor(h);
   if(r<w*(1-keep))continue;
   if(write!==i)for(let j=0;j<12;j++)records[write+j]=records[i+j];write+=12;
  }
  records.length=write;
 };
 for(const cells of [strands,weeds])for(const records of cells)trim(records,.015);
 for(const cells of [...props,...chunks])for(const records of cells)trim(records,.04);
 for(const records of solids.slice(0,4))if(records)trim(records,.02);
}
// Union of original circular dive area and the western passage.
// The new portion remains entirely inside the fully carved terrain.
export function restrict(x,z){
 const r=Math.hypot(x,z);
 if(r<=150||(x>=-174&&x<=-125&&Math.abs(z)<=20))return [x,z];
 const a=[x*150/r,z*150/r],b=[clamp(x,-174,-125),clamp(z,-20,20)];
 return Math.hypot(x-a[0],z-a[1])<=Math.hypot(x-b[0],z-b[1])?a:b;
}
export function usesAnalyticCollision(x,z){return x < -146 && Math.abs(z)<=20.001;}
export function collide(state,ix,iy,iz,vx,vy,vz){
 const x=state[ix],z=state[iz],h=floor(x,z)+.85;
 if(state[iy]<h){state[iy]=h;state[vy]=Math.max(0,state[vy]);}
}
// Existing manta renderer: smaller rays, slower loops near the sand.
// Keep these inside the original reef-route chart's 148 m route limit.
export function addRays(original){
 const extra=[-134,-34,-8,7,.45,.075,1.7,.2,-135,-33,9,6,3.2,-.065,1.9,.7];
 const out=new Float32Array(original.length+extra.length);out.set(original);out.set(extra,original.length);return out;
}
export function biome(x,z){return weight(x,z)>.7?'Sandy Basin':weight(x,z)>.12?'Western passage':'Kelp Garden';}
// Sand material uses the existing lighting and caustics, not a new pipeline.
export const sandShader=`if(mat==0){let basin=ss(104.,126.,-i.wp.x)*(1.-ss(178.,186.,-i.wp.x))*(1.-ss(24.,43.,abs(i.wp.z)));let sandMask=basin*ss(.45,.85,n0.y);let ripple=sin(i.wp.x*4.8+i.wp.z*2.2+.7*sin(i.wp.z*.8)+A.c*1.5);let sand=vec3f(.53,.47,.35)*(.84+.20*C.h+.075*ripple);alb=mix(alb,sand,sandMask);bump=mix(bump,.48,sandMask);flu*=1.-sandMask;gloss=mix(gloss,.10,sandMask);}`;
