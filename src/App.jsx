import { useEffect } from 'react'
import Header from './components/Header'
import Hero from './components/Hero'
import Collections from './components/Collections'
import About from './components/About'
import DesignBanner from './components/DesignBanner'
import DesignStudio from './components/DesignStudio'
import DesignPromo from './components/DesignPromo'
import Footer from './components/Footer'
import CartDrawer from './components/CartDrawer'
import ProductDetail from './components/ProductDetail'
import AuthScreen from './components/AuthScreen'
import AccountScreen from './components/AccountScreen'
import InfoPage from './components/InfoPage'
import CategoryPage from './components/CategoryPage'
import CheckoutScreen from './components/CheckoutScreen'
import OrderStatus from './components/OrderStatus'
import ProfileDialog from './components/ProfileDialog'
import AdminDashboard from './components/AdminDashboard'
import ToastContainer from './components/ToastContainer'
import Snow from './components/Snow'
import { isNavidad } from './lib/navidad'
import { useUI } from './store/uiStore'
import { useAuth } from './store/authStore'
import { useCustomer } from './store/customerStore'

export default function App() {
  const view = useUI((s) => s.view)
  const { init, user, loading } = useAuth()
  const needsAuth = view === 'admin'
  const initCustomer = useCustomer((s) => s.init)
  const customer = useCustomer((s) => s.user)

  // Después de ingresar, vuelve a la página desde donde se pidió la cuenta.
  useEffect(() => {
    if (!customer || view !== 'cuenta') return
    let back = null
    try { back = sessionStorage.getItem('c121-volver'); sessionStorage.removeItem('c121-volver') } catch { /* nada */ }
    if (!back || back.endsWith('#/cuenta')) return
    window.history.replaceState(window.history.state, '', back.startsWith('#') ? `/${back}` : back)
    useUI.getState().syncFromHash()
  }, [customer, view])

  useEffect(() => { if (needsAuth) init() }, [needsAuth, init])
  useEffect(() => { if (!needsAuth) initCustomer() }, [needsAuth, initCustomer])

  if (needsAuth && loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ink">
        <p className="font-display text-2xl uppercase tracking-widest2 text-chalk/50">Cargando...</p>
      </div>
    )
  }

  // Admin gets its own standalone layout — no store header/footer/cart.
  // The server checks the session on every write; this only picks the screen.
  if (needsAuth) {
    return (
      <>
        {user ? <AdminDashboard /> : <AuthScreen />}
        <ToastContainer />
      </>
    )
  }

  // Store layout: header + content + footer + cart
  let content
  if (view === 'product') {
    content = <ProductDetail />
  } else if (view === 'pago') {
    content = <CheckoutScreen />
  } else if (view === 'pedido') {
    content = <OrderStatus />
  } else if (view === 'categoria') {
    content = <CategoryPage />
  } else if (view === 'info') {
    content = <InfoPage />
  } else if (view === 'cuenta') {
    content = <AccountScreen />
  } else if (view === 'disena') {
    content = <DesignStudio />
  } else {
    content = (
      <>
        <Hero />
        <Collections />
        <DesignBanner />
        <About />
      </>
    )
  }

  return (
    <>
      <Header />
      <main>{content}</main>
      <Footer />
      <CartDrawer />
      <ProfileDialog />
      <DesignPromo />
      <ToastContainer />
      {/* Nieve navideña en la tienda y en los productos (no en pago, cuenta ni Diseña). */}
      {isNavidad() && ['store', 'product', 'info', 'categoria'].includes(view) && <Snow />}
    </>
  )
}
