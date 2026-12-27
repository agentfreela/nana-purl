export const ASPECT = 30 / 22;

const STITCH = `
precision highp float;
precision highp int;
uniform sampler2D yarnMap;
uniform sampler2D fineMap;
uniform sampler2D shadeMap;
uniform vec2 cells;
const float ASPECT = 1.363636;
const vec3 LAMP = vec3(-.42, -.6, .68);

float speck(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

struct Leg { float top; float light; float twist; float edge; int kind; vec3 yarn; vec2 cell; };

void leg(vec2 q, float side, vec4 yarn, vec2 cell, inout Leg best) {
  vec2 d = vec2((q.x - .5) * side * ASPECT - .335, q.y - .5);
  float along = d.x * .454 - d.y * .891;
  float across = d.x * .891 + d.y * .454;
  float e = along * along / .74 + across * across / .118;
  if (e >= 1.) return;
  float z = sqrt(1. - e);
  float top = z + along * .3;
  if (top <= best.top) return;
  vec3 n = normalize(vec3(side * (along * .454 / .74 + across * .891 / .118), -along * .891 / .74 + across * .454 / .118, z / .343));
  best = Leg(top, dot(n, LAMP), cos(17. * (along + 1.15 * across * side)), e, int(yarn.a * 255. + .5), yarn.rgb, cell);
}

void purl(vec2 q, vec4 yarn, vec2 cell, inout Leg best) {
  vec2 d = vec2((q.x - .5) * ASPECT, q.y - .62);
  d.y += .34 * d.x * d.x;
  float e = d.x * d.x / .62 + d.y * d.y / .15;
  if (e >= 1.) return;
  float z = sqrt(1. - e);
  if (z * .8 <= best.top) return;
  vec3 n = normalize(vec3(d.x / .62, d.y / .15, z / .387));
  best = Leg(z * .8, dot(n, LAMP) * .78 - .06, cos(17. * (d.x + d.y)), e, 2, yarn.rgb, cell);
}

vec4 knit(vec2 g, float size) {
  bool fine = texelFetch(fineMap, ivec2(clamp(g * 2., vec2(0.), cells * 2. - 1.)), 0).a > 0.;
  vec2 p = fine ? g * 2. : g;
  ivec2 last = ivec2(cells) * (fine ? 2 : 1) - 1;
  if (fine) size *= .5;
  ivec2 c = ivec2(floor(p));
  vec2 f = fract(p);
  int near = f.x < .5 ? -1 : 1;
  Leg best = Leg(-9., 0., 0., 1., 1, vec3(0.), vec2(0.));
  vec4 home = vec4(0.);
  for (int dy = -1; dy <= 1; dy++) {
    for (int k = 0; k < 2; k++) {
      ivec2 cell = clamp(c + ivec2(k * near, dy), ivec2(0), last);
      vec4 yarn = fine ? texelFetch(fineMap, cell, 0) : texelFetch(yarnMap, cell, 0);
      if (dy == 0 && k == 0) home = yarn;
      if (yarn.a == 0.) continue;
      vec2 q = f - vec2(float(k * near), float(dy));
      if (int(yarn.a * 255. + .5) == 2) purl(q, yarn, vec2(cell), best);
      else if (k == 1) leg(q, float(-near), yarn, vec2(cell), best);
      else { leg(q, -1., yarn, vec2(cell), best); leg(q, 1., yarn, vec2(cell), best); }
    }
  }
  float shade = texture(shadeMap, g / cells).r * 2.;
  if (best.top < -8.) return vec4(home.rgb * .3 * shade, 0.);
  float close = smoothstep(7., 20., size);
  float light = .5 + .66 * max(best.light, 0.) - .16 * smoothstep(.55, 1., best.edge);
  light *= 1. + close * (.13 * best.twist - .02);
  light *= .94 + .12 * speck(best.cell + 7.);
  light += close * .10 * (speck(floor(p * 34.)) - .5) * smoothstep(18., 44., size);
  light = mix(light, .93, .62 * (1. - smoothstep(3., 9., size)));
  return vec4(best.yarn * light * shade, best.kind >= 16 ? float(best.kind) / 255. : 0.);
}
`;

