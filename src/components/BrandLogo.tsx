import { cn } from '@/lib/utils'
import logoThreeMed from '@/assets/logo-three-ea9e9.jpg'

interface BrandLogoProps {
  /** Altura do logo (classes de altura do Tailwind), ex.: "h-10" */
  className?: string
  /**
   * "dark": superfície escura ao redor — o logo ganha um cartão branco
   * arredondado para manter o fundo branco original da imagem.
   * "light": fundo claro/branco ao redor — o logo aparece solto.
   */
  variant?: 'light' | 'dark'
}

/**
 * Logo oficial da ThreeMed (triângulo com batimento cardíaco + THREE MED).
 * Mantém a proporção original da imagem (w-auto) para não distorcer.
 */
export function BrandLogo({ className, variant = 'light' }: BrandLogoProps) {
  return (
    <span
      className={cn(
        'inline-flex flex-shrink-0 items-center justify-center overflow-hidden rounded-xl',
        variant === 'dark' && 'bg-white p-1 shadow-md',
        className,
      )}
    >
      <img
        src={logoThreeMed}
        alt="Logo ThreeMed Saúde"
        width={116}
        height={77}
        className="h-full w-auto object-contain"
      />
    </span>
  )
}
