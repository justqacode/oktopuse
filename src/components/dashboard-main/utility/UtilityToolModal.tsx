import { useEffect, useMemo, useState, type Dispatch, type FormEvent, type SetStateAction } from 'react';
import { gql } from '@apollo/client';
import { useLazyQuery, useMutation, useQuery } from '@apollo/client/react';
import { toast } from 'sonner';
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
import { AlertCircle, Code2, FileDown, Loader2, Lock, Search, X } from 'lucide-react';
import { useAuthStore } from '@/auth/authStore';
import {
  downloadBase64Pdf,
  GENERATE_UTILITY_REPORT_PDF,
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
import type { UtilityResultsState } from './UtilityToolsSection';
import {
  MarketStatisticsResponseView,
  PropertyRecordsResponseView,
  RentEstimateResponseView,
  ValueEstimateResponseView,
} from './UtilityResponseViews';

const GET_LANDLORD_PROPERTIES = gql`
  query GetLandlordPropertiesForUtility {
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

interface LandlordPropertyOption {
  id: string;
  name: string;
  street: string;
  city: string;
  state: string;
  zip: string;
  formattedAddress: string;
}

interface UtilityToolModalProps {
  toolId: UtilityToolId | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  results?: UtilityResultsState;
  onUpdateResults?: Dispatch<SetStateAction<UtilityResultsState>>;
}

export function UtilityToolModal({
  toolId,
  open,
  onOpenChange,
  results: externalResults,
  onUpdateResults,
}: UtilityToolModalProps) {
  const { user } = useAuthStore();

  const roles = useMemo(() => {
    if (!user?.role) return [];
    const list = Array.isArray(user.role) ? user.role : [user.role];
    return list.map((r) => String(r).trim().toLowerCase());
  }, [user?.role]);

  const isLandlordOnly =
    roles.includes('landlord') && !roles.includes('admin') && !roles.includes('manager');

  const { data: landlordPropsData, loading: loadingLandlordProps } = useQuery<any>(
    GET_LANDLORD_PROPERTIES,
    {
      skip: !open || !isLandlordOnly,
      fetchPolicy: 'cache-and-network',
    },
  );

  const landlordProperties: LandlordPropertyOption[] = useMemo(() => {
    const rawProps = landlordPropsData?.getMyProperties || [];
    const mapped: LandlordPropertyOption[] = rawProps
      .map((prop: any) => {
        const street = String(prop?.address?.street || '').trim();
        const city = String(prop?.address?.city || '').trim();
        const state = String(prop?.address?.state || '').trim();
        const zip = String(prop?.address?.zip || '').trim();
        const formattedAddress = [street, city, state, zip].filter(Boolean).join(', ');
        return {
          id: String(prop.id),
          name: String(prop.name || formattedAddress || 'My Property'),
          street,
          city,
          state,
          zip,
          formattedAddress,
        };
      })
      .filter((p: LandlordPropertyOption) => Boolean(p.formattedAddress || p.zip));

    if (mapped.length > 0) return mapped;

    // Fallback to address fields stored on the user profile if no property record exists yet
    const fallbackStreet = String(user?.tenantInfo?.rentalAddress || user?.address || '').trim();
    const fallbackCity = String(user?.tenantInfo?.rentalCity || '').trim();
    const fallbackState = String(user?.tenantInfo?.rentalState || '').trim();
    const fallbackZip = String(user?.tenantInfo?.rentalZip || '').trim();
    const fallbackFormatted = [fallbackStreet, fallbackCity, fallbackState, fallbackZip]
      .filter(Boolean)
      .join(', ');

    if (fallbackFormatted || fallbackZip) {
      return [
        {
          id: 'profile-address',
          name: 'My Property',
          street: fallbackStreet,
          city: fallbackCity,
          state: fallbackState,
          zip: fallbackZip,
          formattedAddress: fallbackFormatted,
        },
      ];
    }

    return [];
  }, [landlordPropsData, user]);

  const [selectedLandlordPropId, setSelectedLandlordPropId] = useState<string>('');
  const [address, setAddress] = useState('');
  const [zipCode, setZipCode] = useState('');
  const [city, setCity] = useState('');
  const [stateCode, setStateCode] = useState('');
  const [compCount, setCompCount] = useState('5');
  const [dataType, setDataType] = useState('All');
  const [historyRange, setHistoryRange] = useState('6');
  const [showRawJson, setShowRawJson] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [localResults, setLocalResults] = useState<UtilityResultsState>({
    propertyRecords: null,
    rentEstimate: null,
    valueEstimate: null,
    marketStatistics: null,
  });

  const activeResults = externalResults ?? localResults;
  const setResults = onUpdateResults ?? setLocalResults;

  const propertyRecordsData = activeResults.propertyRecords;
  const rentEstimateData = activeResults.rentEstimate;
  const valueEstimateData = activeResults.valueEstimate;
  const marketStatsData = activeResults.marketStatistics;

  const [generatePdf, { loading: generatingPdf }] = useMutation<{
    generateUtilityReportPDF: {
      filename: string;
      pdfBase64: string;
      generatedAt: string;
    };
  }>(GENERATE_UTILITY_REPORT_PDF);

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

  const activeLandlordProperty = useMemo(() => {
    if (!isLandlordOnly || landlordProperties.length === 0) return null;
    return (
      landlordProperties.find((p) => p.id === selectedLandlordPropId) || landlordProperties[0]
    );
  }, [isLandlordOnly, landlordProperties, selectedLandlordPropId]);

  useEffect(() => {
    if (isLandlordOnly && landlordProperties.length > 0) {
      const stillValid = landlordProperties.some((p) => p.id === selectedLandlordPropId);
      if (!stillValid) {
        setSelectedLandlordPropId(landlordProperties[0].id);
      }
    }
  }, [isLandlordOnly, landlordProperties, selectedLandlordPropId]);

  useEffect(() => {
    if (!isLandlordOnly) return;
    if (activeLandlordProperty) {
      setAddress(activeLandlordProperty.formattedAddress);
      setZipCode(activeLandlordProperty.zip);
      setCity(activeLandlordProperty.city);
      setStateCode(activeLandlordProperty.state);
      setCompCount('5');
      setDataType('All');
      setHistoryRange('6');
    } else {
      setAddress('');
      setZipCode('');
      setCity('');
      setStateCode('');
    }
  }, [isLandlordOnly, activeLandlordProperty, open, toolId]);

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

  const lockedInputClass = isLandlordOnly
    ? 'bg-muted/60 text-muted-foreground cursor-not-allowed'
    : '';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    // For landlords, always enforce their own property address & default parameters
    const effectiveAddress = isLandlordOnly
      ? activeLandlordProperty?.formattedAddress || ''
      : address.trim();
    const effectiveZip = isLandlordOnly ? activeLandlordProperty?.zip || '' : zipCode.trim();
    const effectiveCity = isLandlordOnly ? activeLandlordProperty?.city || '' : city.trim();
    const effectiveState = isLandlordOnly ? activeLandlordProperty?.state || '' : stateCode.trim();
    const effectiveCompCount = isLandlordOnly ? 5 : Number(compCount);
    const effectiveDataType = isLandlordOnly ? 'All' : dataType || 'All';
    const effectiveHistoryRange = isLandlordOnly ? 6 : Number(historyRange);

    if (isLandlordOnly && !activeLandlordProperty) {
      setFormError('No property address is associated with your landlord account yet.');
      return;
    }

    try {
      if (toolId === 'property-records') {
        if (!effectiveAddress && !effectiveZip && !effectiveCity) {
          setFormError('Enter an address, ZIP code, or city to search property records.');
          return;
        }

        const result = await fetchPropertyRecords({
          variables: isLandlordOnly && effectiveAddress
            ? { address: effectiveAddress }
            : {
                address: effectiveAddress || undefined,
                zipCode: effectiveZip || undefined,
                city: effectiveCity || undefined,
                state: effectiveState || undefined,
              },
        });
        if (result.data?.getPropertyRecords) {
          setResults((prev) => ({
            ...prev,
            propertyRecords: result.data!.getPropertyRecords,
          }));
        }
      } else if (toolId === 'rent-estimate') {
        if (!effectiveAddress) {
          setFormError('Please enter a property address.');
          return;
        }
        const result = await fetchRentEstimate({
          variables: {
            address: effectiveAddress,
            compCount:
              Number.isFinite(effectiveCompCount) && effectiveCompCount > 0
                ? effectiveCompCount
                : 5,
          },
        });
        if (result.data?.getRentEstimate) {
          setResults((prev) => ({
            ...prev,
            rentEstimate: result.data!.getRentEstimate,
          }));
        }
      } else if (toolId === 'value-estimate') {
        if (!effectiveAddress) {
          setFormError('Please enter a property address.');
          return;
        }
        const result = await fetchValueEstimate({
          variables: {
            address: effectiveAddress,
            compCount:
              Number.isFinite(effectiveCompCount) && effectiveCompCount > 0
                ? effectiveCompCount
                : 5,
          },
        });
        if (result.data?.getValueEstimate) {
          setResults((prev) => ({
            ...prev,
            valueEstimate: result.data!.getValueEstimate,
          }));
        }
      } else if (toolId === 'market-statistics') {
        if (!effectiveZip) {
          setFormError(
            isLandlordOnly
              ? 'Your property record does not have a ZIP code set.'
              : 'Please enter a ZIP code.',
          );
          return;
        }
        const result = await fetchMarketStats({
          variables: {
            zipCode: effectiveZip,
            dataType: effectiveDataType,
            historyRange:
              Number.isFinite(effectiveHistoryRange) && effectiveHistoryRange > 0
                ? effectiveHistoryRange
                : 6,
          },
        });
        if (result.data?.getMarketStatistics) {
          setResults((prev) => ({
            ...prev,
            marketStatistics: result.data!.getMarketStatistics,
          }));
        }
      }
    } catch (err: any) {
      setFormError(err?.message || 'Request failed. Please try again.');
    }
  };

  const handleDownloadPdf = async (includeAll = false) => {
    const payload: Partial<UtilityResultsState> = includeAll
      ? activeResults
      : toolId === 'property-records'
        ? { propertyRecords: propertyRecordsData }
        : toolId === 'rent-estimate'
          ? { rentEstimate: rentEstimateData }
          : toolId === 'value-estimate'
            ? { valueEstimate: valueEstimateData }
            : { marketStatistics: marketStatsData };

    const title = includeAll
      ? 'Oktopuse Property Intelligence Report'
      : `Oktopuse - ${meta.title}`;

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
          title,
          payloadJson: JSON.stringify(payload),
          clientTimestamp,
        },
      });

      const pdfResult = data?.generateUtilityReportPDF;
      if (pdfResult?.pdfBase64) {
        downloadBase64Pdf(pdfResult.pdfBase64, pdfResult.filename);
        toast.success(`${meta.title} PDF downloaded.`);
      } else {
        toast.error('Failed to generate PDF.');
      }
    } catch (err: any) {
      toast.error(err?.message || 'Unable to generate PDF.');
    }
  };

  const totalCompletedSections = [
    Boolean(propertyRecordsData?.length),
    Boolean(rentEstimateData),
    Boolean(valueEstimateData),
    Boolean(marketStatsData),
  ].filter(Boolean).length;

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
            {isLandlordOnly && (
              <div className='flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/60 bg-background/80 px-3 py-2 text-xs text-muted-foreground'>
                <span className='inline-flex items-center gap-1.5 font-medium'>
                  <Lock className='h-3.5 w-3.5 text-primary' />
                  {loadingLandlordProps
                    ? 'Loading your property address...'
                    : activeLandlordProperty
                      ? 'Fields are locked to your property address.'
                      : 'No property address found for your account.'}
                </span>

                {landlordProperties.length > 1 && (
                  <Select
                    value={activeLandlordProperty?.id || ''}
                    onValueChange={setSelectedLandlordPropId}
                  >
                    <SelectTrigger className='h-7 w-auto min-w-[200px] text-xs'>
                      <SelectValue placeholder='Select your property' />
                    </SelectTrigger>
                    <SelectContent>
                      {landlordProperties.map((prop) => (
                        <SelectItem key={prop.id} value={prop.id}>
                          {prop.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
            )}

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
                    readOnly={isLandlordOnly}
                    disabled={isLandlordOnly}
                    className={lockedInputClass}
                    onChange={(e) => {
                      if (!isLandlordOnly) setAddress(e.target.value);
                    }}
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
                    readOnly={isLandlordOnly}
                    disabled={isLandlordOnly}
                    className={lockedInputClass}
                    onChange={(e) => {
                      if (!isLandlordOnly) setZipCode(e.target.value);
                    }}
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
                    readOnly={isLandlordOnly}
                    disabled={isLandlordOnly}
                    className={lockedInputClass}
                    onChange={(e) => {
                      if (!isLandlordOnly) setCity(e.target.value);
                    }}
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
                    readOnly={isLandlordOnly}
                    disabled={isLandlordOnly}
                    className={lockedInputClass}
                    onChange={(e) => {
                      if (!isLandlordOnly) setStateCode(e.target.value);
                    }}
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
                    readOnly={isLandlordOnly}
                    disabled={isLandlordOnly}
                    className={lockedInputClass}
                    onChange={(e) => {
                      if (!isLandlordOnly) setAddress(e.target.value);
                    }}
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
                    readOnly={isLandlordOnly}
                    disabled={isLandlordOnly}
                    className={lockedInputClass}
                    onChange={(e) => {
                      if (!isLandlordOnly) setCompCount(e.target.value);
                    }}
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
                    readOnly={isLandlordOnly}
                    disabled={isLandlordOnly}
                    className={lockedInputClass}
                    onChange={(e) => {
                      if (!isLandlordOnly) setZipCode(e.target.value);
                    }}
                  />
                </div>
                <div className='sm:col-span-4 space-y-1.5'>
                  <Label htmlFor='utility-data-type' className='text-xs font-medium'>
                    Data Type
                  </Label>
                  <Select
                    value={dataType}
                    onValueChange={(val) => {
                      if (!isLandlordOnly) setDataType(val);
                    }}
                    disabled={isLandlordOnly}
                  >
                    <SelectTrigger
                      id='utility-data-type'
                      className={`w-full ${lockedInputClass}`}
                    >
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
                    readOnly={isLandlordOnly}
                    disabled={isLandlordOnly}
                    className={lockedInputClass}
                    onChange={(e) => {
                      if (!isLandlordOnly) setHistoryRange(e.target.value);
                    }}
                  />
                </div>
              </div>
            )}

            <div className='flex flex-wrap items-center justify-between gap-2 pt-1'>
              <Button
                type='submit'
                disabled={isLoading || (isLandlordOnly && (loadingLandlordProps || !activeLandlordProperty))}
                className='gap-2'
              >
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
                <div className='flex flex-wrap items-center gap-2'>
                  <Button
                    type='button'
                    variant='outline'
                    size='sm'
                    disabled={generatingPdf}
                    className='gap-1.5 text-xs'
                    onClick={() => handleDownloadPdf(false)}
                  >
                    {generatingPdf ? (
                      <>
                        <Loader2 className='h-3.5 w-3.5 animate-spin' />
                        Generating...
                      </>
                    ) : (
                      <>
                        <FileDown className='h-3.5 w-3.5' />
                        Download PDF
                      </>
                    )}
                  </Button>
                  {totalCompletedSections > 1 && (
                    <Button
                      type='button'
                      variant='secondary'
                      size='sm'
                      disabled={generatingPdf}
                      className='gap-1.5 text-xs'
                      onClick={() => handleDownloadPdf(true)}
                    >
                      <FileDown className='h-3.5 w-3.5' />
                      Download All ({totalCompletedSections})
                    </Button>
                  )}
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
                </div>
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
              {isLandlordOnly ? (
                <>
                  Click <span className='font-medium text-foreground'>{meta.submitLabel}</span> to
                  view live data for your property.
                </>
              ) : (
                <>
                  Enter search details above and click{' '}
                  <span className='font-medium text-foreground'>{meta.submitLabel}</span> to view
                  the response here.
                </>
              )}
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
