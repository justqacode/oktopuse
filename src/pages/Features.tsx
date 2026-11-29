import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  ArrowRight,
  BarChart3,
  Bell,
  Building2,
  CheckCircle2,
  CreditCard,
  FileSpreadsheet,
  FileText,
  FolderLock,
  LayoutDashboard,
  MessageSquare,
  Receipt,
  ShieldCheck,
  Sparkles,
  Users,
  Wrench,
} from 'lucide-react';

type AudienceFilter = 'all' | 'manager' | 'landlord' | 'tenant';

interface FeatureItem {
  title: string;
  description: string;
  icon: typeof Building2;
  roles: Array<'manager' | 'landlord' | 'tenant'>;
  highlights: string[];
  badge?: string;
}

const FEATURES: FeatureItem[] = [
  {
    title: 'Online Rent Collection & ACH Payments',
    description:
      'Collect rent securely via ACH bank transfer or debit card with real-time payment tracking and automatic status updates.',
    icon: CreditCard,
    roles: ['tenant', 'landlord', 'manager'],
    badge: 'Payments',
    highlights: [
      'One-click ACH & card rent payments for tenants',
      'Automated landlord rent remittance tracking',
      'Complete payment references and transaction history',
    ],
  },
  {
    title: 'Expense Logging & Receipt Vault',
    description:
      'Property managers log repairs, utilities, and vendor costs with PDF or image receipts that instantly sync to the landlord’s Expenses tab.',
    icon: Receipt,
    roles: ['manager', 'landlord'],
    badge: 'Financials',
    highlights: [
      'Attach PDF, JPG, PNG, or WebP receipts up to 10MB',
      'Associate every expense with a specific property',
      'Built-in modal preview for landlords to inspect receipts',
    ],
  },
  {
    title: 'Property Intelligence & Market Utilities',
    description:
      'Make smarter pricing and investment decisions with integrated RentCast data directly inside your dashboard.',
    icon: BarChart3,
    roles: ['manager', 'landlord'],
    badge: 'Intelligence',
    highlights: [
      'Public Property Records, tax history & parcel details',
      'Long-term Rent Estimates & Property Value AVM comps',
      'ZIP-code sale & rental Market Statistics with history',
    ],
  },
  {
    title: 'Maintenance Requests & SMS Reminders',
    description:
      'Track repair tickets from submission to resolution with photo uploads, status updates, and automated SMS nudges for open issues.',
    icon: Wrench,
    roles: ['tenant', 'landlord', 'manager'],
    badge: 'Operations',
    highlights: [
      'Tenants submit categorized requests with photos',
      'Managers update progress from Pending to Resolved',
      'Automated SMS reminders for unresolved tickets',
    ],
  },
  {
    title: 'Property & Portfolio Management',
    description:
      'Keep every unit, lease date, occupancy status, and stakeholder association organized in one central portfolio.',
    icon: Building2,
    roles: ['manager', 'landlord'],
    badge: 'Portfolio',
    highlights: [
      'Add properties with photos, rent amounts & addresses',
      'Associate landlords, managers, and tenants per property',
      'Instant portfolio overview across owned or managed units',
    ],
  },
  {
    title: 'Document Storage & Role-Based Sharing',
    description:
      'Store lease agreements, move-in checklists, receipts, and notices with granular visibility controls.',
    icon: FolderLock,
    roles: ['tenant', 'landlord', 'manager'],
    badge: 'Documents',
    highlights: [
      'Upload PDFs and images tied to individual properties',
      'Control access: Landlord Only, Tenant Only, or Both',
      'One-click document viewing and downloads anytime',
    ],
  },
  {
    title: 'PDF Rent History Statements',
    description:
      'Generate clean, shareable PDF rent history statements including date ranges, payment methods, and management fees.',
    icon: FileSpreadsheet,
    roles: ['manager', 'landlord', 'tenant'],
    badge: 'Reporting',
    highlights: [
      'Custom reporting periods for any property',
      'Itemized rent, management fees & miscellaneous items',
      'Instant downloadable statement links for record-keeping',
    ],
  },
  {
    title: 'Direct Messaging & Notices',
    description:
      'Keep all communication between tenants, landlords, and property managers organized in dedicated message threads.',
    icon: MessageSquare,
    roles: ['tenant', 'landlord', 'manager'],
    badge: 'Communication',
    highlights: [
      'In-app messaging between tenants, PMs & landlords',
      'Send property notices directly from the PM dashboard',
      'Centralized conversation history without lost emails',
    ],
  },
  {
    title: 'Tailored Role-Based Dashboards',
    description:
      'Every user lands in a focused workspace built specifically around what they need to see and do each day.',
    icon: LayoutDashboard,
    roles: ['tenant', 'landlord', 'manager'],
    badge: 'Workspace',
    highlights: [
      'Dedicated dashboards for PMs, Landlords, Tenants & Admins',
      'Live KPI cards for units, occupancy & rent totals',
      'Searchable, sortable tables with instant filtering',
    ],
  },
  {
    title: 'Enterprise Security & 2FA Protection',
    description:
      'Protect sensitive financial and tenant information with multi-factor authentication and trusted device controls.',
    icon: ShieldCheck,
    roles: ['tenant', 'landlord', 'manager'],
    badge: 'Security',
    highlights: [
      'Email & SMS two-factor verification (2FA) codes',
      '48-hour trusted device sessions & Google OAuth login',
      'Masked ACH profile details & role-enforced API access',
    ],
  },
  {
    title: 'Multi-Channel Notifications',
    description:
      'Never miss a payment, maintenance update, or notice with customizable communication preferences.',
    icon: Bell,
    roles: ['tenant', 'landlord', 'manager'],
    badge: 'Alerts',
    highlights: [
      'Choose Email, SMS, or Push notification preferences',
      'Instant alerts for account verification & security events',
      'Emergency contact management in profile settings',
    ],
  },
  {
    title: 'Stakeholder Directories & Admin Tools',
    description:
      'Manage every tenant, landlord, and user relationship effortlessly with built-in oversight and support capabilities.',
    icon: Users,
    roles: ['manager'],
    badge: 'Management',
    highlights: [
      'Dedicated Tenant and Landlord directories for PMs',
      'Quick account association across properties',
      'Admin user oversight, broadcast SMS & Login As support',
    ],
  },
];

