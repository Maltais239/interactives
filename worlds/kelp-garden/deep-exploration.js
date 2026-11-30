// A local extension below the original reef volume. Positive density is rock.
// Rendering and diver collision sample this same field.
export const canyon = {
  waypoint: [88, -94, 78],
  view: [82, -42, 42, 88, -78, 76],
};
export const cave = {
  waypoint: [111, -87.5, 75],
  view: [100, -85.5, 78, 116, -89, 74],
};
export const chamber = {
  waypoint: [126, -95, 54],
  view: [123, -94, 66, 126, -95, 54],
};
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const tunnels = [
  [104, -86, 77, 119, -90, 73],
  [119, -90, 73, 127, -94, 61],
  [127, -94, 61, 126, -95, 54],
];
function capsule(x, y, z, p) {
  const ax = x - p[0],
    ay = (y - p[1]) * 1.15,
    az = z - p[2];
  const bx = p[3] - p[0],
    by = (p[4] - p[1]) * 1.15,
    bz = p[5] - p[2];
  const t = clamp(
    (ax * bx + ay * by + az * bz) / (bx * bx + by * by + bz * bz),
    0,
    1,
  );
  return Math.hypot(ax - bx * t, ay - by * t, az - bz * t) - 5.1;
}
export function density(x, y, z) {
  const center = 88 + 2.4 * Math.sin((z - 46) * 0.065);
  const width = 23 - clamp(-y - 64, 0, 66) * 0.075;
  const horizontal = (Math.hypot((x - center) / width, (z - 78) / 48) - 1) * 18;
  const floor = -125 + 1.1 * Math.sin(x * 0.18) * Math.cos(z * 0.14);
  let d = Math.max(horizontal, floor - y);
  // Layered, irregular walls; fine rock relief comes from the reef shader.
  d +=
    0.38 * Math.sin(y * 0.71 + z * 0.17) +
    0.28 * Math.sin(x * 0.41 - z * 0.31) * Math.sin(y * 0.27);
  if (x > 97 && z > 40 && z < 86 && y < -76 && y > -107) {
    for (const p of tunnels) d = Math.min(d, capsule(x, y, z, p));
    d = Math.min(
      d,
      (Math.hypot((x - 126) / 9.5, (y + 95) / 7.7, (z - 54) / 10.5) - 1) * 7.7,
    );
  }
  return d;
}
export function inDeepRegion(x, z) {
  return x > 53 && x < 145 && z > 25 && z < 128;
}
export function lampWanted(x, y, z, wasOn) {
  return y < (wasOn ? -45 : -49) || (x > 103 && z > 40 && z < 85 && y < -76);
}
export function carveUpper(field, nx, ny, nz, x0, y0, z0, spacing) {
  for (let iz = 1; iz < nz - 1; iz++) {
    const z = z0 + iz * spacing;
    if (z < 27 || z > 128) continue;
    for (let ix = 1; ix < nx - 1; ix++) {
      const x = x0 + ix * spacing;
      if (x < 54 || x > 143) continue;
      for (let iy = 0; iy < ny - 1; iy++) {
        const y = y0 + iy * spacing;
        const i = ix + nx * (iy + ny * iz);
        field[i] = Math.min(field[i], density(x, y, z));
      }
    }
  }
}
export function clearFootprint(strands, weeds, props, chunks, solids) {
  const trim = (records) => {
    let write = 0;
    for (let i = 0; i < records.length; i += 12) {
      // Props must have support; a carved opening cannot retain old holdfasts.
      if (
        inDeepRegion(records[i], records[i + 2]) &&
        density(records[i], records[i + 1] - 0.6, records[i + 2]) < -0.35
      )
        continue;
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
export function buildDeepTerrain(surfaceNets) {
  const spacing = 0.75,
    origin = [52.5, -135.5, 23.25],
    nx = 128,
    ny = 110,
    nz = 144;
  const field = new Float32Array(nx * ny * nz);
  for (let z = 0; z < nz; z++)
    for (let y = 0; y < ny; y++)
      for (let x = 0; x < nx; x++)
        field[x + nx * (y + ny * z)] = density(
          origin[0] + x * spacing,
          origin[1] + y * spacing,
          origin[2] + z * spacing,
        );
  const mesh = surfaceNets(field, nx, ny, nz),
    count = mesh.nv;
  const vb = new ArrayBuffer(count * 16),
    v = new Float32Array(vb),
    n = new Int8Array(vb);
  const e = 0.12;
  for (let i = 0; i < count; i++) {
    const x = origin[0] + mesh.pos[i * 3] * spacing,
      y = origin[1] + mesh.pos[i * 3 + 1] * spacing,
      z = origin[2] + mesh.pos[i * 3 + 2] * spacing;
    v[i * 4] = x;
    v[i * 4 + 1] = y;
    v[i * 4 + 2] = z;
    const dx = density(x - e, y, z) - density(x + e, y, z),
      dy = density(x, y - e, z) - density(x, y + e, z),
      dz = density(x, y, z - e) - density(x, y, z + e),
      l = Math.hypot(dx, dy, dz) || 1;
    n[i * 16 + 12] = Math.round((dx / l) * 127);
    n[i * 16 + 13] = Math.round((dy / l) * 127);
    n[i * 16 + 14] = Math.round((dz / l) * 127);
    n[i * 16 + 15] = 127;
  }
  // Share the original volume's lattice and one seam row. Keep only the faces
  // extending below it so the two surfaces meet without overlapping triangles.
  const indices = [];
  for (let i = 0; i < mesh.ni; i += 3) {
    const a = mesh.idx[i],
      b = mesh.idx[i + 1],
      c = mesh.idx[i + 2];
    if (Math.min(v[a * 4 + 1], v[b * 4 + 1], v[c * 4 + 1]) < -56)
      indices.push(a, b, c);
  }
  return { vb, ib: new Uint32Array(indices), nv: count };
}
export function collide(state, ix, iy, iz, vx, vy, vz) {
  if (state[iy] > -51.5) return;
  if (!inDeepRegion(state[ix], state[iz])) {
    state[iy] = Math.max(-52, state[iy]);
    return;
  }
  const e = 0.12;
  for (let pass = 0; pass < 4; pass++) {
    const x = state[ix],
      y = state[iy],
      z = state[iz],
      d = density(x, y, z) + 0.58;
    if (d <= 0) break;
    let nx = density(x + e, y, z) - density(x - e, y, z),
      ny = density(x, y + e, z) - density(x, y - e, z),
      nz = density(x, y, z + e) - density(x, y, z - e);
    const length = Math.hypot(nx, ny, nz) || 1;
    nx /= length;
    ny /= length;
    nz /= length;
    const step = Math.min(3, d / (length / (2 * e)));
    state[ix] -= nx * step;
    state[iy] -= ny * step;
    state[iz] -= nz * step;
    const inward = Math.max(
      0,
      state[vx] * nx + state[vy] * ny + state[vz] * nz,
    );
    state[vx] -= nx * inward;
    state[vy] -= ny * inward;
    state[vz] -= nz * inward;
  }
}
