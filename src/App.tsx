import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import Start from './pages/Start'
import Spiele from './pages/Spiele'
import Tabelle from './pages/Tabelle'
import Kader from './pages/Kader'
import News from './pages/News'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Start />} />
        <Route path="spiele" element={<Spiele />} />
        <Route path="tabelle" element={<Tabelle />} />
        <Route path="kader" element={<Kader />} />
        <Route path="news" element={<News />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
