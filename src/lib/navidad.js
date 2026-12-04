// Temporada navideña: todo diciembre. Desde el 1 de enero la nieve y el gorro desaparecen solos.
export function isNavidad(d = new Date()) {
  return d.getMonth() === 11
}
