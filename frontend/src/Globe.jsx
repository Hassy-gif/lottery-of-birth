import { useEffect, useRef } from "react";
import { geoArea, geoCentroid, geoContains, geoGraticule10, geoOrthographic, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import world from "world-atlas/countries-110m.json";

// Country shapes from Natural Earth (via the world-atlas package), drawn on a 3D globe.
const COUNTRIES = feature(world, world.objects.countries).features;
const LAND = { type: "FeatureCollection", features: COUNTRIES };
const GRATICULE = geoGraticule10();
const SPHERE = { type: "Sphere" };

const reduceMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// For countries in several pieces (like the US with Alaska), aim at the biggest piece.
function largestPart(f) {
  if (f.geometry.type !== "MultiPolygon") return f;
  let best = null;
  let bestArea = -1;
  for (const coordinates of f.geometry.coordinates) {
    const poly = { type: "Polygon", coordinates };
    const a = geoArea(poly);
    if (a > bestArea) [best, bestArea] = [poly, a];
  }
  return best;
}

// Find a country on the map: first by its capital's coordinates, then by name.
// Tiny countries that are too small for this map still get a pin at their capital.
export function locate(country) {
  if (!country) return null;
  const hasPoint = country.lat != null && country.lng != null;
  let f = hasPoint ? COUNTRIES.find((c) => geoContains(c, [country.lng, country.lat])) : null;
  if (!f && country.name) {
    const n = country.name.toLowerCase();
    f = COUNTRIES.find((c) => c.properties.name.toLowerCase() === n);
  }
  if (f) {
    const part = largestPart(f);
    return { feature: f, center: geoCentroid(part), area: geoArea(part) };
  }
  if (hasPoint) return { feature: null, center: [country.lng, country.lat], area: 0.0003 };
  return null;
}

// mode: "idle" (slow spin) → "spin" (fast, waiting for the dice) → "seek" (slow down, fly to the country, zoom, pin)
export default function Globe({ mode, target, onArrive, onTick, size }) {
  const canvasRef = useRef(null);
  const props = useRef({});
  props.current = { mode, target, onArrive, onTick };

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const base = size / 2 - 2; // the canvas is shown as a circle, like looking through a porthole
    const projection = geoOrthographic().translate([size / 2, size / 2]).scale(base).precision(0.4);
    const path = geoPath(projection, ctx);
    const s = { rot: [20, -15], scale: base, speed: 0.012, mode: null, tickAcc: 0, arrived: false, loc: null };
    let raf;
    let last = performance.now();

    function startSeek(now) {
      const loc = locate(props.current.target);
      const [lng, lat] = loc ? loc.center : [0, 0];
      // Keep spinning the same way, at least one more full turn, and stop exactly on the country.
      const goal = -lng;
      let delta = (((goal - s.rot[0]) % 360) + 360) % 360;
      if (!reduceMotion()) delta += 360;
      s.from = [...s.rot];
      s.to = [s.rot[0] + delta, -lat];
      // Zoom so the country fills a good part of the globe (big countries zoom less).
      const radius = loc ? Math.sqrt(Math.max(loc.area, 1e-5) / Math.PI) : 1;
      s.zoom = loc ? Math.max(base * 1.25, Math.min(base * 7, (size * 0.2) / radius)) : base;
      s.loc = loc;
      s.t0 = now;
      s.arrived = false;
    }

    function update(now, dt) {
      const p = props.current;
      if (p.mode !== s.mode) {
        s.mode = p.mode;
        if (s.mode === "seek") startSeek(now);
        if (s.mode !== "seek") {
          s.loc = null;
          s.arrived = false;
        }
      }
      const before = s.rot[0];
      if (s.mode === "idle") {
        s.speed += (0.012 - s.speed) * 0.05;
        s.rot[0] += dt * s.speed;
        s.rot[1] += (-15 - s.rot[1]) * 0.04;
        s.scale += (base - s.scale) * 0.08;
      } else if (s.mode === "spin") {
        s.speed = Math.min(s.speed + dt * 0.0005, reduceMotion() ? 0.03 : 0.4);
        s.rot[0] += dt * s.speed;
        s.rot[1] += (-10 - s.rot[1]) * 0.05;
        s.scale += (base - s.scale) * 0.08;
      } else if (s.mode === "seek" && s.to) {
        const turn = reduceMotion() ? 600 : 2800;
        const zoom = reduceMotion() ? 300 : 1300;
        const t = now - s.t0;
        if (t < turn) {
          s.rot[0] = s.from[0] + (s.to[0] - s.from[0]) * easeOut(t / turn);
          s.rot[1] = s.from[1] + (s.to[1] - s.from[1]) * easeInOut(t / turn);
          s.scale += (base - s.scale) * 0.08;
        } else if (t < turn + zoom) {
          s.rot = [...s.to];
          s.scale = base + (s.zoom - base) * easeOut((t - turn) / zoom);
        } else if (!s.arrived) {
          s.scale = s.zoom;
          s.arrived = true;
          s.pinAt = now;
          p.onArrive?.();
        }
      }
      // A "tick" every 30° of turning, like a prize wheel: fast while spinning, slower as it stops.
      if (s.mode !== "idle" && !s.arrived) {
        s.tickAcc += Math.abs(s.rot[0] - before);
        if (s.tickAcc >= 30) {
          s.tickAcc %= 30;
          p.onTick?.();
        }
      }
    }

    function draw(now) {
      projection.rotate(s.rot).scale(s.scale);
      ctx.clearRect(0, 0, size, size);

      // Ocean with a soft glow
      ctx.save();
      ctx.beginPath();
      path(SPHERE);
      const g = ctx.createRadialGradient(size * 0.36, size * 0.32, 10, size / 2, size / 2, Math.max(s.scale, size / 2));
      g.addColorStop(0, "#7fe0ff");
      g.addColorStop(1, "#1d5fd8");
      ctx.fillStyle = g;
      ctx.shadowColor = "rgba(127, 224, 255, 0.55)";
      ctx.shadowBlur = 36;
      ctx.fill();
      ctx.restore();

      ctx.beginPath();
      path(GRATICULE);
      ctx.strokeStyle = "rgba(255,255,255,0.14)";
      ctx.lineWidth = 0.6;
      ctx.stroke();

      // Land
      ctx.beginPath();
      path(LAND);
      ctx.fillStyle = "#8be36b";
      ctx.fill();
      ctx.strokeStyle = "#3f8f34";
      ctx.lineWidth = 0.7;
      ctx.stroke();

      // Your country glows gold once the globe zooms in
      const zooming = s.mode === "seek" && s.to && now - s.t0 > (reduceMotion() ? 600 : 2800);
      if (zooming && s.loc?.feature) {
        const pulse = s.arrived ? 0.5 + 0.5 * Math.sin((now - s.pinAt) / 260) : 1;
        ctx.save();
        ctx.beginPath();
        path(s.loc.feature);
        ctx.fillStyle = "#ffd23f";
        ctx.shadowColor = "#ffd23f";
        ctx.shadowBlur = 10 + 18 * pulse;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = "#fff6c8";
        ctx.stroke();
        ctx.restore();
      }

      // Pin drops in with a bounce
      if (s.arrived && s.loc) {
        const xy = projection(s.loc.center);
        if (xy) {
          const t = Math.min((now - s.pinAt) / 700, 1);
          const bounce = t < 1 ? Math.abs(Math.cos(t * Math.PI * 2.5)) * (1 - t) * 60 : 0;
          ctx.font = "44px serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "bottom";
          ctx.fillText("📍", xy[0], xy[1] - bounce + 4);
        }
      }

      ctx.beginPath();
      path(SPHERE);
      ctx.strokeStyle = "rgba(255,255,255,0.35)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    function frame(now) {
      const dt = Math.min(now - last, 50);
      last = now;
      update(now, dt);
      draw(now);
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [size]);

  return <canvas ref={canvasRef} className="globe" style={{ width: size, height: size }} aria-label="Spinning globe" role="img" />;
}
