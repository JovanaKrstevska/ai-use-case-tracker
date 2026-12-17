import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'
import { AuthProvider } from './lib/auth'
import Dashboard from './pages/Dashboard'
import Login from './pages/Login'
import MyUseCases from './pages/MyUseCases'
import Review from './pages/Review'
import Signup from './pages/Signup'
import UseCaseForm from './pages/UseCaseForm'

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route element={<ProtectedRoute />}>
            <Route element={<Layout />}>
              <Route path="/" element={<MyUseCases />} />
              <Route path="/use-cases/new" element={<UseCaseForm />} />
              <Route path="/use-cases/:id/edit" element={<UseCaseForm />} />
              <Route element={<ProtectedRoute managerOnly />}>
                <Route path="/review" element={<Review />} />
                <Route path="/dashboard" element={<Dashboard />} />
              </Route>
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
