import { useState } from 'react';
import { useMutation } from '@apollo/client/react';
import { toast } from 'sonner';
import { useAuthStore } from '@/auth/authStore';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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
  FileDown,
  Loader2,
  TrendingUp,
} from 'lucide-react';
import { UtilityToolModal } from './UtilityToolModal';
import {
  downloadBase64Pdf,
  GENERATE_UTILITY_REPORT_PDF,
  type MarketStatistics,
  type PropertyRecord,
  type RentEstimate,
  type UtilityToolId,
  type ValueEstimate,
} from './utility-queries';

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

export interface UtilityResultsState {
  propertyRecords: PropertyRecord[] | null;
  rentEstimate: RentEstimate | null;
  valueEstimate: ValueEstimate | null;
  marketStatistics: MarketStatistics | null;
}

export function UtilityToolsSection({ className = '' }: { className?: string }) {
  const { user } = useAuthStore();
  const [selectedTool, setSelectedTool] = useState<UtilityToolId | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const [results, setResults] = useState<UtilityResultsState>({
    propertyRecords: null,
    rentEstimate: null,
    valueEstimate: null,
    marketStatistics: null,
  });

  const [generatePdf, { loading: generatingAllPdf }] = useMutation<{
    generateUtilityReportPDF: {
      filename: string;
      pdfBase64: string;
      generatedAt: string;
    };
  }>(GENERATE_UTILITY_REPORT_PDF);

  if (!hasUtilityAccess(user?.role)) {
    return null;
  }

  const completedCount = [
    results.propertyRecords && results.propertyRecords.length > 0,
    Boolean(results.rentEstimate),
    Boolean(results.valueEstimate),
    Boolean(results.marketStatistics),
  ].filter(Boolean).length;

  const hasResultForCard = (id: UtilityToolId) => {
    if (id === 'property-records') return Boolean(results.propertyRecords?.length);
    if (id === 'rent-estimate') return Boolean(results.rentEstimate);
    if (id === 'value-estimate') return Boolean(results.valueEstimate);
    return Boolean(results.marketStatistics);
  };

  const handleOpenTool = (toolId: UtilityToolId) => {
    setSelectedTool(toolId);
    setModalOpen(true);
  };

  const handleDownloadCombinedPdf = async () => {
    if (completedCount === 0) return;
    try {
      const clientTimestamp = new Date().toLocaleString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        timeZoneName: 'short',
      });

      const { data } = await generatePdf({
        variables: {
          title: 'Oktopuse Property Intelligence Report',
          payloadJson: JSON.stringify(results),
          clientTimestamp,
        },
      });

      const pdfResult = data?.generateUtilityReportPDF;
      if (pdfResult?.pdfBase64) {
        downloadBase64Pdf(pdfResult.pdfBase64, pdfResult.filename);
        toast.success('Combined PDF report downloaded.');
      } else {
        toast.error('Failed to generate PDF report.');
      }
    } catch (err: any) {
      toast.error(err?.message || 'Unable to generate PDF report.');
    }
  };

  return (
    <section className={className || 'px-4 lg:px-6'}>
      <div className='mb-3 flex flex-wrap items-center justify-between gap-3'>
        <div>
          <h2 className='text-sm font-semibold uppercase tracking-wider text-muted-foreground'>
            Property Intelligence &amp; Market Utilities
          </h2>
          <p className='text-xs text-muted-foreground/80 mt-0.5'>
            Click any tool to run a lookup, inspect live property or market data, and export a PDF
            report.
          </p>
        </div>

        {completedCount > 0 && (
          <Button
            type='button'
            size='sm'
            variant='outline'
            disabled={generatingAllPdf}
            onClick={handleDownloadCombinedPdf}
            className='gap-1.5 text-xs'
          >
            {generatingAllPdf ? (
              <>
                <Loader2 className='h-3.5 w-3.5 animate-spin' />
                Generating PDF...
              </>
            ) : (
              <>
                <FileDown className='h-3.5 w-3.5' />
                Download Combined PDF ({completedCount})
              </>
            )}
          </Button>
        )}
      </div>

      <div className='grid grid-cols-1 gap-4 @xl/main:grid-cols-2 @5xl/main:grid-cols-4'>
        {UTILITY_CARDS.map((card) => {
          const Icon = card.icon;
          const hasData = hasResultForCard(card.id);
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
                    <div className='flex items-center gap-1.5'>
                      {hasData && (
                        <span
                          className='h-2 w-2 rounded-full bg-emerald-500'
                          title='Results ready for PDF export'
                        />
                      )}
                      <Badge
                        variant='secondary'
                        className='text-[10px] font-bold px-2 py-0.5 rounded-full'
                      >
                        {card.badge}
                      </Badge>
                    </div>
                  </CardAction>
                  <CardTitle className='mt-3 text-base font-bold tracking-tight text-foreground'>
                    {card.title}
                  </CardTitle>
                  <CardDescription className='text-xs leading-relaxed text-muted-foreground'>
                    {card.description}
                  </CardDescription>
                </CardHeader>
                <CardFooter className='mt-auto border-t border-border/40 pt-3 text-xs font-medium text-primary flex items-center justify-between'>
                  <span>{hasData ? 'View results / Export PDF' : card.cta}</span>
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
        results={results}
        onUpdateResults={setResults}
      />
    </section>
  );
}
