import { useEffect, useMemo, useState } from 'react';
import { gql } from '@apollo/client';
import { useQuery } from '@apollo/client/react';
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import {
  Activity,
  Calendar,
  Clock,
  Copy,
  Download,
  Eye,
  FilterX,
  History,
  RefreshCw,
  Search,
  ShieldAlert,
  UserCheck,
  Users,
} from 'lucide-react';
import { DataTable } from '@/components/data-table';
import { useAuthStore } from '@/auth/authStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';

const GET_CHANGE_LOGS = gql`
  query GetChangeLogs($filter: ChangeLogFilterInput, $limit: Int, $offset: Int) {
    getChangeLogs(filter: $filter, limit: $limit, offset: $offset) {
      totalCount
      hasMore
      availableActions
      availableEntityTypes
      summaryStats {
        total
        todayCount
        uniqueUsersCount
      }
      records {
        id
        action
        operation
        entityType
        entityId
        summary
        changesJson
        page
        source
        ipAddress
        userAgent
        createdAt
        actor {
          userId
          firstName
          lastName
          fullName
          email
          oktoID
          role
        }
        impersonatedBy {
          userId
          fullName
          email
        }
      }
    }
  }
`;

interface ChangeLogActor {
  userId?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  fullName?: string | null;
  email?: string | null;
  oktoID?: string | null;
  role?: string[];
}

interface ChangeLogImpersonator {
  userId?: string | null;
  fullName?: string | null;
  email?: string | null;
}

interface ChangeLogEntry {
  id: string;
  actor: ChangeLogActor;
  impersonatedBy?: ChangeLogImpersonator | null;
  action: string;
  operation: string;
  entityType: string;
  entityId?: string | null;
  summary: string;
  changesJson?: string | null;
  page?: string | null;
  source?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  createdAt: string;
}

interface ChangeLogQueryData {
  getChangeLogs: {
    records: ChangeLogEntry[];
    totalCount: number;
    hasMore: boolean;
    availableActions: string[];
    availableEntityTypes: string[];
    summaryStats: {
      total: number;
      todayCount: number;
      uniqueUsersCount: number;
    };
  };
}

const ACTION_BADGE_STYLES: Record<string, string> = {
  CREATE:
    'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
  UPDATE:
    'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300',
  DELETE:
    'border-red-200 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950/60 dark:text-red-300',
  PAYMENT:
    'border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-800 dark:bg-violet-950/60 dark:text-violet-300',
  COMMUNICATION:
    'border-cyan-200 bg-cyan-50 text-cyan-700 dark:border-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-300',
  ADMIN:
    'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
  REPORT:
    'border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
  AUTH:
    'border-orange-200 bg-orange-50 text-orange-700 dark:border-orange-800 dark:bg-orange-950/60 dark:text-orange-300',
  OTHER:
    'border-zinc-200 bg-zinc-50 text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300',
};

const DEFAULT_ACTIONS = [
  'CREATE',
  'UPDATE',
  'DELETE',
  'PAYMENT',
  'COMMUNICATION',
  'ADMIN',
  'REPORT',
  'AUTH',
  'OTHER',
];

function formatDateTime(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return { formatted: iso, relative: '' };

  const formatted = date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
  });

  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  let relative = '';
  if (diffSec < 60) relative = 'Just now';
  else if (diffSec < 3600) relative = `${Math.floor(diffSec / 60)}m ago`;
  else if (diffSec < 86400) relative = `${Math.floor(diffSec / 3600)}h ago`;
  else if (diffSec < 86400 * 7) relative = `${Math.floor(diffSec / 86400)}d ago`;
  else relative = date.toLocaleDateString();

  return { formatted, relative };
}

function getInitials(name?: string | null, email?: string | null) {
  const base = (name || email || 'U').trim();
  const parts = base.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return base.slice(0, 2).toUpperCase();
}

