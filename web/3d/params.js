// Medidas del modelo 3D de Angel Way. TODAS SON APROXIMADAS.
// Salen de las elevaciones del PDF de Baena (3-dic-2026), escaladas con la
// figura humana de cada lámina (~1,8 m), porque las cotas no se leen.
// Cuando llegue el .skp o las elevaciones vectoriales (C-02), se corrigen aquí
// y el modelo entero se ajusta solo.
//
// Ejes: X = oeste (−) → este (+), Z = norte (−) → sur (+), Y = altura, en metros.
// La U abre hacia el este: el bloque del lobby queda al oeste, sobre la calle.

export const P = {
  // Huella total: ~62 × 62 m (fachada oeste y largo de las alas)
  half: 31,
  wing: 18.5,        // ancho de cada ala (norte y sur)
  lobbyDepth: 17,    // fondo del bloque del lobby; el patio arranca en x = −31 + 17
  // Niveles: lobby 12' y residenciales 10'6"
  levels: [
    { y: 0, h: 3.66 },
    { y: 3.66, h: 3.2 },
    { y: 6.86, h: 3.2 },
  ],
  roof: 10.06,
  parapet: 1.0,
  towerTop: 11.5,

  // Gramática de fachada (elevación sur, 1 módulo ≈ 11,7 m)
  tower: 3.2,        // pilastra saliente con ranura
  towerOut: 0.5,     // cuánto sobresale
  pair: 3.9,         // paño con dos ventanas altas y angostas
  bay: 4.6,          // vano con ventanal y balcón de vidrio
  corner: 7.0,       // unidad de esquina con balcón envolvente y ojo de buey
  entry: 7.0,        // acceso del lobby
  endDoor: 4.5,      // centro de los remates del ala (puerta con apliques)
  balcony: 1.7,      // vuelo de los balcones
  wrap: 1.9,         // vuelo del balcón envolvente de esquina

  // Patio
  pool: { x: 7, z: 0, l: 18, w: 7 },
  cabana: { x: 27.5, cubeW: 1.9, cubeD: 2.7, cubeH: 3.7, gap: 3.6, beamY: 3.0 },
};

export const H = P.roof + P.parapet;
