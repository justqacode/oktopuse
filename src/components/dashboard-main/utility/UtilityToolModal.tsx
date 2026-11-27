import { useEffect, useState, type FormEvent } from 'react';
import { useLazyQuery } from '@apollo/client/react';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle, Code2, Loader2, Search, X } from 'lucide-react';
import {
  GET_MARKET_STATISTICS,
  GET_PROPERTY_RECORDS,
  GET_RENT_ESTIMATE,
  GET_VALUE_ESTIMATE,
  type MarketStatistics,
  type PropertyRecord,
  type RentEstimate,
  type UtilityToolId,
  type ValueEstimate,
} from './utility-queries';
import {
  MarketStatisticsResponseView,
  PropertyRecordsResponseView,
  RentEstimateResponseView,
  ValueEstimateResponseView,
} from './UtilityResponseViews';

const TOOL_META: Record<
  UtilityToolId,
  { title: string; description: string; submitLabel: string }
> = {
  'property-records': {
    title: 'Property Records',
    description:
      'Look up public property records, features, tax assessments, sales history, and ownership details.',
    submitLabel: 'Fetch Property Records',
  },
  'rent-estimate': {
    title: 'Rent Estimate',
    description:
      'Estimate long-term monthly rent and review comparable rental listings nearby.',
    submitLabel: 'Get Rent Estimate',
  },
  'value-estimate': {
    title: 'Value Estimate',
    description:
      'Estimate current market valuation range and inspect comparable sales nearby.',
    submitLabel: 'Get Value Estimate',
  },
  'market-statistics': {
    title: 'Market Statistics',
    description:
      'Retrieve ZIP-level sale and rental market trends, averages, days on market, and historical data.',
    submitLabel: 'Get Market Statistics',
  },
};

interface UtilityToolModalProps {
  toolId: UtilityToolId | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function UtilityToolModal({ toolId, open, onOpenChange }: UtilityToolModalProps) {
  const [address, setAddress] = useState('');
  const [zipCode, setZipCode] = useState('');
  const [city, setCity] = useState('');
  const [stateCode, setStateCode] = useState('');
  const [compCount, setCompCount] = useState('5');
  const [dataType, setDataType] = useState('All');
  const [historyRange, setHistoryRange] = useState('6');
  const [showRawJson, setShowRawJson] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [propertyRecordsData, setPropertyRecordsData] = useState<PropertyRecord[] | null>(null);
  const [rentEstimateData, setRentEstimateData] = useState<RentEstimate | null>(null);
  const [valueEstimateData, setValueEstimateData] = useState<ValueEstimate | null>(null);
  const [marketStatsData, setMarketStatsData] = useState<MarketStatistics | null>(null);

  const [fetchPropertyRecords, { loading: loadingRecords, error: recordsError }] = useLazyQuery<{
    getPropertyRecords: PropertyRecord[];
  }>(GET_PROPERTY_RECORDS, { fetchPolicy: 'network-only' });

  const [fetchRentEstimate, { loading: loadingRent, error: rentError }] = useLazyQuery<{
    getRentEstimate: RentEstimate;
  }>(GET_RENT_ESTIMATE, { fetchPolicy: 'network-only' });

  const [fetchValueEstimate, { loading: loadingValue, error: valueError }] = useLazyQuery<{
    getValueEstimate: ValueEstimate;
  }>(GET_VALUE_ESTIMATE, { fetchPolicy: 'network-only' });

  const [fetchMarketStats, { loading: loadingMarket, error: marketError }] = useLazyQuery<{
    getMarketStatistics: MarketStatistics;
  }>(GET_MARKET_STATISTICS, { fetchPolicy: 'network-only' });

  useEffect(() => {
    setFormError(null);
    setShowRawJson(false);
  }, [toolId, open]);

  if (!toolId) return null;

  const meta = TOOL_META[toolId];
  const isLoading = loadingRecords || loadingRent || loadingValue || loadingMarket;
  const queryError =
    toolId === 'property-records'
      ? recordsError
      : toolId === 'rent-estimate'
        ? rentError
        : toolId === 'value-estimate'
          ? valueError
          : marketError;

  const activeResponse =
    toolId === 'property-records'
      ? propertyRecordsData
      : toolId === 'rent-estimate'
        ? rentEstimateData
        : toolId === 'value-estimate'
          ? valueEstimateData
          : marketStatsData;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    try {
      if (toolId === 'property-records') {
        const trimmedAddress = address.trim();
        const trimmedZip = zipCode.trim();
        const trimmedCity = city.trim();
        const trimmedState = stateCode.trim();

        if (!trimmedAddress && !trimmedZip && !trimmedCity) {
          setFormError('Enter an address, ZIP code, or city to search property records.');
          return;
        }

        const result = await fetchPropertyRecords({
          variables: {
            address: trimmedAddress || undefined,
            zipCode: trimmedZip || undefined,
            city: trimmedCity || undefined,
            state: trimmedState || undefined,
          },
        });
        if (result.data?.getPropertyRecords) {
          setPropertyRecordsData(result.data.getPropertyRecords);
        }
      } else if (toolId === 'rent-estimate') {
        const trimmedAddress = address.trim();
        if (!trimmedAddress) {
          setFormError('Please enter a property address.');
          return;
        }
        const parsedComps = Number(compCount);
        const result = await fetchRentEstimate({
          variables: {
            address: trimmedAddress,
            compCount: Number.isFinite(parsedComps) && parsedComps > 0 ? parsedComps : 5,
          },
        });
        if (result.data?.getRentEstimate) {
          setRentEstimateData(result.data.getRentEstimate);
        }
      } else if (toolId === 'value-estimate') {
        const trimmedAddress = address.trim();
        if (!trimmedAddress) {
          setFormError('Please enter a property address.');
          return;
        }
        const parsedComps = Number(compCount);
        const result = await fetchValueEstimate({
          variables: {
            address: trimmedAddress,
            compCount: Number.isFinite(parsedComps) && parsedComps > 0 ? parsedComps : 5,
          },
        });
        if (result.data?.getValueEstimate) {
          setValueEstimateData(result.data.getValueEstimate);
        }
      } else if (toolId === 'market-statistics') {
        const trimmedZip = zipCode.trim();
        if (!trimmedZip) {
          setFormError('Please enter a ZIP code.');
          return;
        }
        const parsedRange = Number(historyRange);
        const result = await fetchMarketStats({
          variables: {
            zipCode: trimmedZip,
            dataType: dataType || 'All',
            historyRange: Number.isFinite(parsedRange) && parsedRange > 0 ? parsedRange : 6,
          },
        });
        if (result.data?.getMarketStatistics) {
          setMarketStatsData(result.data.getMarketStatistics);
        }
      }
    } catch (err: any) {
      setFormError(err?.message || 'Request failed. Please try again.');
    }
  };

