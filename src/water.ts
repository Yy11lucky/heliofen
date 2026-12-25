import * as T from 'three'
import type { Clay } from './clay.ts'
import type { Vec } from './clay.ts'

export const currents = { clock: { value: 0 }, rain: { value: 0 } }
const ripples = `
float waterHash(vec2 p){
 vec3 p3 = fract(vec3(p.xyx)*.1031);
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float waterNoise(vec2 p){
 vec2 g=floor(p), v=fract(p);
 v=v*v*(3.-2.*v);
 return mix(mix(waterHash(g),waterHash(g+vec2(1.,0.)),v.x),
            mix(waterHash(g+vec2(0.,1.)),waterHash(g+1.),v.x),v.y);
}
`

// Sample in island space, so adjacent hexagons and forks share a continuous
// surface. The water only carries highlights when it is linked to a spring.
export function movingGlaze(material: T.MeshPhongMaterial) {
  material.customProgramCacheKey = () => 'heliofen-current'
  material.onBeforeCompile = (shader) => {
    shader.uniforms.waterClock = currents.clock
    shader.uniforms.rainfall = currents.rain
    shader.vertexShader =
      'varying vec3 canalPoint;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n canalPoint=(modelMatrix*vec4(position,1.)).xyz;',
      )
    shader.fragmentShader =
      'uniform float waterClock, rainfall; varying vec3 canalPoint;\n' +
      ripples +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      if(diffuseColor.b>diffuseColor.r && diffuseColor.g>.11){
        vec2 p=canalPoint.xz;
        float t=waterClock;
        float a=waterNoise(p*vec2(4.8,8.1)+vec2(.38*t,-1.15*t));
        float b=waterNoise(p*vec2(9.4,5.3)-vec2(t*.89,t*.77)+a*.87);
        float ripple=(1.-smoothstep(.008,.079,abs(a+b*.4-.637)))*smoothstep(.32,.72,b);
        float flakes=smoothstep(.768,.88,a+.17*b);
        float stream=.5+.5*cos(p.y*18.-t*3.2+b*9.);
        float lamplight=pow(max(0.,sin(canalPoint.y*54.+t*7.)),5.);
        vec3 reflected=mix(vec3(.004,.205,.27),vec3(.036,.716,.653),a*.66+b*.34);
        outgoingLight=mix(outgoingLight,reflected,.29)+
          vec3(.482,.79,.73)*(.56*ripple+.48*flakes+.095*stream);
        if(canalPoint.y>.18)outgoingLight+=vec3(.16,.31,.24)*lamplight;
        if(rainfall>.1){
          vec2 cell=p*2.88;
          float wave=fract(waterHash(floor(cell))+t*.79);
          float r=length(fract(cell)-.5);
          float ring=(1.-smoothstep(.002,.05,abs(r-wave*.459)))*(1.-wave);
          outgoingLight+=rainfall*vec3(.46,.61,.72)*ring;
        }
      }
      #include <opaque_fragment>`,
      )
  }
}

export function bankside(s: Clay, x: number, z: number, ports: number[], wet: boolean, seed: number) {
  for (let j = 0; j < 9; j++) {
    const angle = (j * Math.PI * 2) / 9 + 0.031 * Math.sin(seed * 77)
    if (ports.some((p) => Math.cos(p - angle) > 0.55)) continue
    const edge = (r: number, y: number, a = angle): Vec => [x + Math.cos(a) * r, y, z + Math.sin(a) * r]
    s.pebble(j % 3 ? 0xe7ce95 : 0xc0a07d, edge(0.396, 0.057), [0.091, 0.054, 0.067], [0, -angle, 0.21])
    if (!wet || j % 2) continue
    const stem = 0.169 + Math.sin(j * 69 + seed) * 0.076
    for (let i = -1; i <= 1; i++) {
      const h = stem + 0.023 * i
      s.stick(0x689040, edge(0.413, 0.034), edge(0.467, h, angle + i * 0.17), 0.024, 0.008, 5)
      if (i === 0 && j % 4 === 0)
        s.pearl(0xaa632d, edge(0.464, h + 0.014), [0.026, 0.061, 0.026], [0, -angle, -0.19], 7)
    }
    if (j === 2 || j === 6) {
      s.taper(0x8db638, edge(0.221, 0.077), 0.087, 0.074, 0.011, 10)
      for (let k = 0; k < 5; k++) {
        const v = k * Math.PI * 0.4
        const p = edge(0.235, 0.092)
        s.pearl(
          0xffdfd7,
          [p[0] + 0.029 * Math.sin(v), 0.102, p[2] + 0.029 * Math.cos(v)],
          [0.017, 0.019, 0.036],
          [-0.6, v, 0],
          6,
        )
      }
      s.pearl(0xffb421, edge(0.233, 0.114), [0.029, 0.022, 0.027])
    }
  }
}

