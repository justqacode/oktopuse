import { Link, Navigate } from 'react-router-dom';
import { useAuthStore } from '@/auth/authStore';

export default function DashboardPricing() {
  const { user } = useAuthStore();
  const roles = Array.isArray(user?.role) ? user.role : user?.role ? [user.role] : [];
  const isManager = roles.some((r) => String(r).trim().toLowerCase() === 'manager');

  if (!isManager) {
    return <Navigate to='/dashboard' replace />;
  }

  return (
    <div className='w-full px-4 py-8 lg:px-8'>
      <div className='max-w-6xl mx-auto'>
        <div className='text-center mb-12'>
          <h2 className='text-3xl lg:text-4xl font-extrabold tracking-tight text-foreground mb-3'>
            Select a Plan
          </h2>
          <p className='text-base text-muted-foreground max-w-lg mx-auto'>
            Choose a tier that matches your property management needs, risk-free.
          </p>
        </div>

        {/* Pricing Cards */}
        <div className='grid md:grid-cols-3 gap-8 items-stretch'>
          {/* Free Trial */}
          <div className='bg-card rounded-2xl border border-border/70 shadow-lg p-8 flex flex-col justify-between hover:border-primary/30 transition-all duration-300 group hover:shadow-xl'>
            <div className='space-y-6'>
              <div className='text-center'>
                <div className='inline-block p-3 bg-muted rounded-xl mb-4 text-muted-foreground group-hover:text-primary transition-colors'>
                  <svg className='w-8 h-8' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
                    <path
                      strokeLinecap='round'
                      strokeLinejoin='round'
                      strokeWidth={1.5}
                      d='M12 19l9 2-9-18-9 18 9-2zm0 0v-8'
                    />
                  </svg>
                </div>
                <h3 className='text-xl font-bold text-foreground'>Free Trial</h3>
                <div className='mt-3 flex items-baseline justify-center'>
                  <span className='text-4xl font-extrabold text-foreground'>$0</span>
                  <span className='text-muted-foreground text-sm ml-2'>forever</span>
                </div>
              </div>

              <div className='border-t border-border/50 pt-6 space-y-4 text-sm text-muted-foreground'>
                <div className='flex items-center gap-3'>
                  <span className='text-emerald-500 font-bold'>✓</span>
                  Manage 1 Property/Unit
                </div>
                <div className='flex items-center gap-3'>
                  <span className='text-emerald-500 font-bold'>✓</span>
                  Chat with Landlords/Tenants
                </div>
                <div className='flex items-center gap-3'>
                  <span className='text-emerald-500 font-bold'>✓</span>
                  View Payments Only
                </div>
                <div className='flex items-center gap-3'>
                  <span className='text-emerald-500 font-bold'>✓</span>
                  Basic Email Support
                </div>
              </div>
            </div>

            <div className='mt-8'>
              <div className='sams-btn bg-secondary text-secondary-foreground opacity-80 cursor-default shadow-xs'>
                Current Plan
              </div>
            </div>
          </div>

          {/* Basic Plan */}
          <div className='bg-card rounded-2xl border-2 border-primary shadow-xl p-8 flex flex-col justify-between relative transform lg:scale-105 group hover:shadow-2xl transition-all duration-300'>
            <div className='absolute -top-3.5 left-1/2 transform -translate-x-1/2 z-20'>
              <span className='bg-primary text-primary-foreground px-4 py-1 rounded-full text-xs font-bold tracking-wider uppercase shadow-sm'>
                POPULAR
              </span>
            </div>

            <div className='space-y-6'>
              <div className='text-center'>
                <div className='inline-block p-3 bg-primary/10 rounded-xl mb-4 text-primary'>
                  <svg className='w-8 h-8' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
                    <path
                      strokeLinecap='round'
                      strokeLinejoin='round'
                      strokeWidth={1.5}
                      d='M12 19l9 2-9-18-9 18 9-2zm0 0v-8'
                    />
                  </svg>
                </div>
                <h3 className='text-xl font-bold text-foreground'>Basic</h3>
                <div className='mt-3 flex items-baseline justify-center'>
                  <span className='text-4xl font-extrabold text-foreground'>$14.99</span>
                  <span className='text-muted-foreground text-sm ml-2'>/mo</span>
                </div>
              </div>

              <div className='border-t border-border/50 pt-6 space-y-4 text-sm text-muted-foreground'>
                <div className='flex items-center gap-3 font-semibold text-foreground'>
                  <span className='text-emerald-500'>✓</span>
                  Manage Up to 5 Properties
                </div>
                <div className='flex items-center gap-3'>
                  <span className='text-emerald-500 font-bold'>✓</span>
                  Chat with Landlords/Tenants
                </div>
                <div className='flex items-center gap-3'>
                  <span className='text-emerald-500 font-bold'>✓</span>
                  Collect Rent Payments
                </div>
                <div className='flex items-center gap-3'>
                  <span className='text-emerald-500 font-bold'>✓</span>
                  Maintenance Requests
                </div>
                <div className='flex items-center gap-3'>
                  <span className='text-emerald-500 font-bold'>✓</span>
                  Standard Support
                </div>
              </div>
            </div>

            <Link to='/contact' className='mt-8 block'>
              <div className='sams-btn shadow-md shadow-primary/20 hover:shadow-lg'>Upgrade</div>
            </Link>
          </div>

          {/* Pro Plan */}
          <div className='bg-card rounded-2xl border border-border/70 shadow-lg p-8 flex flex-col justify-between hover:border-primary/30 transition-all duration-300 group hover:shadow-xl'>
            <div className='space-y-6'>
              <div className='text-center'>
                <div className='inline-block p-3 bg-muted rounded-xl mb-4 text-muted-foreground group-hover:text-primary transition-colors'>
                  <svg className='w-8 h-8' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
                    <path
                      strokeLinecap='round'
                      strokeLinejoin='round'
                      strokeWidth={1.5}
                      d='M12 19l9 2-9-18-9 18 9-2zm0 0v-8'
                    />
                  </svg>
                </div>
                <h3 className='text-xl font-bold text-foreground'>Pro</h3>
                <div className='mt-3 flex items-baseline justify-center'>
                  <span className='text-4xl font-extrabold text-foreground'>$24.99</span>
                  <span className='text-muted-foreground text-sm ml-2'>/mo</span>
                </div>
              </div>

              <div className='border-t border-border/50 pt-6 space-y-4 text-sm text-muted-foreground'>
                <div className='flex items-center gap-3 font-semibold text-foreground'>
                  <span className='text-emerald-500'>✓</span>
                  Manage Up to 20 Properties
                </div>
                <div className='flex items-center gap-3'>
                  <span className='text-emerald-500 font-bold'>✓</span>
                  Chat with Landlords/Tenants
                </div>
                <div className='flex items-center gap-3'>
                  <span className='text-emerald-500 font-bold'>✓</span>
                  Collect Rent &amp; Payments
                </div>
                <div className='flex items-center gap-3'>
                  <span className='text-emerald-500 font-bold'>✓</span>
                  Advanced Financial Reports
                </div>
                <div className='flex items-center gap-3'>
                  <span className='text-emerald-500 font-bold'>✓</span>
                  Priority Support
                </div>
              </div>
            </div>

            <Link to='/contact' className='mt-8 block'>
              <div className='sams-btn bg-secondary text-secondary-foreground hover:bg-secondary/80 hover:text-foreground shadow-xs'>
                Upgrade
              </div>
            </Link>
          </div>
        </div>

        {/* Contact Section */}
        <div className='text-center mt-14'>
          <p className='text-muted-foreground text-base'>
            Need an enterprise plan?{' '}
            <Link
              to='/contact'
              className='text-primary hover:text-primary-hover font-semibold underline underline-offset-4 transition-colors'
            >
              Contact Us
            </Link>{' '}
            for a custom-tailored solution.
          </p>
        </div>
      </div>
    </div>
  );
}
