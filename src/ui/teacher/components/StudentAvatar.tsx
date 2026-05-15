import { cn } from '@/lib/utils';
import type { MockStudent } from '@/data/mockStudents';

const SIZES = {
  sm: 'h-7 w-7 text-[10px]',
  md: 'h-10 w-10 text-sm',
  lg: 'h-16 w-16 text-xl',
};

interface Props {
  student: Pick<MockStudent, 'firstName' | 'lastName' | 'avatarColor'>;
  size?: keyof typeof SIZES;
  className?: string;
}

export function StudentAvatar({ student, size = 'md', className }: Props) {
  const initials = `${student.lastName[0] ?? ''}${student.firstName[0] ?? ''}`.toUpperCase();
  return (
    <div
      className={cn(
        'flex flex-shrink-0 items-center justify-center rounded-full font-semibold text-white shadow-sm',
        SIZES[size],
        className,
      )}
      style={{ background: student.avatarColor }}
    >
      {initials}
    </div>
  );
}