const COVER = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.), 0., 1.); }`;

const CLOTH = `#version 300 es
${STITCH}
uniform float tall;
uniform vec3 view;
out vec4 cloth;
void main() {
  vec2 at = vec2(gl_FragCoord.x, tall - gl_FragCoord.y);
  cloth = knit(view.xy + at / vec2(view.z, view.z / ASPECT), view.z);
}`;

const ROOM = `#version 300 es
${STITCH}
uniform sampler2D clothMap;
uniform sampler2D roomMap;
uniform vec2 px;
uniform vec3 view;
uniform vec4 lens;
uniform float bulbs[8];
out vec4 seen;

vec3 lit(vec4 c, vec2 g) {
  int k = int(c.a * 255. + .5);
  vec3 room = texture(roomMap, g / cells).rgb * 2.;
  if (k < 16) return c.rgb * room;
  float on = bulbs[min(k - 16, 7)];
  return c.rgb * mix(room * .7, vec3(1.45), on) + on * .22;
}

void main() {
  vec2 at = vec2(gl_FragCoord.x, px.y - gl_FragCoord.y);
  vec2 grid = vec2(view.z, view.z / ASPECT);
  vec2 g = view.xy + at / grid;
  vec3 colour;
  float r = lens.z > 0. ? length(at - lens.xy) / lens.z : 9.;
  if (r < 1.) {
    vec2 near = view.xy + lens.xy / grid + (at - lens.xy) / grid / lens.w * (1. - .12 * r * r);
    colour = lit(knit(near, view.z * lens.w), near);
    colour *= 1.12 - .3 * smoothstep(.86, 1., r);
    colour += .16 * smoothstep(.34, .0, length((at - lens.xy) / lens.z - vec2(-.42, -.5)) * vec3(1.)) ;
  } else {
    colour = lit(texelFetch(clothMap, ivec2(gl_FragCoord.xy), 0), g);
    if (lens.z > 0.) {
      vec2 d = at - lens.xy;
      float shadow = length(d - lens.z * vec2(.09, .13)) / lens.z;
      vec2 h = mat2(.7071, -.7071, .7071, .7071) * d / lens.z;
      float grip = max(abs(h.y) - .085, max(1.08 - h.x, h.x - 2.));
      vec2 hs = mat2(.7071, -.7071, .7071, .7071) * (d - lens.z * vec2(.07, .1)) / lens.z;
      float gripShadow = max(abs(hs.y) - .085, max(1.08 - hs.x, hs.x - 2.));
      colour *= 1. - .42 * max(smoothstep(1.2, 1.02, shadow), smoothstep(.05, -.03, gripShadow));
      if (grip < 0.) {
        float bend = sqrt(max(0., 1. - pow(h.y / .085, 2.)));
        colour = mix(vec3(.28, .09, .05), vec3(.80, .20, .14), bend * (.72 + .28 * cos((h.x + h.y) * 46.))) * (.6 + .5 * bend);
      }
      if (r < 1.13) {
        float t = (r - 1.065) / .065;
        float bend = sqrt(max(0., 1. - t * t));
        float turn = atan(d.y, d.x);
        colour = mix(vec3(.52, .30, .04), vec3(1., .82, .30), bend * (.7 + .3 * cos(turn * 60. + t * 2.4))) * (.62 + .5 * bend * (.75 - .35 * t * dot(normalize(d), vec2(.57, .82))));
      }
    }
  }
  vec2 edge = at / px - .5;
  colour *= 1. - .34 * smoothstep(.36, .86, length(edge * vec2(1., .92)));
  seen = vec4(colour, 1.);
}`;

function build(gl, source) {
  const program = gl.createProgram();
  for (const [type, text] of [[gl.VERTEX_SHADER, COVER], [gl.FRAGMENT_SHADER, source]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, text);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  const spots = new Map();
  return { program, at: (name) => (spots.has(name) ? spots.get(name) : (spots.set(name, gl.getUniformLocation(program, name)), spots.get(name))) };
}

const SLOTS = ["yarnMap", "fineMap", "shadeMap", "clothMap", "roomMap"];
const ROOM_WIDE = 82;

export function createFabric(canvas) {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, depth: false });
  if (!gl) return flatFabric(canvas);
  const cloth = build(gl, CLOTH);
  const room = build(gl, ROOM);
  const maps = Object.fromEntries(SLOTS.map((name) => [name, gl.createTexture()]));
  const frame = gl.createFramebuffer();
  gl.bindVertexArray(gl.createVertexArray());
  const bind = (name) => {
    gl.activeTexture(gl.TEXTURE0 + SLOTS.indexOf(name));
    gl.bindTexture(gl.TEXTURE_2D, maps[name]);
  };
  for (const name of SLOTS) {
    bind(name);
    const soft = name === "shadeMap" || name === "roomMap" ? gl.LINEAR : gl.NEAREST;
    for (const [key, value] of [[gl.TEXTURE_MIN_FILTER, soft], [gl.TEXTURE_MAG_FILTER, soft], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, key, value);
  }
  let size = null;
  let before = null;
  let drawn = "";

  const load = (name, wide, tall, data, inside = gl.RGBA8, format = gl.RGBA) => {
    bind(name);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, inside, wide, tall, 0, format, gl.UNSIGNED_BYTE, data);
  };

  function use(part) {
    gl.useProgram(part.program);
    SLOTS.forEach((name, i) => part.at(name) && gl.uniform1i(part.at(name), i));
    gl.uniform2f(part.at("cells"), size.wide, size.tall);
  }

  function knitCloth(view, box) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.viewport(0, 0, size.px, size.py);
    use(cloth);
    gl.uniform1f(cloth.at("tall"), size.py);
    gl.uniform3f(cloth.at("view"), ...view);
    if (box) {
      const col = view[2];
      const row = col / ASPECT;
      const x = Math.max(0, Math.floor((box.x0 - 1 - view[0]) * col));
      const y = Math.max(0, Math.floor((box.y0 - 2 - view[1]) * row));
      const x1 = Math.min(size.px, Math.ceil((box.x1 + 2 - view[0]) * col));
      const y1 = Math.min(size.py, Math.ceil((box.y1 + 3 - view[1]) * row));
      if (x1 <= x || y1 <= y) return gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(x, size.py - y1, x1 - x, y1 - y);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.SCISSOR_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  return {
    kind: "webgl2",
    resize({ wide, tall, px, py }) {
      size = { wide, tall, px, py };
      canvas.width = px;
      canvas.height = py;
      load("clothMap", px, py, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, maps.clothMap, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      before = null;
    },
    draw(quilt, { view, room: light, bulbs, lens }) {
      const box = compare(quilt, before);
      if (box) {
        load("yarnMap", size.wide, size.tall, new Uint8Array(quilt.yarn.buffer));
        load("shadeMap", size.wide, size.tall, quilt.shade, gl.R8, gl.RED);
        if (!before || before.version !== quilt.version) load("fineMap", size.wide * 2, size.tall * 2, new Uint8Array(quilt.fine.buffer));
      }
      const key = view.join();
      if (!before || key !== drawn) knitCloth(view, null);
      else if (box) knitCloth(view, box);
      if (box) before = remember(quilt, before);
      drawn = key;
      load("roomMap", light.wide, light.tall, light.data);
      gl.viewport(0, 0, size.px, size.py);
      use(room);
      gl.uniform2f(room.at("px"), size.px, size.py);
      gl.uniform3f(room.at("view"), ...view);
      gl.uniform4f(room.at("lens"), ...(lens ?? [0, 0, 0, 1]));
      gl.uniform1fv(room.at("bulbs"), bulbs);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}

function remember(quilt, before) {
  const kept = before ?? { yarn: new Uint32Array(quilt.yarn.length), shade: new Uint8Array(quilt.shade.length), fine: new Uint32Array(quilt.fine.length) };
  kept.yarn.set(quilt.yarn);
  kept.shade.set(quilt.shade);
  if (kept.version !== quilt.version) kept.fine.set(quilt.fine);
  kept.version = quilt.version;
  return kept;
}

function compare(quilt, before) {
  const { wide, tall } = quilt;
  if (!before) return { x0: 0, y0: 0, x1: wide, y1: tall };
  let x0 = wide, y0 = tall, x1 = -1, y1 = -1;
  const mark = (x, y) => {
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
  };
  for (let i = 0; i < quilt.yarn.length; i++) if (quilt.yarn[i] !== before.yarn[i] || quilt.shade[i] !== before.shade[i]) mark(i % wide, (i / wide) | 0);
  if (before.version !== quilt.version) for (let i = 0; i < quilt.fine.length; i++) if (quilt.fine[i] !== before.fine[i]) mark((i % (wide * 2)) >> 1, (i / (wide * 2)) >> 1);
  return x1 < 0 ? null : { x0, y0, x1, y1 };
}

export function createRoom(wide, tall) {
  const w = ROOM_WIDE;
  const h = Math.max(8, Math.round((tall / wide / ASPECT) * w));
  const data = new Uint8Array(w * h * 4);
  const layers = [];
  return {
    wide: w,
    tall: h,
    data,
    clear: () => (layers.length = 0),
    lamp(index, x, y, reach, [r, g, b], power) {
      const layer = (layers[index] ??= new Float32Array(w * h * 3));
      for (let j = 0; j < h; j++)
        for (let i = 0; i < w; i++) {
          const dx = ((i + 0.5) / w) * wide * ASPECT - x * ASPECT;
          const dy = ((j + 0.5) / h) * tall - y;
          const near = power / (1 + (dx * dx + dy * dy) / (reach * reach)) ** 1.5;
          const at = (j * w + i) * 3;
          layer[at] += r * near;
          layer[at + 1] += g * near;
          layer[at + 2] += b * near;
        }
    },
    mix(base, levels) {
      for (let i = 0; i < w * h; i++)
        for (let c = 0; c < 3; c++) {
          let v = base[c];
          for (let l = 0; l < layers.length; l++) if (layers[l] && levels[l]) v += layers[l][i * 3 + c] * levels[l];
          data[i * 4 + c] = Math.min(255, v * 127.5);
        }
      return this;
    },
  };
}

function flatFabric(canvas) {
  const pen = canvas.getContext("2d");
  const small = document.createElement("canvas");
  const fine = document.createElement("canvas");
  let size = null;
  const stamp = (to, wide, tall, data, shade) => {
    to.width = wide;
    to.height = tall;
    const image = new ImageData(new Uint8ClampedArray(data.buffer.slice(0)), wide, tall);
    for (let i = 0; i < data.length; i++) {
      const at = i * 4;
      const seen = image.data[at + 3] > 0;
      const light = shade ? shade[i] / 128 : 1;
      for (let c = 0; c < 3; c++) image.data[at + c] *= light;
      image.data[at + 3] = seen ? 255 : 0;
    }
    to.getContext("2d").putImageData(image, 0, 0);
  };
  return {
    kind: "flat",
    resize(next) {
      size = next;
      canvas.width = next.px;
      canvas.height = next.py;
    },
    draw(quilt) {
      stamp(small, size.wide, size.tall, quilt.yarn, quilt.shade);
      stamp(fine, size.wide * 2, size.tall * 2, quilt.fine);
      pen.imageSmoothingEnabled = false;
      pen.drawImage(small, 0, 0, size.px, size.py);
      pen.drawImage(fine, 0, 0, size.px, size.py);
    },
  };
}
