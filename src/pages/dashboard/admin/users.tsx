import { DataTable } from '@/components/data-table';
import { useAuthStore } from '@/auth/authStore';
import { useQuery } from '@apollo/client/react';
import { gql } from '@apollo/client';
import { usersAdminColumn } from '@/components/dashboard-main/columns';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UtilityToolsSection } from '@/components/dashboard-main/utility/UtilityToolsSection';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Loader2, LogIn, Search } from 'lucide-react';

const GET_ALL_USERS_ADMIN = gql`
  query GetAllRegisteredUsers {
    getAllRegisteredUsers {
      id
      firstName
      lastName
      email
      phone
      status
      verificationStatus
      role
      notificationPreferences
      createdAt
      updatedAt
      lastLogin
    }
  }
`;

export default function UsersPage() {
  const { user: currentUser, loginAs, isLoggingInAs } = useAuthStore();
  const navigate = useNavigate();

  const [, setSelectedRequest] = useState<any | null>(null);
  const [, setPreviewOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [targetUser, setTargetUser] = useState<any | null>(null);

  const { data, loading } = useQuery<any>(GET_ALL_USERS_ADMIN, {
    fetchPolicy: 'cache-and-network',
  });
  const users = data?.getAllRegisteredUsers || [];

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return users;
    return users.filter((u: any) => {
      const fullName = `${u.firstName || ''} ${u.lastName || ''}`.toLowerCase();
      const email = String(u.email || '').toLowerCase();
      const role = Array.isArray(u.role)
        ? u.role.join(' ').toLowerCase()
        : String(u.role || '').toLowerCase();
      return fullName.includes(q) || email.includes(q) || role.includes(q);
    });
  }, [users, searchQuery]);

  const handleStatusUpdate = async (_maintenanceId: string, _newStatus: string) => {};

  const viewItem = (request: {}) => {
    setSelectedRequest(request);
    setPreviewOpen(true);
  };

  const handleRequestLoginAs = (selectedUser: any) => {
    setTargetUser(selectedUser);
  };

  const handleConfirmLoginAs = async () => {
    if (!targetUser?.email) return;
    const ok = await loginAs(targetUser.email, navigate);
    if (ok) {
      setTargetUser(null);
    }
  };

  const targetRoles: string[] = targetUser?.role
    ? Array.isArray(targetUser.role)
      ? targetUser.role
      : [targetUser.role]
    : [];

  return (
    <div className='flex flex-1 flex-col'>
      <div className='@container/main flex flex-1 flex-col gap-2'>
        <div className='flex flex-col gap-4 py-4 md:gap-6 md:py-6'>
          <UtilityToolsSection className='px-8' />
          <div className='py-4 lg:py-6 px-8'>
            <div className='flex flex-wrap items-center justify-between gap-3 mb-4'>
              <div>
                <p className='text-lg font-semibold'>Registered Users</p>
                <p className='text-xs text-muted-foreground'>
                  Select any user and click Login As to view the application from their perspective.
                </p>
              </div>
              <div className='relative w-full sm:w-72'>
                <Search className='pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground' />
                <Input
                  placeholder='Search name, email, or role...'
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className='pl-8 h-9 text-sm'
                />
              </div>
            </div>
            <DataTable
              columns={usersAdminColumn(
                handleStatusUpdate,
                viewItem,
                handleRequestLoginAs,
                currentUser?.email,
              )}
              data={filteredUsers}
              enablePagination
              enableColumnVisibility
              enableSorting
              enableFiltering
              pageSize={10}
              loading={loading}
              emptyState='No registered users found.'
            />
          </div>
        </div>
      </div>

      <Dialog
        open={!!targetUser}
        onOpenChange={(open) => {
          if (!open && !isLoggingInAs) setTargetUser(null);
        }}
      >
        <DialogContent className='sm:max-w-md'>
          <DialogHeader>
            <DialogTitle className='flex items-center gap-2'>
              <LogIn className='h-5 w-5 text-primary' />
              Confirm Login As User
            </DialogTitle>
            <DialogDescription>
              You will switch into this user&apos;s session and see the dashboard exactly as they
              see it. You can return to your Admin account at any time from the top banner.
            </DialogDescription>
          </DialogHeader>

          {targetUser && (
            <div className='rounded-lg border border-border/70 bg-muted/30 p-3.5 space-y-1.5 text-sm'>
              <div className='font-semibold text-foreground'>
                {`${targetUser.firstName || ''} ${targetUser.lastName || ''}`.trim() || 'User'}
              </div>
              <div className='text-xs text-muted-foreground'>{targetUser.email}</div>
              {targetRoles.length > 0 && (
                <div className='flex flex-wrap gap-1 pt-1'>
                  {targetRoles.map((r) => (
                    <Badge key={r} variant='secondary' className='text-[10px] capitalize'>
                      {r}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          )}

          <DialogFooter>
            <Button
              type='button'
              variant='outline'
              disabled={isLoggingInAs}
              onClick={() => setTargetUser(null)}
            >
              Cancel
            </Button>
            <Button
              type='button'
              disabled={isLoggingInAs}
              onClick={handleConfirmLoginAs}
              className='gap-1.5'
            >
              {isLoggingInAs ? (
                <>
                  <Loader2 className='h-4 w-4 animate-spin' />
                  Switching...
                </>
              ) : (
                <>
                  <LogIn className='h-4 w-4' />
                  Login As User
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
