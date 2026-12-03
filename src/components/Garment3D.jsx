import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { MODELS_3D, TINTS_3D } from '../data/disena'

// Vista 3D de "Diseña la tuya": tiñe la tela del modelo con el color escogido y
// proyecta la imagen del cliente en cada zona (frente, espalda o manga).
// El modelo trae su propia textura (azul oscuro); se usa solo su luz y sombra.

const ZONE_IDS = ['centro', 'corazon', 'manga', 'abajo', 'espalda']
const AXIS = { centro: 0, corazon: 0, abajo: 0, espalda: 1, manga: 2 } // 0 frente, 1 espalda, 2 lado
const VIEW_OF = { centro: 'frente', corazon: 'frente', abajo: 'frente', espalda: 'espalda', manga: 'lado' }
const VIEWS = [['frente', 'Frente'], ['lado', 'Lado'], ['espalda', 'Espalda'], ['girar', '↻ Girar']]

// Recuadro lila que marca la zona mientras no tiene imagen.
function drawPlaceholder(x, x0, y0, size) {
  const k = size / 256
  x.fillStyle = 'rgba(143,116,196,0.35)'
  x.fillRect(x0, y0, size, size)
  x.strokeStyle = 'rgba(143,116,196,0.95)'
  x.lineWidth = 14 * k
  x.setLineDash([28 * k, 18 * k])
  x.strokeRect(x0 + 7 * k, y0 + 7 * k, size - 14 * k, size - 14 * k)
  x.setLineDash([])
}

// Todas las imágenes van en una sola textura (atlas): una casilla por zona, 3 columnas x 2 filas.
// Cada imagen se estira a su casilla; el recuadro de la zona en 3D usa su forma real, así no se deforma.
const COLS = 3
const ROWS = 2
const PAD = 16 // margen de cada casilla, para que una imagen no se mezcle con la vecina

// Brillo medio (lineal) de la textura del modelo, para teñirla de cualquier color.
function meanLuminance(tex) {
  try {
    const c = document.createElement('canvas')
    c.width = c.height = 64
    const x = c.getContext('2d', { willReadFrequently: true })
    x.drawImage(tex.image, 0, 0, 64, 64)
    const d = x.getImageData(0, 0, 64, 64).data
    const lin = (v) => { const k = v / 255; return k <= 0.04045 ? k / 12.92 : ((k + 0.055) / 1.055) ** 2.4 }
    let sum = 0
    for (let i = 0; i < d.length; i += 4) sum += 0.2126 * lin(d[i]) + 0.7152 * lin(d[i + 1]) + 0.0722 * lin(d[i + 2])
    const m = sum / (d.length / 4)
    return m > 0.002 ? m : null
  } catch {
    return null
  }
}

