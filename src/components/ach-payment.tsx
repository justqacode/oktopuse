import { useState, useEffect, useMemo, useRef } from 'react';
import { z } from 'zod';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, Calendar, CheckCircle2, CreditCard } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
import { DialogFooter } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { useAuthStore } from '@/auth/authStore';
import { usePaymentStore } from '@/stores/usePaymentStore';
import { Textarea } from './ui/textarea';
import { config } from '@/config/app.config';
import { gql } from '@apollo/client';
import { useMutation, useQuery } from '@apollo/client/react';

const formSchema = z.object({
  givenName: z.string().min(1, { message: 'First name is required' }),
  familyName: z.string().min(1, { message: 'Last name is required' }),
  buyerEmailAddress: z
    .string()
    .min(1, { message: 'Email is required' })
    .email({ message: 'Please enter a valid email address' }),
  rentForMonth: z.string().min(1, { message: 'Please select a rent month' }),
  amount: z
    .string()
    .trim()
    .min(1, { message: 'Please enter a payment amount' })
    .refine((val) => {
      const n = Number(val);
      return Number.isFinite(n) && n > 0;
    }, { message: 'Amount must be greater than $0.00' }),
  note: z.string().optional(),
  referenceId: z.string().min(1, { message: 'Reference ID is required' }),
});

type FormValues = z.infer<typeof formSchema>;

interface TokenResult {
  status: string;
  token?: string;
  errors?: any;
}

interface PaymentMethodEventDetail {
  tokenResult: TokenResult;
  error?: any;
}

interface PaymentMethodEvent extends Event {
  detail: PaymentMethodEventDetail;
}

interface BillingContact {
  givenName: string;
  familyName: string;
}

interface ACHOptions {
  accountHolderName: string;
  intent: string;
  amount: string;
  currency: string;
}

interface SquarePaymentModalProps {
  open: boolean;
  onOpenChange: (show: boolean) => void;
}

interface RentMonthOption {
  value: string; // YYYY-MM
  label: string; // e.g. December 2026
}

const ACH_PAYMENT_MUTATION = gql`
  mutation InitiatePayment(
    $idempotencyKey: String!
    $locationId: String
    $note: String!
    $sourceId: String!
    $amountMoney: String!
    $referenceId: String!
    $email: String!
    $rentForMonth: String
  ) {
    initiateSqrPayment(
      idempotencyKey: $idempotencyKey
      locationId: $locationId
      note: $note
      sourceId: $sourceId
      amountMoney: $amountMoney
      referenceId: $referenceId
      email: $email
      rentForMonth: $rentForMonth
    ) {
      success
      message
      status
    }
  }
`;

const GET_TENANT_PAID_MONTHS = gql`
  query GetTenantPaidMonths {
    getPaymentHistoryByTenantID {
      _id
      rentForMonth
      status
    }
  }
`;

type ACHPaymentProp = {
  initiateSqrPayment: {
    success: boolean;
    message: string;
    status: string;
  };
};

const usdFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

const LATE_FEE_RATE = 0.07; // 7% late fee
const LATE_FEE_GRACE_DAYS = 6; // Applies when at least 6 days past the 1st (i.e. 7th day or later)
const MS_PER_DAY = 24 * 60 * 60 * 1000;
const OTHER_PAYMENT_OPTION = 'OTHER';

function getDaysPastMonthStart(
  monthKey?: string | null,
  referenceDate: Date = new Date(),
): number {
  const parsed = parseYearMonth(monthKey);
  if (!parsed) return 0;
  const dueUtc = Date.UTC(parsed.year, parsed.month, 1);
  const todayUtc = Date.UTC(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
  );
  return Math.floor((todayUtc - dueUtc) / MS_PER_DAY);
}

interface MonthPaymentBreakdown {
  baseRent: number;
  daysPastDue: number;
  isLate: boolean;
  lateFee: number;
  allowableAmount: number;
}

