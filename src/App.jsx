import { Navigate, Route, Routes } from 'react-router'
import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'
import Dashboard from './pages/Dashboard'
import Login from './pages/Login'
import MyUseCases from './pages/MyUseCases'
import Review from './pages/Review'
import SignUp from './pages/SignUp'
import UseCaseEditor from './pages/UseCaseEditor'

// The map of the app: which URL shows which page.
function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        {/* Open to everyone */}
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<SignUp />} />

        {/* Only for logged-in users */}
        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<MyUseCases />} />
          <Route path="/use-cases/new" element={<UseCaseEditor />} />
          <Route path="/use-cases/:id/edit" element={<UseCaseEditor />} />
        </Route>

        {/* Only for managers */}
        <Route element={<ProtectedRoute requireManager />}>
          <Route path="/review" element={<Review />} />
          <Route path="/dashboard" element={<Dashboard />} />
        </Route>

        {/* Unknown URL -> home (which sends to /login if needed) */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}

export default App
