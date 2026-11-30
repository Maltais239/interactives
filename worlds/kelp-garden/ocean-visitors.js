// Local adaptations of CC0 models. Source URLs and changes are in ASSETS.md.
import { hullCollision } from "./wreck-placement.js?v=2";
export const galleon = {
  origin: [63, -39, -72],
  waypoint: [70, -30, -59],
  view: [84, -25, -49, 63, -30, -72],
};
const yaw = -0.48,
  roll = -0.19,
  cy = Math.cos(yaw),
  sy = Math.sin(yaw),
  cr = Math.cos(roll),
  sr = Math.sin(roll);
function orient(x, y, z) {
  const px = cr * x - sr * y,
    py = sr * x + cr * y;
  return [cy * px + sy * z, py, -sy * px + cy * z];
}
export function clearFootprint(strands, weeds, props, chunks, solids) {
  const trim = (records) => {
    let write = 0;
    for (let i = 0; i < records.length; i += 12) {
      const dx = records[i] - galleon.origin[0],
        dz = records[i + 2] - galleon.origin[2];
      const x = cy * dx - sy * dz,
        z = sy * dx + cy * dz;
      if (Math.abs(x) < 5.6 && z > -20 && z < 23) continue;
      if (write !== i)
        for (let j = 0; j < 12; j++) records[write + j] = records[i + j];
      write += 12;
    }
    records.length = write;
  };
  for (const cells of [strands, weeds, ...props, ...chunks])
    for (const records of cells) trim(records);
  for (const records of solids.slice(0, 4)) if (records) trim(records);
}
export async function readMesh(name) {
  const response = await fetch(
    new URL(`./${name}.mesh.gz?v=1`, import.meta.url),
  );
  if (!response.ok) throw Error(`${name} mesh HTTP ${response.status}`);
  let bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes[0] === 31 && bytes[1] === 139)
    bytes = new Uint8Array(
      await new Response(
        new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip")),
      ).arrayBuffer(),
    );
  const d = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength),
    nv = d.getUint32(4, true),
    ni = d.getUint32(8, true);
  if (
    d.getUint32(0, false) !== 0x4f434e31 ||
    !nv ||
    ni % 3 ||
    bytes.length !== 16 + nv * 40 + ni * 4
  )
    throw Error(`Invalid ${name} mesh`);
  return {
    vertices: new Float32Array(
      bytes.buffer.slice(
        bytes.byteOffset + 16,
        bytes.byteOffset + 16 + nv * 40,
      ),
    ),
    indices: new Uint32Array(
      bytes.buffer.slice(bytes.byteOffset + 16 + nv * 40),
    ),
    length: d.getFloat32(12, true),
  };
}
export function placeGalleon(mesh, ground) {
  let lowest = Infinity;
  for (let i = 0; i < mesh.vertices.length; i += 10) {
    const p = orient(...mesh.vertices.subarray(i, i + 3)),
      n = orient(...mesh.vertices.subarray(i + 3, i + 6));
    mesh.vertices.set(p, i);
    mesh.vertices.set(n, i + 3);
    lowest = Math.min(lowest, p[1]);
  }
  // Set the keel into the surveyed sand, rather than floating above the reef.
  galleon.origin[1] =
    ground(galleon.origin[0], galleon.origin[2]) - lowest - 0.8;
  const siteY = galleon.origin[1];
  galleon.waypoint = [70, siteY + 6, -59];
  galleon.view = [84, siteY + 13, -49, 63, siteY + 6, -72];
  const vb = new ArrayBuffer((mesh.vertices.length / 10) * 16),
    v = new Float32Array(vb),
    n = new Int8Array(vb);
  for (let i = 0; i < mesh.vertices.length / 10; i++) {
    for (let k = 0; k < 3; k++) {
      v[i * 4 + k] = mesh.vertices[i * 10 + k];
      n[i * 16 + 12 + k] = Math.round(mesh.vertices[i * 10 + 3 + k] * 127);
    }
    n[i * 16 + 15] = 127;
  }
  const hull = { vb, ib: mesh.indices, nv: mesh.vertices.length / 10 };
  return {
    mesh: hull,
    origin: galleon.origin,
    collide: hullCollision([hull], galleon.origin),
  };
}