function escapeCsvCell(value: unknown): string {
  const str = value == null ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export default function ChangeLogPage() {
  const { user: currentUser } = useAuthStore();

  const isAdmin =
    currentUser?.role === 'admin' ||
    (Array.isArray(currentUser?.role) && currentUser.role.includes('admin'));

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('ALL');
  const [entityFilter, setEntityFilter] = useState('ALL');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [limit, setLimit] = useState(150);
  const [selectedEntry, setSelectedEntry] = useState<ChangeLogEntry | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const filterVariables = useMemo(() => {
    const filter: Record<string, string> = {};
    if (debouncedSearch) filter.search = debouncedSearch;
    if (actionFilter !== 'ALL') filter.action = actionFilter;
    if (entityFilter !== 'ALL') filter.entityType = entityFilter;
    if (roleFilter !== 'ALL') filter.role = roleFilter;
    if (startDate) filter.startDate = startDate;
    if (endDate) filter.endDate = endDate;
    return filter;
  }, [debouncedSearch, actionFilter, entityFilter, roleFilter, startDate, endDate]);

  const { data, loading, error, refetch } = useQuery<ChangeLogQueryData>(GET_CHANGE_LOGS, {
    variables: {
      filter: filterVariables,
      limit,
      offset: 0,
    },
    skip: !isAdmin,
    fetchPolicy: 'cache-and-network',
  });

  const payload = data?.getChangeLogs;
  const records = payload?.records ?? [];
  const totalCount = payload?.totalCount ?? 0;
  const hasMore = payload?.hasMore ?? false;
  const stats = payload?.summaryStats ?? { total: 0, todayCount: 0, uniqueUsersCount: 0 };

  const actionOptions = useMemo(() => {
    const merged = new Set([...DEFAULT_ACTIONS, ...(payload?.availableActions ?? [])]);
    return Array.from(merged);
  }, [payload?.availableActions]);

  const entityOptions = payload?.availableEntityTypes ?? [];

  const hasActiveFilters =
    Boolean(searchInput.trim()) ||
    actionFilter !== 'ALL' ||
    entityFilter !== 'ALL' ||
    roleFilter !== 'ALL' ||
    Boolean(startDate) ||
    Boolean(endDate);

  const handleResetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setActionFilter('ALL');
    setEntityFilter('ALL');
    setRoleFilter('ALL');
    setStartDate('');
    setEndDate('');
    setLimit(150);
  };

  const handleRefresh = async () => {
    try {
      await refetch();
      toast.success('Change log refreshed.');
    } catch (err: any) {
      toast.error(err?.message || 'Failed to refresh change log.');
    }
  };

  const handleExportCsv = () => {
    if (records.length === 0) {
      toast.info('No change log records to export.');
      return;
    }

    const headers = [
      'Timestamp',
      'User Name',
      'User Email',
      'Roles',
      'Impersonated By',
      'Action',
      'Entity Type',
      'Entity ID',
      'Operation',
      'Summary',
      'UI Page',
      'IP Address',
    ];

    const rows = records.map((entry) => [
      entry.createdAt,
      entry.actor?.fullName || '',
      entry.actor?.email || '',
      (entry.actor?.role || []).join('; '),
      entry.impersonatedBy?.email || entry.impersonatedBy?.fullName || '',
      entry.action,
      entry.entityType,
      entry.entityId || '',
      entry.operation,
      entry.summary,
      entry.page || '',
      entry.ipAddress || '',
    ]);

    const csv = [headers, ...rows]
      .map((row) => row.map(escapeCsvCell).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `oktoChangeLog_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${records.length} record(s) to CSV.`);
  };

  const handleCopyJson = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Change payload copied to clipboard.');
    } catch {
      toast.error('Unable to copy to clipboard.');
    }
  };

  const columns = useMemo<ColumnDef<ChangeLogEntry>[]>(
    () => [
      {
        accessorKey: 'createdAt',
        header: 'When',
        cell: ({ row }) => {
          const { formatted, relative } = formatDateTime(row.original.createdAt);
          return (
            <div className='min-w-[165px]'>
              <div className='text-xs font-medium text-foreground whitespace-nowrap'>
                {formatted}
              </div>
              <div className='text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5'>
                <Clock className='h-3 w-3' />
                <span>{relative}</span>
              </div>
            </div>
          );
        },
      },
      {
        id: 'who',
        accessorFn: (row) => `${row.actor?.fullName || ''} ${row.actor?.email || ''}`,
        header: 'Who',
        cell: ({ row }) => {
          const { actor, impersonatedBy } = row.original;
          const roles = actor?.role || [];
          return (
            <div className='flex items-start gap-2.5 min-w-[200px]'>
              <div className='flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary'>
                {getInitials(actor?.fullName, actor?.email)}
              </div>
              <div className='min-w-0 space-y-0.5'>
                <div className='text-sm font-medium text-foreground truncate'>
                  {actor?.fullName || 'Unknown User'}
                </div>
                {actor?.email && (
                  <div className='text-xs text-muted-foreground truncate'>
                    {actor.email}
                  </div>
                )}
                <div className='flex flex-wrap items-center gap-1 pt-0.5'>
                  {roles.map((r) => (
                    <Badge
                      key={r}
                      variant='secondary'
                      className='text-[10px] px-1.5 py-0 capitalize'
                    >
                      {r}
                    </Badge>
                  ))}
                  {impersonatedBy && (
                    <Badge
                      variant='outline'
                      className='text-[10px] px-1.5 py-0 border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                    >
                      via Admin: {impersonatedBy.fullName || impersonatedBy.email}
                    </Badge>
                  )}
                </div>
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: 'action',
        header: 'Action',
        cell: ({ row }) => {
          const action = row.original.action || 'OTHER';
          const badgeClass =
            ACTION_BADGE_STYLES[action] || ACTION_BADGE_STYLES.OTHER;
          return (
            <Badge
              variant='outline'
              className={`text-[11px] font-semibold tracking-wide ${badgeClass}`}
            >
              {action}
            </Badge>
          );
        },
      },
      {
        accessorKey: 'entityType',
        header: 'Entity',
        cell: ({ row }) => (
          <div className='min-w-[120px]'>
            <Badge variant='outline' className='text-xs font-normal'>
              {row.original.entityType}
            </Badge>
            <div className='text-[11px] font-mono text-muted-foreground mt-1 truncate max-w-[160px]'>
              {row.original.operation}
            </div>
          </div>
        ),
      },
      {
        accessorKey: 'summary',
        header: 'What Changed',
        cell: ({ row }) => (
          <div className='max-w-[380px] space-y-1'>
            <p className='text-sm text-foreground leading-snug whitespace-normal break-words'>
              {row.original.summary}
            </p>
            <div className='flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground'>
              {row.original.page && (
                <span className='font-mono bg-muted px-1.5 py-0.5 rounded'>
                  {row.original.page}
                </span>
              )}
              {row.original.entityId && (
                <span className='font-mono truncate max-w-[180px]'>
                  ID: {row.original.entityId}
                </span>
              )}
            </div>
          </div>
        ),
      },
      {
        id: 'details',
        header: 'Details',
        enableSorting: false,
        cell: ({ row }) => (
          <Button
            type='button'
            variant='outline'
            size='sm'
            className='h-8 gap-1.5 text-xs'
            onClick={(e) => {
              e.stopPropagation();
              setSelectedEntry(row.original);
            }}
          >
            <Eye className='h-3.5 w-3.5' />
            Inspect
          </Button>
        ),
      },
    ],
    [],
  );

  if (!isAdmin) {
    return (
      <div className='flex flex-1 items-center justify-center p-8'>
        <Card className='max-w-md w-full border-destructive/40'>
          <CardHeader>
            <CardTitle className='flex items-center gap-2 text-destructive'>
              <ShieldAlert className='h-5 w-5' />
              Admin Access Only
            </CardTitle>
            <CardDescription>
              You do not have permission to view the system change log.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <div className='flex flex-1 flex-col'>
      <div className='@container/main flex flex-1 flex-col gap-4 py-4 md:gap-6 md:py-6 px-4 md:px-8'>
        {/* Header */}
        <div className='flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-4'>
          <div>
            <div className='flex items-center gap-2.5'>
              <div className='p-2 bg-primary/10 text-primary rounded-lg'>
                <History className='h-5 w-5' />
              </div>
              <h1 className='text-2xl font-bold tracking-tight'>Change Log</h1>
              <Badge
                variant='outline'
                className='text-xs border-primary/30 text-primary'
              >
                Admin Only
              </Badge>
            </div>
            <p className='text-sm text-muted-foreground mt-1'>
              Audit trail stored in <code className='font-mono text-xs bg-muted px-1.5 py-0.5 rounded'>oktoChangeLog</code> showing who made changes from the UI, what changed, and when.
            </p>
          </div>

          <div className='flex items-center gap-2'>
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={handleExportCsv}
              disabled={records.length === 0}
              className='gap-1.5'
            >
              <Download className='h-4 w-4' />
              Export CSV
            </Button>
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={handleRefresh}
              disabled={loading}
              className='gap-1.5'
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>

        {/* Summary KPI Cards */}
        <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4'>
          <Card className='shadow-xs'>
            <CardHeader className='pb-2 flex flex-row items-center justify-between space-y-0'>
              <CardTitle className='text-xs font-medium text-muted-foreground'>
                Total Recorded Changes
              </CardTitle>
              <Activity className='h-4 w-4 text-primary' />
            </CardHeader>
            <CardContent>
              <div className='text-2xl font-bold'>{stats.total.toLocaleString()}</div>
              <p className='text-xs text-muted-foreground mt-0.5'>All time in oktoChangeLog</p>
            </CardContent>
          </Card>

          <Card className='shadow-xs'>
            <CardHeader className='pb-2 flex flex-row items-center justify-between space-y-0'>
              <CardTitle className='text-xs font-medium text-muted-foreground'>
                Changes Today
              </CardTitle>
              <Calendar className='h-4 w-4 text-emerald-600' />
            </CardHeader>
            <CardContent>
              <div className='text-2xl font-bold'>{stats.todayCount.toLocaleString()}</div>
              <p className='text-xs text-muted-foreground mt-0.5'>Since 12:00 AM server time</p>
            </CardContent>
          </Card>

          <Card className='shadow-xs'>
            <CardHeader className='pb-2 flex flex-row items-center justify-between space-y-0'>
              <CardTitle className='text-xs font-medium text-muted-foreground'>
                Unique Users Logged
              </CardTitle>
              <Users className='h-4 w-4 text-blue-600' />
            </CardHeader>
            <CardContent>
              <div className='text-2xl font-bold'>
                {stats.uniqueUsersCount.toLocaleString()}
              </div>
              <p className='text-xs text-muted-foreground mt-0.5'>Distinct actors recorded</p>
            </CardContent>
          </Card>

          <Card className='shadow-xs'>
            <CardHeader className='pb-2 flex flex-row items-center justify-between space-y-0'>
              <CardTitle className='text-xs font-medium text-muted-foreground'>
                Matching Results
              </CardTitle>
              <UserCheck className='h-4 w-4 text-violet-600' />
            </CardHeader>
            <CardContent>
              <div className='text-2xl font-bold'>{totalCount.toLocaleString()}</div>
              <p className='text-xs text-muted-foreground mt-0.5'>
                Showing {records.length} of {totalCount}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Filter Bar */}
        <Card className='shadow-xs'>
          <CardContent className='pt-4 pb-4'>
            <div className='grid grid-cols-1 md:grid-cols-2 xl:grid-cols-6 gap-3'>
              <div className='relative xl:col-span-2'>
                <Search className='pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground' />
                <Input
                  placeholder='Search user, email, summary, operation, page...'
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  className='pl-8 h-9 text-sm'
                />
              </div>

              <Select value={actionFilter} onValueChange={setActionFilter}>
                <SelectTrigger className='h-9 text-sm'>
                  <SelectValue placeholder='Action' />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='ALL'>All Actions</SelectItem>
                  {actionOptions.map((act) => (
                    <SelectItem key={act} value={act}>
                      {act}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={entityFilter} onValueChange={setEntityFilter}>
                <SelectTrigger className='h-9 text-sm'>
                  <SelectValue placeholder='Entity' />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='ALL'>All Entities</SelectItem>
                  {entityOptions.map((ent) => (
                    <SelectItem key={ent} value={ent}>
                      {ent}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={roleFilter} onValueChange={setRoleFilter}>
                <SelectTrigger className='h-9 text-sm'>
                  <SelectValue placeholder='User Role' />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='ALL'>All Roles</SelectItem>
                  <SelectItem value='admin'>Admin</SelectItem>
                  <SelectItem value='manager'>Manager</SelectItem>
                  <SelectItem value='landlord'>Landlord</SelectItem>
                  <SelectItem value='tenant'>Tenant</SelectItem>
                </SelectContent>
              </Select>

              <div className='flex items-center gap-2'>
                <Input
                  type='date'
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className='h-9 text-xs'
                  title='From date'
                />
                <Input
                  type='date'
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className='h-9 text-xs'
                  title='To date'
                />
              </div>
            </div>

            {hasActiveFilters && (
              <div className='flex justify-end mt-3'>
                <Button
                  type='button'
                  variant='ghost'
                  size='sm'
                  onClick={handleResetFilters}
                  className='h-7 text-xs gap-1 text-muted-foreground hover:text-foreground'
                >
                  <FilterX className='h-3.5 w-3.5' />
                  Clear Filters
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {error && (
          <Card className='border-destructive/50 bg-destructive/5'>
            <CardContent className='py-4 text-sm text-destructive flex items-center gap-2'>
              <ShieldAlert className='h-4 w-4 shrink-0' />
              <span>{error.message || 'Failed to load change log records.'}</span>
            </CardContent>
          </Card>
        )}

        {/* Table */}
        <div>
          <DataTable
            columns={columns}
            data={records}
            enablePagination
            enableColumnVisibility
            enableSorting
            enableFiltering
            pageSize={15}
            pageSizeOptions={[10, 15, 25, 50]}
            loading={loading && records.length === 0}
            onRowClick={(row) => setSelectedEntry(row)}
            emptyState='No change log records match the current filters.'
          />

          {hasMore && (
            <div className='flex justify-center mt-4'>
              <Button
                type='button'
                variant='outline'
                size='sm'
                disabled={loading}
                onClick={() => setLimit((prev) => Math.min(prev + 150, 500))}
              >
                {loading ? 'Loading more...' : `Load More (${totalCount - records.length} remaining)`}
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Inspect Entry Modal */}
      <Dialog
        open={!!selectedEntry}
        onOpenChange={(open) => {
          if (!open) setSelectedEntry(null);
        }}
      >
        <DialogContent className='sm:max-w-2xl max-h-[85vh] flex flex-col'>
          <DialogHeader>
            <DialogTitle className='flex items-center gap-2'>
              <History className='h-5 w-5 text-primary' />
              Change Log Details
            </DialogTitle>
            <DialogDescription>
              Full audit record from <code className='font-mono text-xs'>oktoChangeLog</code>
            </DialogDescription>
          </DialogHeader>

          {selectedEntry && (
            <ScrollArea className='flex-1 pr-2'>
              <div className='space-y-4 text-sm'>
                <div className='rounded-lg border bg-muted/30 p-3.5 space-y-2'>
                  <div className='flex flex-wrap items-center gap-2'>
                    <Badge
                      variant='outline'
                      className={`text-xs font-semibold ${
                        ACTION_BADGE_STYLES[selectedEntry.action] ||
                        ACTION_BADGE_STYLES.OTHER
                      }`}
                    >
                      {selectedEntry.action}
                    </Badge>
                    <Badge variant='secondary' className='text-xs'>
                      {selectedEntry.entityType}
                    </Badge>
                    <span className='text-xs font-mono text-muted-foreground'>
                      {selectedEntry.operation}
                    </span>
                  </div>
                  <p className='font-medium text-foreground'>{selectedEntry.summary}</p>
                </div>

                <div className='grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs'>
                  <div className='rounded-md border p-3 space-y-1'>
                    <div className='text-muted-foreground font-medium'>Who</div>
                    <div className='font-semibold text-foreground'>
                      {selectedEntry.actor?.fullName || 'Unknown User'}
                    </div>
                    {selectedEntry.actor?.email && (
                      <div className='text-muted-foreground'>
                        {selectedEntry.actor.email}
                      </div>
                    )}
                    {selectedEntry.actor?.oktoID && (
                      <div className='font-mono text-muted-foreground'>
                        OktoID: {selectedEntry.actor.oktoID}
                      </div>
                    )}
                    {(selectedEntry.actor?.role || []).length > 0 && (
                      <div className='flex flex-wrap gap-1 pt-1'>
                        {selectedEntry.actor.role!.map((r) => (
                          <Badge
                            key={r}
                            variant='secondary'
                            className='text-[10px] capitalize'
                          >
                            {r}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className='rounded-md border p-3 space-y-1'>
                    <div className='text-muted-foreground font-medium'>When &amp; Where</div>
                    <div className='font-semibold text-foreground'>
                      {formatDateTime(selectedEntry.createdAt).formatted}
                    </div>
                    <div className='font-mono text-[11px] text-muted-foreground'>
                      {selectedEntry.createdAt}
                    </div>
                    {selectedEntry.page && (
                      <div className='text-muted-foreground pt-1'>
                        UI Page:{' '}
                        <code className='font-mono bg-muted px-1 py-0.5 rounded'>
                          {selectedEntry.page}
                        </code>
                      </div>
                    )}
                    {selectedEntry.ipAddress && (
                      <div className='text-muted-foreground'>
                        IP: <span className='font-mono'>{selectedEntry.ipAddress}</span>
                      </div>
                    )}
                  </div>
                </div>

                {selectedEntry.impersonatedBy && (
                  <div className='rounded-md border border-amber-300 bg-amber-50/70 dark:border-amber-800 dark:bg-amber-950/40 p-3 text-xs'>
                    <span className='font-semibold text-amber-900 dark:text-amber-200'>
                      Admin Impersonation Session:
                    </span>{' '}
                    <span className='text-amber-800 dark:text-amber-300'>
                      Performed by {selectedEntry.impersonatedBy.fullName || 'Admin'}
                      {selectedEntry.impersonatedBy.email
                        ? ` (${selectedEntry.impersonatedBy.email})`
                        : ''}
                    </span>
                  </div>
                )}

                <div className='grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs'>
                  <div className='rounded-md border p-2.5'>
                    <span className='text-muted-foreground'>Record ID: </span>
                    <span className='font-mono'>{selectedEntry.id}</span>
                  </div>
                  <div className='rounded-md border p-2.5'>
                    <span className='text-muted-foreground'>Entity ID: </span>
                    <span className='font-mono'>{selectedEntry.entityId || '—'}</span>
                  </div>
                </div>

                <div className='space-y-1.5'>
                  <div className='flex items-center justify-between'>
                    <span className='text-xs font-medium text-muted-foreground'>
                      Recorded Change Payload (Sensitive fields redacted)
                    </span>
                    <Button
                      type='button'
                      variant='ghost'
                      size='sm'
                      className='h-7 gap-1 text-xs'
                      onClick={() => handleCopyJson(selectedEntry.changesJson || '{}')}
                    >
                      <Copy className='h-3.5 w-3.5' />
                      Copy JSON
                    </Button>
                  </div>
                  <pre className='rounded-lg border bg-muted/40 p-3 text-xs font-mono overflow-x-auto max-h-64 whitespace-pre-wrap break-all'>
                    {selectedEntry.changesJson || '{}'}
                  </pre>
                </div>
              </div>
            </ScrollArea>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