const ROLE_LABELS: Record<'manager' | 'landlord' | 'tenant', string> = {
  manager: 'Property Managers',
  landlord: 'Landlords',
  tenant: 'Tenants',
};

const FILTER_TABS: Array<{ id: AudienceFilter; label: string }> = [
  { id: 'all', label: 'All Features' },
  { id: 'manager', label: 'Property Managers' },
  { id: 'landlord', label: 'Landlords' },
  { id: 'tenant', label: 'Tenants' },
];

const STAKEHOLDER_BREAKDOWN = [
  {
    role: 'Property Managers',
    tagline: 'Run your entire portfolio from one command center.',
    bullets: [
      'Manage properties, tenants, and landlords in one workspace',
      'Log property expenses with PDF or image receipts',
      'Track and resolve maintenance requests with SMS reminders',
      'Run Property Records, Rent/Value Estimates & Market Stats',
      'Generate PDF rent history statements and send notices',
    ],
  },
  {
    role: 'Landlords',
    tagline: 'Full visibility into performance, cash flow, and upkeep.',
    bullets: [
      'Monitor total rent remitted and detailed payment history',
      'Inspect property expenses and preview attached receipts',
      'Review property valuations, rent comps & market trends',
      'Access lease documents and track maintenance updates',
      'Message your property manager directly from your dashboard',
    ],
  },
  {
    role: 'Tenants',
    tagline: 'A simple, transparent rental experience every month.',
    bullets: [
      'Pay rent online quickly via ACH or debit card',
      'View full payment history and download statements',
      'Submit maintenance requests with photos in seconds',
      'Access lease agreements and shared property documents',
      'Communicate directly with your property manager',
    ],
  },
];

