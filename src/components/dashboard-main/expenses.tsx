import { useMemo, useState } from 'react';
import { gql } from '@apollo/client';
import { useQuery } from '@apollo/client/react';
import { DataTable } from '@/components/data-table';
import { expensesColumn } from './columns';
import type { Expenses } from './types';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import { ExternalLink, FileText, Plus, X } from 'lucide-react';
import { useAuthStore } from '@/auth/authStore';
import CreateExpenseModal from './modals/create-expense-modal';

export const GET_EXPENSES = gql`
  query GetExpenses($propertyID: ID) {
    getExpenses(propertyID: $propertyID) {
      id
      propertyID
      propertyName
      propertyAddress
      category
      amount
      expenseDate
      vendor
      description
      status
      receiptUrl
      receiptName
      receiptMimeType
      createdAt
    }
  }
`;

const usdFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

function formatExpenseDate(val?: string | null) {
  if (!val) return '—';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return val;
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export default function ExpensesHistory() {
  const [selectedReceipt, setSelectedReceipt] = useState<Expenses | null>(null);

  const { data, loading } = useQuery<any>(GET_EXPENSES, {
    fetchPolicy: 'cache-and-network',
  });

  const rawExpenses = data?.getExpenses || [];

  const formattedExpenses: Expenses[] = useMemo(
    () =>
      rawExpenses.map((item: any) => ({
        id: item.id,
        propertyID: item.propertyID,
        propertyName: item.propertyName || 'Unknown Property',
        propertyAddress: item.propertyAddress || '',
        date: formatExpenseDate(item.expenseDate || item.createdAt),
        category: item.category,
        vendor: item.vendor || '',
        description: item.description || '',
        amount: usdFormatter.format(Number(item.amount || 0)),
        rawAmount: Number(item.amount || 0),
        status: (item.status || 'paid') as Expenses['status'],
        receiptUrl: item.receiptUrl || null,
        receiptName: item.receiptName || null,
        receiptMimeType: item.receiptMimeType || null,
      })),
    [rawExpenses],
  );

  const totalExpenseAmount = useMemo(
    () => formattedExpenses.reduce((sum, item) => sum + (item.rawAmount || 0), 0),
    [formattedExpenses],
  );

  const isSelectedPdf =
    selectedReceipt?.receiptMimeType === 'application/pdf' ||
    Boolean(selectedReceipt?.receiptUrl?.toLowerCase().includes('.pdf'));

  return (
    <div className='space-y-4'>
      {formattedExpenses.length > 0 && (
        <div className='flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/70 bg-muted/20 px-4 py-2.5 text-sm'>
          <span className='text-muted-foreground'>
            Showing <span className='font-semibold text-foreground'>{formattedExpenses.length}</span>{' '}
            expense record{formattedExpenses.length === 1 ? '' : 's'}
          </span>
          <span className='font-semibold text-foreground tabular-nums'>
            Total: {usdFormatter.format(totalExpenseAmount)}
          </span>
        </div>
      )}

      <DataTable
        columns={expensesColumn((expense) => setSelectedReceipt(expense))}
        data={formattedExpenses}
        enablePagination
        enableSorting
        enableFiltering
        pageSize={10}
        loading={loading}
        emptyState='No expenses logged yet.'
      />

      <Dialog
        open={!!selectedReceipt}
        onOpenChange={(open) => {
          if (!open) setSelectedReceipt(null);
        }}
      >
        <DialogContent
          showCloseButton={false}
          className='sm:max-w-3xl max-h-[90vh] flex flex-col p-0 gap-0 overflow-hidden'
        >
          <DialogHeader className='flex flex-row items-start justify-between gap-4 border-b border-border/70 px-6 py-4 text-left'>
            <div className='space-y-1 pr-4'>
              <DialogTitle className='text-lg font-bold flex items-center gap-2'>
                <FileText className='h-5 w-5 text-primary' />
                Expense Receipt
              </DialogTitle>
              <DialogDescription className='text-xs sm:text-sm'>
                {selectedReceipt?.propertyName}
                {selectedReceipt?.propertyAddress ? ` · ${selectedReceipt.propertyAddress}` : ''}
              </DialogDescription>
            </div>
            <DialogClose asChild>
              <Button
                type='button'
                variant='ghost'
                size='icon'
                aria-label='Close receipt modal'
                className='h-8 w-8 shrink-0 rounded-full text-muted-foreground hover:text-foreground'
              >
                <X className='h-4 w-4' />
              </Button>
            </DialogClose>
          </DialogHeader>

          {selectedReceipt && (
            <div className='flex-1 overflow-y-auto px-6 py-4 space-y-4'>
              <div className='grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-lg border border-border/70 bg-muted/20 p-3 text-xs'>
                <div>
                  <span className='text-muted-foreground block'>Category</span>
                  <Badge variant='secondary' className='mt-1'>
                    {selectedReceipt.category}
                  </Badge>
                </div>
                <div>
                  <span className='text-muted-foreground block'>Amount</span>
                  <span className='font-bold text-sm text-foreground tabular-nums'>
                    {selectedReceipt.amount}
                  </span>
                </div>
                <div>
                  <span className='text-muted-foreground block'>Date</span>
                  <span className='font-medium text-foreground'>{selectedReceipt.date}</span>
                </div>
                <div>
                  <span className='text-muted-foreground block'>Vendor</span>
                  <span className='font-medium text-foreground'>
                    {selectedReceipt.vendor || '—'}
                  </span>
                </div>
              </div>

              {selectedReceipt.description && (
                <div className='rounded-lg border border-border/60 p-3 text-xs'>
                  <span className='text-muted-foreground font-semibold uppercase tracking-wider block mb-1'>
                    Notes
                  </span>
                  <p className='text-foreground'>{selectedReceipt.description}</p>
                </div>
              )}

              {selectedReceipt.receiptUrl && (
                <div className='space-y-2'>
                  <div className='flex items-center justify-between'>
                    <span className='text-xs font-medium text-muted-foreground truncate'>
                      {selectedReceipt.receiptName || 'Attached Receipt'}
                    </span>
                    <Button
                      type='button'
                      variant='outline'
                      size='sm'
                      className='h-7 gap-1.5 text-xs'
                      onClick={() => window.open(selectedReceipt.receiptUrl!, '_blank')}
                    >
                      <ExternalLink className='h-3.5 w-3.5' />
                      Open in New Tab
                    </Button>
                  </div>

                  {isSelectedPdf ? (
                    <iframe
                      src={selectedReceipt.receiptUrl}
                      title={selectedReceipt.receiptName || 'Expense Receipt PDF'}
                      className='w-full h-[55vh] rounded-lg border border-border/70 bg-white'
                    />
                  ) : (
                    <div className='rounded-lg border border-border/70 bg-muted/20 p-2 flex items-center justify-center'>
                      <img
                        src={selectedReceipt.receiptUrl}
                        alt={selectedReceipt.receiptName || 'Expense Receipt'}
                        className='max-h-[55vh] w-auto rounded object-contain'
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

ExpensesHistory.HeaderButton = function HeaderButton() {
  const { user } = useAuthStore();
  const [open, setOpen] = useState(false);

  const roles = user?.role
    ? Array.isArray(user.role)
      ? user.role
      : [user.role]
    : [];
  const canLogExpense = roles.includes('manager') || roles.includes('admin');

  if (!canLogExpense) return null;

  return (
    <div className='flex gap-2'>
      <Button variant='default' size='sm' onClick={() => setOpen(true)} className='gap-1.5'>
        <Plus className='h-4 w-4' /> Log Expense
      </Button>

      <CreateExpenseModal open={open} onOpenChange={setOpen} />
    </div>
  );
};