function getMonthPaymentBreakdown(
  monthKey: string | null | undefined,
  baseRent: number,
  referenceDate: Date = new Date(),
): MonthPaymentBreakdown {
  const safeBase =
    Number.isFinite(baseRent) && baseRent > 0 ? Math.round(baseRent * 100) / 100 : 0;
  const daysPastDue = getDaysPastMonthStart(monthKey, referenceDate);
  const isLate = Boolean(monthKey) && daysPastDue >= LATE_FEE_GRACE_DAYS;
  const lateFee = isLate ? Math.round(safeBase * LATE_FEE_RATE * 100) / 100 : 0;
  const allowableAmount = Math.round((safeBase + lateFee) * 100) / 100;
  return { baseRent: safeBase, daysPastDue, isLate, lateFee, allowableAmount };
}

function parseYearMonth(raw?: string | null): { year: number; month: number } | null {
  if (!raw) return null;
  const trimmed = String(raw).trim();
  const isoMatch = trimmed.match(/^(\d{4})-(\d{1,2})/);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]) - 1;
    if (month >= 0 && month <= 11) return { year, month };
  }
  const usMatch = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (usMatch) {
    const month = Number(usMatch[1]) - 1;
    const year = Number(usMatch[3]);
    if (month >= 0 && month <= 11) return { year, month };
  }
  const dt = new Date(trimmed);
  if (Number.isNaN(dt.getTime())) return null;
  return { year: dt.getUTCFullYear(), month: dt.getUTCMonth() };
}

function normalizeMonthKey(raw?: string | null): string | null {
  const parsed = parseYearMonth(raw);
  if (!parsed) return null;
  return `${parsed.year}-${String(parsed.month + 1).padStart(2, '0')}`;
}

function buildLeaseMonthOptions(
  leaseStartRaw?: string | null,
  leaseEndRaw?: string | null,
): { options: RentMonthOption[]; hasInvalidRange: boolean } {
  const now = new Date();
  const fallbackYM = { year: now.getFullYear(), month: now.getMonth() };
  const startParsed = parseYearMonth(leaseStartRaw) || fallbackYM;
  const endParsed = parseYearMonth(leaseEndRaw) || startParsed;

  const startYear = startParsed.year;
  const startMonth = startParsed.month;
  const endYear = endParsed.year;
  const endMonth = endParsed.month;

  if (endYear < startYear || (endYear === startYear && endMonth < startMonth)) {
    return { options: [], hasInvalidRange: true };
  }

  const options: RentMonthOption[] = [];
  let y = startYear;
  let m = startMonth;
  const maxMonths = 60;

  while (
    options.length < maxMonths &&
    (y < endYear || (y === endYear && m <= endMonth))
  ) {
    const value = `${y}-${String(m + 1).padStart(2, '0')}`;
    const label = new Date(y, m, 1).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });
    options.push({ value, label });
    m += 1;
    if (m > 11) {
      m = 0;
      y += 1;
    }
  }

  return { options, hasInvalidRange: false };
}