export default function Features() {
  const [activeFilter, setActiveFilter] = useState<AudienceFilter>('all');

  const visibleFeatures =
    activeFilter === 'all'
      ? FEATURES
      : FEATURES.filter((feature) => feature.roles.includes(activeFilter));

  return (
    <div className='w-full min-h-screen bg-gradient-to-b from-background via-muted/25 to-background relative overflow-hidden'>
      {/* Decorative background glows */}
      <div className='absolute top-[-8%] right-[-6%] w-[40rem] h-[40rem] rounded-full bg-primary/10 opacity-20 blur-[130px] pointer-events-none' />
      <div className='absolute top-[35%] left-[-10%] w-[36rem] h-[36rem] rounded-full bg-primary/5 opacity-20 blur-[120px] pointer-events-none' />

      {/* Hero Section */}
      <section className='relative z-10 max-w-7xl mx-auto px-6 lg:px-12 pt-32 pb-16 lg:pt-40 lg:pb-20 text-center'>
        <div className='inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-4 py-1.5 text-xs font-semibold text-primary mb-6'>

          Built by Property Managers · Designed for Everyone
        </div>

        <h1 className='text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-foreground max-w-4xl mx-auto leading-tight'>
          Every Tool You Need to{' '}
          <span className='text-primary'>Manage Properties</span> Effortlessly
        </h1>

        <p className='mt-6 text-lg sm:text-xl text-muted-foreground font-light max-w-2xl mx-auto leading-relaxed'>
          From online rent collection and expense receipt tracking to maintenance workflows and
          real-time property market intelligence — Oktopuse brings property managers, landlords, and
          tenants together in one modern platform.
        </p>

        <div className='mt-8 flex flex-col sm:flex-row items-center justify-center gap-4'>
          <Link
            to='/register'
            className='sams-btn w-full sm:w-auto px-8 py-3 text-base font-semibold shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 transition-all inline-flex items-center justify-center gap-2'
          >
            Get Started Free
            <ArrowRight className='h-4 w-4' />
          </Link>
          <Link
            to='/pricing'
            className='w-full sm:w-auto inline-flex justify-center items-center py-2.5 px-6 border border-border hover:bg-accent text-foreground rounded-lg font-medium transition-colors duration-200'
          >
            View Pricing
          </Link>
        </div>

        {/* Interactive Role Filter Pills */}
        <div className='mt-12 flex flex-wrap items-center justify-center gap-2'>
          {FILTER_TABS.map((tab) => {
            const isActive = activeFilter === tab.id;
            return (
              <Button
                key={tab.id}
                type='button'
                variant={isActive ? 'default' : 'outline'}
                size='sm'
                onClick={() => setActiveFilter(tab.id)}
                className='rounded-full px-5 h-9 text-xs sm:text-sm font-medium'
              >
                {tab.label}
              </Button>
            );
          })}
        </div>
      </section>

      {/* Feature Grid */}
      <section className='relative z-10 max-w-7xl mx-auto px-6 lg:px-12 pb-20'>
        <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'>
          {visibleFeatures.map((feature) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.title}
                className='group rounded-2xl border border-border/70 bg-card p-6 shadow-xs hover:border-primary/40 hover:shadow-md transition-all duration-300 flex flex-col'
              >
                <div className='flex items-start justify-between gap-3 mb-4'>
                  <div className='flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground'>
                    <Icon className='h-5 w-5' />
                  </div>
                  {feature.badge && (
                    <Badge variant='secondary' className='text-[11px] font-semibold rounded-full'>
                      {feature.badge}
                    </Badge>
                  )}
                </div>

                <h3 className='text-lg font-bold text-foreground tracking-tight'>
                  {feature.title}
                </h3>

                <p className='mt-2 text-sm text-muted-foreground leading-relaxed'>
                  {feature.description}
                </p>

                <ul className='mt-5 space-y-2 border-t border-border/50 pt-4 text-xs text-muted-foreground flex-1'>
                  {feature.highlights.map((item) => (
                    <li key={item} className='flex items-start gap-2'>
                      <CheckCircle2 className='h-4 w-4 text-primary shrink-0 mt-0.5' />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                <div className='mt-5 pt-3 border-t border-border/40 flex flex-wrap gap-1.5'>
                  {feature.roles.map((role) => (
                    <span
                      key={role}
                      className='inline-flex items-center rounded-md bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground'
                    >
                      {ROLE_LABELS[role]}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Built for Every Stakeholder */}
      <section className='relative z-10 border-t border-border/60 bg-muted/20 py-20'>
        <div className='max-w-7xl mx-auto px-6 lg:px-12'>
          <div className='text-center max-w-2xl mx-auto mb-14'>
            <h2 className='text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground'>
              Built for Every Stakeholder
            </h2>
            <p className='mt-3 text-base text-muted-foreground'>
              Each role gets a dedicated dashboard with the exact workflows, permissions, and data
              they need — nothing cluttered, nothing missing.
            </p>
          </div>

          <div className='grid grid-cols-1 lg:grid-cols-3 gap-6'>
            {STAKEHOLDER_BREAKDOWN.map((group) => (
              <div
                key={group.role}
                className='rounded-2xl border border-border/70 bg-card p-7 shadow-xs flex flex-col'
              >
                <div className='flex items-center gap-2 text-primary font-semibold text-xs uppercase tracking-wider mb-2'>
                  <FileText className='h-4 w-4' />
                  {group.role}
                </div>
                <h3 className='text-xl font-bold text-foreground'>{group.tagline}</h3>
                <ul className='mt-5 space-y-3 text-sm text-muted-foreground flex-1'>
                  {group.bullets.map((bullet) => (
                    <li key={bullet} className='flex items-start gap-2.5'>
                      <CheckCircle2 className='h-4 w-4 text-primary shrink-0 mt-0.5' />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className='relative z-10 max-w-5xl mx-auto px-6 lg:px-12 py-20'>
        <div className='rounded-3xl border border-primary/20 bg-gradient-to-br from-primary/10 via-card to-primary/5 p-10 sm:p-14 text-center shadow-sm'>
          <h2 className='text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground'>
            Ready to Simplify Your Property Management?
          </h2>
          <p className='mt-4 text-base sm:text-lg text-muted-foreground max-w-xl mx-auto'>
            Create your free Oktopuse account in minutes and connect your properties, landlords, and
            tenants in one place.
          </p>
          <div className='mt-8 flex flex-col sm:flex-row items-center justify-center gap-4'>
            <Link
              to='/register'
              className='sams-btn w-full sm:w-auto px-8 py-3 text-base font-semibold shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 transition-all inline-flex items-center justify-center gap-2'
            >
              Create Free Account
              <ArrowRight className='h-4 w-4' />
            </Link>
            <Link
              to='/contact'
              className='w-full sm:w-auto inline-flex justify-center items-center py-2.5 px-6 border border-border bg-background hover:bg-accent text-foreground rounded-lg font-medium transition-colors duration-200'
            >
              Contact Oktopuse
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
