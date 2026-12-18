import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import Start from './pages/Start'
import Saison from './pages/Saison'
import Kader from './pages/Kader'
import Spieler from './pages/Spieler'
import News from './pages/News'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Start />} />
        <Route path="saison" element={<Saison />} />
        {/* alte Adressen leiten weiter */}
        <Route path="spiele" element={<Navigate to="/saison" replace />} />
        <Route path="tabelle" element={<Navigate to="/saison" replace />} />
        <Route path="kader" element={<Kader />} />
        <Route path="kader/:slug" element={<Spieler />} />
        <Route path="news" element={<News />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