export function AchPayment({ open, onOpenChange }: SquarePaymentModalProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<'success' | 'failure' | null>(null);
  const [locallyPaidMonths, setLocallyPaidMonths] = useState<string[]>([]);
  const [otherAmount, setOtherAmount] = useState('');
  const { user } = useAuthStore();

  const [achMutation] = useMutation<ACHPaymentProp>(ACH_PAYMENT_MUTATION);

  const { data: paidHistoryData, refetch: refetchPaidMonths } = useQuery<any>(
    GET_TENANT_PAID_MONTHS,
    {
      skip: !open,
      fetchPolicy: 'cache-and-network',
      errorPolicy: 'ignore',
    },
  );

  const paymentsRef = useRef<any>(null);
  const achRef = useRef<any>(null);

  const appId = config.SQUARE_APPLICATION_ID;
  const locationId = config.SQUARE_LOCATION_ID;

  const monthlyRent = Number(user?.tenantInfo?.rentAmount) || 0;

  const { options: allLeaseMonths, hasInvalidRange } = useMemo(
    () =>
      buildLeaseMonthOptions(
        user?.tenantInfo?.leaseStartDate,
        user?.tenantInfo?.leaseEndDate,
      ),
    [user?.tenantInfo?.leaseStartDate, user?.tenantInfo?.leaseEndDate],
  );

  const paidMonthsSet = useMemo(() => {
    const set = new Set<string>(locallyPaidMonths);
    const records = paidHistoryData?.getPaymentHistoryByTenantID || [];
    for (const rec of records) {
      const status = String(rec?.status || '').toLowerCase();
      if (status === 'failed') continue;
      const key = normalizeMonthKey(rec?.rentForMonth);
      if (key) set.add(key);
    }
    return set;
  }, [paidHistoryData, locallyPaidMonths]);

  const paidLeaseMonths = useMemo(
    () => allLeaseMonths.filter((opt) => paidMonthsSet.has(opt.value)),
    [allLeaseMonths, paidMonthsSet],
  );

  const availableMonths = useMemo(
    () => allLeaseMonths.filter((opt) => !paidMonthsSet.has(opt.value)),
    [allLeaseMonths, paidMonthsSet],
  );

  const getDefaultAmountStrForMonth = (monthKey?: string | null) => {
    if (!monthKey || monthKey === OTHER_PAYMENT_OPTION) return '';
    const { allowableAmount } = getMonthPaymentBreakdown(monthKey, monthlyRent);
    return allowableAmount > 0 ? allowableAmount.toFixed(2) : '';
  };

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      givenName: user?.firstName || '',
      familyName: user?.lastName || '',
      buyerEmailAddress: user?.email || '',
      rentForMonth: '',
      amount: '',
      note: '',
      referenceId: user?.id || '',
    },
  });

  const watchedMonth = useWatch({ control: form.control, name: 'rentForMonth' });
  const watchedAmount = useWatch({ control: form.control, name: 'amount' });
  const isOtherSelected = watchedMonth === OTHER_PAYMENT_OPTION;

  const selectedBreakdown = useMemo(
    () =>
      isOtherSelected
        ? { baseRent: 0, daysPastDue: 0, isLate: false, lateFee: 0, allowableAmount: 0 }
        : getMonthPaymentBreakdown(watchedMonth, monthlyRent),
    [watchedMonth, monthlyRent, isOtherSelected],
  );

  const effectiveAmount = useMemo(() => {
    if (!isOtherSelected) {
      return selectedBreakdown.allowableAmount;
    }
    const parsed = parseFloat(String(watchedAmount ?? '').trim());
    return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed * 100) / 100 : 0;
  }, [isOtherSelected, selectedBreakdown.allowableAmount, watchedAmount]);

  // Sync user defaults and ensure a valid unpaid month (or Other) is selected
  useEffect(() => {
    if (!open) return;
    form.setValue('givenName', user?.firstName || '');
    form.setValue('familyName', user?.lastName || '');
    form.setValue('buyerEmailAddress', user?.email || '');
    form.setValue('referenceId', user?.id || '');

    const currentSelection = form.getValues('rentForMonth');
    const isStillValid =
      currentSelection === OTHER_PAYMENT_OPTION ||
      availableMonths.some((m) => m.value === currentSelection);
    const nextOption = isStillValid
      ? currentSelection
      : availableMonths[0]?.value || OTHER_PAYMENT_OPTION;

    if (!isStillValid) {
      form.setValue('rentForMonth', nextOption, {
        shouldValidate: false,
      });
      const nextAmt =
        nextOption === OTHER_PAYMENT_OPTION
          ? otherAmount
          : getDefaultAmountStrForMonth(nextOption);
      form.setValue('amount', nextAmt, {
        shouldValidate: false,
      });
    } else if (nextOption !== OTHER_PAYMENT_OPTION) {
      const expectedAmt = getDefaultAmountStrForMonth(nextOption);
      if (form.getValues('amount') !== expectedAmt) {
        form.setValue('amount', expectedAmt, { shouldValidate: false });
      }
    }
  }, [open, user, availableMonths, form, monthlyRent, otherAmount]);

  const handleMonthChange = (nextOption: string) => {
    form.setValue('rentForMonth', nextOption, { shouldValidate: true });
    if (nextOption === OTHER_PAYMENT_OPTION) {
      form.setValue('amount', otherAmount, { shouldValidate: false });
    } else {
      form.setValue('amount', getDefaultAmountStrForMonth(nextOption), {
        shouldValidate: true,
      });
    }
  };

  const handleOtherAmountChange = (value: string) => {
    setOtherAmount(value);
    form.setValue('amount', value, { shouldValidate: true });
  };

  const initializeACH = async (payments: any): Promise<any> => {
    try {
      const ach = await payments.ach();
      return ach;
    } catch (error) {
      toast.error('Failed to initialize ACH');
      throw error;
    }
  };

  const createPayment = async (token: string, formData: FormValues): Promise<any> => {
    const isOther = formData.rentForMonth === OTHER_PAYMENT_OPTION;
    const selectedOption = isOther
      ? null
      : availableMonths.find((m) => m.value === formData.rentForMonth);
    const monthLabel = selectedOption?.label || formData.rentForMonth;
    const breakdown = isOther
      ? null
      : getMonthPaymentBreakdown(formData.rentForMonth, monthlyRent);
    const defaultNote = isOther
      ? 'Other payment'
      : breakdown?.isLate && breakdown.lateFee > 0
        ? `Rent for ${monthLabel} (includes 7% late fee of ${usdFormatter.format(breakdown.lateFee)})`
        : `Rent for ${monthLabel}`;
    const paymentNote = formData.note?.trim() || defaultNote;
    const paymentAmount = isOther
      ? Math.round(Number(formData.amount) * 100) / 100
      : breakdown?.allowableAmount || 0;

    const { data: paymentResponse } = await achMutation({
      variables: {
        locationId,
        sourceId: token,
        idempotencyKey: window.crypto.randomUUID(),
        email: formData.buyerEmailAddress,
        note: paymentNote,
        referenceId: formData.referenceId,
        amountMoney: paymentAmount.toFixed(2),
        rentForMonth: isOther ? null : formData.rentForMonth,
      },
    });

    if (!paymentResponse?.initiateSqrPayment?.success) {
      throw new Error(
        paymentResponse?.initiateSqrPayment?.message || 'Payment failed. Please try again later.',
      );
    }

    toast.success(
      paymentResponse.initiateSqrPayment.message ||
        (isOther ? 'Payment completed successfully!' : `${monthLabel} rent marked as Paid!`),
    );

    if (isOther) {
      setOtherAmount('');
    } else {
      // Immediately remove paid month from dropdown and refresh rent history
      setLocallyPaidMonths((prev) =>
        prev.includes(formData.rentForMonth) ? prev : [...prev, formData.rentForMonth],
      );
    }
    usePaymentStore.getState().triggerRefetch();
    refetchPaidMonths().catch(() => { });

    return paymentResponse;
  };

  const tokenize = async (
    paymentMethod: any,
    options: ACHOptions,
    formData: FormValues,
  ): Promise<void> => {
    return new Promise((resolve, reject) => {
      const handleTokenization = async (event: PaymentMethodEvent) => {
        const { tokenResult, error } = event.detail;

        paymentMethod.removeEventListener('ontokenization', handleTokenization);

        if (error !== undefined) {
          reject(new Error(`Tokenization failed with error: ${error}`));
          return;
        }

        if (tokenResult.status === 'OK' && tokenResult.token) {
          try {
            await createPayment(tokenResult.token, formData);
            setPaymentStatus('success');
            resolve();
          } catch (paymentError) {
            reject(paymentError);
          }
        } else {
          let errorMessage = `Tokenization failed with status: ${tokenResult.status}`;
          if (tokenResult.errors) {
            errorMessage += ` and errors: ${JSON.stringify(tokenResult.errors)}`;
          }
          reject(new Error(errorMessage));
        }
      };

      paymentMethod.addEventListener('ontokenization', handleTokenization);
      paymentMethod.tokenize(options).catch(reject);
    });
  };

  const getBillingContact = (data: FormValues): BillingContact => {
    return {
      givenName: data.givenName,
      familyName: data.familyName,
    };
  };

  const getACHOptions = (data: FormValues): ACHOptions => {
    const billingContact = getBillingContact(data);
    const accountHolderName = `${billingContact.givenName} ${billingContact.familyName}`;
    const isOther = data.rentForMonth === OTHER_PAYMENT_OPTION;
    const paymentAmount = isOther
      ? Math.round(Number(data.amount) * 100) / 100
      : getMonthPaymentBreakdown(data.rentForMonth, monthlyRent).allowableAmount;

    return {
      accountHolderName,
      intent: 'CHARGE',
      amount: paymentAmount.toFixed(2),
      currency: 'USD',
    };
  };

  const onSubmit = async (data: FormValues) => {
    const isOther = data.rentForMonth === OTHER_PAYMENT_OPTION;
    const isValidSelection =
      isOther || availableMonths.some((m) => m.value === data.rentForMonth);
    if (!data.rentForMonth || !isValidSelection) {
      toast.error('Please select an available payment option.');
      return;
    }

    const paymentAmount = isOther
      ? Math.round(Number(data.amount) * 100) / 100
      : getMonthPaymentBreakdown(data.rentForMonth, monthlyRent).allowableAmount;
    if (!Number.isFinite(paymentAmount) || paymentAmount <= 0) {
      toast.error('Please enter a valid payment amount greater than $0.00.');
      return;
    }

    if (!achRef.current) {
      console.error('ACH not initialized');
      toast.error('Payment system not initialized');
      setPaymentStatus('failure');
      return;
    }

    setIsLoading(true);
    setPaymentStatus(null);

    try {
      const achOptions = getACHOptions(data);
      await tokenize(achRef.current, achOptions, data);

      setTimeout(() => {
        form.reset({
          givenName: user?.firstName || '',
          familyName: user?.lastName || '',
          buyerEmailAddress: user?.email || '',
          rentForMonth: '',
          amount: '',
          note: '',
          referenceId: user?.id || '',
        });
        setPaymentStatus(null);
        onOpenChange(false);
      }, 1500);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Payment failed. Please try again.');
      setPaymentStatus('failure');
    } finally {
      setIsLoading(false);
    }
  };

  const handleModalClose = () => {
    if (!isLoading) {
      onOpenChange(false);
      setTimeout(() => {
        const nextOption = availableMonths[0]?.value || OTHER_PAYMENT_OPTION;
        form.reset({
          givenName: user?.firstName || '',
          familyName: user?.lastName || '',
          buyerEmailAddress: user?.email || '',
          rentForMonth: nextOption,
          amount:
            nextOption === OTHER_PAYMENT_OPTION
              ? otherAmount
              : getDefaultAmountStrForMonth(nextOption),
          note: '',
          referenceId: user?.id || '',
        });
        setPaymentStatus(null);
      }, 300);
    }
  };

  useEffect(() => {
    const initializeSquare = async () => {
      if (!window.Square) {
        console.error('Square.js failed to load properly');
        return;
      }

      try {
        const payments = window.Square.payments(appId, locationId);
        paymentsRef.current = payments;

        const ach = await initializeACH(payments);
        achRef.current = ach;
        setIsInitialized(true);
      } catch (error) {
        console.error('Failed to initialize Square payments:', error);
        toast.error('Failed to initialize payment system');
        setPaymentStatus('failure');
      }
    };

    if (open) {
      const PROD_HOSTNAMES = [
        'https://www.oktopuse.com',
        'https://oktopuse.com',
        'www.oktopuse.com',
        'oktopuse.com',
        'oktopuse.vercel.app',
      ];

      const isProductionDomain =
        typeof window !== 'undefined' && PROD_HOSTNAMES.includes(window.location.hostname);

      if (!document.querySelector('script[src*="square.js"]')) {
        const script = document.createElement('script');
        script.src = isProductionDomain
          ? 'https://web.squarecdn.com/v1/square.js'
          : 'https://sandbox.web.squarecdn.com/v1/square.js';
        script.type = 'text/javascript';
        script.onload = initializeSquare;
        script.onerror = () => {
          toast.error('Failed to load payment system');
          setPaymentStatus('failure');
        };
        document.head.appendChild(script);
      } else if (window.Square) {
        initializeSquare();
      }
    }
  }, [open, appId, locationId]);

  if (!open) return null;

  const noMonthsLeft = availableMonths.length === 0;

  return (
    <div className='fixed inset-0 bg-black/50 flex items-center justify-center z-[600] p-4'>
      <div className='bg-white rounded-lg p-6 max-w-md w-full max-h-[90vh] overflow-y-auto'>
        <div className='flex justify-between items-center mb-4'>
          <h2 className='text-2xl font-bold'>Pay Rent with Bank Account</h2>
          <button
            onClick={handleModalClose}
            className='text-gray-500 hover:text-gray-700 transition-colors'
            disabled={isLoading}
            aria-label='Close modal'
          >
            ✕
          </button>
        </div>

        {/* Payment Amount Summary */}
        <div className='mb-4 rounded-lg border border-border bg-muted/40 p-3.5 space-y-2.5'>
          <div className='flex items-center justify-between'>
            <div>
              <p className='text-xs font-medium uppercase tracking-wider text-muted-foreground'>
                Payment Amount
              </p>
              {user?.tenantInfo?.rentalAddress && (
                <p className='text-xs text-muted-foreground mt-0.5 truncate max-w-[200px]'>
                  {user.tenantInfo.rentalAddress}
                </p>
              )}
            </div>
            <span className='text-xl font-bold tabular-nums text-foreground'>
              {usdFormatter.format(effectiveAmount)}
            </span>
          </div>

          {selectedBreakdown.isLate && monthlyRent > 0 && (
            <div className='rounded-md border border-amber-300/80 bg-amber-50 px-3 py-2 text-xs text-amber-900 space-y-1'>
              <div className='flex items-center gap-1.5 font-semibold'>
                <AlertTriangle className='h-3.5 w-3.5 shrink-0 text-amber-600' />
                <span>7% Late Fee Applied ({selectedBreakdown.daysPastDue} days past due)</span>
              </div>
              <div className='flex justify-between text-[11px]'>
                <span>Base Monthly Rent</span>
                <span className='tabular-nums'>{usdFormatter.format(selectedBreakdown.baseRent)}</span>
              </div>
              <div className='flex justify-between text-[11px]'>
                <span>Late Fee (7%)</span>
                <span className='tabular-nums font-medium'>
                  +{usdFormatter.format(selectedBreakdown.lateFee)}
                </span>
              </div>
              <div className='flex justify-between text-[11px] font-semibold border-t border-amber-200 pt-1'>
                <span>Allowable Payment</span>
                <span className='tabular-nums'>
                  {usdFormatter.format(selectedBreakdown.allowableAmount)}
                </span>
              </div>
            </div>
          )}
        </div>

        {!isInitialized && (
          <div className='mb-4 text-sm text-yellow-600 text-center p-2 bg-yellow-50 rounded-md border border-yellow-200'>
            <div className='flex items-center justify-center'>
              <svg
                className='animate-spin -ml-1 mr-2 h-4 w-4 text-yellow-600'
                fill='none'
                viewBox='0 0 24 24'
              >
                <circle
                  className='opacity-25'
                  cx='12'
                  cy='12'
                  r='10'
                  stroke='currentColor'
                  strokeWidth='4'
                />
                <path
                  className='opacity-75'
                  fill='currentColor'
                  d='M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z'
                />
              </svg>
              Initializing payment system...
            </div>
          </div>
        )}

        {paymentStatus && (
          <div
            className={`mb-4 p-4 rounded-md ${paymentStatus === 'success'
              ? 'bg-green-100 text-green-800 border border-green-200'
              : 'bg-red-100 text-red-800 border border-red-200'
              }`}
          >
            <div className='flex items-center'>
              {paymentStatus === 'success' ? (
                <>
                  <CheckCircle2 className='w-5 h-5 mr-2 text-green-600' />
                  <span>Payment completed and marked as Paid!</span>
                </>
              ) : (
                <>
                  <svg
                    className='w-5 h-5 mr-2 text-red-600'
                    fill='currentColor'
                    viewBox='0 0 20 20'
                  >
                    <path
                      fillRule='evenodd'
                      d='M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z'
                      clipRule='evenodd'
                    />
                  </svg>
                  <span>Payment failed. Please try again.</span>
                </>
              )}
            </div>
          </div>
        )}

        {noMonthsLeft && (
          <div className='mb-4 rounded-md border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800 flex items-start gap-2'>
            <CheckCircle2 className='h-4 w-4 shrink-0 mt-0.5 text-emerald-600' />
            <span>
              {hasInvalidRange
                ? 'Your lease dates are not configured properly. You can still select Other to submit a custom payment.'
                : 'All rent months for your lease period have been marked as Paid! You can still select Other to submit a custom payment.'}
            </span>
          </div>
        )}

        <Form {...form}>
          <div className='space-y-4'>
            {/* Month Selection Dropdown */}
            <FormField
              control={form.control}
              name='rentForMonth'
              render={({ field }) => (
                <FormItem>
                  <FormLabel className='flex items-center gap-1.5'>
                    <Calendar className='h-3.5 w-3.5' />
                    Rent Month *
                  </FormLabel>
                  <Select
                    onValueChange={handleMonthChange}
                    value={field.value}
                    disabled={isLoading}
                  >
                    <FormControl>
                      <SelectTrigger className='w-full'>
                        <SelectValue placeholder='Select month to pay' />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent className='z-[9999] max-h-60'>
                      {availableMonths.map((opt) => {
                        const optBreakdown = getMonthPaymentBreakdown(opt.value, monthlyRent);
                        return (
                          <SelectItem key={opt.value} value={opt.value}>
                            {opt.label} — {usdFormatter.format(optBreakdown.allowableAmount)}
                            {optBreakdown.isLate && monthlyRent > 0 ? ' (incl. 7% late fee)' : ''}
                          </SelectItem>
                        );
                      })}
                      <SelectItem value={OTHER_PAYMENT_OPTION}>Other</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Editable Dollar Amount — only shown when "Other" is selected */}
            {isOtherSelected && (
              <FormField
                control={form.control}
                name='amount'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Amount to Pay (USD) *</FormLabel>
                    <FormControl>
                      <div className='relative'>
                        <span className='pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground'>
                          $
                        </span>
                        <Input
                          type='number'
                          step='0.01'
                          min='0.01'
                          placeholder='0.00'
                          className='pl-7 tabular-nums'
                          disabled={isLoading}
                          value={field.value ?? ''}
                          onChange={(e) => handleOtherAmountChange(e.target.value)}
                          onBlur={field.onBlur}
                          name={field.name}
                          ref={field.ref}
                        />
                      </div>
                    </FormControl>
                    <p className='text-[11px] text-muted-foreground'>
                      Enter the custom dollar amount you would like to pay.
                    </p>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            {paidLeaseMonths.length > 0 && (
              <div className='rounded-md border border-border/70 bg-muted/20 p-2.5 space-y-1.5'>
                <p className='text-[11px] font-semibold uppercase tracking-wider text-muted-foreground'>
                  Paid Months
                </p>
                <div className='flex flex-wrap gap-1.5'>
                  {paidLeaseMonths.map((m) => (
                    <span
                      key={m.value}
                      className='inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800'
                    >
                      <CheckCircle2 className='h-3 w-3' />
                      {m.label} · Paid
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className='grid grid-cols-2 gap-3'>
              <FormField
                control={form.control}
                name='givenName'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>First Name *</FormLabel>
                    <FormControl>
                      <Input placeholder='Enter first name' disabled {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name='familyName'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Last Name *</FormLabel>
                    <FormControl>
                      <Input placeholder='Enter last name' disabled {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name='buyerEmailAddress'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email Address *</FormLabel>
                  <FormControl>
                    <Input type='email' placeholder='Enter email address' disabled {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name='referenceId'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Reference ID *</FormLabel>
                  <FormControl>
                    <Input placeholder='Reference ID' disabled {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name='note'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Payment Note (Optional)</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder='e.g., Monthly rent payment'
                      disabled={isLoading || !isInitialized}
                      {...field}
                      value={field.value ?? ''}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <DialogFooter className='gap-2 sm:gap-0 mt-6'>
            <Button type='button' variant='outline' onClick={handleModalClose} disabled={isLoading}>
              Cancel
            </Button>
            <Button
              type='button'
              onClick={form.handleSubmit(onSubmit)}
              disabled={isLoading || !isInitialized || effectiveAmount <= 0}
            >
              {isLoading ? (
                <span className='flex items-center'>
                  <span className='animate-spin mr-2 h-4 w-4 border-2 border-current border-t-transparent rounded-full'></span>
                  Processing...
                </span>
              ) : (
                <>
                  <CreditCard className='mr-2 h-4 w-4' />
                  Pay {usdFormatter.format(effectiveAmount)}
                </>
              )}
            </Button>
          </DialogFooter>
        </Form>
      </div>
    </div>
  );
}
