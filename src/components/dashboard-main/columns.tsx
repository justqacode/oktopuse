import { IconCircleCheckFilled, IconCircleXFilled, IconLoader } from '@tabler/icons-react';
import { type ColumnDef } from '@tanstack/react-table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { capitalizeFirstLetter } from '@/utils/capitalize-first-letter';
import type {
  Expenses,
  LandlordRentHistory,
  LandlordRequest,
  ManagerRequest,
  Messages,
  PaymentHistoryManager,
  Properties,
  TenantRequest,
} from './types';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';
import { Check, ExternalLink, Eye, FileText, Image as ImageIcon, LogIn, MoreHorizontal } from 'lucide-react';
import { getStatusIcon } from './maintenance-requests-manager';
import formatDate from '@/utils/format-date';

export const rentHistoryColumn = (viewPayment: (payId: {}) => void): ColumnDef<any>[] => [
  {
    accessorKey: 'id',
    header: 'Payment ID',
    cell: ({ row }) => (
      <Button
        variant='link'
        className='text-foreground w-fit px-0 text-left'
        onClick={() => viewPayment(row.original)}
      >
        {row.original.id}
      </Button>
    ),
    enableHiding: false,
  },
  {
    accessorKey: 'amount',
    header: 'Amount',
    cell: ({ row }) => (
      <Button
        variant='ghost'
        className='text-muted-foreground w-fit px-0 text-left'
        onClick={() => viewPayment(row.original)}
      >
        {row.original.amount}
      </Button>
    ),
  },
  {
    accessorKey: 'date',
    header: 'Date',
    cell: ({ row }) => (
      <Button
        variant='link'
        className='text-muted-foreground w-fit px-0 text-left'
        onClick={() => viewPayment(row.original)}
      >
        {row.original.date}
      </Button>
    ),
  },
  {
    accessorKey: 'status',
    header: 'Status',
    cell: ({ row }) => (
      <Badge variant='outline' className='text-muted-foreground px-1.5'>
        {row.original.status === 'paid' ? (
          <IconCircleCheckFilled className='fill-green-500 dark:fill-green-400' />
        ) : (
          <IconLoader />
        )}
        {capitalizeFirstLetter(row.original.status)}
      </Badge>
    ),
  },
];