  const displayError = formError || queryError?.message || null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className='sm:max-w-4xl max-h-[90vh] flex flex-col p-0 gap-0 overflow-hidden'
      >
        <DialogHeader className='flex flex-row items-start justify-between gap-4 border-b border-border/70 px-6 py-4 text-left'>
          <div className='space-y-1 pr-4'>
            <DialogTitle className='text-lg font-bold'>{meta.title}</DialogTitle>
            <DialogDescription className='text-xs sm:text-sm'>
              {meta.description}
            </DialogDescription>
          </div>
          <DialogClose asChild>
            <Button
              type='button'
              variant='ghost'
              size='icon'
              aria-label='Close modal'
              className='h-8 w-8 shrink-0 rounded-full text-muted-foreground hover:text-foreground'
            >
              <X className='h-4 w-4' />
            </Button>
          </DialogClose>
        </DialogHeader>

        <div className='flex-1 overflow-y-auto px-6 py-5 space-y-5'>
          <form
            onSubmit={handleSubmit}
            className='rounded-xl border border-border/70 bg-muted/20 p-4 space-y-4'
          >
            {toolId === 'property-records' && (
              <div className='grid grid-cols-1 sm:grid-cols-12 gap-3'>
                <div className='sm:col-span-6 space-y-1.5'>
                  <Label htmlFor='utility-address' className='text-xs font-medium'>
                    Property Address
                  </Label>
                  <Input
                    id='utility-address'
                    placeholder='5500 Grand Lake Dr, San Antonio, TX, 78244'
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                  />
                </div>
                <div className='sm:col-span-2 space-y-1.5'>
                  <Label htmlFor='utility-zip' className='text-xs font-medium'>
                    ZIP Code
                  </Label>
                  <Input
                    id='utility-zip'
                    placeholder='78244'
                    value={zipCode}
                    onChange={(e) => setZipCode(e.target.value)}
                  />
                </div>
                <div className='sm:col-span-2 space-y-1.5'>
                  <Label htmlFor='utility-city' className='text-xs font-medium'>
                    City
                  </Label>
                  <Input
                    id='utility-city'
                    placeholder='San Antonio'
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  />
                </div>
                <div className='sm:col-span-2 space-y-1.5'>
                  <Label htmlFor='utility-state' className='text-xs font-medium'>
                    State
                  </Label>
                  <Input
                    id='utility-state'
                    placeholder='TX'
                    value={stateCode}
                    onChange={(e) => setStateCode(e.target.value)}
                  />
                </div>
              </div>
            )}

