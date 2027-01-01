import {
  BufferGeometry, CatmullRomCurve3, CylinderGeometry, Float32BufferAttribute, Group, Mesh,
  MeshStandardMaterial, SphereGeometry, TorusGeometry, TubeGeometry, Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

type Point = [number, number, number];
type Surface = (u: number, v: number) => Point;
type Finish = MeshStandardMaterial;
type Pose = {
  spin: number; steer: number; lean: number; pitch: number;
  brake: boolean; night: boolean; paint: string;
};

const axle = 1.235;
const radius = .34;
const { PI, cos, sin, sqrt } = Math;
const enamel = (color: string, roughness = .31, metalness = .08) =>
  new MeshStandardMaterial({ color, roughness, metalness });

// Sample a continuous surface rather than tiling box primitives across the body.
function skin(surface: Surface, cols: number, rows: number, reverse = false) {
  const points: number[] = [], faces: number[] = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
    points.push(...surface(i / cols, j / rows));
    if (i && j) {
      const d = j * (cols + 1) + i, a = d - cols - 2, b = a + 1, c = d - 1;
      if (reverse) faces.push(a, c, b, b, c, d);
      else faces.push(a, b, c, b, d, c);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(points, 3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return geometry;
}

function line(centres: Point[], r: number, closed = false) {
  return new TubeGeometry(new CatmullRomCurve3(centres.map(p => new Vector3(...p)), closed),
    Math.max(8, Math.ceil(centres.length * 1.4)), r, 6, closed);
}

// One draw per finish for the sprung body, plus one set cloned for the four tyres.
function batch() {
  const parts = new Map<Finish, BufferGeometry[]>();
  function add(mat: Finish, part: BufferGeometry, x = 0, y = 0, z = 0) {
    if (!parts.has(mat)) parts.set(mat, []);
    // Keep the dense sections indexed. The rounded boxes come without an
    // index, so add one to those only instead of expanding all the meshes.
    if (!part.index) part.setIndex(Array.from({ length: part.getAttribute("position").count }, (_, i) => i));
    part.deleteAttribute("uv");
    parts.get(mat)!.push(part.translate(x, y, z));
  }
  function finish() {
    const group = new Group();
    parts.forEach((pieces, material) => {
      const mesh = new Mesh(mergeGeometries(pieces), material);
      mesh.castShadow = mesh.receiveShadow = true;
      group.add(mesh);
    });
    parts.clear();
    return group;
  }
  return { add, finish };
}

const box = (w: number, h: number, d: number, r: number) => new RoundedBoxGeometry(w, h, d, r < .035 ? 1 : 2, r);
const lens = (x: number, y: number, z: number) => new SphereGeometry(1, x < .12 ? 14 : 20, x < .12 ? 9 : 12).scale(x, y, z);
const ring = (r: number, width: number) => new TorusGeometry(r, width, width < .03 ? 6 : 8, r < .10 ? 18 : 32);

// z, crown, half-breadth. The extra samples at each end roll the nose and boot under.
const stations = [
  [-2.016, .517, .556], [-2.004, .60, .65], [-1.93, .79, .765],
  [-1.77, .921, .851], [-1.50, .989, .908], [-1.22, 1.013, .923],
  [-.94, 1.037, .904], [-.55, 1.045, .876], [0, 1.038, .87],
  [.56, 1.031, .882], [.94, 1.018, .913], [1.24, 1.004, .928],
  [1.54, .975, .911], [1.78, .899, .865], [1.936, .769, .768],
  [1.994, .565, .675], [2, .52, .57],
];
function section(z: number) {
  const i = stations.findIndex(p => p[0] >= z) - 1;
  if (i < 0) return z < 0 ? stations[0] : stations[stations.length - 1];
  const a = stations[Math.max(0, i - 1)], b = stations[i], c = stations[i + 1];
  const d = stations[Math.min(i + 2, stations.length - 1)];
  const span = c[0] - b[0], t = (z - b[0]) / span;
  const interpolate = (n: number) => b[n] + (c[n] - b[n]) * t * t * (3 - 2 * t)
    + span * t * (1 - t) * ((1 - t) * (c[n] - a[n]) / (c[0] - a[0]) - t * (d[n] - b[n]) / (d[0] - b[0]));
  return [z, interpolate(1), interpolate(2)];
}
function wheelOpening(z: number) {
  const dx = Math.abs(Math.abs(z) - axle);
  if (dx >= .455) return .252;
  return .252 + .516 * sqrt(1 - (dx / .455) ** 2);
}
function shell(lateral: number, z: number): Point {
  const [, crown, width] = section(z);
  const fender = (.05 + .065 * Math.exp(-((Math.abs(z) - axle) ** 2) * 6)) * Math.abs(lateral) ** 4;
  return [lateral * width, crown - .08 * lateral ** 2 - .138 * lateral ** 8
    + fender * (1 - lateral ** 8), z];
}

// Map a square to a rounded roof footprint. The same coordinates describe the
// glass and rubber seals, so every detail follows the compound curvature.
function canopy(x: number, z: number, h: number): Point {
  const rx = x * sqrt(1 - .25 * z ** 6), rz = z * sqrt(1 - .25 * x ** 6);
  return [rx * (.838 - .09 * h - .059 * h ** 5),
    .927 + .828 * h - (.055 - h * .024) * rx ** 2 - .04 * rz ** 2,
    .248 + rz * (1.23 - .349 * h - .172 * h ** 6)];
}

export function createMotorcar() {
  const root = new Group();
  const { add, finish } = batch();
  const paint = enamel("#fc8618", .215, .17);
  const cream = enamel("#fff1cf");
  const metal = enamel("#e4dfd2", .235, .62);
  const black = enamel("#232327", .62);
  const rubber = enamel("#18191c", .8);
  const glass = enamel("#395673", .149, .34);
  const amber = enamel("#ffad26");
  const headlamp = enamel("#fff3d0", .17);
  const tail = enamel("#bc211d", .22);
  headlamp.emissive.set("#ffce72");
  tail.emissive.set("#ff1805");
  headlamp.emissiveIntensity = .24;
  tail.emissiveIntensity = .14;

  const zAt = (v: number) => -2.016 + v * 4.016;
  add(paint, skin((u, v) => shell(2 * u - 1, zAt(v)), 28, 104, true));
  add(black, box(1.47, .20, 3.75, .09), 0, .33, 0);
  add(paint, skin((u, v) => canopy(u * 2 - 1, v * 2 - 1, 1), 24, 24, true));
  for (const side of [-1, 1]) {
    const sideWall = (u: number, v: number): Point => {
      const z = zAt(v), [, crown, width] = section(z);
      const sill = wheelOpening(z);
      const y = sill + (crown - .218 - sill) * u;
      const lip = .057 * Math.exp(-((Math.abs(z) - axle) ** 2) * 7);
      const round = Math.max(0, 1 - 6 * (sill - .252));
      return [side * (width + lip * (1 - u) - .044 * round * (1 - u) ** 6 + .019 * sin(u * PI)), y, z];
    };
    add(paint, skin(sideWall, 8, 174, side < 0));
    for (const end of [-1, 1]) {
      const edge: Point[] = [];
      for (let i = 0; i <= 36; i++) {
        const t = i * PI / 36, z = end * axle - .455 * cos(t);
        const [, , w] = section(z);
        const lip = .057 * Math.exp(-((Math.abs(z) - axle) ** 2) * 7);
        edge.push([side * (w + lip - .012), .257 + .516 * sin(t), z]);
      }
      add(paint, line(edge, .034));
      add(black, skin((u, v) => {
        const z = end * axle - .455 * cos(v * PI);
        return [side * .714, .252 + u * (wheelOpening(z) - .252), z];
      }, 1, 36, side < 0));
      add(black, skin((u, v) => {
        const z = end * axle - .455 * cos(v * PI);
        return [side * (.64 + u * (Math.abs(edge[Math.round(v * 36)][0]) - .64)), wheelOpening(z), z];
      }, 1, 36, side < 0));
    }

    const stripe = (u: number, v: number): Point => {
      const z = zAt(v), x = side * (.044 + .161 * u);
      const [, y] = shell(x / section(z)[2], z);
      return [x, y + .0045, z];
    };
    add(cream, skin(stripe, 3, 104, side > 0));
    add(cream, skin((u, v) => {
      const x = side * (.044 + .161 * u), z = 2 * v - 1;
      const [, y, depth] = canopy(x / (.689 * sqrt(1 - .25 * z ** 6)), z, 1);
      return [x, y + .0045, depth];
    }, 3, 24, side > 0));
    for (const end of [-1, 1]) for (const lower of [false, true]) {
      add(cream, skin((u, v) => {
        const x = side * (.044 + .161 * u), h = lower ? v * .247 : .9 + .1 * v;
        const scale = .838 - .09 * h - .059 * h ** 5;
        const [, y, z] = canopy(x / (scale * sqrt(.75)), end, h);
        return [x, y + .003, z + .005 * end];
      }, 3, 8, side !== end));
    }
  }

  for (const side of [-1, 1]) {
    // Inset glazing, surrounded by a continuous rubber bead.
    for (const frontOrRear of [true, false]) {
      const pane = (t: number, h: number, depth = 0): Point => {
        const p = frontOrRear ? canopy(t, side, h) : canopy(side, t, h);
        p[frontOrRear ? 2 : 0] += side * depth;
        return p;
      };
      const reverse = frontOrRear ? side < 0 : side > 0;
      add(paint, skin((u, v) => pane(2 * u - 1, v), 28, 20, reverse));
      const edges = frontOrRear ? [[-.877, .877]] : [[-.895, .2], [.304, .868]];
      for (const [left, right] of edges) {
        const windowSurface = (u: number, v: number, depth = .011) => {
          const a = 2 * u - 1, b = 2 * v - 1;
          const t = (left + right + (right - left) * a * sqrt(1 - .125 * b ** 14)) / 2;
          const h = .571 + .323 * b * sqrt(1 - .125 * a ** 14);
          return pane(t, h, depth);
        };
        add(glass, skin(windowSurface, 20, 12, reverse));
        const border: Point[] = [];
        for (let j = 0; j < 4; j++) for (let i = 0; i < 18; i++) {
          const t = i / 18;
          border.push(windowSurface([t, 1, 1 - t, 0][j], [0, t, 1, 1 - t][j], .014));
        }
        add(black, line(border, .013, true));
      }
    }

    // Door seam, handles, strip along the sill and mirrors.
    const seam: Point[] = [[-.71,.916],[-.708,.853],[-.702,.8],[-.698,.714],[-.69,.63],
      [-.682,.54],[-.676,.446],[-.654,.389],[-.607,.363],[-.46,.362],[-.23,.362],
      [0,.362],[.235,.362],[.398,.363],[.465,.382],[.493,.443],[.508,.54],
      [.519,.64],[.526,.727],[.53,.805],[.531,.86],[.53,.918]].map(([z, y]) => {
      const [, crown, width] = section(z);
      const u = (y - .252) / (crown - .218 - .252);
      let x = width + .057 * Math.exp(-((Math.abs(z) - axle) ** 2) * 7) * (1-u)
        - .044 * (1-u) ** 6 + .019 * sin(u * PI);
      if (u > 1) {
        let lo = 0, hi = 1;
        for (let i = 0; i < 12; i++) {
          const mid = (lo + hi) / 2;
          if (shell(mid, z)[1] < y) hi = mid;
          else lo = mid;
        }
        x = lo * width;
      }
      return [side * x, y, z];
    });
    add(black, line(seam, .0065));
    add(black, box(.038, .066, .191, .018), side * .88, .816, .36);
    add(metal, box(.059, .054, .183, .023), side * .889, .823, .36);
    add(metal, box(.053, .043, 1.412, .018), side * .866, .298, 0);
    add(metal, line([[side * .778,1.07,-.638],[side * .888,1.082,-.661],[side * .94,1.15,-.667]], .022));
    add(paint, lens(.108, .081, .074), side * .972, 1.151, -.669);
    add(metal, lens(.09, .067, .017), side * .972, 1.151, -.621);
    const blade = (u: number, v: number): Point => {
      const [x, y, z] = canopy(u, -1, v);
      return [x, y, z - .025];
    };
    const start = side < 0 ? -.78 : .04;
    add(black, line([blade(start + .02, .233), blade(start + .37, .302)], .011));
    add(black, line([blade(start, .324), blade(start + .37, .306), blade(start + .72, .30)], .013));

    // Round headlamps with recessed rings; tail lamps remain visible from the side.
    const x = .592 * side;
    add(paint, lens(.221, .233, .327), x, .713, -1.688);
    add(black, lens(.189, .189, .088), x, .728, -1.958);
    add(metal, ring(.164, .022), x, .728, -1.99);
    add(headlamp, lens(.149, .149, .072), x, .728, -1.998);
    add(metal, ring(.063, .012), x, .492, -2.004);
    add(amber, lens(.057, .057, .031), x, .492, -2.006);
    add(metal, box(.207, .185, .122, .055), x, .611, 1.945);
    add(tail, box(.18, .15, .088, .04), x, .62, 1.988);
    add(amber, box(.124, .03, .031, .014), x, .587, 2.023);
    // Flush the near-vertical ends beneath the bumper.
    add(paint, box(1.314, .242, .278, .104), 0, .394, side * 1.855);
    add(metal, line([[-.837,.356,side*1.775],[-.757,.347,side*1.936],[-.545,.34,side*2.014],
      [0,.339,side*2.047],[.545,.34,side*2.014],[.757,.347,side*1.936],[.837,.356,side*1.775]], .055));
    add(black, box(.080,.184,.086,.036), .453 * side, .364, -2.063);
    add(metal, box(.042,.153,.035,.017), .453 * side, .367, -2.101);
  }

  add(metal, box(.867,.275,.119,.059), 0, .481, -1.993);
  add(black, box(.812,.216,.056,.027), 0, .48, -2.036);
  for (let i = -1; i <= 1; i++) add(metal, box(.784, .013, .021, .006), 0, .48 + i * .05, -2.062);
  add(black, box(.513, .179, .066, .03), 0, .529, 2.006);
  add(cream, box(.483, .145, .064, .028), 0, .529, 2.016);
  add(glass, line([[.022,.562,2.05],[-.022,.562,2.05],[-.04,.523,2.05],
    [-.017,.494,2.05],[.026,.496,2.05],[.038,.529,2.05],[.002,.529,2.05]], .009));
  add(amber, lens(.012,.012,.008), .047, .568, 2.05);
  // A little enamel badge with the same orange dot as the site's G.
  add(metal, ring(.053,.011), 0, .679, -1.994);
  add(glass, lens(.048,.048,.016), 0, .679, -1.997);
  add(amber, lens(.018,.018,.009), .026, .704, -2.013);

  // Body sprung about the axle line, wheels always remain on the ground.
  const body = new Group();
  const shellParts = finish();
  shellParts.position.y = -radius;
  body.position.y = radius;
  body.add(shellParts);
  root.add(body);

  const wheel = batch();
  const hub = (r: number, w: number) => new CylinderGeometry(r, r, w, 32).rotateZ(PI / 2);
  wheel.add(rubber, hub(.32, .201));
  wheel.add(rubber, ring(.25,.09).rotateY(PI / 2), .039, 0, 0);
  wheel.add(rubber, ring(.25,.09).rotateY(PI / 2), -.039, 0, 0);
  wheel.add(black, ring(.26,.009).rotateY(PI / 2), .125);
  wheel.add(cream, hub(.218, .039), .12);
  wheel.add(metal, ring(.197,.019).rotateY(PI / 2), .141);
  wheel.add(black, hub(.177, .031), .133);
  for (let i = 0; i < 5; i++) {
    const angle = i * 2 * PI / 5;
    wheel.add(cream, box(.039,.122,.052,.013).rotateX(angle), .152, .119 * cos(angle), .119 * sin(angle));
  }
  wheel.add(metal, lens(.033,.083,.083), .158);
  wheel.add(amber, hub(.04,.014), .191);
  const prototype = wheel.finish();
  const wheels: { front: boolean; knuckle: Group; rim: Group }[] = [];
  for (const end of [-1, 1]) for (const side of [-1, 1]) {
    const knuckle = new Group(), rim = prototype.clone();
    knuckle.position.set(side * .838, radius, end * axle);
    if (side < 0) rim.rotation.y = PI;
    knuckle.add(rim);
    root.add(knuckle);
    wheels.push({ front: end < 0, knuckle, rim });
  }

  function update(state: Pose) {
    paint.color.set(state.paint);
    headlamp.emissiveIntensity = state.night ? 3.4 : .24;
    tail.emissiveIntensity = state.brake ? 3.6 : state.night ? 1.2 : .14;
    body.rotation.set(state.pitch, 0, state.lean);
    for (const { front, knuckle, rim } of wheels) {
      knuckle.rotation.y = front ? state.steer : 0;
      rim.rotation.x = -state.spin;
    }
  }
  return { root, update };
}
