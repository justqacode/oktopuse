import { useState, type ChangeEvent } from 'react';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { gql } from '@apollo/client';
import { useMutation, useQuery } from '@apollo/client/react';
import { toast } from 'sonner';
import { FileText, FileUp, Receipt, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useCloudinaryUpload } from '@/hooks/useCloudinaryUpload';
import { GET_EXPENSES } from '../expenses';

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ACCEPTED_RECEIPT_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'application/pdf',
];
const ACCEPTED_RECEIPT_EXTENSIONS = '.jpg,.jpeg,.png,.webp,.pdf';

const EXPENSE_CATEGORIES = [
  'Repairs',
  'Maintenance',
  'Utilities',
  'Landscaping',
  'Insurance',
  'Taxes',
  'Supplies',
  'Management Fees',
  'Other',
];

const formSchema = z.object({
  propertyID: z.string().min(1, { message: 'Please select a property' }),
  category: z.string().min(1, { message: 'Please select a category' }),
  amount: z
    .string()
    .min(1, { message: 'Please enter an amount' })
    .refine((val) => !Number.isNaN(Number(val)) && Number(val) > 0, {
      message: 'Amount must be greater than 0',
    }),
  expenseDate: z.string().min(1, { message: 'Please select an expense date' }),
  status: z.enum(['paid', 'pending', 'reimbursed']),
  vendor: z.string().optional(),
  description: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

const GET_MY_PROPERTIES_FOR_EXPENSE = gql`
  query GetMyPropertiesForExpense {
    getMyProperties {
      id
      name
      address {
        street
        city
        state
        zip
      }
    }
  }
`;

const CREATE_EXPENSE_MUTATION = gql`
  mutation CreateExpense(
    $propertyID: ID!
    $category: String!
    $amount: Float!
    $expenseDate: String
    $vendor: String
    $description: String
    $status: String
    $receiptUrl: String
    $receiptName: String
    $receiptMimeType: String
  ) {
    createExpense(
      propertyID: $propertyID
      category: $category
      amount: $amount
      expenseDate: $expenseDate
      vendor: $vendor
      description: $description
      status: $status
      receiptUrl: $receiptUrl
      receiptName: $receiptName
      receiptMimeType: $receiptMimeType
    ) {
      success
      message
      expense {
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
      }
    }
  }
`;

interface CreateExpenseModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function getTodayDateString() {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60 * 1000;
  return new Date(now.getTime() - offsetMs).toISOString().split('T')[0];
}

export default function CreateExpenseModal({ open, onOpenChange }: CreateExpenseModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptPreviewUrl, setReceiptPreviewUrl] = useState<string | null>(null);

  const { uploadImages, progress } = useCloudinaryUpload();

  const { data: propertiesData, loading: loadingProperties } = useQuery<any>(
    GET_MY_PROPERTIES_FOR_EXPENSE,
    {
      skip: !open,
      fetchPolicy: 'cache-and-network',
    },
  );

  const [createExpense] = useMutation<any>(CREATE_EXPENSE_MUTATION, {
    refetchQueries: [{ query: GET_EXPENSES }],
    awaitRefetchQueries: true,
  });

  const properties = propertiesData?.getMyProperties || [];

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      propertyID: '',
      category: '',
      amount: '',
      expenseDate: getTodayDateString(),
      status: 'paid',
      vendor: '',
      description: '',
    },
  });

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    if (!ACCEPTED_RECEIPT_TYPES.includes(file.type)) {
      toast.error('Only JPG, PNG, WebP, or PDF receipts are allowed.');
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      toast.error('Receipt file must be less than 10MB.');
      return;
    }

    if (receiptPreviewUrl) {
      URL.revokeObjectURL(receiptPreviewUrl);
    }

    setReceiptFile(file);
    setReceiptPreviewUrl(file.type.startsWith('image/') ? URL.createObjectURL(file) : null);
  };

  const removeReceipt = () => {
    if (receiptPreviewUrl) {
      URL.revokeObjectURL(receiptPreviewUrl);
    }
    setReceiptFile(null);
    setReceiptPreviewUrl(null);
    const input = document.getElementById('expense-receipt-upload') as HTMLInputElement | null;
    if (input) input.value = '';
  };

  const handleClose = (nextOpen: boolean) => {
    if (!nextOpen && !isSubmitting) {
      onOpenChange(false);
    } else if (nextOpen) {
      onOpenChange(true);
    }
  };

  const onSubmit = async (values: FormValues) => {
    setIsSubmitting(true);
    try {
      let receiptUrl: string | undefined;
      let receiptName: string | undefined;
      let receiptMimeType: string | undefined;

      if (receiptFile) {
        const uploadedUrls = await uploadImages([receiptFile]);
        if (!uploadedUrls.length || !uploadedUrls[0]) {
          toast.error('Failed to upload receipt file. Please try again.');
          setIsSubmitting(false);
          return;
        }
        receiptUrl = uploadedUrls[0];
        receiptName = receiptFile.name;
        receiptMimeType = receiptFile.type;
      }

      const { data } = await createExpense({
        variables: {
          propertyID: values.propertyID,
          category: values.category,
          amount: parseFloat(values.amount),
          expenseDate: new Date(`${values.expenseDate}T12:00:00`).toISOString(),
          vendor: values.vendor?.trim() || '',
          description: values.description?.trim() || '',
          status: values.status,
          receiptUrl,
          receiptName,
          receiptMimeType,
        },
      });

      if (data?.createExpense?.success) {
        toast.success(data.createExpense.message || 'Expense logged successfully.');
        form.reset({
          propertyID: '',
          category: '',
          amount: '',
          expenseDate: getTodayDateString(),
          status: 'paid',
          vendor: '',
          description: '',
        });
        removeReceipt();
        onOpenChange(false);
      } else {
        toast.error(data?.createExpense?.message || 'Unable to log expense.');
      }
    } catch (error: any) {
      const serverMessage =
        error?.graphQLErrors?.[0]?.message ||
        error?.networkError?.result?.errors?.[0]?.message ||
        error?.message;
      toast.error(serverMessage || 'Error creating expense log.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className='max-w-lg max-h-[90vh] overflow-y-auto'>
        <DialogHeader>
          <DialogTitle className='text-xl font-bold flex items-center gap-2'>
            <Receipt className='h-5 w-5 text-primary' />
            Log Property Expense
          </DialogTitle>
          <DialogDescription>
            Record an expense and attach a PDF or image receipt. It will automatically appear on the
            landlord&apos;s Expenses tab for the selected property.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-4'>
            {/* Property Selection */}
            <FormField
              control={form.control}
              name='propertyID'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Property *</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger className='w-full'>
                        <SelectValue
                          placeholder={
                            loadingProperties ? 'Loading properties...' : 'Select a property'
                          }
                        />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {properties.length === 0 ? (
                        <SelectItem value='__none__' disabled>
                          No managed properties found
                        </SelectItem>
                      ) : (
                        properties.map((property: any) => {
                          const addr = property.address
                            ? [property.address.street, property.address.city]
                                .filter(Boolean)
                                .join(', ')
                            : '';
                          return (
                            <SelectItem key={property.id} value={property.id}>
                              {property.name}
                              {addr ? ` — ${addr}` : ''}
                            </SelectItem>
                          );
                        })
                      )}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Category & Amount */}
            <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
              <FormField
                control={form.control}
                name='category'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Category *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className='w-full'>
                          <SelectValue placeholder='Select category' />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {EXPENSE_CATEGORIES.map((cat) => (
                          <SelectItem key={cat} value={cat}>
                            {cat}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name='amount'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Amount (USD) *</FormLabel>
                    <FormControl>
                      <Input
                        type='number'
                        step='0.01'
                        min='0.01'
                        placeholder='250.00'
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Expense Date & Status */}
            <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
              <FormField
                control={form.control}
                name='expenseDate'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Expense Date *</FormLabel>
                    <FormControl>
                      <Input type='date' {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name='status'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Status</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className='w-full'>
                          <SelectValue placeholder='Select status' />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value='paid'>Paid</SelectItem>
                        <SelectItem value='pending'>Pending</SelectItem>
                        <SelectItem value='reimbursed'>Reimbursed</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Vendor */}
            <FormField
              control={form.control}
              name='vendor'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Vendor / Payee</FormLabel>
                  <FormControl>
                    <Input placeholder='e.g. Home Depot, ABC Plumbing' {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Description */}
            <FormField
              control={form.control}
              name='description'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description / Notes</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder='Describe the repair, service, or expense item...'
                      className='min-h-[76px] resize-none'
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Receipt Upload (PDF or Image) */}
            <div className='space-y-2'>
              <FormLabel>Receipt (PDF or Image)</FormLabel>
              <Input
                type='file'
                accept={ACCEPTED_RECEIPT_EXTENSIONS}
                className='hidden'
                id='expense-receipt-upload'
                onChange={handleFileChange}
              />

              {!receiptFile ? (
                <button
                  type='button'
                  onClick={() => document.getElementById('expense-receipt-upload')?.click()}
                  className='w-full border-2 border-dashed border-muted-foreground/30 rounded-lg p-6 flex flex-col items-center gap-1.5 hover:border-primary/50 hover:bg-muted/40 transition-colors cursor-pointer'
                >
                  <FileUp className='h-7 w-7 text-muted-foreground' />
                  <p className='text-sm font-medium'>Click to upload receipt</p>
                  <p className='text-xs text-muted-foreground'>PDF, JPG, PNG, or WebP · Max 10MB</p>
                </button>
              ) : (
                <div className='border rounded-lg p-3 flex items-start gap-3 bg-muted/20'>
                  {receiptPreviewUrl ? (
                    <div className='w-14 h-14 rounded overflow-hidden border shrink-0'>
                      <img
                        src={receiptPreviewUrl}
                        alt='Receipt preview'
                        className='w-full h-full object-cover'
                      />
                    </div>
                  ) : (
                    <div className='w-14 h-14 rounded border bg-muted flex flex-col items-center justify-center shrink-0 text-primary'>
                      <FileText className='h-6 w-6' />
                      <span className='text-[9px] font-bold uppercase mt-0.5'>PDF</span>
                    </div>
                  )}
                  <div className='flex-1 min-w-0'>
                    <p className='text-sm font-medium truncate'>{receiptFile.name}</p>
                    <p className='text-xs text-muted-foreground mt-0.5'>
                      {(receiptFile.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                    <button
                      type='button'
                      onClick={() => document.getElementById('expense-receipt-upload')?.click()}
                      className='text-xs text-primary underline mt-1'
                    >
                      Change file
                    </button>
                  </div>
                  <Button
                    type='button'
                    variant='ghost'
                    size='icon'
                    className='h-7 w-7 shrink-0'
                    onClick={removeReceipt}
                    aria-label='Remove receipt'
                  >
                    <X className='h-4 w-4' />
                  </Button>
                </div>
              )}
            </div>

            <DialogFooter className='pt-2'>
              <Button
                type='button'
                variant='outline'
                onClick={() => onOpenChange(false)}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button type='submit' disabled={isSubmitting}>
                {isSubmitting ? (
                  <span className='flex items-center gap-2'>
                    <span className='animate-spin h-4 w-4 border-2 border-current border-t-transparent rounded-full' />
                    {progress > 0 ? `Uploading (${Math.round(progress)}%)...` : 'Saving...'}
                  </span>
                ) : (
                  'Save Expense'
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
