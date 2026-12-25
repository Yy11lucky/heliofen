import * as T from 'three'
import type { Palette } from './flora.ts'
import { Clay, mix } from './clay.ts'
import type { Sky, Theme } from './atlas.ts'
import { rand } from './atlas.ts'
import { airship } from './buildings.ts'
import { tinyIsland } from './island.ts'

export function sky(p: Palette, hero: boolean, theme: Theme) {
  const layer = new T.Group()
  const uniforms = {
    clock: { value: 0 },
    haze: { value: new T.Color(p.haze) },
    zenith: { value: new T.Color(p.sky) },
    home: { value: hero ? 1 : 0 },
    dusk: { value: theme === 'dusk' ? 1 : 0 },
    damp: { value: 0 },
    mist: { value: 0 },
    warm: { value: 0 },
    ratio: { value: 1 },
  }
  const sky = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      depthWrite: false,
      depthTest: false,
      uniforms,
      vertexShader: `varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}`,
      fragmentShader: `varying vec2 v;uniform vec3 haze,zenith;uniform float clock,ratio,home,damp,mist,warm,dusk;
 float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.005837))));}
 void main(){
   vec2 p=vec2((v.x-.7)*ratio,v.y-.746);
   float r=length(p);
   vec3 base=mix(haze,zenith,smoothstep(.22,1.14,v.y));
   base=mix(base,zenith*.79+vec3(.04,.13,.074),(1.-smoothstep(-.14,.36,v.y))*.734);
   float theta=atan(p.y,p.x+.00001);
   float ray=sin(theta*11.+sin(theta*7.)+.077*clock);
   float clarity=(1.-.96*damp)*(1.-.82*mist);
   float corona=exp(-r*3.47)*(1.+.26*ray*smoothstep(.035,.14,r));
   base+=vec3(.263,.178,.072)*corona*clarity;
   float size=mix(.040+dusk*.016,.091,home);
   float disc=1.-smoothstep(size-.001,size+.0016,r);
   vec3 amber=mix(vec3(.97,.81,.45),vec3(1.,.56,.19),dusk);
   base+=amber*clarity*(.82*disc+.13*exp(-r*15.));
   if(dusk>.5){
     // A sparse seeded star field. Glints fall behind the physical clouds.
     vec2 cell=vec2((v.x-.5)*ratio,v.y)*17.;
     float seed=hash(floor(cell));
     vec2 d=abs(fract(cell)-.25-.5*vec2(fract(41.2*seed),fract(55.7*seed)));
     float twinkle=.75+.25*sin(clock*1.46+seed*92.);
     float glint=1.-smoothstep(.0,.055,length(d));
     glint+=max(0.,1.-(d.x*d.y*1150.+length(d)*8.))*step(.923,seed);
     float line=.767+sin((v.x-.5)*ratio*5.2+clock*.033)*.105;
     float veil=exp(-abs(v.y-line)*12.);
     base+=vec3(.024,.059,.06)*veil*clarity;
     base+=vec3(.95,.85,.71)*glint*step(.72,seed)*smoothstep(.62,.94,v.y)*twinkle*clarity;
   }
   base=mix(base,vec3(.28,.56,.71),damp*.48);base=mix(base,vec3(.84,.86,.82),mist*.5);base+=warm*vec3(.132,.044,.0);
   base+=.009*(hash(gl_FragCoord.xy)-.5);
   gl_FragColor=vec4(base,1.);
   #include <colorspace_fragment>
 }`,
    }),
  )
  sky.renderOrder = -1000
  sky.frustumCulled = false
  layer.add(sky)
  const balloon = airship()
  layer.add(balloon)
  const rnd = rand(4100)
  const sunlight = mix(theme === 'dusk' ? 0xffb9a1 : p.haze, 0xffffff, 0.72)
  const underside = mix(p.sky, theme === 'dusk' ? 0xf6afc4 : 0xe8ebf5, 0.58)
  const rainTint = new T.Color(0x9fbaca)
  const clouds = Array.from({ length: 14 }, (_, i) => {
    const clay = new Clay(),
      c = mix(p.haze, 0xffffff, 0.74)
    for (let j = 0; j < 6; j++)
      clay.pearl(
        c,
        [j * 0.457 - 1.09, 0.267 * Math.sin(j * 0.593) + rnd() * 0.176, rnd() * 0.278],
        [0.727, 0.188 + rnd() * 0.329, 0.513],
        [0, 0, 0],
        10,
      )
    // Colour the underside of each puff once. All puffs in a bank share
    // one draw call and retain the same sunlit edge while the camera turns.
    const mat = new T.MeshBasicMaterial({ vertexColors: true })
    const o = clay.mesh(mat, false)
    const { position, color, normal } = o.geometry.attributes
    const tone = new T.Color()
    for (let j = 0; j < position.count; j++) {
      const light = Math.min(
        1,
        Math.max(0, 0.4 + position.getY(j) * 0.78 + normal.getY(j) * 0.35 - normal.getX(j) * 0.1),
      )
      tone
        .copy(underside)
        .lerp(sunlight, light)
        .multiplyScalar(0.98 + 0.074 * light)
      color.setXYZ(j, tone.r, tone.g, tone.b)
    }
    o.receiveShadow = false
    layer.add(o)
    return {
      o,
      mat,
      x: rnd() - 0.5,
      y: i < 8 ? rnd() * 0.258 - 0.51 : rnd() * 0.279 + 0.187,
      size: 0.043 + rnd() * 0.118,
      speed: 0.0006 + rnd() * 0.002,
    }
  })
  const islands = [771, 114, 38].map((id) => tinyIsland(p, id, theme === 'snow'))
  layer.add(...islands)
  const spots = [
    [-0.418, 0.067, 0.054],
    [0.492, 0.214, 0.045],
    [0.463, -0.258, 0.058],
  ]
  const pts = new Float32Array(156 * 3),
    g = new T.BufferGeometry()
  for (let i = 0; i < pts.length; i++) pts[i] = (rnd() - 0.5) * 23
  g.setAttribute('position', new T.BufferAttribute(pts, 3))
  const pollen = new T.Points(
    g,
    new T.PointsMaterial({
      color: 0xffefa6,
      size: 0.047,
      transparent: true,
      opacity: 0.84,
      depthWrite: false,
    }),
  )
  layer.add(pollen)
  const streaks = new Float32Array(216 * 6),
    rainGeo = new T.BufferGeometry()
  const drops = Array.from({ length: 216 }, () => [rnd() * 19 - 9.5, rnd() * 10, rnd() * 19 - 9.5])
  rainGeo.setAttribute('position', new T.BufferAttribute(streaks, 3).setUsage(T.DynamicDrawUsage))
  const rain = new T.LineSegments(
    rainGeo,
    new T.LineBasicMaterial({ color: 0xe4ffff, opacity: 0.61, transparent: true, depthWrite: false }),
  )
  rain.frustumCulled = false
  layer.add(rain)
  const right = new T.Vector3(),
    up = new T.Vector3(),
    back = new T.Vector3()
  return {
    layer,
    update: (
      time: number,
      camera: T.OrthographicCamera,
      center: T.Vector3,
      w: number,
      h: number,
      weather: Sky,
    ) => {
      uniforms.clock.value = time
      uniforms.ratio.value = w / h
      uniforms.warm.value = weather === 'warm' ? 1 : 0
      uniforms.mist.value = weather === 'mist' ? 1 : 0
      uniforms.damp.value = weather === 'rain' ? 1 : 0
      rain.visible = weather === 'rain'
      pollen.visible = !rain.visible
      if (rain.visible) {
        for (let j = 0; j < drops.length; j++) {
          const [x, y, z] = drops[j],
            alt = 7.81 - ((y + time * 7.36) % 10)
          streaks.set([x + alt * 0.177, alt, z, x + alt * 0.177 - 0.041, alt - 0.23, z], j * 6)
        }
        rainGeo.attributes.position.needsUpdate = true
      }
      right.set(1, 0, 0).applyQuaternion(camera.quaternion)
      up.set(0, 1, 0).applyQuaternion(camera.quaternion)
      back.set(0, 0, -1).applyQuaternion(camera.quaternion)
      function put(o: T.Object3D, x: number, y: number, z: number) {
        o.position
          .copy(center)
          .addScaledVector(right, x * w)
          .addScaledVector(up, y * h)
          .addScaledVector(back, z)
      }
      for (const { o, mat, x, y, size, speed } of clouds) {
        mat.color.set(0xffffff).lerp(rainTint, weather === 'rain' ? 0.65 : weather === 'mist' ? 0.23 : 0)
        put(o, ((x + 0.931 + time * speed) % 1.6) - 0.8, y, 23 + size * 3)
        o.quaternion.copy(camera.quaternion)
        o.scale.setScalar(size * h * (w < h ? 0.56 : 0.879))
      }
      islands.forEach((obj, i) => {
        const [x, y, scale] = spots[i]
        put(obj, x, y + Math.sin(time * 0.31 + i) * 0.009, 18)
        obj.scale.setScalar(scale * h * (w < h ? 0.54 : 0.91))
        obj.rotation.y = time * 0.034 + i
      })
      pollen.rotation.y = time * 0.017
      pollen.position.y = Math.sin(time * 0.17)
      const mobile = w / h < 1
      put(
        balloon,
        hero ? (mobile ? 0.33 : 0.016) + 0.026 * Math.sin(time * 0.139) : -0.194,
        (mobile ? 0.267 : 0.349) + 0.023 * Math.sin(time * 0.43),
        10.6,
      )
      balloon.rotation.set(0.054, camera.rotation.y - 0.33, Math.sin(time * 0.44) * 0.062)
      balloon.scale.setScalar(h * (hero ? (mobile ? 0.031 : 0.047) : 0.041))
    },
  }
}
