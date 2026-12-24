import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Check, Copy } from 'lucide-react';
import type { Control, UseFormSetValue } from 'react-hook-form';
import { gql } from '@apollo/client';
import { useAuthStore } from '@/auth/authStore';
import { useMutation } from '@apollo/client/react';
import { toast } from 'sonner';
import { RESEND_VERIFY_MUTATION, type ResendVerifyAccountProps } from '@/pages/Verify';

export const MFA_MUTATION = gql`
  mutation MFA($mfaCode: String!, $rememberDevice: Boolean) {
    MFAlogin(mfaCode: $mfaCode, rememberDevice: $rememberDevice) {
      token
      deviceToken
      user {
        id
        oktoID
        firstName
        lastName
        email
        phone
        role
        verificationStatus
        notificationPreferences
        emergencyContact {
          name
          phone
          relationship
        }
        ACHProfile {
          ACHRouting
          ACHAccount
        }
        managerInfo {
          managerID
          companyName
          companyAddress
          propertyManagerEmail
          propertyManagerName
          propertyManagerPhone
        }
        landlordInfo {
          ownerID
          ownedProperties
        }
        tenantInfo {
          propertyId
          leaseStartDate
          leaseEndDate
          rentAmount
          balanceDue
          paymentFrequency
          rentalAddress
          rentAmount
          rentalZip
          rentalState
          rentalCity
        }
      }
    }
  }
`;

const CODE_LENGTH = 6;

export const verifySchema = z.object({
  verificationCode: z.string().length(CODE_LENGTH, `Code must be ${CODE_LENGTH} characters`),
  // .regex(/^[A-Z0-9]+$/, 'Code must contain only capital letters and numbers'),
  rememberDevice: z.boolean().optional(),
});

export type VerifyFormValues = z.infer<typeof verifySchema>;

export type MFALoginResponse = {
  MFAlogin: {
    token: string;
    deviceToken?: string | null;
    user: {
      id: string;
      oktoID: string;
      firstName: string;
      lastName: string;
      email: string;
      phone: string;
      role: string | string[];
      verificationStatus: string;
      notificationPreferences: any;
      emergencyContact: {
        name: string;
        phone: string;
        relationship: string;
      };
      ACHProfile: {
        ACHRouting: string;
        ACHAccount: string;
      };
      managerInfo: {
        managerID: string;
        companyName: string;
        companyAddress: string;
      };
      landlordInfo: {
        ownerID: string;
        ownedProperties: any[];
      };
      tenantInfo: {
        propertyId: string;
        leaseStartDate: string;
        leaseEndDate: string;
        rentAmount: number;
        balanceDue: number;
        paymentFrequency: string;
        rentalAddress: string;
        rentalZip: string;
        rentalState: string;
        rentalCity: string;
      };
    };
  };
};

const VerificationCodeInput = ({
  control,
  setValue,
  name,
  initialCode,
}: {
  control: Control<VerifyFormValues>;
  setValue: UseFormSetValue<VerifyFormValues>;
  name: 'verificationCode';
  initialCode?: string;
}) => {
  const [values, setValues] = useState(Array(CODE_LENGTH).fill(''));
  const inputsRef = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (!initialCode) return;
    const cleaned = initialCode.replace(/[^a-zA-Z0-9]/g, '').slice(0, CODE_LENGTH);
    if (!cleaned) return;
    const nextValues = Array(CODE_LENGTH).fill('');
    for (let i = 0; i < cleaned.length; i++) {
      nextValues[i] = cleaned[i];
    }
    setValues(nextValues);
    setValue(name, nextValues.join(''), { shouldValidate: true });
  }, [initialCode, name, setValue]);

  const handleChange = (value: string, index: number) => {
    if (!/^[a-zA-Z0-9]?$/.test(value)) return;

    const capitalizedValue = value.toUpperCase();

    const newValues = [...values];
    newValues[index] = value;
    setValues(newValues);

    // Update form value immediately
    setValue(name, newValues.join(''), { shouldValidate: true });

    // Auto-focus next input if value was entered
    if (capitalizedValue && index < CODE_LENGTH - 1) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (e.key === 'Backspace') {
      e.preventDefault();

      if (values[index]) {
        // Clear current input if it has a value
        const newValues = [...values];
        newValues[index] = '';
        setValues(newValues);
        setValue(name, newValues.join(''), { shouldValidate: true });
      } else if (index > 0) {
        // Move to previous input and clear it if current is empty
        const newValues = [...values];
        newValues[index - 1] = '';
        setValues(newValues);
        setValue(name, newValues.join(''), { shouldValidate: true });
        inputsRef.current[index - 1]?.focus();
      }
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();

    // Get pasted content and extract only digits
    const pasted = e.clipboardData
      .getData('text')
      .replace(/[^a-zA-Z0-9]/g, '')
      .toUpperCase();

    if (pasted.length === 0) return;

    // Fill the inputs with the pasted digits (up to CODE_LENGTH)
    const newValues = Array(CODE_LENGTH).fill('');
    const digitsToUse = pasted.slice(0, CODE_LENGTH);

    for (let i = 0; i < digitsToUse.length; i++) {
      newValues[i] = digitsToUse[i];
    }

    setValues(newValues);
    setValue(name, newValues.join(''), { shouldValidate: true });

    // Focus the next empty input or the last filled one
    setTimeout(() => {
      if (digitsToUse.length >= CODE_LENGTH) {
        // If all boxes are filled, focus the last one
        inputsRef.current[CODE_LENGTH - 1]?.focus();
      } else {
        // Otherwise focus the next empty box
        inputsRef.current[digitsToUse.length]?.focus();
      }
    }, 0);
  };

  const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    // Select the content when focusing for easier editing
    e.target.select();
  };

  return (
    <div className='space-y-2'>
      <FormLabel>Enter verification code</FormLabel>
      <div className='flex gap-2 justify-center'>
        {values.map((val, idx) => (
          <input
            key={idx}
            ref={(el) => {
              inputsRef.current[idx] = el;
            }}
            type='text'
            inputMode='numeric'
            maxLength={1}
            value={val}
            onChange={(e) => handleChange(e.target.value, idx)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            onPaste={handlePaste}
            onFocus={handleFocus}
            className='w-8 h-8 sm:w-12 sm:h-12 text-center text-lg border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500'
            autoComplete='off'
          />
        ))}
      </div>
    </div>
  );
};

