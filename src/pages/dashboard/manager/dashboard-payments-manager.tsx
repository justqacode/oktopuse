import { DataTable } from '@/components/data-table';
import { useAuthStore } from '@/auth/authStore';
import { useQuery } from '@apollo/client/react';
import { gql } from '@apollo/client';
import { paymentHistoryManagerColumn } from '@/components/dashboard-main/columns';
import formatDate from '@/utils/format-date';
import { Button } from '@/components/ui/button';
import { formatCurrency } from '@/utils/format-currency';
import { useState } from 'react';
import { CreateRentHistoryDialog } from '@/components/dashboard-main/CreateRentHistoryDialog';

const GET_ALL_MANAGER_PAYMENTS = gql`
  query GetRentHistoryForManager {
    getRentHistoryForManager {
      _id
      status
      propertyID
      date
      createdAt
      amountReceived
      note
      paymentRef
      docLink
    }
  }
`;

const toTimestamp = (val: unknown): number => {
  if (val == null || val === '') return 0;
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  const str = String(val).trim();
  if (/^\d+$/.test(str)) return Number(str);
  const ms = new Date(str).getTime();
  return Number.isNaN(ms) ? 0 : ms;
};

export default function PaymentHistoryManager() {
  const { user } = useAuthStore();
  const [historyOpen, setHistoryOpen] = useState(false);
  const { data, loading, refetch } = useQuery<any>(GET_ALL_MANAGER_PAYMENTS, {
    fetchPolicy: 'cache-and-network',
    variables: { managerID: user?.id },
  });

  const rentHistoryData = Array.isArray(data?.getRentHistoryForManager)
    ? [...data.getRentHistoryForManager].sort(
      (a: any, b: any) =>
        toTimestamp(b?.date) - toTimestamp(a?.date) ||
        toTimestamp(b?.createdAt) - toTimestamp(a?.createdAt),
    )
    : [];
  const rentHistoryFormatted = rentHistoryData.map((item: any) => {
    const rawDocs = Array.isArray(item.docLink)
      ? item.docLink
      : item.docLink
        ? [item.docLink]
        : [];
    const docs = rawDocs
      .map((d: any) => String(d || '').trim())
      .filter((d: string) => Boolean(d) && d.toLowerCase() !== 'n/a');

    return {
      id: item._id ? '...' + String(item._id).slice(-6) : 'N/A',
      paymentRef: item.paymentRef || 'N/A',
      date: formatDate(item.date)?.toString() || 'N/A',
      amountReceived:
        item.amountReceived != null ? formatCurrency(item.amountReceived) : '$0.00',
      note: typeof item.note === 'string' && item.note.trim() ? item.note.trim() : 'N/A',
      docLink: docs,
      status: item.status || 'Pending',
    };
  });

  return (
    <div className='flex flex-1 flex-col'>
      <div className='@container/main flex flex-1 flex-col gap-2'>
        <div className='flex flex-col gap-4 py-4 md:gap-6 md:py-6'>
          <div className='py-4 lg:py-6 px-8'>
            <div className='flex justify-between text-lg font-semibold mb-2'>
              <p>Payment History</p>
              <div className='flex gap-2'>
                <Button variant='outline' size='sm' onClick={() => setHistoryOpen(true)}>
                  Create Rent History
                </Button>
                <Button
                  variant='default'
                  size='sm'
                  className='hidden sm:flex'
                // onClick={() => console.log('pay landlord')}
                >
                  Pay Landlord (External)
                </Button>
              </div>
            </div>
            <DataTable
              columns={paymentHistoryManagerColumn}
              data={rentHistoryFormatted}
              enablePagination
              enableColumnVisibility
              enableSorting
              enableFiltering
              pageSize={10}
              loading={loading}
              className='[&_td]:whitespace-normal [&_td]:align-top [&_td]:py-3'
            />
            <CreateRentHistoryDialog
              open={historyOpen}
              onOpenChange={setHistoryOpen}
              onCreated={() => refetch()}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