// designs: { [zona]: canvas } con la imagen de cada zona.
export default function Garment3D({ garment, color, designs, zones, focus, className = '', onError }) {
  const wrapRef = useRef(null)
  const s = useRef({}) // estado de three.js (no provoca re-render)
  const [progress, setProgress] = useState(0)
  const [ready, setReady] = useState(false)
  const [view, setView] = useState('girar')
  const [hint, setHint] = useState(true)

  // Montaje: escena, cámara, carga del modelo.
  useEffect(() => {
    const wrap = wrapRef.current
    const cfg = MODELS_3D[garment]
    let renderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    } catch {
      onError?.()
      return undefined
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.toneMapping = THREE.NeutralToneMapping
    renderer.domElement.className = 'block h-full w-full cursor-grab touch-none active:cursor-grabbing'
    wrap.prepend(renderer.domElement)

    const scene = new THREE.Scene()
    const pmrem = new THREE.PMREMGenerator(renderer)
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    const camera = new THREE.PerspectiveCamera(35, 1, 0.01, 100)
    const controls = new OrbitControls(camera, renderer.domElement)
    Object.assign(controls, { enableDamping: true, autoRotate: true, autoRotateSpeed: 1.2, enablePan: false })

    const cell = renderer.capabilities.maxTextureSize >= 4096 ? 1024 : 512
    const atlas = document.createElement('canvas')
    atlas.width = COLS * cell
    atlas.height = ROWS * cell
    const dtex = new THREE.CanvasTexture(atlas)
    dtex.colorSpace = THREE.SRGBColorSpace
    dtex.anisotropy = 8
    // Casilla de cada zona en coordenadas de la textura (la textura va volteada en y).
    const cells = ZONE_IDS.map((_, i) => {
      const col = i % COLS
      const row = Math.floor(i / COLS)
      const inner = cell - 2 * PAD
      return new THREE.Vector4(
        (col * cell + PAD) / atlas.width, 1 - (row * cell + cell - PAD) / atlas.height,
        inner / atlas.width, inner / atlas.height,
      )
    })
    const U = {
      uDesign: { value: dtex },
      uCell: { value: cells },
      uRect: { value: ZONE_IDS.map(() => new THREE.Vector4()) },
      uAxis: { value: ZONE_IDS.map((z) => AXIS[z]) },
      uOn: { value: ZONE_IDS.map(() => 0) },
      uTint: { value: new THREE.Color(TINTS_3D[color] || '#f2f2f2') },
      uMeanL: { value: cfg.meanL || 0.03 },
      uMid: { value: new THREE.Vector3() },
      uSleeveX: { value: 0.3 },
      uFocus: { value: -1 },
      uTime: { value: 0 },
    }
    const st = s.current
    Object.assign(st, { renderer, scene, camera, controls, U, dtex, atlas, cell, anim: null, R: null, alive: true })

    const resize = () => {
      const w = wrap.clientWidth
      const h = wrap.clientHeight
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
    const ro = new ResizeObserver(resize)
    ro.observe(wrap)
    resize()

    const patch = (mat) => {
      mat.onBeforeCompile = (sh) => {
        Object.assign(sh.uniforms, U)
        sh.vertexShader = 'varying vec3 vWP; varying vec3 vWN;\n' + sh.vertexShader.replace(
          '#include <project_vertex>',
          '#include <project_vertex>\n vWP=(modelMatrix*vec4(transformed,1.0)).xyz; vWN=normalize(mat3(modelMatrix)*objectNormal);',
        )
        sh.fragmentShader = `varying vec3 vWP; varying vec3 vWN;
uniform sampler2D uDesign; uniform vec4 uCell[5]; uniform vec4 uRect[5]; uniform int uAxis[5]; uniform float uOn[5];
uniform vec3 uTint; uniform float uMeanL; uniform vec3 uMid; uniform float uSleeveX; uniform int uFocus; uniform float uTime;
` + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
  float L = dot(diffuseColor.rgb, vec3(0.2126,0.7152,0.0722));
  diffuseColor.rgb = uTint*clamp(L/uMeanL,0.0,1.7);
  vec3 q = vWP - uMid;
  vec3 nn = normalize(vWN);
  for(int i=0;i<5;i++){
    if(uOn[i]<0.5) continue;
    vec2 p; bool ok;
    if(uAxis[i]==0){ p=vec2(q.x,q.y); ok = nn.z>0.1 && q.z>0.0; }
    else if(uAxis[i]==1){ p=vec2(-q.x,q.y); ok = nn.z<-0.1 && q.z<0.0; }
    else { p=vec2(-q.z,q.y); ok = nn.x>-0.25 && q.x>uSleeveX; }
    vec2 uv = (p-uRect[i].xy)/uRect[i].zw + 0.5;
    if(ok && uv.x>0.0 && uv.x<1.0 && uv.y>0.0 && uv.y<1.0){
      vec4 d = texture2D(uDesign, uCell[i].xy + uv*uCell[i].zw);
      diffuseColor.rgb = mix(diffuseColor.rgb, d.rgb, d.a);
      if(i==uFocus){
        // Zona recién escogida: borde lila que late.
        float e = min(min(uv.x,1.0-uv.x),min(uv.y,1.0-uv.y));
        float pulse = 0.55+0.45*sin(uTime*6.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.80,0.70,1.0), (e<0.045 ? 0.95 : 0.12)*pulse);
      }
    }
  }`)
      }
      if (mat.specularColor) mat.specularColor.multiplyScalar(0.5) // menos brillo: el negro se ve negro
      mat.needsUpdate = true
    }

    const loader = new GLTFLoader()
    loader.setMeshoptDecoder(MeshoptDecoder)
    loader.load(cfg.url, (g) => {
      if (!st.alive) return
      const root = g.scene
      scene.add(root)
      root.updateMatrixWorld(true)
      root.traverse((o) => {
        if (!o.isMesh) return
        if (o.material.map && !cfg.meanL) U.uMeanL.value = meanLuminance(o.material.map) || 0.03
        patch(o.material)
      })
      const box = new THREE.Box3().setFromObject(root)
      const size = box.getSize(new THREE.Vector3())
      box.getCenter(U.uMid.value)
      st.size = size
      const W = size.x
      const H = size.y
      const top = H / 2
      // El logo de la manga se alinea con la línea del hombro: la costura de arriba,
      // medida donde termina el hombro. Así queda bajo el hombro y no detrás del brazo.
      const sy = top - cfg.zones.manga[1] * H
      const v = new THREE.Vector3()
      let minX = Infinity
      let n = 0
      const ridge = [] // [y, z] de los puntos más altos cerca del final del hombro
      root.traverse((o) => {
        if (!o.isMesh) return
        const pos = o.geometry.attributes.position
        for (let i = 0; i < pos.count; i += 3) {
          v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld).sub(U.uMid.value)
          if (Math.abs(v.y - sy) < 0.015 * H && v.x > 0.3 * W) { minX = Math.min(minX, v.x); n++ }
          if (v.x > 0.28 * W && v.x < 0.36 * W) ridge.push(v.y, v.z)
        }
      })
      let maxY = -Infinity
      for (let i = 0; i < ridge.length; i += 2) maxY = Math.max(maxY, ridge[i])
      let sz = 0
      let k = 0
      for (let i = 0; i < ridge.length; i += 2) if (ridge[i] > maxY - 0.01 * H) { sz += ridge[i + 1]; k++ }
      U.uSleeveX.value = n ? minX - 0.03 * W : 0.3 * W
      st.R = {}
      for (const id of ZONE_IDS) {
        const [cx, cy, w] = cfg.zones[id]
        st.R[id] = id === 'manga'
          ? [k ? -sz / k : 0, sy, w * W]
          : [cx * W, cy >= 0 ? top - cy * H : -top - cy * H, w * W]
      }
      controls.target.copy(U.uMid.value)
      camera.position.set(U.uMid.value.x, U.uMid.value.y + 0.05 * H, U.uMid.value.z + fitDist())
      controls.minDistance = 0.9 * H
      controls.maxDistance = 2 * fitDist()
      controls.update()
      st.applyZones?.()
      setReady(true)
    }, (p) => { if (p.total) setProgress(Math.round((p.loaded / p.total) * 100)) }, () => { if (st.alive) onError?.() })

    // Distancia para que la prenda quepa completa (alto y ancho).
    function fitDist() {
      const f = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
      const sz2 = st.size || new THREE.Vector3(1, 1, 1)
      return 1.25 * Math.max(sz2.y / (2 * f), sz2.x / (2 * f * camera.aspect)) + sz2.z / 2
    }
    st.fitDist = fitDist

    const onStart = () => { st.anim = null; controls.autoRotate = false; setView(null); setHint(false) }
    controls.addEventListener('start', onStart)
    const hintTimer = setTimeout(() => setHint(false), 4000)

    renderer.setAnimationLoop((now) => {
      const a = st.anim
      if (a) {
        const k = Math.min(1, (now - a.t0) / 700)
        const e = 1 - (1 - k) ** 3
        const sp = new THREE.Spherical(a.sf.radius + (a.st.radius - a.sf.radius) * e, a.sf.phi + (a.st.phi - a.sf.phi) * e, a.sf.theta + a.dth * e)
        camera.position.copy(new THREE.Vector3().setFromSpherical(sp).add(controls.target))
        if (k >= 1) st.anim = null
      }
      U.uTime.value = now / 1000
      controls.update()
      renderer.render(scene, camera)
    })

    return () => {
      st.alive = false
      clearTimeout(hintTimer)
      ro.disconnect()
      controls.removeEventListener('start', onStart)
      controls.dispose()
      renderer.setAnimationLoop(null)
      scene.traverse((o) => {
        if (o.isMesh) {
          o.geometry.dispose()
          for (const k of ['map', 'normalMap', 'metalnessMap', 'roughnessMap']) o.material[k]?.dispose()
          o.material.dispose()
        }
      })
      scene.environment?.dispose()
      pmrem.dispose()
      st.dtex.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [garment]) // eslint-disable-line react-hooks/exhaustive-deps

  // Zonas e imágenes: se dibuja cada imagen en su casilla y el recuadro de cada zona toma la forma de su imagen.
  useEffect(() => {
    const st = s.current
    if (!st.U) return
    const { atlas, cell } = st
    const x = atlas.getContext('2d')
    x.clearRect(0, 0, atlas.width, atlas.height)
    x.imageSmoothingQuality = 'high'
    const inner = cell - 2 * PAD
    const ratios = ZONE_IDS.map((id, i) => {
      const x0 = (i % COLS) * cell + PAD
      const y0 = Math.floor(i / COLS) * cell + PAD
      const img = designs?.[id]
      if (!img) { drawPlaceholder(x, x0, y0, inner); return 1 }
      x.drawImage(img, x0, y0, inner, inner)
      return img.height / img.width
    })
    st.dtex.needsUpdate = true
    st.applyZones = () => {
      if (!st.R) return
      ZONE_IDS.forEach((id, i) => {
        const [cx, cy, box] = st.R[id]
        const ratio = ratios[i]
        const w = ratio > 1 ? box / ratio : box
        const h = ratio > 1 ? box : box * ratio
        st.U.uRect.value[i].set(cx, cy, w, h)
        st.U.uOn.value[i] = zones.includes(id) ? 1 : 0
      })
    }
    st.applyZones()
  }, [designs, zones, ready]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    s.current.U?.uTint.value.set(TINTS_3D[color] || '#f2f2f2')
  }, [color])

  // Resalta por un momento la zona que el cliente acaba de tocar ({ id, n }: n cambia en cada toque).
  useEffect(() => {
    const U = s.current.U
    if (!U) return undefined
    const id = focus?.id
    U.uFocus.value = id ? ZONE_IDS.indexOf(id) : -1
    if (!id) return undefined
    if (ready) goView(VIEW_OF[id])
    const t = setTimeout(() => { U.uFocus.value = -1 }, 2600)
    return () => clearTimeout(t)
  }, [focus, ready]) // eslint-disable-line react-hooks/exhaustive-deps

  function goView(v) {
    const st = s.current
    if (!st.R) return
    setView(v)
    setHint(false)
    if (v === 'girar') {
      st.anim = null
      st.controls.autoRotate = true
      return
    }
    st.controls.autoRotate = false
    const t = st.controls.target
    const dir = v === 'espalda' ? new THREE.Vector3(0, 0.05, -1) : v === 'lado' ? new THREE.Vector3(1, 0.05, 0.05) : new THREE.Vector3(0, 0.05, 1)
    const sf = new THREE.Spherical().setFromVector3(st.camera.position.clone().sub(t))
    const sp = new THREE.Spherical().setFromVector3(dir.normalize().multiplyScalar(st.fitDist()))
    let dth = sp.theta - sf.theta
    if (dth > Math.PI) dth -= 2 * Math.PI
    if (dth < -Math.PI) dth += 2 * Math.PI
    st.anim = { t0: performance.now(), sf, st: sp, dth }
  }

  return (
    <div
      ref={wrapRef}
      className={`relative overflow-hidden rounded-2xl ring-1 ring-white/10 ${className}`}
      style={{ background: 'radial-gradient(120% 90% at 50% 30%, #34303f 0%, #16151b 55%, #0b0b0d 100%)' }}
    >
      {!ready && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 font-body text-sm text-chalk/70">
          <span className="h-10 w-10 animate-spin rounded-full border-[3px] border-white/15 border-t-grape" />
          Cargando tu prenda en 3D…
          <span className="h-1 w-40 overflow-hidden rounded bg-white/10">
            <span className="block h-full bg-grape transition-all" style={{ width: `${progress}%` }} />
          </span>
        </div>
      )}
      {ready && (
        <span className={`pointer-events-none absolute left-1/2 top-4 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/50 px-3 py-1.5 font-body text-xs text-white/80 transition-opacity duration-700 ${hint ? 'opacity-100' : 'opacity-0'}`}>
          Arrastra para girar · pellizca para acercar
        </span>
      )}
      <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-1 rounded-full bg-black/60 p-1.5 backdrop-blur">
        {VIEWS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => goView(id)}
            aria-pressed={view === id}
            className={`whitespace-nowrap rounded-full px-3.5 py-2 font-body text-[13px] transition-all active:scale-95 ${view === id ? 'bg-white text-ink' : 'text-white hover:bg-white/10'}`}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  )
}