const shader = `
@group(1) @binding(0) var<uniform> animal:vec4f;
struct Visitor {
 @builtin(position) clip:vec4f,@location(0) world:vec3f,@location(1) normal:vec3f,
 @location(2) color:vec3f,@location(3) local:vec3f,
}
@vertex fn vsVisitor(@location(0) pos:vec3f,@location(1) norm:vec3f,@location(4) color:vec4f,
 @location(2) route:vec4f,@location(3) motion:vec4f)->Visitor {
 let a=g.cam.w*motion.y+motion.x;let phase=fract(motion.w)*TAU;
 var p=pos;var n=norm;var center=route.xyz;
 var right=vec3f(1.,0.,0.);var up=vec3f(0.,1.,0.);var forward=vec3f(0.,0.,1.);
 if(animal.x<2.5){
   center+=vec3f(cos(a)*route.w,.65*sin(a*1.3+phase),sin(a)*route.w*.65);
   forward=normalize(vec3f(-sin(a)*route.w,.845*cos(a*1.3+phase),cos(a)*route.w*.65))*sign(motion.y);
   right=normalize(cross(vec3f(0.,1.,0.),forward));up=cross(forward,right);
   if(animal.x<1.5){
     let u=clamp(.5-pos.z/animal.y,0.,1.);
     let cadence=select(.78,.25,animal.x>.5);
     let amplitude=animal.y*select(.055,.034,animal.x>.5);
     let theta=g.cam.w*TAU*cadence-u*5.3+phase;
     let bend=amplitude*u*u*sin(theta);
     let slope=-amplitude/animal.y*(2.*u*sin(theta)-5.3*u*u*cos(theta));
     let cs=inverseSqrt(1.+slope*slope);let sn=slope*cs;
     p=vec3f(pos.x,pos.y*cs+bend,pos.z-pos.y*sn);
     n=vec3f(norm.x,norm.y*cs+norm.z*sn,norm.z*cs-norm.y*sn);
   }else{
     let side=sign(pos.x);let reach=max(abs(pos.x)-.34,0.);
     let angle=side*.33*sin(g.cam.w*2.05+phase-pos.z*.38)*smoothstep(0.,.55,reach);
     let cs=cos(angle);let sn=sin(angle);let x=pos.x-side*.34;
     p.x=side*.34+cs*x-sn*pos.y;p.y=sn*x+cs*pos.y;
     n=vec3f(cs*norm.x-sn*norm.y,sn*norm.x+cs*norm.y,norm.z);
   }
 }
 var out:Visitor;out.world=center+(right*p.x+up*p.y+forward*p.z)*motion.z;
 out.clip=g.vp*vec4f(out.world,1.);out.normal=normalize(right*n.x+up*n.y+forward*n.z);
 out.color=color.rgb;out.local=pos;return out;
}
@fragment fn fsVisitor(i:Visitor,@builtin(front_facing) front:bool)->@location(0)vec4f {
 let N=normalize(i.normal)*select(-1.,1.,front);let V=normalize(g.cam.xyz-i.world);
 let dist=distance(g.cam.xyz,i.world);let z=zone(i.world);let ca=caus(i.world,dist);
 let detail=textureSample(tD,sR,i.local.xz*.65+i.local.y*.17);
 var alb=i.color*mix(.88,1.08,detail.g);
 if(animal.x>2.5){
   let growth=smoothstep(.48,.74,detail.a+.18*max(N.y,0.));
   alb=mix(alb,vec3f(.055,.12,.075),growth*.62);
   alb=mix(alb,vec3f(.25,.23,.18),smoothstep(.65,.9,N.y)*.2);
 }
 let sun=sunE(i.world.y,z)*shadow4(i.world+N*.08)*(1.-.98*caveDark(i.world));
 var c=alb*(sun*sat(dot(N,g.sun.xyz))*(.45+ca*.7)+amb(i.world,N,vol(i.world).g,z)*1.45+side(i.world,N,1.,z)*.5+headlamp(i.world,N));
 c+=sun*pow(sat(dot(N,normalize(V+g.sun.xyz))),32.)*.085;
 return vec4f(fin(fog(c,i.world,z)).rgb,select(1.-animalScatter(dist,z),1.,animal.x>2.5));
}`;

