import { cn } from '@/lib/utils';

const SIZE_PX = { sm: 32, md: 48, lg: 80 } as const;

interface Props {
  size?: keyof typeof SIZE_PX;
  showText?: boolean;
  className?: string;
  onClick?: () => void;
}

export function AppLogo({ size = 'md', showText = true, className, onClick }: Props) {
  const px = SIZE_PX[size];
  return (
    <div
      className={cn('flex items-center gap-2', onClick && 'cursor-pointer', className)}
      onClick={onClick}
    >
      <img
        src="/assets/ui/logo.png"
        alt="Trucks&Troubles"
        width={px}
        height={px}
        className="object-contain"
        draggable={false}
      />
      {showText && (
        <span className="font-bold text-brand-blue">Trucks&amp;Troubles</span>
      )}
    </div>
  );
}
