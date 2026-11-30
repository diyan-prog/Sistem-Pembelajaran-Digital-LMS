import { Navigate, Outlet } from 'react-router-dom'
import { homePath, type Role } from '@/lib/roles'
import { useApp } from '@/context'
import PageLoader from '@/components/loaders/PageLoader'

export function RoleGate({ role }: { role: Role }) {
  const { role: current, authReady } = useApp()
  // Tunggu pemeriksaan sesi selesai sebelum memutuskan redirect, supaya
  // pengguna yang sedang login tidak terlempar ke /login lebih dulu.
  if (!authReady) return <PageLoader delay={0} text="Memeriksa sesi..." />
  return current === role ? <Outlet /> : <Navigate to={current ? homePath(current) : '/login'} replace />
}
