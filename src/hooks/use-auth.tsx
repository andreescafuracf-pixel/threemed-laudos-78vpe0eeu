import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import pb from '@/lib/pocketbase/client'
import type { RecordModel } from 'pocketbase'
import { logAuditEvent } from '@/services/audit'

export interface UserProfile extends RecordModel {
  role?: 'admin' | 'colaborador'
  active?: boolean
  name?: string
  email: string
}

interface AuthContextType {
  user: UserProfile | null
  isAdmin: boolean
  isColaborador: boolean
  isAuthenticated: boolean
  isLoading: boolean
  signIn: (emailOrUser: string, pass: string) => Promise<{ error: any }>
  signOut: () => void
  requestPasswordReset: (email: string) => Promise<{ error: any }>
  confirmPasswordReset: (token: string, password: string) => Promise<{ error: any }>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>((pb.authStore.record as UserProfile) || null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Initial check
    if (pb.authStore.isValid && pb.authStore.record) {
      setUser(pb.authStore.record as UserProfile)
    } else {
      setUser(null)
    }
    setIsLoading(false)

    // Listen to changes
    const unsubscribe = pb.authStore.onChange((token, model) => {
      setUser((model as UserProfile) || null)
    })

    return () => {
      unsubscribe()
    }
  }, [])

  // Inactive user auto-timeout check (e.g. 30 minutes inactivity)
  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout>

    const resetTimer = () => {
      clearTimeout(timeoutId)
      // Auto logout after 30 minutes of no interaction
      timeoutId = setTimeout(
        () => {
          if (pb.authStore.isValid) {
            pb.authStore.clear()
            setUser(null)
          }
        },
        30 * 60 * 1000,
      )
    }

    const events = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll']
    events.forEach((ev) => window.addEventListener(ev, resetTimer))
    resetTimer()

    return () => {
      clearTimeout(timeoutId)
      events.forEach((ev) => window.removeEventListener(ev, resetTimer))
    }
  }, [])

  const signIn = async (emailOrUser: string, pass: string) => {
    try {
      const authData = await pb.collection('users').authWithPassword(emailOrUser.trim(), pass)
      const rec = authData.record as UserProfile

      if (rec.active === false) {
        pb.authStore.clear()
        setUser(null)
        return {
          error: { message: 'Este usuário está inativo no sistema. Contate a administração.' },
        }
      }

      setUser(rec)

      await logAuditEvent({
        action: 'login_admin',
        entity_type: 'session',
        entity_id: rec.id,
        description: `Login efetuado por ${rec.name || rec.email} (${rec.role || 'colaborador'})`,
      })

      return { error: null }
    } catch (error: any) {
      // O ClientResponseError do SDK PocketBase usa "Something went wrong." como
      // mensagem padrão quando o servidor não devolve texto (falha de rede, CORS
      // ou resposta sem body). Traduzimos para mensagens claras em português:
      const status = error?.status ?? error?.response?.status ?? 0
      const rawMessage: string = typeof error?.message === 'string' ? error.message : ''
      const isGeneric = !rawMessage || /something went wrong/i.test(rawMessage)

      if (status === 400 || status === 401) {
        return {
          error: {
            message: 'E-mail ou senha incorretos. Verifique suas credenciais e tente novamente.',
          },
        }
      }
      if (status === 0 || isGeneric) {
        return {
          error: {
            message:
              'Não foi possível conectar ao servidor para validar suas credenciais. Verifique sua conexão e tente novamente.',
          },
        }
      }
      return { error }
    }
  }

  const signOut = () => {
    pb.authStore.clear()
    setUser(null)
  }

  const requestPasswordReset = async (email: string) => {
    try {
      await pb.collection('users').requestPasswordReset(email.trim())
      return { error: null }
    } catch (error) {
      return { error }
    }
  }

  const confirmPasswordReset = async (token: string, password: string) => {
    try {
      await pb.collection('users').confirmPasswordReset(token, password, password)
      return { error: null }
    } catch (error) {
      return { error }
    }
  }

  const isAdmin = user?.role === 'admin'
  const isColaborador = user?.role === 'colaborador' || !isAdmin
  const isAuthenticated = !!user && pb.authStore.isValid

  return (
    <AuthContext.Provider
      value={{
        user,
        isAdmin,
        isColaborador,
        isAuthenticated,
        isLoading,
        signIn,
        signOut,
        requestPasswordReset,
        confirmPasswordReset,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth deve ser usado dentro de um AuthProvider')
  }
  return context
}