export const maintenanceRequestsColumn = (
  viewItem: (maintenanceId: {}) => void,
): ColumnDef<TenantRequest>[] => [
    {
      accessorKey: 'id',
      header: 'Request ID',
      cell: ({ row }) => (
        <Button variant='link' className='text-foreground w-fit px-0 text-left'>
          {row.original.id}
        </Button>
      ),
      enableHiding: false,
    },
    {
      accessorKey: 'date',
      header: 'Date Submitted',
      cell: ({ row }) => (
        <Button variant='link' className='text-foreground w-fit px-0 text-left'>
          {row.original.date}
        </Button>
      ),
      enableHiding: false,
    },
    {
      accessorKey: 'description',
      header: 'Description',
      cell: ({ row }) => (
        <Button variant='link' className='text-muted-foreground w-fit px-0 text-left'>
          {row.original.description.toString().length < 30
            ? row.original.description.toString()
            : row.original.description.toString().slice(0, 30) + '...'}
        </Button>
      ),
    },
    {
      accessorKey: 'category',
      header: 'Category',
      cell: ({ row }) => (
        <Button variant='ghost' className='text-muted-foreground w-fit px-0 text-left'>
          {row.original.category}
        </Button>
      ),
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => (
        <Badge variant='outline' className='text-muted-foreground px-1.5'>
          {row.original.status === 'completed' ? (
            <IconCircleCheckFilled className='fill-green-500 dark:fill-green-400' />
          ) : row.original.status === 'rejected' ? (
            <IconCircleXFilled className='fill-red-500 dark:fill-red-400' />
          ) : (
            <IconLoader />
          )}
          {capitalizeFirstLetter(row.original.status)}
        </Badge>
      ),
    },
    {
      accessorKey: 'action',
      header: 'Actions',
      cell: ({ row }) => {
        return (
          <DropdownMenu>
            <DropdownMenuTrigger>
              <span className='h-8 w-8 p-0'>
                <MoreHorizontal className='h-4 w-4' />
              </span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align='end'>
              <span
                onClick={() => viewItem(row.original)}
                className='flex items-center p-2 text-sm cursor-pointer gap-2 hover:text-blue-400 hover:underline'
              >
                <Eye className='w-4 h-4 text-gray-500' />
                View
              </span>
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];

export const maintenanceRequestsManagerColumn = (
  onStatusUpdate: (maintenanceId: string, newStatus: string) => void,
  viewItem: (maintenanceId: {}) => void,
): ColumnDef<ManagerRequest>[] => [
    {
      accessorKey: 'date',
      header: 'Date Submitted',
      cell: ({ row }) => (
        <Button variant='link' className='text-foreground w-fit px-0 text-left'>
          {row.original.date}
        </Button>
      ),
      enableHiding: false,
    },
    {
      accessorKey: 'property',
      header: 'Property',
      cell: ({ row }) => (
        <Button variant='link' className='text-muted-foreground w-fit px-0 text-left'>
          <div className='grid flex-1 text-left text-sm leading-tight'>
            <span className='truncate font-medium text-black'>
              {row.original.property.propertyDetails.propertyType}
            </span>
            <span className='text-muted-foreground truncate text-xs'>
              {row.original.property.propertyDetails.address.street}
            </span>
            <span className='text-muted-foreground truncate text-xs'>
              {row.original.property.propertyDetails.address.city},{' '}
              {row.original.property.propertyDetails.address.state}
            </span>
          </div>
        </Button>
      ),
    },
    {
      accessorKey: 'costOfRepair',
      header: 'Cost of Repair',
      cell: ({ row }) => {
        const cost = row.original.property?.costOfRepair;
        return (
          <span className='text-sm font-medium'>
            {cost !== undefined && cost !== null ? `$${Number(cost).toFixed(2)}` : '—'}
          </span>
        );
      },
    },
    {
      accessorKey: 'tenant',
      header: 'Tenant',
      cell: ({ row }) => (
        <Button variant='ghost' className='text-muted-foreground w-fit px-0 text-left'>
          {row.original.tenant}
        </Button>
      ),
    },
    {
      accessorKey: 'category',
      header: 'Category',
      cell: ({ row }) => (
        <Button variant='ghost' className='text-muted-foreground w-fit px-0 text-left'>
          {row.original.category}
        </Button>
      ),
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => (
        <div className='flex items-center gap-2'>
          {getStatusIcon(row.original.status)}
          {capitalizeFirstLetter(row.original.status)}
        </div>
      ),
      // cell: ({ row }) => (
      //   <Badge variant='outline' className='text-muted-foreground px-1.5'>
      //     {row.original.status === 'completed' ? (
      //       <IconCircleCheckFilled className='fill-green-500 dark:fill-green-400' />
      //     ) : row.original.status === 'rejected' ? (
      //       <IconCircleXFilled className='fill-red-500 dark:fill-red-400' />
      //     ) : (
      //       <IconLoader />
      //     )}
      //     {capitalizeFirstLetter(row.original.status)}
      //   </Badge>
      // ),
    },
    {
      accessorKey: 'action',
      header: 'Actions',
      cell: ({ row }) => {
        const statuses = [
          { value: 'pending', label: 'Pending', color: 'text-yellow-600' },
          { value: 'in-progress', label: 'In Progress', color: 'text-blue-600' },
          { value: 'resolved', label: 'Resolved', color: 'text-green-600' },
          { value: 'rejected', label: 'Rejected', color: 'text-red-600' },
        ];

        return (
          <DropdownMenu>
            <DropdownMenuTrigger>
              <span className='h-8 w-8 p-0'>
                <MoreHorizontal className='h-4 w-4' />
              </span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align='end'>
              <span
                onClick={() => viewItem(row.original)}
                className='flex items-center p-2 text-sm cursor-pointer gap-2 hover:text-blue-400 hover:underline'
              >
                <Eye className='w-4 h-4 text-gray-500' />
                View
              </span>
              <hr />
              {statuses.map((status) => (
                <DropdownMenuItem
                  key={status.value}
                  onClick={() => onStatusUpdate(row.original.maintenanceId, status.value)}
                  className={`flex items-center gap-2 cursor-pointer ${status.color}`}
                  disabled={status.value === row.original.status}
                >
                  {getStatusIcon(status.value)}
                  <span>{status.label}</span>
                  {status.value === row.original.status && (
                    <span className='ml-auto text-xs text-gray-500'>(Current)</span>
                  )}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];

export const maintenanceRequestsLandlordColumn2: ColumnDef<ManagerRequest>[] = [
  {
    accessorKey: 'date',
    header: 'Date Submitted',
    cell: ({ row }) => (
      <Button variant='link' className='text-foreground w-fit px-0 text-left'>
        {row.original.date}
      </Button>
    ),
    enableHiding: false,
  },
  {
    accessorKey: 'property',
    header: 'Property',
    cell: ({ row }) => (
      <Button variant='link' className='text-muted-foreground w-fit px-0 text-left'>
        <div className='grid flex-1 text-left text-sm leading-tight'>
          <span className='truncate font-medium text-black'>
            {row.original.property.propertyDetails.propertyType}
          </span>
          <span className='text-muted-foreground truncate text-xs'>
            {row.original.property.propertyDetails.address.street}
          </span>
          <span className='text-muted-foreground truncate text-xs'>
            {row.original.property.propertyDetails.address.city},{' '}
            {row.original.property.propertyDetails.address.state}
          </span>
        </div>
      </Button>
    ),
  },
  {
    accessorKey: 'costOfRepair',
    header: 'Repair Cost',
    cell: ({ row }) => {
      const cost = row.original.property?.costOfRepair;
      return (
        <span className='text-sm font-medium'>
          {cost !== undefined && cost !== null ? `$${Number(cost).toFixed(2)}` : '—'}
        </span>
      );
    },
  },
  {
    accessorKey: 'tenant',
    header: 'Tenant',
    cell: ({ row }) => (
      <Button variant='ghost' className='text-muted-foreground w-fit px-0 text-left'>
        {row.original.tenant}
      </Button>
    ),
  },
  {
    accessorKey: 'category',
    header: 'Category',
    cell: ({ row }) => (
      <Button variant='ghost' className='text-muted-foreground w-fit px-0 text-left'>
        {row.original.category}
      </Button>
    ),
  },
  {
    accessorKey: 'status',
    header: 'Status',
    cell: ({ row }) => (
      <Badge variant='outline' className='text-muted-foreground px-1.5'>
        {row.original.status === 'completed' ? (
          <IconCircleCheckFilled className='fill-green-500 dark:fill-green-400' />
        ) : row.original.status === 'rejected' ? (
          <IconCircleXFilled className='fill-red-500 dark:fill-red-400' />
        ) : (
          <IconLoader />
        )}
        {capitalizeFirstLetter(row.original.status)}
      </Badge>
    ),
  },
];

export const maintenanceRequestsLandlordColumn: ColumnDef<LandlordRequest>[] = [
  {
    accessorKey: 'date',
    header: 'Date Submitted',
    cell: ({ row }) => (
      <Button variant='link' className='text-foreground w-fit px-0 text-left'>
        {row.original.date}
      </Button>
    ),
    enableHiding: false,
  },
  {
    accessorKey: 'property',
    header: 'Property',
    cell: ({ row }) => (
      <Button variant='link' className='text-muted-foreground w-fit px-0 text-left'>
        {row.original.property}
      </Button>
    ),
  },
  {
    accessorKey: 'description',
    header: 'Description',
    cell: ({ row }) => (
      <Button variant='ghost' className='text-muted-foreground w-fit px-0 text-left'>
        {row.original.description}
      </Button>
    ),
  },
  {
    accessorKey: 'category',
    header: 'Category',
    cell: ({ row }) => (
      <Badge variant='outline' className='text-muted-foreground w-fit px-1.5 text-left'>
        {row.original.category}
      </Badge>
    ),
  },
  {
    accessorKey: 'status',
    header: 'Status',
    cell: ({ row }) => (
      <Badge variant='outline' className='text-muted-foreground px-1.5'>
        {row.original.status === 'completed' ? (
          <IconCircleCheckFilled className='fill-green-500 dark:fill-green-400' />
        ) : row.original.status === 'rejected' ? (
          <IconCircleXFilled className='fill-red-500 dark:fill-red-400' />
        ) : (
          <IconLoader />
        )}
        {capitalizeFirstLetter(row.original.status)}
      </Badge>
    ),
  },
];

export const paymentHistoryLandlordColumn: ColumnDef<LandlordRentHistory>[] = [
  {
    accessorKey: 'date',
    header: 'Date Received',
    cell: ({ row }) => (
      <Button variant='link' className='text-foreground w-fit px-0 text-left'>
        {row.original.date}
      </Button>
    ),
    enableHiding: false,
  },
  // {
  //   accessorKey: 'property',
  //   header: 'Property',
  //   cell: ({ row }) => (
  //     <Button variant='link' className='text-muted-foreground w-fit px-0 text-left'>
  //       {row.original.property}
  //     </Button>
  //   ),
  // },
  // {
  //   accessorKey: 'tenant',
  //   header: 'Tenant',
  //   cell: ({ row }) => (
  //     <Button variant='ghost' className='text-muted-foreground w-fit px-0 text-left'>
  //       {row.original.tenant}
  //     </Button>
  //   ),
  // },
  {
    accessorKey: 'amount',
    header: 'Amount',
    cell: ({ row }) => (
      <Badge variant='outline' className='text-muted-foreground w-fit px-1.5 text-left'>
        {row.original.amount}
      </Badge>
    ),
  },
  // {
  //   accessorKey: 'method',
  //   header: 'Payment Method',
  //   cell: ({ row }) => (
  //     <Badge variant='outline' className='text-muted-foreground w-fit px-1.5 text-left'>
  //       {row.original.method}
  //     </Badge>
  //   ),
  // },
  {
    accessorKey: 'status',
    header: 'Status',
    cell: ({ row }) => (
      <Badge variant='outline' className='text-muted-foreground px-1.5'>
        {row.original.status === 'completed' ? (
          <IconCircleCheckFilled className='fill-green-500 dark:fill-green-400' />
        ) : row.original.status === 'rejected' ? (
          <IconCircleXFilled className='fill-red-500 dark:fill-red-400' />
        ) : (
          <IconLoader />
        )}
        {capitalizeFirstLetter(row.original.status)}
      </Badge>
    ),
  },
  {
    accessorKey: 'statement',
    header: 'Statement',
    cell: ({ row }) => {
      const docLink = row.original.statement;
      if (!docLink || docLink === 'N/A') {
        return (
          <span className='text-muted-foreground/50 w-fit px-1.5 text-left select-none'>
            N/A
          </span>
        );
      }
      return (
        <Button variant='link' className='text-muted-foreground w-fit px-1.5 text-left underline' asChild>
          <a href={docLink} target='_blank' rel='noopener noreferrer'>
            Download
          </a>
        </Button>
      );
    },
  },
];

export const leaseDocColumn = (onDownload: (docId: string) => void): ColumnDef<any>[] => [
  {
    accessorKey: 'docName',
    header: 'Document',
    cell: ({ row }) => (
      <Button variant='link' className='text-foreground w-fit px-0 text-left'>
        {row.original.docName
          ? row.original.docName.toString().length <= 10
            ? row.original.docName.toString()
            : row.original.docName.toString().slice(0, 10) + '...'
          : ''}
      </Button>
    ),
  },
  {
    accessorKey: 'type',
    header: 'Type',
    cell: ({ row }) => (
      <Button variant='link' className='text-muted-foreground w-fit px-0 text-left'>
        {row.original.type
          ? row.original.type.toString().length <= 10
            ? row.original.type.toString()
            : row.original.type.toString().slice(0, 10) + '...'
          : ''}
      </Button>
    ),
  },
  {
    accessorKey: 'date',
    header: 'Uploaded On',
    cell: ({ row }) => (
      <Button variant='link' className='text-muted-foreground w-fit px-0 text-left'>
        {row.original.date}
      </Button>
    ),
  },
  {
    accessorKey: 'action',
    header: 'Action',
    cell: ({ row }) => (
      <Button
        variant='ghost'
        className='text-muted-foreground w-fit px-0 text-left underline'
        onClick={() => onDownload(row.original.id)}
      >
        Download
      </Button>
    ),
  },
];

export const expensesColumn = (
  onViewReceipt?: (expense: Expenses) => void,
): ColumnDef<Expenses>[] => [
  {
    accessorKey: 'date',
    header: 'Date',
    cell: ({ row }) => (
      <span className='text-sm text-foreground font-medium whitespace-nowrap'>
        {row.original.date}
      </span>
    ),
  },
  {
    accessorKey: 'propertyName',
    header: 'Property',
    cell: ({ row }) => (
      <div className='grid text-left text-sm leading-tight max-w-[220px]'>
        <span className='truncate font-medium text-foreground'>
          {row.original.propertyName || '—'}
        </span>
        {row.original.propertyAddress && (
          <span className='truncate text-xs text-muted-foreground'>
            {row.original.propertyAddress}
          </span>
        )}
      </div>
    ),
  },
  {
    accessorKey: 'category',
    header: 'Category',
    cell: ({ row }) => (
      <Badge variant='outline' className='text-muted-foreground w-fit px-2 text-left'>
        {row.original.category}
      </Badge>
    ),
  },
  {
    accessorKey: 'description',
    header: 'Details',
    cell: ({ row }) => (
      <div className='grid text-left text-sm leading-tight max-w-[240px]'>
        {row.original.vendor && (
          <span className='truncate font-medium text-foreground'>{row.original.vendor}</span>
        )}
        <span className='truncate text-xs text-muted-foreground'>
          {row.original.description || (row.original.vendor ? '' : '—')}
        </span>
      </div>
    ),
  },
  {
    accessorKey: 'amount',
    header: 'Amount',
    cell: ({ row }) => (
      <span className='text-sm font-semibold tabular-nums text-foreground'>
        {row.original.amount}
      </span>
    ),
  },
  {
    accessorKey: 'status',
    header: 'Status',
    cell: ({ row }) => (
      <Badge variant='outline' className='text-muted-foreground px-1.5 gap-1'>
        {row.original.status === 'paid' || row.original.status === 'reimbursed' ? (
          <IconCircleCheckFilled className='fill-green-500 dark:fill-green-400' />
        ) : (
          <IconLoader />
        )}
        {capitalizeFirstLetter(row.original.status)}
      </Badge>
    ),
  },
  {
    accessorKey: 'receiptUrl',
    header: 'Receipt',
    cell: ({ row }) => {
      const url = row.original.receiptUrl;
      if (!url) {
        return <span className='text-xs text-muted-foreground'>No receipt</span>;
      }
      const isPdf =
        row.original.receiptMimeType === 'application/pdf' ||
        url.toLowerCase().includes('.pdf');

      return (
        <Button
          type='button'
          variant='outline'
          size='sm'
          onClick={() => onViewReceipt?.(row.original)}
          className='h-7 gap-1.5 px-2.5 text-xs'
        >
          {isPdf ? <FileText className='h-3.5 w-3.5' /> : <ImageIcon className='h-3.5 w-3.5' />}
          View Receipt
        </Button>
      );
    },
  },
];

export const propertiesColumn: ColumnDef<Properties>[] = [
  {
    accessorKey: 'id',
    header: 'Property ID',
    cell: ({ row }) => (
      <Button variant='link' className='text-muted-foreground w-fit px-0 text-left'>
        {row.original.id}
      </Button>
    ),
  },
  {
    accessorKey: 'date',
    header: 'Date Added',
    cell: ({ row }) => (
      <Button variant='link' className='text-muted-foreground w-fit px-0 text-left'>
        {row.original.date}
      </Button>
    ),
  },
  {
    accessorKey: 'name',
    header: 'Property Name',
    cell: ({ row }) => (
      <Button variant='link' className='text-muted-foreground w-fit px-0 text-left'>
        {row.original.name}
      </Button>
    ),
  },
  {
    accessorKey: 'propertyType',
    header: 'Property Type',
    cell: ({ row }) => (
      <Badge variant='outline' className='text-muted-foreground w-fit px-2 text-left'>
        {row.original.propertyType}
      </Badge>
    ),
  },
  {
    accessorKey: 'amount',
    header: 'Amount',
    cell: ({ row }) => (
      <Button variant='link' className='text-muted-foreground w-fit px-0 text-left'>
        {row.original.amount}
      </Button>
    ),
  },
];

export const messagesColumn: ColumnDef<Messages>[] = [
  {
    accessorKey: 'from',
    header: 'From',
    cell: ({ row }) => (
      <Button variant='link' className='text-muted-foreground w-fit px-0 text-left'>
        {row.original.from}
      </Button>
    ),
  },
  {
    accessorKey: 'subject',
    header: 'Subject',
    cell: ({ row }) => (
      <Button variant='link' className='text-muted-foreground w-fit px-1.5 text-left'>
        {row.original.subject}
      </Button>
    ),
  },
  {
    accessorKey: 'date',
    header: 'Date',
    cell: ({ row }) => (
      <Button variant='link' className='text-muted-foreground w-fit px-1.5 text-left'>
        {row.original.date}
      </Button>
    ),
  },
  {
    accessorKey: 'status',
    header: 'Status',
    cell: ({ row }) => (
      <Badge variant='outline' className='text-muted-foreground px-1.5'>
        {row.original.status === 'sent' ? (
          <IconCircleCheckFilled className='fill-green-500 dark:fill-green-400' />
        ) : (
          <IconLoader />
        )}
        {capitalizeFirstLetter(row.original.status)}
      </Badge>
    ),
  },
];

// id: '...' + item._id.slice(-6),
// paymentRef: item.paymentRef,
// date: item.date,
// amountReceived: item.amountReceived || 0,
// note: item.note.split(0, 22) || 0,
// docLink: 'needs fix from sam',
// status: item.status || 'pending',

export const paymentHistoryManagerColumn: ColumnDef<PaymentHistoryManager>[] = [
  {
    accessorKey: 'paymentRef',
    header: 'Payment Ref',
    cell: ({ row }) => (
      <div
        className='max-w-[165px] whitespace-normal break-all font-mono text-xs font-medium text-foreground leading-snug'
        title={row.original.paymentRef}
      >
        {row.original.paymentRef || 'N/A'}
      </div>
    ),
  },
  {
    accessorKey: 'date',
    header: 'Date',
    cell: ({ row }) => (
      <div className='whitespace-nowrap text-sm text-muted-foreground'>{row.original.date}</div>
    ),
  },
  {
    accessorKey: 'amountReceived',
    header: 'Amount Received',
    cell: ({ row }) => (
      <div className='whitespace-nowrap text-sm font-semibold tabular-nums text-foreground'>
        {row.original.amountReceived}
      </div>
    ),
  },
  {
    accessorKey: 'note',
    header: 'Note',
    cell: ({ row }) => (
      <div className='min-w-[180px] max-w-[280px] whitespace-normal break-words text-sm text-muted-foreground leading-snug'>
        {row.original.note || 'N/A'}
      </div>
    ),
  },
  {
    accessorKey: 'status',
    header: 'Status',
    cell: ({ row }) => {
      const normalized = String(row.original.status || 'pending').toLowerCase();
      const isSuccess = normalized === 'paid' || normalized === 'completed';
      const isFailed = normalized === 'failed';
      return (
        <Badge variant='outline' className='whitespace-nowrap text-muted-foreground px-2 py-0.5 gap-1'>
          {isSuccess ? (
            <IconCircleCheckFilled className='size-3.5 fill-green-500 dark:fill-green-400' />
          ) : isFailed ? (
            <IconCircleXFilled className='size-3.5 fill-red-500 dark:fill-red-400' />
          ) : (
            <IconLoader className='size-3.5' />
          )}
          {capitalizeFirstLetter(normalized)}
        </Badge>
      );
    },
  },
  {
    accessorKey: 'docLink',
    header: 'Doc',
    cell: ({ row }) => {
      const raw = row.original.docLink;
      const links = (Array.isArray(raw) ? raw : raw ? [raw] : [])
        .map((u) => String(u || '').trim())
        .filter((u) => Boolean(u) && u.toLowerCase() !== 'n/a');

      if (links.length === 0) {
        return <span className='text-xs text-muted-foreground'>—</span>;
      }

      return (
        <div className='flex flex-wrap items-center gap-1.5 max-w-[170px]'>
          {links.map((url, idx) => {
            const isPdf = /\.pdf(\?|$)/i.test(url);
            const label =
              links.length === 1
                ? isPdf
                  ? 'View PDF'
                  : 'View Doc'
                : `${isPdf ? 'PDF' : 'Doc'} ${idx + 1}`;
            return (
              <a
                key={`${url}-${idx}`}
                href={url}
                target='_blank'
                rel='noopener noreferrer'
                title={url}
                className='inline-flex items-center gap-1 rounded-md border border-border bg-muted/40 px-2.5 py-1 text-xs font-medium text-primary hover:bg-accent hover:text-primary transition-colors whitespace-nowrap'
              >
                <FileText className='h-3.5 w-3.5 shrink-0' />
                <span>{label}</span>
                <ExternalLink className='h-3 w-3 shrink-0 opacity-70' />
              </a>
            );
          })}
        </div>
      );
    },
  },
];

// export const usersAdminColumn: ColumnDef<UserAdmin>[] = [
const formatLastLogin = (value?: string | number | null): { text: string; title?: string } => {
  if (value == null || value === '') return { text: 'Never' };
  const date =
    typeof value === 'number' || /^\d+$/.test(String(value).trim())
      ? new Date(Number(value))
      : new Date(String(value));
  if (Number.isNaN(date.getTime())) return { text: 'Never' };

  const diffMs = Date.now() - date.getTime();
  const fullTitle = date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

  if (diffMs < 0) {
    return {
      text: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      title: fullTitle,
    };
  }

  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return { text: 'Just now', title: fullTitle };
  if (diffMins < 60) {
    return { text: `${diffMins} min${diffMins === 1 ? '' : 's'} ago`, title: fullTitle };
  }

  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) {
    return { text: `${diffHours} hr${diffHours === 1 ? '' : 's'} ago`, title: fullTitle };
  }

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) {
    return { text: `${diffDays} day${diffDays === 1 ? '' : 's'} ago`, title: fullTitle };
  }

  return {
    text: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    title: fullTitle,
  };
};

export const usersAdminColumn = (
  onStatusUpdate: (maintenanceId: string, newStatus: string) => void,
  viewItem: (maintenanceId: {}) => void,
  onLoginAs?: (user: any) => void,
  currentUserEmail?: string | null,
): ColumnDef<any>[] => [
    {
      accessorKey: 'userName',
      header: 'Name',
      cell: ({ row }) => (
        <Button variant='link' className='text-muted-foreground w-fit px-0 text-left'>
          <div className='grid flex-1 text-left text-sm leading-tight'>
            <span className='truncate font-medium text-black'>
              {' '}
              {`${row.original.firstName} ${row.original.lastName}`}
            </span>
            <span className='text-muted-foreground truncate text-xs'>{row.original.email}</span>
          </div>
        </Button>
      ),
    },
    // {
    //   accessorKey: 'email',
    //   header: 'Email',
    //   cell: ({ row }) => (
    //     <div className='text-muted-foreground w-fit text-left'>{row.original.email}</div>
    //   ),
    // },
    {
      accessorKey: 'role',
      header: 'Role',
      cell: ({ row }) => (
        <Button variant='ghost' className='text-muted-foreground w-fit px-0 text-left'>
          {row.original.role}
        </Button>
      ),
    },

    {
      accessorKey: 'accountStatus',
      header: 'Account Status',
      cell: ({ row }) => (
        <Badge variant='outline' className='text-muted-foreground px-1.5'>
          {row.original.status === 'Active' ? (
            <IconCircleCheckFilled className='fill-green-500 dark:fill-green-400' />
          ) : (
            <IconLoader />
          )}
          {capitalizeFirstLetter(row.original.status)}
        </Badge>
      ),
    },
    {
      accessorKey: 'registerdDate',
      header: 'Registered Date',
      cell: ({ row }) => (
        <Button variant='ghost' className='text-muted-foreground w-fit px-0 text-left'>
          {/* {row.original.registerdDate} */}
          <div className='grid flex-1 text-left text-sm leading-tight'>
            <span className='truncate font-medium text-black'>
              {' '}
              {formatDate(row.original.createdAt)}
            </span>
            <span
              className='text-muted-foreground truncate text-xs'
              title={formatLastLogin(row.original.lastLogin).title}
            >
              Last login: {formatLastLogin(row.original.lastLogin).text}
            </span>
          </div>
        </Button>
      ),
    },
    // {
    //   accessorKey: 'lastLogin',
    //   header: 'Last Login',
    //   cell: ({ row }) => (
    //     <Button variant='ghost' className='text-muted-foreground w-fit px-0 text-left'>
    //       {row.original.lastLogin}
    //     </Button>
    //   ),
    // },
    {
      accessorKey: 'verified',
      header: 'Verified',
      cell: ({ row }) => (
        <Badge variant='outline' className='text-muted-foreground px-1.5 border  rounded-full'>
          {row.original.verificationStatus === true ? (
            <span className='flex items-center text-green-500 [&>svg]:size-4'>
              <Check className='mr-1' /> Verified
            </span>
          ) : (
            'Unverified'
          )}
        </Badge>
      ),
    },
    {
      accessorKey: 'action',
      header: 'Actions',
      cell: ({ row }) => {
        const statuses = [
          { value: 'pending', label: 'Pending', color: 'text-yellow-600' },
          { value: 'in-progress', label: 'In Progress', color: 'text-blue-600' },
          { value: 'resolved', label: 'Resolved', color: 'text-green-600' },
          { value: 'rejected', label: 'Rejected', color: 'text-red-600' },
        ];

        const isSelf =
          !!currentUserEmail &&
          !!row.original.email &&
          String(row.original.email).toLowerCase() === String(currentUserEmail).toLowerCase();

        return (
          <div className='flex items-center gap-2'>
            {onLoginAs && (
              <Button
                type='button'
                variant='outline'
                size='sm'
                disabled={isSelf || !row.original.email}
                onClick={() => onLoginAs(row.original)}
                className='h-7 gap-1.5 px-2.5 text-xs'
                title={isSelf ? 'Currently logged in as this account' : `Log in as ${row.original.email}`}
              >
                <LogIn className='h-3.5 w-3.5' />
                Login As
              </Button>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger>
                <span className='h-8 w-8 p-0 inline-flex items-center justify-center'>
                  <MoreHorizontal className='h-4 w-4' />
                </span>
              </DropdownMenuTrigger>
              <DropdownMenuContent align='end'>
                <span
                  onClick={() => viewItem(row.original)}
                  className='flex items-center p-2 text-sm cursor-pointer gap-2 hover:text-blue-400 hover:underline'
                >
                  View
                </span>
                {onLoginAs && !isSelf && row.original.email && (
                  <DropdownMenuItem
                    onClick={() => onLoginAs(row.original)}
                    className='cursor-pointer gap-2'
                  >
                    <LogIn className='h-3.5 w-3.5' />
                    Login As User
                  </DropdownMenuItem>
                )}
                <hr />
                <DropdownMenuItem>Deactivate Account</DropdownMenuItem>
                <DropdownMenuItem>Resend Verification Email</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        );
      },
    },
  ];

export const usersTableColumnLandlord = (
  // onStatusUpdate: (maintenanceId: string, newStatus: string) => void,
  payLandlord: (request: {}) => void,
): ColumnDef<any>[] => [
    {
      accessorKey: 'userName',
      header: 'Name',
      cell: ({ row }) => (
        <Button variant='link' className='text-muted-foreground w-fit px-0 text-left'>
          <div className='grid flex-1 text-left text-sm leading-tight'>
            <span className='truncate font-medium text-black'>
              {' '}
              {`${row.original.firstName} ${row.original.lastName}`}
            </span>
            <span className='text-muted-foreground truncate text-xs'>{row.original.email}</span>
          </div>
        </Button>
      ),
    },
    // {
    //   accessorKey: 'email',
    //   header: 'Email',
    //   cell: ({ row }) => (
    //     <div className='text-muted-foreground w-fit text-left'>{row.original.email}</div>
    //   ),
    // },
    {
      accessorKey: 'role',
      header: 'Role',
      cell: ({ row }) => (
        <Button variant='ghost' className='text-muted-foreground w-fit px-0 text-left'>
          {row.original.role}
        </Button>
      ),
    },

    {
      accessorKey: 'accountStatus',
      header: 'Account Status',
      cell: ({ row }) => (
        <Badge variant='outline' className='text-muted-foreground px-1.5'>
          {row.original.status === 'Active' ? (
            <IconCircleCheckFilled className='fill-green-500 dark:fill-green-400' />
          ) : (
            <IconLoader />
          )}
          {capitalizeFirstLetter(row.original.status)}
        </Badge>
      ),
    },
    {
      accessorKey: 'registerdDate',
      header: 'Registered Date',
      cell: ({ row }) => (
        <Button variant='ghost' className='text-muted-foreground w-fit px-0 text-left'>
          {/* {row.original.registerdDate} */}
          <div className='grid flex-1 text-left text-sm leading-tight'>
            <span className='truncate font-medium text-black'>
              {' '}
              {formatDate(row.original.createdAt)}
            </span>
            <span
              className='text-muted-foreground truncate text-xs'
              title={formatLastLogin(row.original.lastLogin).title}
            >
              Last login: {formatLastLogin(row.original.lastLogin).text}
            </span>
          </div>
        </Button>
      ),
    },
    // {
    //   accessorKey: 'lastLogin',
    //   header: 'Last Login',
    //   cell: ({ row }) => (
    //     <Button variant='ghost' className='text-muted-foreground w-fit px-0 text-left'>
    //       {row.original.lastLogin}
    //     </Button>
    //   ),
    // },
    {
      accessorKey: 'verified',
      header: 'Verified',
      cell: ({ row }) => (
        <Badge variant='outline' className='text-muted-foreground px-1.5 border  rounded-full'>
          {row.original.verificationStatus === true ? (
            <span className='flex items-center text-green-500 [&>svg]:size-4'>
              <Check className='mr-1' /> Verified
            </span>
          ) : (
            'Unverified'
          )}
        </Badge>
      ),
    },
    {
      accessorKey: 'action',
      header: 'Actions',
      cell: ({ row }) => {
        const statuses = [
          { value: 'pending', label: 'Pending', color: 'text-yellow-600' },
          { value: 'in-progress', label: 'In Progress', color: 'text-blue-600' },
          { value: 'resolved', label: 'Resolved', color: 'text-green-600' },
          { value: 'rejected', label: 'Rejected', color: 'text-red-600' },
        ];

        return (
          <DropdownMenu>
            <DropdownMenuTrigger>
              <span className='h-8 w-8 p-0'>
                <MoreHorizontal className='h-4 w-4' />
              </span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align='end'>
              <span
                onClick={() => payLandlord(row.original)}
                className='flex items-center p-2 text-sm cursor-pointer gap-2 hover:text-blue-400 hover:underline'
              >
                Pay Landlord
              </span>
              <hr />
              {/* <DropdownMenuItem>Deactivate Account</DropdownMenuItem> */}
              {/* <DropdownMenuItem>Resend Verification Email</DropdownMenuItem> */}
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];

export const usersTableColumnTenant: ColumnDef<any>[] = [
  {
    accessorKey: 'userName',
    header: 'Name',
    cell: ({ row }) => (
      <Button variant='link' className='text-muted-foreground w-fit px-0 text-left'>
        <div className='grid flex-1 text-left text-sm leading-tight'>
          <span className='truncate font-medium text-black'>
            {' '}
            {`${row.original.firstName} ${row.original.lastName}`}
          </span>
          <span className='text-muted-foreground truncate text-xs'>{row.original.email}</span>
        </div>
      </Button>
    ),
  },
  // {
  //   accessorKey: 'email',
  //   header: 'Email',
  //   cell: ({ row }) => (
  //     <div className='text-muted-foreground w-fit text-left'>{row.original.email}</div>
  //   ),
  // },
  {
    accessorKey: 'role',
    header: 'Role',
    cell: ({ row }) => (
      <Button variant='ghost' className='text-muted-foreground w-fit px-0 text-left'>
        {row.original.role}
      </Button>
    ),
  },

  {
    accessorKey: 'accountStatus',
    header: 'Account Status',
    cell: ({ row }) => (
      <Badge variant='outline' className='text-muted-foreground px-1.5'>
        {row.original.status === 'Active' ? (
          <IconCircleCheckFilled className='fill-green-500 dark:fill-green-400' />
        ) : (
          <IconLoader />
        )}
        {capitalizeFirstLetter(row.original.status)}
      </Badge>
    ),
  },
  {
    accessorKey: 'registerdDate',
    header: 'Registered Date',
    cell: ({ row }) => (
      <Button variant='ghost' className='text-muted-foreground w-fit px-0 text-left'>
        {/* {row.original.registerdDate} */}
        <div className='grid flex-1 text-left text-sm leading-tight'>
          <span className='truncate font-medium text-black'>
            {' '}
            {formatDate(row.original.createdAt)}
          </span>
          <span
            className='text-muted-foreground truncate text-xs'
            title={formatLastLogin(row.original.lastLogin).title}
          >
            Last login: {formatLastLogin(row.original.lastLogin).text}
          </span>
        </div>
      </Button>
    ),
  },
  // {
  //   accessorKey: 'lastLogin',
  //   header: 'Last Login',
  //   cell: ({ row }) => (
  //     <Button variant='ghost' className='text-muted-foreground w-fit px-0 text-left'>
  //       {row.original.lastLogin}
  //     </Button>
  //   ),
  // },
  {
    accessorKey: 'verified',
    header: 'Verified',
    cell: ({ row }) => (
      <Badge variant='outline' className='text-muted-foreground px-1.5 border  rounded-full'>
        {row.original.verificationStatus === true ? (
          <span className='flex items-center text-green-500 [&>svg]:size-4'>
            <Check className='mr-1' /> Verified
          </span>
        ) : (
          'Unverified'
        )}
      </Badge>
    ),
  },
  // {
  //   accessorKey: 'action',
  //   header: 'Actions',
  //   cell: ({ row }) => {
  //     const statuses = [
  //       { value: 'pending', label: 'Pending', color: 'text-yellow-600' },
  //       { value: 'in-progress', label: 'In Progress', color: 'text-blue-600' },
  //       { value: 'resolved', label: 'Resolved', color: 'text-green-600' },
  //       { value: 'rejected', label: 'Rejected', color: 'text-red-600' },
  //     ];

  //     return (
  //       <DropdownMenu>
  //         <DropdownMenuTrigger>
  //           <span className='h-8 w-8 p-0'>
  //             <MoreHorizontal className='h-4 w-4' />
  //           </span>
  //         </DropdownMenuTrigger>
  //         <DropdownMenuContent align='end'>
  //           <span
  //             onClick={() => payLandlord(row.original)}
  //             className='flex items-center p-2 text-sm cursor-pointer gap-2 hover:text-blue-400 hover:underline'
  //           >
  //             Pay Landlord
  //           </span>
  //           <hr />
  //           {/* <DropdownMenuItem>Deactivate Account</DropdownMenuItem> */}
  //           {/* <DropdownMenuItem>Resend Verification Email</DropdownMenuItem> */}
  //         </DropdownMenuContent>
  //       </DropdownMenu>
  //     );
  //   },
  // },
];
