import { useState, type ReactNode } from 'react'
import { NavLink, useNavigate, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  FileText,
  FilePlus,
  UserCog,
  FileSpreadsheet,
  Settings,
  LogOut,
  Shield,
  Menu,
  X,
  ChevronRight,
  ExternalLink,
  ShieldCheck,
  Search,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useAuth } from '@/hooks/use-auth'
import { cn } from '@/lib/utils'

interface AdminLayoutProps {
  children: ReactNode
}

export function AdminLayout({ children }: AdminLayoutProps) {
  const { user, isAdmin, isColaborador, signOut } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const handleLogout = () => {
    signOut()
    navigate('/login')
  }

  // Nav items per specification
  // Colaborador NÃO vê Relatórios nem Colaboradores
  const navItems = [
    {
      title: 'Dashboard',
      path: '/admin/dashboard',
      icon: LayoutDashboard,
      allowed: true,
    },
    {
      title: 'Pacientes',
      path: '/admin/pacientes',
      icon: Users,
      allowed: true,
    },
    {
      title: 'Exames / Laudos',
      path: '/admin/exames',
      icon: FileText,
      allowed: true,
    },
    {
      title: 'Inserir novo exame',
      path: '/admin/novo-exame',
      icon: FilePlus,
      allowed: true,
      highlight: true,
    },
    {
      title: 'Colaboradores',
      path: '/admin/colaboradores',
      icon: UserCog,
      allowed: isAdmin, // Only Administrator
      badge: 'Admin',
    },
    {
      title: 'Relatórios / Auditoria',
      path: '/admin/relatorios',
      icon: FileSpreadsheet,
      allowed: isAdmin, // Only Administrator
      badge: 'Admin',
    },
    {
      title: 'Configurações',
      path: '/admin/configuracoes',
      icon: Settings,
      allowed: true,
    },
  ]

  return (
    <div className="min-h-dvh bg-slate-100 flex flex-col md:flex-row">
      {/* Sidebar Desktop */}
      <aside className="hidden md:flex flex-col w-64 bg-slate-900 text-slate-100 border-r border-slate-800 flex-shrink-0">
        {/* Brand Header */}
        <div className="p-5 border-b border-slate-800 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-sky-500 to-teal-400 text-slate-950 flex items-center justify-center font-bold shadow-md shadow-sky-500/20">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-bold tracking-tight text-white leading-tight">
              THREEMED <span className="text-sky-400">LAUDOS</span>
            </h1>
            <span className="text-[10px] text-teal-400 font-medium block">
              ThreeMed Saúde • Painel
            </span>
          </div>
        </div>

        {/* User Card */}
        <div className="px-4 py-3 mx-3 my-3 bg-slate-800/80 rounded-xl border border-slate-700/60 flex items-center justify-between">
          <div className="overflow-hidden">
            <p className="text-xs font-semibold text-white truncate">{user?.name || user?.email}</p>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span
                className={cn('w-2 h-2 rounded-full', isAdmin ? 'bg-emerald-400' : 'bg-sky-400')}
              />
              <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">
                {isAdmin ? 'Administrador' : 'Colaborador'}
              </span>
            </div>
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
          {navItems
            .filter((item) => item.allowed)
            .map((item) => {
              const Icon = item.icon
              const isActive = location.pathname.startsWith(item.path)

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={cn(
                    'flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-medium transition-colors group',
                    isActive
                      ? 'bg-sky-600 text-white shadow-sm font-semibold'
                      : item.highlight
                        ? 'bg-sky-950/80 text-sky-300 border border-sky-800/60 hover:bg-sky-900'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800/80',
                  )}
                >
                  <div className="flex items-center gap-3">
                    <Icon
                      className={cn(
                        'w-4 h-4',
                        isActive
                          ? 'text-white'
                          : item.highlight
                            ? 'text-sky-400'
                            : 'text-slate-400 group-hover:text-sky-400',
                      )}
                    />
                    <span>{item.title}</span>
                  </div>
                  {item.badge && (
                    <Badge
                      variant="outline"
                      className="text-[9px] px-1.5 py-0 border-slate-700 text-slate-300"
                    >
                      {item.badge}
                    </Badge>
                  )}
                </NavLink>
              )
            })}
        </nav>

        {/* Bottom actions */}
        <div className="p-3 border-t border-slate-800 space-y-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => window.open('/portal', '_blank')}
            className="w-full justify-start text-xs text-slate-400 hover:text-white hover:bg-slate-800 gap-2 h-9"
          >
            <ExternalLink className="w-3.5 h-3.5 text-sky-400" />
            <span>Abrir Portal do Paciente</span>
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleLogout}
            className="w-full justify-start text-xs text-rose-400 hover:text-rose-300 hover:bg-rose-950/40 gap-2 h-9"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Encerrar Sessão</span>
          </Button>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <div className="md:hidden bg-slate-900 text-white p-3.5 border-b border-slate-800 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-sky-500 text-slate-950 flex items-center justify-center font-bold">
            <FileText className="w-4 h-4" />
          </div>
          <div>
            <span className="text-sm font-bold block leading-tight">
              THREEMED <span className="text-sky-400">LAUDOS</span>
            </span>
            <span className="text-[10px] text-teal-400">{user?.name || user?.email}</span>
          </div>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="text-slate-300 hover:text-white hover:bg-slate-800"
          aria-label="Abrir menu"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </Button>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-slate-900 border-b border-slate-800 px-4 py-3 space-y-1 z-20">
          {navItems
            .filter((item) => item.allowed)
            .map((item) => {
              const Icon = item.icon
              const isActive = location.pathname.startsWith(item.path)

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    'flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium',
                    isActive ? 'bg-sky-600 text-white' : 'text-slate-300 hover:bg-slate-800',
                  )}
                >
                  <div className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4" />
                    <span>{item.title}</span>
                  </div>
                  {item.badge && (
                    <Badge variant="outline" className="text-[9px] border-slate-700 text-slate-300">
                      {item.badge}
                    </Badge>
                  )}
                </NavLink>
              )
            })}
          <div className="pt-2 border-t border-slate-800 flex justify-between gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => window.open('/portal', '_blank')}
              className="text-xs border-slate-700 text-slate-300 w-1/2"
            >
              Portal do Paciente
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={handleLogout}
              className="text-xs w-1/2"
            >
              Sair
            </Button>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-h-0 overflow-y-auto">
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>

        <footer className="py-4 px-6 border-t border-slate-200 bg-white text-xs text-slate-500 flex flex-col sm:flex-row justify-between items-center gap-2">
          <span>
            THREEMED LAUDOS – Seus exames disponíveis com segurança, praticidade e cuidado.
          </span>
          <span className="text-[11px] text-slate-400">
            ThreeMed Saúde • Todos os direitos reservados
          </span>
        </footer>
      </div>
    </div>
  )
}
