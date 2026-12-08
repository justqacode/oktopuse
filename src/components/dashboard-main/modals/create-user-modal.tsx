import { useState } from 'react';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { gql } from '@apollo/client';
import { useMutation } from '@apollo/client/react';
import { toast } from 'sonner';
import { Mail, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
import { useAuthStore } from '@/auth/authStore';

const CREATE_USER_BY_MANAGER = gql`
  mutation CreateUserByManager(
    $firstName: String!
    $lastName: String!
    $email: String!
    $phone: String
    $role: [String!]!
  ) {
    createUserByManager(
      firstName: $firstName
      lastName: $lastName
      email: $email
      phone: $phone
      role: $role
    ) {
      success
      message
      user {
        id
        firstName
        lastName
        email
        role
      }
    }
  }
`;

const createUserSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required'),
  lastName: z.string().trim().min(1, 'Last name is required'),
  email: z.string().trim().email('Enter a valid email address'),
  phone: z.string().trim().optional(),
  role: z.string().min(1, 'Please assign a role'),
});

type CreateUserFormValues = z.infer<typeof createUserSchema>;

interface CreateUserModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUserCreated?: (user: { email: string; role: string[] }) => void;
}

export default function CreateUserModal({
  open,
  onOpenChange,
  onUserCreated,
}: CreateUserModalProps) {
  const { user } = useAuthStore();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const roles = user?.role
    ? (Array.isArray(user.role) ? user.role : [user.role]).map((r) => String(r).toLowerCase())
    : [];
  const isAdmin = roles.includes('admin');

  const [createUserByManager] = useMutation<any>(CREATE_USER_BY_MANAGER);

  const form = useForm<CreateUserFormValues>({
    resolver: zodResolver(createUserSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      role: '',
    },
  });

  const onSubmit = async (values: CreateUserFormValues) => {
    setIsSubmitting(true);
    try {
      const { data } = await createUserByManager({
        variables: {
          firstName: values.firstName,
          lastName: values.lastName,
          email: values.email,
          phone: values.phone || undefined,
          role: [values.role],
        },
      });

      const result = data?.createUserByManager;
      if (result?.success) {
        toast.success(
          result.message || `User created and setup email sent to ${values.email}.`,
        );
        if (result.user) {
          onUserCreated?.({
            email: result.user.email,
            role: Array.isArray(result.user.role) ? result.user.role : [values.role],
          });
        }
        form.reset();
        onOpenChange(false);
      } else {
        toast.error(result?.message || 'Unable to create user.');
      }
    } catch (err: any) {
      const serverMessage =
        err?.graphQLErrors?.[0]?.message ||
        err?.networkError?.result?.errors?.[0]?.message ||
        err?.message;
      toast.error(serverMessage || 'Failed to create user.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !isSubmitting) onOpenChange(false);
        else if (nextOpen) onOpenChange(true);
      }}
    >
      <DialogContent className='max-w-md max-h-[90vh] overflow-y-auto'>
        <DialogHeader>
          <DialogTitle className='text-xl font-bold flex items-center gap-2'>
            <UserPlus className='h-5 w-5 text-primary' />
            Create New User
          </DialogTitle>
          <DialogDescription>
            Create a user account and assign their role. They will receive an email letting them
            know they were added to Oktopuse with a link to reset their password and finish setup.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-4'>
            <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
              <FormField
                control={form.control}
                name='firstName'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>First Name *</FormLabel>
                    <FormControl>
                      <Input placeholder='John' {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name='lastName'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Last Name *</FormLabel>
                    <FormControl>
                      <Input placeholder='Doe' {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name='email'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email Address *</FormLabel>
                  <FormControl>
                    <Input type='email' placeholder='user@example.com' {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name='phone'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Phone Number</FormLabel>
                  <FormControl>
                    <Input placeholder='(555) 123-4567' {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name='role'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Assign Role *</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger className='w-full'>
                        <SelectValue placeholder='Select a role' />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value='landlord'>Landlord</SelectItem>
                      <SelectItem value='tenant'>Tenant</SelectItem>
                      {isAdmin && <SelectItem value='manager'>Property Manager</SelectItem>}
                      {isAdmin && <SelectItem value='admin'>Admin</SelectItem>}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className='rounded-lg border border-border/70 bg-muted/30 p-3 flex items-start gap-2.5 text-xs text-muted-foreground'>
              <Mail className='h-4 w-4 text-primary shrink-0 mt-0.5' />
              <span>
                An onboarding email with a 48-hour password reset link will be sent automatically so
                the user can set their password and complete account setup.
              </span>
            </div>

            <DialogFooter className='pt-1'>
              <Button
                type='button'
                variant='outline'
                onClick={() => onOpenChange(false)}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button type='submit' disabled={isSubmitting} className='gap-1.5'>
                {isSubmitting ? (
                  <>
                    <span className='animate-spin h-4 w-4 border-2 border-current border-t-transparent rounded-full' />
                    Creating...
                  </>
                ) : (
                  <>
                    <UserPlus className='h-4 w-4' />
                    Create &amp; Send Email
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
