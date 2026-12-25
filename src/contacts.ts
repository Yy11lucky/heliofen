import * as T from 'three'

/** One pass for soft contact around each root ball, plinth and foundation.
 * Direct sun shadows still use the real mesh silhouette and sun direction. */
export class Contacts {
  private vertices: number[] = []
  private triples: number[] = []
  private uv: number[] = []
  seed(x: number, z: number, radius: number, depth = radius) {
    const base = this.vertices.length / 3
    for (const dx of [-1, 1])
      for (const dz of [-1, 1]) {
        this.vertices.push(x + radius * dx, 0.012, z + depth * dz)
        this.uv.push(dx, dz)
      }
    this.triples.push(base, base + 1, base + 2, base + 1, base + 3, base + 2)
  }
  mesh() {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(this.vertices, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    geo.setIndex(this.triples)
    const mat = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 v;void main(){v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 v;void main(){
        float r=dot(v,v);
        float d=.43*(1.-smoothstep(.026,.961,r))+.11*(1.-smoothstep(.04,.49,r));
        gl_FragColor=vec4(.061,.163,.093,d);
      }`,
    })
    const plane = new T.Mesh(geo, mat)
    plane.renderOrder = -5
    return plane
  }
}
