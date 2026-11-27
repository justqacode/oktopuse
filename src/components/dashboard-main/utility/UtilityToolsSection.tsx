import { useState } from 'react';
import { useAuthStore } from '@/auth/authStore';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  ArrowUpRight,
  BarChart3,
  Building2,
  DollarSign,
  TrendingUp,
} from 'lucide-react';
import { UtilityToolModal } from './UtilityToolModal';
import type { UtilityToolId } from './utility-queries';

const ALLOWED_ROLES = new Set(['admin', 'manager', 'landlord']);

function hasUtilityAccess(role?: string | string[] | null): boolean {
  if (!role) return false;
  const list = Array.isArray(role) ? role : [role];
  return list.some((r) => ALLOWED_ROLES.has(String(r).trim().toLowerCase()));
}

const UTILITY_CARDS: Array<{
  id: UtilityToolId;
  title: string;
  badge: string;
  description: string;
  cta: string;
  icon: typeof Building2;
}> = [
  {
    id: 'property-records',
    title: 'Property Records',
    badge: 'Records',
    description: 'Parcel details, features, tax assessments, sale history & owner info.',
    cta: 'Look up property',
    icon: Building2,
  },
  {
    id: 'rent-estimate',
    title: 'Rent Estimate',
    badge: 'Rent AVM',
    description: 'Long-term monthly rent range backed by nearby comparable rentals.',
    cta: 'Estimate rent',
    icon: DollarSign,
  },
  {
    id: 'value-estimate',
    title: 'Value Estimate',
    badge: 'Value AVM',
    description: 'Estimated market valuation range with comparable property sales.',
    cta: 'Estimate value',
    icon: TrendingUp,
  },
  {
    id: 'market-statistics',
    title: 'Market Statistics',
    badge: 'Market',
    description: 'ZIP-code sale & rental trends, median prices, DOM & monthly history.',
    cta: 'Explore market',
    icon: BarChart3,
  },
];

export function UtilityToolsSection({ className = '' }: { className?: string }) {
  const { user } = useAuthStore();
  const [selectedTool, setSelectedTool] = useState<UtilityToolId | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  if (!hasUtilityAccess(user?.role)) {
    return null;
  }

  const handleOpenTool = (toolId: UtilityToolId) => {
    setSelectedTool(toolId);
    setModalOpen(true);
  };

  return (
    <section className={className || 'px-4 lg:px-6'}>
      <div className='mb-3 flex items-center justify-between'>
        <div>
          <h2 className='text-sm font-semibold uppercase tracking-wider text-muted-foreground'>
            Property Intelligence &amp; Market Utilities
          </h2>
          <p className='text-xs text-muted-foreground/80 mt-0.5'>
            Click any tool to run a lookup and inspect live property or market data.
          </p>
        </div>
      </div>

      <div className='grid grid-cols-1 gap-4 @xl/main:grid-cols-2 @5xl/main:grid-cols-4'>
        {UTILITY_CARDS.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.id}
              type='button'
              onClick={() => handleOpenTool(card.id)}
              className='group text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-xl'
            >
              <Card className='h-full cursor-pointer border border-border/70 bg-gradient-to-t from-primary/5 to-card dark:bg-card shadow-xs transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md'>
                <CardHeader className='pb-3'>
                  <div className='flex items-center gap-2'>
                    <div className='flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground'>
                      <Icon className='h-4 w-4' />
                    </div>
                  </div>
                  <CardAction>
                    <Badge
                      variant='secondary'
                      className='text-[10px] font-bold px-2 py-0.5 rounded-full'
                    >
                      {card.badge}
                    </Badge>
                  </CardAction>
                  <CardTitle className='mt-3 text-base font-bold tracking-tight text-foreground'>
                    {card.title}
                  </CardTitle>
                  <CardDescription className='text-xs leading-relaxed text-muted-foreground'>
                    {card.description}
                  </CardDescription>
                </CardHeader>
                <CardFooter className='mt-auto border-t border-border/40 pt-3 text-xs font-medium text-primary flex items-center justify-between'>
                  <span>{card.cta}</span>
                  <ArrowUpRight className='h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5' />
                </CardFooter>
              </Card>
            </button>
          );
        })}
      </div>

      <UtilityToolModal
        toolId={selectedTool}
        open={modalOpen}
        onOpenChange={setModalOpen}
      />
    </section>
  );
}