const RESEND_CODE_MUTATION = gql`
  mutation ResendMFA($deliveryChannel: String) {
    resendMFA(deliveryChannel: $deliveryChannel) {
      success
      message
    }
  }
`;

const UPDATE_PREFERENCE_MUTATION = gql`
  mutation UpdateRenterProfile($notificationPreferences: String!) {
    updateRenterProfile(notificationPreferences: $notificationPreferences) {
      notificationPreferences
    }
  }
`;

interface ResendCodeResponse {
  resendMFA: {
    success: boolean;
    message: string;
  };
}

interface UpdatePreferenceResponse {
  updateRenterProfile: {
    notificationPreferences: string;
  };
}

const COUNTDOWN_SECONDS = 60 * 60; // 10 minutes

const formatTime = (seconds: number) => {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

export const Verification2FA = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const urlCode = (searchParams.get('code') || '')
    .replace(/[^a-zA-Z0-9]/g, '')
    .slice(0, CODE_LENGTH);
  const [copiedCode, setCopiedCode] = useState(false);
  const { user, mfaLogin, isLoading: mfaLoading } = useAuthStore();
  const [resendVerifyMutation] = useMutation<ResendVerifyAccountProps>(RESEND_VERIFY_MUTATION);

  const [countdown, setCountdown] = useState(COUNTDOWN_SECONDS);
  const canResend = countdown === 0;

  const [resendCode, { loading: resendLoading }] =
    useMutation<ResendCodeResponse>(RESEND_CODE_MUTATION);

  const [updatePreference, { loading: preferenceLoading }] =
    useMutation<UpdatePreferenceResponse>(UPDATE_PREFERENCE_MUTATION);
  const [deliveryChannel, setDeliveryChannel] = useState<'Email' | 'SMS'>('Email');

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setTimeout(() => setCountdown((prev) => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  const handleResend = async () => {
    try {
      const { data } = await resendCode({ variables: { deliveryChannel } });
      if (data?.resendMFA?.success) {
        setCountdown(COUNTDOWN_SECONDS);
        toast.success(data?.resendMFA?.message || 'Verification code resent successfully');
      } else {
        toast.error(data?.resendMFA?.message || 'Failed to resend code');
      }
    } catch (error) {
      toast.error('An error occurred while resending the code. Please try again.');
    }
  };

  const handleSwitchToSMS = async () => {
    const nextChannel = deliveryChannel === 'Email' ? 'SMS' : 'Email';
    try {
      const { data } = await updatePreference({
        variables: { notificationPreferences: nextChannel },
      });
      if (data?.updateRenterProfile) {
        setDeliveryChannel(nextChannel);
        const { data: resendData } = await resendCode({ variables: { deliveryChannel: nextChannel } });
        if (resendData?.resendMFA?.success) {
          setCountdown(COUNTDOWN_SECONDS);
          toast.success(
            `MFA preference updated. Verification code sent via ${nextChannel === 'SMS' ? 'text message (SMS)' : 'email'
            }.`
          );
        } else {
          toast.error(resendData?.resendMFA?.message || 'Failed to resend code');
        }
      } else {
        toast.error('Failed to update delivery preference.');
      }
    } catch (error: any) {
      console.error('Error switching MFA channel:', error);
      toast.error(
        error.message || 'An error occurred while switching the delivery channel. Please try again.'
      );
    }
  };

  const veriForm = useForm<VerifyFormValues>({
    resolver: zodResolver(verifySchema),
    defaultValues: {
      verificationCode: '',
      rememberDevice: false,
    },
  });

  const onSubmit = async (data: VerifyFormValues) => {
    const capify = data.verificationCode.toUpperCase();
    await mfaLogin(capify, navigate, data.rememberDevice ?? false);
  };

  const resendVerificationEmail = async (email: string) => {
    try {
      const res = await resendVerifyMutation({ variables: { token: email } });
      if (res?.data?.resendVerification?.success) {
        toast.success('Verification link resent successfully.');
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to resend verification link.');
    }
  };

  useEffect(() => {
    if (user && user.verificationStatus === false) {
      toast.warning('You need to verify your account!', {
        classNames: {
          toast: 'flex-col !items-start ',
          actionButton: ' !justify-start mt-2',
        },
        description: 'Click on the button below to resend the verification email.',
        action: {
          label: <div>Resend Verification Email</div>,
          onClick: () => {
            resendVerificationEmail(user.email);
          },
        },
        duration: 8000,
      });
    }
  }, [user]);

  const handleCopyUrlCode = async (codeToCopy: string) => {
    if (!codeToCopy) return;
    try {
      await navigator.clipboard.writeText(codeToCopy);
      setCopiedCode(true);
      toast.success('Verification code copied to clipboard!');
      setTimeout(() => setCopiedCode(false), 2500);
    } catch {
      toast.error('Unable to copy automatically. Please select and copy the code.');
    }
  };

  useEffect(() => {
    if (!urlCode) return;
    navigator.clipboard
      ?.writeText(urlCode)
      .then(() => {
        setCopiedCode(true);
        toast.success('Verification code copied to clipboard!');
        setTimeout(() => setCopiedCode(false), 2500);
      })
      .catch(() => {
        // Browser may require explicit user click to access clipboard; Copy button below handles it
      });
  }, [urlCode]);

  return (
    <div className='max-w-md mx-auto p-6'>
      {urlCode && (
        <div className='mb-5 rounded-lg border border-blue-200 bg-blue-50/70 p-3.5 flex items-center justify-between gap-3'>
          <div>
            <p className='text-[11px] font-semibold uppercase tracking-wider text-blue-700'>
              Email Verification Code
            </p>
            <p className='font-mono text-lg font-bold tracking-widest text-slate-900 select-all'>
              {urlCode}
            </p>
          </div>
          <Button
            type='button'
            size='sm'
            variant='outline'
            onClick={() => handleCopyUrlCode(urlCode)}
            className='shrink-0 gap-1.5 bg-white'
          >
            {copiedCode ? (
              <>
                <Check className='h-3.5 w-3.5 text-emerald-600' />
                Copied
              </>
            ) : (
              <>
                <Copy className='h-3.5 w-3.5' />
                Copy Code
              </>
            )}
          </Button>
        </div>
      )}
      <Form {...veriForm}>
        <form onSubmit={veriForm.handleSubmit(onSubmit)} className='space-y-6'>
          <FormField
            control={veriForm.control}
            name='verificationCode'
            render={({ field }) => (
              <FormItem>
                <FormControl>
                  <VerificationCodeInput
                    control={veriForm.control}
                    setValue={veriForm.setValue}
                    name='verificationCode'
                    initialCode={urlCode}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={veriForm.control}
            name='rememberDevice'
            render={({ field }) => (
              <FormItem className='flex flex-row items-center gap-2'>
                <FormControl>
                  <Checkbox
                    id='rememberDevice'
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                </FormControl>
                <FormLabel htmlFor='rememberDevice' className='!mt-0 cursor-pointer font-normal'>
                  Remember this device for 48 hours
                </FormLabel>
              </FormItem>
            )}
          />

          <Button type='submit' disabled={mfaLoading} className='w-full'>
            {mfaLoading ? 'Verifying...' : 'Verify'}
          </Button>
        </form>
      </Form>

      <div className='mt-8'>
        <div className='relative'>
          <div className='absolute inset-0 flex items-center'>
            <div className='w-full border-t border-gray-300' />
          </div>
          <div className='relative flex justify-center text-sm'>
            {canResend ? (
              <span className='px-2 bg-white'>
                <Button
                  variant='ghost'
                  size='sm'
                  onClick={handleResend}
                  disabled={resendLoading}
                  className='px-2 bg-blue-300 text-white hover:text-gray-700'
                >
                  {resendLoading ? 'Sending...' : 'Resend verification code'}
                </Button>
              </span>
            ) : (
              <span className='px-2 bg-white text-gray-500'>
                Sending another token in {formatTime(countdown)} mins
              </span>
            )}
          </div>
        </div>
      </div>
      <div className='mt-4 text-center'>
        <button
          type='button'
          onClick={handleSwitchToSMS}
          disabled={resendLoading || preferenceLoading}
          className='text-xs text-blue-600 hover:text-blue-800 hover:underline focus:outline-none transition-colors'
        >
          {preferenceLoading
            ? 'Updating channel...'
            : resendLoading
              ? 'Sending code...'
              : deliveryChannel === 'Email'
                ? "Didn't receive the email? Receive code via text message (SMS)"
                : 'Receive code via email instead'}
        </button>
      </div>
    </div>
  );
};