export async function loadVisitors({
  device,
  sharedShader,
  sceneLayout,
  instanceLayout,
  makeBuffer,
  colorFormat,
  depthFormat,
  samples,
  reef,
  galleonMesh,
}) {
  const descriptions = [
    {
      key: "dolphin",
      name: "Bottlenose dolphin",
      file: "dolphin",
      mode: 0,
      clearance: 1.65,
      data: new Float32Array([
        -44, -15, 55, 15, 0.5, 0.105, 1, 0.21, -43, -14.7, 56, 15.6, 0.7, 0.105,
        0.92, 0.55, -45, -15.3, 54, 14.4, 0.9, 0.105, 1.03, 0.82,
      ]),
    },
    {
      key: "fin-whale",
      name: "Fin whale",
      file: "fin-whale",
      mode: 1,
      clearance: 9.8,
      data: new Float32Array([-92, -19, 48, 21, 1.1, 0.039, 1, 0.35]),
    },
    {
      key: "reef-manta",
      name: "Reef manta ray",
      file: "manta",
      mode: 2,
      clearance: 2.3,
      data: new Float32Array([28, -14, 19, 11, 2.1, -0.077, 1, 0.63]),
    },
  ];
  const groupLayout = device.createBindGroupLayout({
    entries: [
      {
        binding: 0,
        visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT,
        buffer: {},
      },
    ],
  });
  const module = device.createShaderModule({ code: sharedShader + shader });
  const pipeline = await device.createRenderPipelineAsync({
    layout: device.createPipelineLayout({
      bindGroupLayouts: [sceneLayout, groupLayout],
    }),
    vertex: {
      module,
      entryPoint: "vsVisitor",
      buffers: [
        {
          arrayStride: 40,
          attributes: [
            { shaderLocation: 0, offset: 0, format: "float32x3" },
            { shaderLocation: 1, offset: 12, format: "float32x3" },
            { shaderLocation: 4, offset: 24, format: "float32x4" },
          ],
        },
        instanceLayout,
      ],
    },
    fragment: {
      module,
      entryPoint: "fsVisitor",
      targets: [{ format: colorFormat }],
    },
    depthStencil: {
      format: depthFormat,
      depthWriteEnabled: true,
      depthCompare: "greater",
    },
    multisample: { count: samples },
  });
  const animals = [];
  const shadowPipeline = await device.createRenderPipelineAsync({
    layout: device.createPipelineLayout({
      bindGroupLayouts: [sceneLayout, groupLayout],
    }),
    vertex: {
      module,
      entryPoint: "vsVisitor",
      buffers: [
        {
          arrayStride: 40,
          attributes: [
            { shaderLocation: 0, offset: 0, format: "float32x3" },
            { shaderLocation: 1, offset: 12, format: "float32x3" },
            { shaderLocation: 4, offset: 24, format: "float32x4" },
          ],
        },
        instanceLayout,
      ],
    },
    depthStencil: {
      format: depthFormat,
      depthWriteEnabled: true,
      depthCompare: "less",
    },
  });
  function prepare(mesh, description) {
    const profile = makeBuffer(
      new Float32Array([description.mode, mesh.length, 0, 0]),
      GPUBufferUsage.UNIFORM,
    );
    const group = device.createBindGroup({
      layout: groupLayout,
      entries: [{ binding: 0, resource: { buffer: profile } }],
    });
    animals.push({
      vertex: makeBuffer(mesh.vertices, GPUBufferUsage.VERTEX),
      index: makeBuffer(mesh.indices, GPUBufferUsage.INDEX),
      route: makeBuffer(description.data, GPUBufferUsage.VERTEX),
      group,
      count: mesh.indices.length,
      instances: description.data.length / 8,
    });
  }
  if (galleonMesh)
    prepare(galleonMesh, {
      mode: 3,
      data: new Float32Array([...galleon.origin, 0, 0, 0, 1, 0]),
    });
  const loaded = [];
  for (const description of descriptions) {
    try {
      const mesh = await readMesh(description.file);
      reef.place(description.data, description.key, description.clearance);
      prepare(mesh, description);
      loaded.push(description);
    } catch (error) {
      console.warn(description.name + " unavailable", error);
    }
  }
  return {
    descriptions: loaded,
    drawShadow(pass) {
      if (!galleonMesh) return;
      const a = animals[0];
      pass.setPipeline(shadowPipeline);
      pass.setBindGroup(1, a.group);
      pass.setVertexBuffer(0, a.vertex);
      pass.setVertexBuffer(1, a.route);
      pass.setIndexBuffer(a.index, "uint32");
      pass.drawIndexed(a.count, 1);
    },
    draw(pass) {
      pass.setPipeline(pipeline);
      for (const a of animals) {
        pass.setBindGroup(1, a.group);
        pass.setVertexBuffer(0, a.vertex);
        pass.setVertexBuffer(1, a.route);
        pass.setIndexBuffer(a.index, "uint32");
        pass.drawIndexed(a.count, a.instances);
      }
    },
  };
}
