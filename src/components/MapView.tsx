import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react"
import * as maplibregl from "maplibre-gl"
import "maplibre-gl/dist/maplibre-gl.css"
import { KIND, MECH, ROLE, logoUrl, type Index, type Mech, type Org, type Role } from "@/lib/atlas"

export const REGIONS: { k: string; b: [[number, number], [number, number]] }[] = [
  { k: "North America", b: [[-128, 22], [-58, 52]] },
  { k: "Northeast", b: [[-80, 37], [-66, 47]] },
  { k: "Mid-Atlantic", b: [[-80.5, 35.5], [-73, 41.5]] },
  { k: "Gulf Coast", b: [[-99, 27], [-84, 33]] },
  { k: "West Coast", b: [[-125, 31], [-115, 50]] },
  { k: "Canada", b: [[-128, 42], [-58, 52]] },
]

export interface MapHandle {
  flyToOrg: (o: Org, mobile: boolean) => void
  fitRegion: (i: number) => void
  fitOrgs: (os: Org[]) => void
}

interface Props {
  ix: Index
  dark: boolean
  roles: Record<Role, boolean>
  only?: Set<string> | null
  mechs: Record<Mech, boolean>
  sel: string | null
  focus: { core: Set<string>; near: Set<string> } | null
  path: Set<string> | null
  onSelect: (id: string) => void
  onBackground: () => void
}

const styleUrl = (dark: boolean) => `https://tiles.openfreemap.org/styles/${dark ? "dark" : "positron"}`
const css = (v: string) => getComputedStyle(document.documentElement).getPropertyValue(v).trim()

