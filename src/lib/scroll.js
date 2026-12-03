// Baja suave a una sección. No se usan enlaces "#...": la tienda usa el # para cambiar de pantalla.
export const goToSection = (id) => (e) => {
  e?.preventDefault()
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
}
