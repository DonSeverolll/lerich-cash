import * as React from 'react';

import { cn } from '@/lib/utils';

const tons = {
  neutral: 'border-gold-500/20 text-onyx-300 hover:border-gold-500/50 hover:text-gold-200',
  danger: 'border-rose-500/25 text-rose-300 hover:bg-rose-500/15',
  active: 'border-gold-500/40 bg-gold-500/15 text-gold-200',
} as const;

export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Texto lido pelo leitor de tela e mostrado como dica ao passar o mouse. */
  label: string;
  tone?: keyof typeof tons;
}

/**
 * Botão só de ícone — editar, remover, alternar. Padrão único do site:
 * mesmo tamanho, mesma borda e sempre com rótulo acessível e dica.
 */
export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(
  ({ label, tone = 'neutral', className, children, type = 'button', ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      data-dica={label}
      className={cn(
        'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500/60 disabled:pointer-events-none disabled:opacity-40 [&_svg]:h-3.5 [&_svg]:w-3.5',
        tons[tone],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  ),
);
IconButton.displayName = 'IconButton';