// A gentle arc between two points so overlapping connections stay readable.
function arc(a: [number, number], b: [number, number], bend = 0.18): [number, number][] {
  const [x1, y1] = a
  const [x2, y2] = b
  const mx = (x1 + x2) / 2
  const my = (y1 + y2) / 2
  const dx = x2 - x1
  const dy = y2 - y1
  const cx = mx - dy * bend
  const cy = my + dx * bend
  const pts: [number, number][] = []
  for (let i = 0; i <= 24; i++) {
    const t = i / 24
    pts.push([(1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * cx + t * t * x2, (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * cy + t * t * y2])
  }
  return pts
}

function lineGeo(p: Props) {
  const { ix, roles, mechs, sel, focus, path } = p
  const feats = []
  for (const l of ix.links) {
    const a = ix.org[l.source]
    const b = ix.org[l.target]
    if (a.lat == null || b.lat == null || a.lng == null || b.lng == null) continue
    if (!roles[a.role] || !roles[b.role]) continue
    if (p.only && (!p.only.has(a.id) || !p.only.has(b.id))) continue
    const mech = KIND[l.kind].group
    if (!mechs[mech] && !(path && path.has(l.id))) continue
    if (a.lat === b.lat && a.lng === b.lng) continue
    let w = 0.35
    if (path) w = path.has(l.id) ? 1 : 0.05
    else if (sel) w = l.source === sel || l.target === sel ? 1 : 0.05
    else if (focus) w = focus.core.has(l.source) || focus.core.has(l.target) ? 0.75 : 0.06
    feats.push({
      type: "Feature" as const,
      properties: { id: l.id, mech, w, label: `${a.short || a.name} → ${b.short || b.name}: ${l.label}` },
      geometry: { type: "LineString" as const, coordinates: arc([a.lng, a.lat], [b.lng, b.lat]) },
    })
  }
  feats.sort((x, y) => x.properties.w - y.properties.w)
  return { type: "FeatureCollection" as const, features: feats }
}

export const MapView = forwardRef<MapHandle, Props>(function MapView(p, ref) {
  const box = useRef<HTMLDivElement>(null)
  const map = useRef<maplibregl.Map | null>(null)
  const markers = useRef<Record<string, { m: maplibregl.Marker; el: HTMLButtonElement }>>({})
  const props = useRef(p)
  props.current = p
  const darkRef = useRef(p.dark)

  useImperativeHandle(ref, () => ({
    flyToOrg(o, mobile) {
      const m = map.current
      if (!m || o.lat == null || o.lng == null) return
      m.flyTo({ center: [o.lng, o.lat], zoom: Math.max(m.getZoom(), 5), duration: 900, offset: mobile ? [0, -Math.round(window.innerHeight * 0.2)] : [-210, 0] })
    },
    fitOrgs(os) {
      const pts = os.filter((o) => o.lat != null && o.lng != null)
      if (pts.length < 2) return
      const b = new maplibregl.LngLatBounds()
      for (const o of pts) b.extend([o.lng!, o.lat!])
      map.current?.fitBounds(b, { padding: { top: 60, bottom: 60, left: 60, right: window.innerWidth > 767 ? 480 : 60 }, maxZoom: 7, duration: 900 })
    },
    fitRegion(i) {
      map.current?.fitBounds(REGIONS[i].b, { padding: 40, duration: 900 })
    },
  }))

  const [failed, setFailed] = useState(false)
  useEffect(() => {
    // the map needs WebGL; when a browser can't start it, show a way forward instead of a blank panel
    let m: maplibregl.Map
    try {
      m = new maplibregl.Map({
      container: box.current!,
      style: styleUrl(darkRef.current),
      bounds: REGIONS[0].b,
      fitBoundsOptions: { padding: 30 },
      minZoom: 1.5,
      maxZoom: 13,
      attributionControl: { compact: true },
      renderWorldCopies: false,
      touchPitch: false,
      })
    } catch {
      setFailed(true)
      return
    }
    m.touchZoomRotate.disableRotation()
    m.dragRotate.disable()
    map.current = m
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right")
    m.getCanvas().setAttribute("aria-label", "Map of organizations and their connections. Arrow keys pan, plus and minus zoom.")
    const stop = (e: Event) => e.preventDefault()
    document.addEventListener("gesturestart", stop, { passive: false })

    const warm = () => {
      const d = darkRef.current
      for (const l of m.getStyle().layers ?? []) {
        const id = l.id.toLowerCase()
        try {
          if (l.type === "background") m.setPaintProperty(l.id, "background-color", d ? "#14110d" : "#ebe5da")
          else if (l.type === "fill" && id.includes("water")) m.setPaintProperty(l.id, "fill-color", d ? "#0c0a08" : "#dcd4c5")
          else if (l.type === "fill" && /landcover|landuse|park|wood|grass/.test(id)) m.setPaintProperty(l.id, "fill-opacity", d ? 0.25 : 0.35)
          else if (l.type === "line" && id.includes("boundary")) m.setPaintProperty(l.id, "line-color", d ? "#3a3229" : "#b8ae9e")
          else if (l.type === "symbol" && /place|country|state/.test(id)) {
            m.setPaintProperty(l.id, "text-color", d ? "#8a8177" : "#6e6457")
            m.setPaintProperty(l.id, "text-halo-color", d ? "#0c0a08" : "#f2eee6")
          }
        } catch {
          /* layer without that paint property */
        }
      }
    }
    const addLines = () => {
      warm()
      if (m.getSource("links")) return
      m.addSource("links", { type: "geojson", data: lineGeo(props.current) })
      const color: maplibregl.ExpressionSpecification = [
        "match",
        ["get", "mech"],
        "money",
        css("--r-capital"),
        "contracts",
        css("--clay"),
        "work",
        css("--r-robotics"),
        css("--text-3"),
      ]
      m.addLayer({
        id: "links",
        type: "line",
        source: "links",
        layout: { "line-cap": "round" },
        paint: {
          "line-color": color,
          "line-width": ["interpolate", ["linear"], ["get", "w"], 0, 0.6, 1, 2.2],
          "line-opacity": ["get", "w"],
        },
      })
      m.addLayer({
        id: "links-hit",
        type: "line",
        source: "links",
        filter: [">", ["get", "w"], 0.3],
        paint: { "line-color": "#000", "line-opacity": 0, "line-width": 10 },
      })
      const pop = new maplibregl.Popup({ closeButton: false, closeOnClick: false, offset: 8 })
      m.on("mousemove", "links-hit", (e) => {
        const f = e.features?.[0]
        if (!f) return
        m.getCanvas().style.cursor = "pointer"
        pop.setLngLat(e.lngLat).setText(String(f.properties?.label ?? "")).addTo(m)
      })
      m.on("mouseleave", "links-hit", () => {
        m.getCanvas().style.cursor = ""
        pop.remove()
      })
    }
    m.on("style.load", addLines)
    m.on("click", (e) => {
      if ((e.originalEvent.target as HTMLElement).closest(".om")) return
      props.current.onBackground()
    })

    // markers, one per located org
    for (const o of Object.values(props.current.ix.org)) {
      if (o.lat == null || o.lng == null) continue
      const el = document.createElement("button")
      el.type = "button"
      const logo = logoUrl(o.id)
      el.className = `om ${o.role}${logo ? " logo" : ""}`
      el.style.setProperty("--c", `var(--r-${o.role})`)
      el.setAttribute("aria-label", `${o.name}, ${ROLE[o.role].label}${o.city ? `, ${o.city}` : ""}`)
      el.title = `${o.name} · ${ROLE[o.role].label}`
      if (logo) {
        const img = document.createElement("img")
        img.src = logo
        img.alt = ""
        img.draggable = false
        el.appendChild(img)
      } else el.appendChild(document.createElement("i"))
      el.addEventListener("click", (e) => {
        e.stopPropagation()
        props.current.onSelect(o.id)
      })
      const mk = new maplibregl.Marker({ element: el }).setLngLat([o.lng, o.lat]).addTo(m)
      markers.current[o.id] = { m: mk, el }
    }
    return () => {
      document.removeEventListener("gesturestart", stop)
      markers.current = {}
      m.remove()
    }
    // the org set is fixed for the life of this map; App remounts it when orgs change
  }, [])

  // theme
  useEffect(() => {
    const m = map.current
    if (!m || darkRef.current === p.dark) return
    darkRef.current = p.dark
    m.setStyle(styleUrl(p.dark))
  }, [p.dark])

  // lines and marker states
  useEffect(() => {
    const m = map.current
    if (!m) return
    const src = m.getSource("links") as maplibregl.GeoJSONSource | undefined
    src?.setData(lineGeo(p))
    if (m.getLayer("links")) {
      m.setPaintProperty("links", "line-color", [
        "match",
        ["get", "mech"],
        "money",
        css("--r-capital"),
        "contracts",
        css("--clay"),
        "work",
        css("--r-robotics"),
        css("--text-3"),
      ])
    }
    const near = new Set<string>()
    if (p.sel) for (const l of p.ix.byOrg[p.sel] ?? []) near.add(l.source === p.sel ? l.target : l.source)
    const pathOrgs = new Set<string>()
    if (p.path) for (const l of p.ix.links) if (p.path.has(l.id)) (pathOrgs.add(l.source), pathOrgs.add(l.target))
    for (const [id, { el }] of Object.entries(markers.current)) {
      const o = p.ix.org[id]
      const shown = !!o && p.roles[o.role] && (!p.only || p.only.has(id))
      el.style.display = shown ? "" : "none"
      let dim = false
      if (p.path) dim = !pathOrgs.has(id)
      else if (p.sel) dim = id !== p.sel && !near.has(id)
      else if (p.focus) dim = !p.focus.core.has(id) && !p.focus.near.has(id)
      el.classList.toggle("dim", dim)
      el.classList.toggle("sel", id === p.sel)
      el.setAttribute("aria-pressed", String(id === p.sel))
    }
  }, [p])

  return (
    <div className="absolute inset-0">
      <div ref={box} className="h-full w-full" />
      {failed && (
        <div role="status" className="absolute inset-0 grid place-items-center bg-background p-6 text-center">
          <div className="max-w-[40ch]">
            <p className="text-[22px] font-semibold tracking-[-0.02em]">This browser couldn't start the map.</p>
            <p className="mt-2 text-text-2">The same organizations and connections are in the Directory and the Network view.</p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <a href="#directory" className="press inline-flex items-center h-10 px-4 bg-clay text-on-clay hover:bg-clay-strong text-[13px] font-medium">Open the Directory</a>
              <a href="#network" className="press inline-flex items-center h-10 px-4 border border-border text-[13px] hover:border-text-3">Open the Network</a>
            </div>
          </div>
        </div>
      )}
    </div>
  )
})

export const mechColor = (m: Mech) => MECH[m].color
