import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/auth/authStore';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Eye } from 'lucide-react';

export function ImpersonationBanner() {
  const { user, adminSession, exitImpersonation } = useAuthStore();
  const navigate = useNavigate();

  if (!adminSession || !user) return null;

  const roles = Array.isArray(user.role) ? user.role : [user.role];
  const fullName = `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email;

  return (
    <div
      role='status'
      className='sticky top-0 z-50 flex flex-wrap items-center justify-between gap-3 border-b border-amber-300 bg-amber-50 px-4 py-2 text-amber-950 dark:border-amber-800 dark:bg-amber-950/90 dark:text-amber-100 lg:px-6'
    >
      <div className='flex flex-wrap items-center gap-2 text-xs sm:text-sm'>
        <span className='inline-flex items-center gap-1.5 font-semibold'>
          <Eye className='h-4 w-4 text-amber-700 dark:text-amber-300' />
          Viewing as:
        </span>
        <span className='font-bold'>{fullName}</span>
        <span className='text-amber-800 dark:text-amber-200'>({user.email})</span>
        <div className='flex items-center gap-1'>
          {roles.filter(Boolean).map((role) => (
            <Badge
              key={role}
              variant='secondary'
              className='bg-amber-200/80 text-amber-950 dark:bg-amber-800 dark:text-amber-100 text-[10px] capitalize'
            >
              {role}
            </Badge>
          ))}
        </div>
      </div>

      <Button
        type='button'
        size='sm'
        variant='outline'
        onClick={() => exitImpersonation(navigate)}
        className='h-7 gap-1.5 border-amber-400 bg-white text-xs font-semibold text-amber-950 hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-900 dark:text-amber-50 dark:hover:bg-amber-800'
      >
        <ArrowLeft className='h-3.5 w-3.5' />
        Return to Admin
      </Button>
    </div>
  );
}