            {(toolId === 'rent-estimate' || toolId === 'value-estimate') && (
              <div className='grid grid-cols-1 sm:grid-cols-12 gap-3'>
                <div className='sm:col-span-9 space-y-1.5'>
                  <Label htmlFor='utility-avm-address' className='text-xs font-medium'>
                    Property Address
                  </Label>
                  <Input
                    id='utility-avm-address'
                    placeholder='5500 Grand Lake Dr, San Antonio, TX, 78244'
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                  />
                </div>
                <div className='sm:col-span-3 space-y-1.5'>
                  <Label htmlFor='utility-comp-count' className='text-xs font-medium'>
                    Comparables Count
                  </Label>
                  <Input
                    id='utility-comp-count'
                    type='number'
                    min={1}
                    max={25}
                    value={compCount}
                    onChange={(e) => setCompCount(e.target.value)}
                  />
                </div>
              </div>
            )}

            {toolId === 'market-statistics' && (
              <div className='grid grid-cols-1 sm:grid-cols-12 gap-3'>
                <div className='sm:col-span-4 space-y-1.5'>
                  <Label htmlFor='utility-market-zip' className='text-xs font-medium'>
                    ZIP Code
                  </Label>
                  <Input
                    id='utility-market-zip'
                    placeholder='29611'
                    value={zipCode}
                    onChange={(e) => setZipCode(e.target.value)}
                  />
                </div>
                <div className='sm:col-span-4 space-y-1.5'>
                  <Label htmlFor='utility-data-type' className='text-xs font-medium'>
                    Data Type
                  </Label>
                  <Select value={dataType} onValueChange={setDataType}>
                    <SelectTrigger id='utility-data-type' className='w-full'>
                      <SelectValue placeholder='Select data type' />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value='All'>All (Sale & Rental)</SelectItem>
                      <SelectItem value='Sale'>Sale Only</SelectItem>
                      <SelectItem value='Rental'>Rental Only</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className='sm:col-span-4 space-y-1.5'>
                  <Label htmlFor='utility-history-range' className='text-xs font-medium'>
                    History Range (Months)
                  </Label>
                  <Input
                    id='utility-history-range'
                    type='number'
                    min={1}
                    max={24}
                    value={historyRange}
                    onChange={(e) => setHistoryRange(e.target.value)}
                  />
                </div>
              </div>
            )}

            <div className='flex flex-wrap items-center justify-between gap-2 pt-1'>
              <Button type='submit' disabled={isLoading} className='gap-2'>
                {isLoading ? (
                  <>
                    <Loader2 className='h-4 w-4 animate-spin' />
                    Fetching...
                  </>
                ) : (
                  <>
                    <Search className='h-4 w-4' />
                    {meta.submitLabel}
                  </>
                )}
              </Button>

              {activeResponse && (
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  className='gap-1.5 text-xs'
                  onClick={() => setShowRawJson((prev) => !prev)}
                >
                  <Code2 className='h-3.5 w-3.5' />
                  {showRawJson ? 'Formatted View' : 'View Raw JSON'}
                </Button>
              )}
            </div>
          </form>

          {displayError && (
            <Alert variant='destructive'>
              <AlertCircle className='h-4 w-4' />
              <AlertTitle>Unable to fetch data</AlertTitle>
              <AlertDescription>{displayError}</AlertDescription>
            </Alert>
          )}

          {isLoading && (
            <div className='flex flex-col items-center justify-center py-12 text-muted-foreground gap-2'>
              <Loader2 className='h-6 w-6 animate-spin text-primary' />
              <p className='text-sm'>Querying RentCast data...</p>
            </div>
          )}

          {!isLoading && !activeResponse && !displayError && (
            <div className='rounded-xl border border-dashed border-border/80 py-10 px-4 text-center text-sm text-muted-foreground'>
              Enter search details above and click{' '}
              <span className='font-medium text-foreground'>{meta.submitLabel}</span> to view the
              response here.
            </div>
          )}

          {!isLoading && activeResponse && (
            showRawJson ? (
              <pre className='rounded-lg border border-border/70 bg-muted/40 p-4 text-xs overflow-x-auto max-h-[50vh] overflow-y-auto'>
                {JSON.stringify(activeResponse, null, 2)}
              </pre>
            ) : (
              <>
                {toolId === 'property-records' && propertyRecordsData && (
                  <PropertyRecordsResponseView records={propertyRecordsData} />
                )}
                {toolId === 'rent-estimate' && rentEstimateData && (
                  <RentEstimateResponseView data={rentEstimateData} />
                )}
                {toolId === 'value-estimate' && valueEstimateData && (
                  <ValueEstimateResponseView data={valueEstimateData} />
                )}
                {toolId === 'market-statistics' && marketStatsData && (
                  <MarketStatisticsResponseView data={marketStatsData} />
                )}
              </>
            )
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
