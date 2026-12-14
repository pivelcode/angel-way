// Puntos clicables de la portada (C2).
// Los polígonos vienen en coordenadas 0–1 sobre la imagen original. El SVG usa
// un viewBox del tamaño real de la imagen y preserveAspectRatio "xMidYMid slice",
// que es exactamente la transformación de object-fit: cover; así los puntos
// caen en su sitio en horizontal y en vertical sin recalcular nada.

const NS = "http://www.w3.org/2000/svg";

export function mountHotspots({ svg, img, spots, t, onOpen }) {
  const build = () => {
    const w = img.naturalWidth, h = img.naturalHeight;
    if (!w) return;
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    svg.setAttribute("preserveAspectRatio", "xMidYMid slice");
    svg.replaceChildren();
    for (const s of spots) {
      const pts = s.points.map(([x, y]) => [x * w, y * h]);
      const g = document.createElementNS(NS, "g");
      g.setAttribute("class", "hotspot");
      g.setAttribute("tabindex", "0");
      g.setAttribute("role", "button");
      g.setAttribute("aria-label", t(s.title));
      g.dataset.id = s.id;

      const poly = document.createElementNS(NS, "polygon");
      poly.setAttribute("points", pts.map((p) => p.join(",")).join(" "));
      const [cx, cy] = pts.reduce(([a, b], [x, y]) => [a + x / pts.length, b + y / pts.length], [0, 0]);
      const r = Math.max(w, h) * 0.006;
      const dot = document.createElementNS(NS, "circle");
      dot.setAttribute("cx", cx); dot.setAttribute("cy", cy); dot.setAttribute("r", r);
      const ring = dot.cloneNode();
      ring.setAttribute("class", "ring");
      ring.setAttribute("r", r * 1.8);
      g.append(poly, ring, dot);

      const open = () => {
        svg.querySelectorAll(".hotspot.active").forEach((n) => n.classList.remove("active"));
        g.classList.add("active");
        onOpen(s, g);
      };
      g.addEventListener("click", open);
      g.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); }
      });
      svg.append(g);
    }
  };
  if (img.complete) build();
  img.addEventListener("load", build);
  return { refresh: build };
}