// A lip that curls over the turf, accelerating into falling ribbons.
// A single instanced-looking point field breaks away into spray below.
export function cascade(x: number, z: number) {
  const root = new T.Group()
  const vertices: number[] = [],
    uv: number[] = [],
    idx: number[] = []
  const across = 23,
    rows = 28
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= across; i++) {
      const u = i / across,
        v = j / rows,
        n = uv.length / 2
      const width = 0.58 * (1 - 0.156 * v + 0.034 * Math.cos(v * 7))
      const y = 0.069 - v * v * 3.37
      const forward = v * 1.11 - 0.473 * v * v
      vertices.push(x + (u - 0.5) * width, y, z + forward + (0.009 + 0.024 * v) * Math.sin(u * 36.5))
      uv.push(u, v)
      if (j < rows && i < across) idx.push(n, n + 1, n + across + 2, n, n + across + 2, n + across + 1)
    }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(idx)
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: currents,
    vertexShader: `
      uniform float clock;
      varying vec2 stripe;
      void main(){
        stripe=uv;
        vec3 p=position;
        p.x+=sin(uv.y*14.+uv.x*3.-clock*4.)*.039*uv.y;
        p.z+=sin(uv.x*42.+clock*2.)*.014*uv.y;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:
      ripples +
      `
      uniform float clock;
      varying vec2 stripe;
      void main(){
        float u=stripe.x,v=stripe.y;
        float field=waterNoise(vec2(u*7.3,v*5.1-clock*2.6));
        float thread=.5+.5*sin(69.*u+1.72*field+v*2.1);
        float spray=smoothstep(.64,.99,v+field*.12);
        vec3 water=mix(vec3(.005,.312,.375),vec3(.019,.812,.766),field*.71+thread*.29);
        water+=vec3(.59,.75,.83)*(smoothstep(.854,.995,thread)*(.15+.45*field)+.29*spray);
        water+=vec3(.627,.86,.87)*(1.-smoothstep(.02,.16,v))*field;
        float alpha=(1.-smoothstep(.723,.998,v+.07*field-.032*thread))*(.81+.18*thread);
        gl_FragColor=vec4(water,alpha);
        #include <colorspace_fragment>
      }`,
  })
  root.add(new T.Mesh(geometry, mat))
  const drops = new T.BufferGeometry()
  const data = Array.from({ length: 60 }, (_, i) => [
    Math.sin(i * 89.23),
    Math.sin(i * 44.113 + 1.29),
    (i * 0.618) % 1,
  ]).flat()
  drops.setAttribute('position', new T.Float32BufferAttribute(data, 3))
  const foam = new T.Points(
    drops,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: currents,
      vertexShader: `uniform float clock;varying float alpha;
    void main(){
      float u=fract(position.z+clock*.76);
      float v=position.z<.34?u:.66+.34*u;
      vec3 p=vec3(position.x*(.25+v*.126),.076-v*v*3.41,v*1.11-.473*v*v+position.y*.14*v);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      gl_PointSize=2.35+4.4*(1.-position.z);
      alpha=sin(u*3.14159)*(.32+.67*v);
    }`,
      fragmentShader: `varying float alpha;
      void main(){float a=(1.-smoothstep(.18,.5,length(gl_PointCoord-.5)))*alpha;
      gl_FragColor=vec4(.717,1.,.99,a);}`,
    }),
  )
  foam.position.set(x, 0, z)
  foam.frustumCulled = false
  root.add(foam)
  return root
}
