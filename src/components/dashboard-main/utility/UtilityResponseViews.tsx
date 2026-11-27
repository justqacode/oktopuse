import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type {
  AvmComparable,
  AvmSubjectProperty,
  MarketStatistics,
  PropertyRecord,
  RentEstimate,
  ValueEstimate,
} from './utility-queries';

const usdWhole = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

const usdDecimal = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const numFmt = new Intl.NumberFormat('en-US');

function fmtCurrency(val?: number | null, decimal = false) {
  if (val === null || val === undefined || Number.isNaN(val)) return '—';
  return decimal ? usdDecimal.format(val) : usdWhole.format(val);
}

function fmtNumber(val?: number | null, suffix = '') {
  if (val === null || val === undefined || Number.isNaN(val)) return '—';
  return `${numFmt.format(val)}${suffix}`;
}

function fmtDate(val?: string | null) {
  if (!val) return '—';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return val;
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

function StatTile({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className='rounded-lg border border-border/70 bg-muted/30 p-3'>
      <p className='text-[11px] font-medium uppercase tracking-wider text-muted-foreground'>{label}</p>
      <p className='mt-1 text-lg font-bold tabular-nums text-foreground'>{value}</p>
      {sub && <p className='mt-0.5 text-xs text-muted-foreground'>{sub}</p>}
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value?: string | number | null }) {
  return (
    <div className='flex items-center justify-between gap-4 border-b border-border/40 py-1.5 text-xs last:border-b-0'>
      <span className='text-muted-foreground'>{label}</span>
      <span className='font-medium text-right text-foreground'>{value ?? '—'}</span>
    </div>
  );
}

function SubjectPropertyCard({ property }: { property?: AvmSubjectProperty | null }) {
  if (!property) return null;
  return (
    <div className='rounded-lg border border-border/70 bg-card p-4'>
      <div className='flex flex-wrap items-start justify-between gap-2 mb-3'>
        <div>
          <p className='text-xs font-semibold uppercase tracking-wider text-muted-foreground'>
            Subject Property
          </p>
          <h4 className='text-sm font-semibold text-foreground mt-0.5'>
            {property.formattedAddress || 'Unknown Address'}
          </h4>
        </div>
        {property.propertyType && <Badge variant='secondary'>{property.propertyType}</Badge>}
      </div>
      <div className='grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs'>
        <div>
          <span className='text-muted-foreground block'>Beds / Baths</span>
          <span className='font-semibold'>
            {property.bedrooms ?? '—'} bd / {property.bathrooms ?? '—'} ba
          </span>
        </div>
        <div>
          <span className='text-muted-foreground block'>Square Footage</span>
          <span className='font-semibold'>{fmtNumber(property.squareFootage, ' sqft')}</span>
        </div>
        <div>
          <span className='text-muted-foreground block'>Lot Size / Built</span>
          <span className='font-semibold'>
            {fmtNumber(property.lotSize, ' sqft')} · {property.yearBuilt ?? '—'}
          </span>
        </div>
        <div>
          <span className='text-muted-foreground block'>Last Sale</span>
          <span className='font-semibold'>
            {property.lastSalePrice ? fmtCurrency(property.lastSalePrice) : '—'}
            {property.lastSaleDate ? ` (${fmtDate(property.lastSaleDate)})` : ''}
          </span>
        </div>
      </div>
    </div>
  );
}

function ComparablesTable({
  comparables,
  priceLabel,
}: {
  comparables?: AvmComparable[] | null;
  priceLabel: string;
}) {
  if (!comparables || comparables.length === 0) {
    return (
      <p className='text-xs text-muted-foreground py-3'>No comparable properties returned.</p>
    );
  }

  return (
    <div className='rounded-lg border border-border/70 overflow-hidden'>
      <div className='bg-muted/40 px-3 py-2 border-b border-border/60 flex items-center justify-between'>
        <span className='text-xs font-semibold uppercase tracking-wider text-muted-foreground'>
          Comparable Properties ({comparables.length})
        </span>
      </div>
      <div className='overflow-x-auto'>
        <table className='w-full text-xs text-left'>
          <thead className='bg-muted/20 text-muted-foreground border-b border-border/60'>
            <tr>
              <th className='px-3 py-2 font-medium'>Address</th>
              <th className='px-3 py-2 font-medium'>{priceLabel}</th>
              <th className='px-3 py-2 font-medium'>Beds/Baths</th>
              <th className='px-3 py-2 font-medium'>Sq Ft</th>
              <th className='px-3 py-2 font-medium'>Status</th>
              <th className='px-3 py-2 font-medium'>DOM</th>
              <th className='px-3 py-2 font-medium'>Distance</th>
              <th className='px-3 py-2 font-medium'>Match</th>
            </tr>
          </thead>
          <tbody className='divide-y divide-border/40'>
            {comparables.map((comp, idx) => (
              <tr key={comp.id || idx} className='hover:bg-muted/20'>
                <td className='px-3 py-2 font-medium text-foreground max-w-[220px] truncate' title={comp.formattedAddress || ''}>
                  {comp.formattedAddress || '—'}
                </td>
                <td className='px-3 py-2 font-semibold tabular-nums'>{fmtCurrency(comp.price)}</td>
                <td className='px-3 py-2 tabular-nums'>
                  {comp.bedrooms ?? '—'} / {comp.bathrooms ?? '—'}
                </td>
                <td className='px-3 py-2 tabular-nums'>{fmtNumber(comp.squareFootage)}</td>
                <td className='px-3 py-2'>
                  <Badge
                    variant={comp.status === 'Active' ? 'default' : 'secondary'}
                    className='text-[10px]'
                  >
                    {comp.status || '—'}
                  </Badge>
                </td>
                <td className='px-3 py-2 tabular-nums'>{comp.daysOnMarket ?? '—'}</td>
                <td className='px-3 py-2 tabular-nums'>
                  {comp.distance != null ? `${comp.distance.toFixed(2)} mi` : '—'}
                </td>
                <td className='px-3 py-2 tabular-nums'>
                  {comp.correlation != null ? `${(comp.correlation * 100).toFixed(1)}%` : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function PropertyRecordsResponseView({ records }: { records: PropertyRecord[] }) {
  if (!records || records.length === 0) {
    return (
      <div className='rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground'>
        No property records were found for that search.
      </div>
    );
  }

  return (
    <div className='space-y-5'>
      {records.map((rec, idx) => {
        const taxesByYear = new Map(
          (rec.propertyTaxes || []).map((t) => [t.year, t.total])
        );
        const assessmentRows = [...(rec.taxAssessments || [])].sort(
          (a, b) => (b.year || 0) - (a.year || 0)
        );
        const historyRows = [...(rec.history || [])].sort((a, b) =>
          String(b.dateKey || b.date || '').localeCompare(String(a.dateKey || a.date || ''))
        );

        const featureBadges: string[] = [];
        const f = rec.features;
        if (f) {
          if (f.architectureType) featureBadges.push(f.architectureType);
          if (f.cooling) featureBadges.push(`Cooling: ${f.coolingType || 'Yes'}`);
          if (f.heating) featureBadges.push(`Heating: ${f.heatingType || 'Yes'}`);
          if (f.garage)
            featureBadges.push(
              `Garage: ${f.garageSpaces ? `${f.garageSpaces}-car` : f.garageType || 'Yes'}`
            );
          if (f.pool) featureBadges.push(`Pool: ${f.poolType || 'Yes'}`);
          if (f.fireplace) featureBadges.push(`Fireplace: ${f.fireplaceType || 'Yes'}`);
          if (f.roofType) featureBadges.push(`Roof: ${f.roofType}`);
          if (f.foundationType) featureBadges.push(`Foundation: ${f.foundationType}`);
          if (f.exteriorType) featureBadges.push(`Exterior: ${f.exteriorType}`);
          if (f.floorCount) featureBadges.push(`${f.floorCount} Floor${f.floorCount > 1 ? 's' : ''}`);
          if (f.roomCount) featureBadges.push(`${f.roomCount} Rooms`);
          if (f.viewType) featureBadges.push(`View: ${f.viewType}`);
        }

        return (
          <div key={rec.id || idx} className='space-y-4 rounded-xl border border-border/70 bg-card p-4'>
            <div className='flex flex-wrap items-start justify-between gap-2'>
              <div>
                <h4 className='text-base font-bold text-foreground'>
                  {rec.formattedAddress || 'Property Record'}
                </h4>
                <p className='text-xs text-muted-foreground mt-0.5'>
                  {[rec.county ? `${rec.county} County` : null, rec.subdivision, rec.zoning ? `Zoning: ${rec.zoning}` : null]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>
              <div className='flex flex-wrap gap-1.5'>
                {rec.propertyType && <Badge variant='secondary'>{rec.propertyType}</Badge>}
                {rec.ownerOccupied != null && (
                  <Badge variant={rec.ownerOccupied ? 'default' : 'outline'}>
                    {rec.ownerOccupied ? 'Owner Occupied' : 'Non-Owner Occupied'}
                  </Badge>
                )}
              </div>
            </div>

            <div className='grid grid-cols-2 sm:grid-cols-4 gap-3'>
              <StatTile
                label='Beds / Baths'
                value={`${rec.bedrooms ?? '—'} / ${rec.bathrooms ?? '—'}`}
              />
              <StatTile label='Living Area' value={fmtNumber(rec.squareFootage, ' sqft')} />
              <StatTile
                label='Lot / Year Built'
                value={`${rec.yearBuilt ?? '—'}`}
                sub={rec.lotSize ? `${fmtNumber(rec.lotSize)} sqft lot` : undefined}
              />
              <StatTile
                label='HOA / Last Sale'
                value={rec.hoa?.fee != null ? `${fmtCurrency(rec.hoa.fee)}/mo` : 'No HOA'}
                sub={rec.lastSaleDate ? `Sold ${fmtDate(rec.lastSaleDate)}` : undefined}
              />
            </div>

            <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
              <div className='rounded-lg border border-border/60 p-3'>
                <p className='text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2'>
                  Parcel & Identification
                </p>
                <InfoRow label='Assessor ID' value={rec.assessorID} />
                <InfoRow label='Legal Description' value={rec.legalDescription} />
                <InfoRow label='Last Sale Date' value={fmtDate(rec.lastSaleDate)} />
                <InfoRow
                  label='Last Sale Price'
                  value={rec.lastSalePrice != null ? fmtCurrency(rec.lastSalePrice) : '—'}
                />
                <InfoRow
                  label='Coordinates'
                  value={
                    rec.latitude != null && rec.longitude != null
                      ? `${rec.latitude.toFixed(5)}, ${rec.longitude.toFixed(5)}`
                      : '—'
                  }
                />
              </div>

              <div className='rounded-lg border border-border/60 p-3'>
                <p className='text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2'>
                  Ownership
                </p>
                <InfoRow label='Owner(s)' value={rec.owner?.names?.join(', ') || '—'} />
                <InfoRow label='Owner Type' value={rec.owner?.type} />
                <InfoRow
                  label='Mailing Address'
                  value={rec.owner?.mailingAddress?.formattedAddress}
                />
              </div>
            </div>

            {featureBadges.length > 0 && (
              <div>
                <p className='text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2'>
                  Features
                </p>
                <div className='flex flex-wrap gap-1.5'>
                  {featureBadges.map((feat) => (
                    <Badge key={feat} variant='outline' className='text-xs font-normal'>
                      {feat}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {historyRows.length > 0 && (
              <div className='rounded-lg border border-border/60 overflow-hidden'>
                <div className='bg-muted/40 px-3 py-2 border-b border-border/60 text-xs font-semibold uppercase tracking-wider text-muted-foreground'>
                  Sale History ({historyRows.length})
                </div>
                <table className='w-full text-xs text-left'>
                  <thead className='bg-muted/20 text-muted-foreground border-b border-border/60'>
                    <tr>
                      <th className='px-3 py-1.5 font-medium'>Date</th>
                      <th className='px-3 py-1.5 font-medium'>Event</th>
                      <th className='px-3 py-1.5 font-medium'>Price</th>
                    </tr>
                  </thead>
                  <tbody className='divide-y divide-border/40'>
                    {historyRows.map((h, i) => (
                      <tr key={h.dateKey || i}>
                        <td className='px-3 py-1.5 tabular-nums'>{fmtDate(h.date || h.dateKey)}</td>
                        <td className='px-3 py-1.5'>{h.event || '—'}</td>
                        <td className='px-3 py-1.5 font-medium tabular-nums'>
                          {fmtCurrency(h.price)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {assessmentRows.length > 0 && (
              <div className='rounded-lg border border-border/60 overflow-hidden'>
                <div className='bg-muted/40 px-3 py-2 border-b border-border/60 text-xs font-semibold uppercase tracking-wider text-muted-foreground'>
                  Tax Assessments & Property Taxes
                </div>
                <div className='overflow-x-auto max-h-56 overflow-y-auto'>
                  <table className='w-full text-xs text-left'>
                    <thead className='bg-muted/20 text-muted-foreground border-b border-border/60 sticky top-0'>
                      <tr>
                        <th className='px-3 py-1.5 font-medium'>Year</th>
                        <th className='px-3 py-1.5 font-medium'>Total Assessed</th>
                        <th className='px-3 py-1.5 font-medium'>Land</th>
                        <th className='px-3 py-1.5 font-medium'>Improvements</th>
                        <th className='px-3 py-1.5 font-medium'>Property Tax</th>
                      </tr>
                    </thead>
                    <tbody className='divide-y divide-border/40'>
                      {assessmentRows.map((row, i) => (
                        <tr key={row.year ?? i}>
                          <td className='px-3 py-1.5 font-medium tabular-nums'>{row.year ?? '—'}</td>
                          <td className='px-3 py-1.5 tabular-nums'>{fmtCurrency(row.value)}</td>
                          <td className='px-3 py-1.5 tabular-nums'>{fmtCurrency(row.land)}</td>
                          <td className='px-3 py-1.5 tabular-nums'>
                            {fmtCurrency(row.improvements)}
                          </td>
                          <td className='px-3 py-1.5 font-semibold tabular-nums'>
                            {fmtCurrency(taxesByYear.get(row.year) ?? null)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function RentEstimateResponseView({ data }: { data: RentEstimate }) {
  return (
    <div className='space-y-4'>
      <div className='grid grid-cols-1 sm:grid-cols-3 gap-3'>
        <StatTile
          label='Estimated Monthly Rent'
          value={fmtCurrency(data.rent)}
          sub='Long-term AVM estimate'
        />
        <StatTile label='Rent Range Low' value={fmtCurrency(data.rentRangeLow)} />
        <StatTile label='Rent Range High' value={fmtCurrency(data.rentRangeHigh)} />
      </div>

      <SubjectPropertyCard property={data.subjectProperty} />
      <ComparablesTable comparables={data.comparables} priceLabel='Rent' />
    </div>
  );
}

export function ValueEstimateResponseView({ data }: { data: ValueEstimate }) {
  return (
    <div className='space-y-4'>
      <div className='grid grid-cols-1 sm:grid-cols-3 gap-3'>
        <StatTile
          label='Estimated Market Value'
          value={fmtCurrency(data.price)}
          sub='AVM valuation'
        />
        <StatTile label='Value Range Low' value={fmtCurrency(data.priceRangeLow)} />
        <StatTile label='Value Range High' value={fmtCurrency(data.priceRangeHigh)} />
      </div>

      <SubjectPropertyCard property={data.subjectProperty} />
      <ComparablesTable comparables={data.comparables} priceLabel='Price' />
    </div>
  );
}

export function MarketStatisticsResponseView({ data }: { data: MarketStatistics }) {
  const defaultTab = data.saleData ? 'sale' : 'rental';
  const [sectionTab, setSectionTab] = useState(defaultTab);

  return (
    <div className='space-y-4'>
      <div className='flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/70 bg-muted/20 px-4 py-2.5'>
        <div>
          <span className='text-xs text-muted-foreground uppercase tracking-wider font-semibold'>
            ZIP Code Market Report
          </span>
          <h4 className='text-base font-bold text-foreground'>{data.zipCode || data.id}</h4>
        </div>
        <div className='text-xs text-muted-foreground'>
          Updated:{' '}
          <span className='font-medium text-foreground'>
            {fmtDate(data.saleData?.lastUpdatedDate || data.rentalData?.lastUpdatedDate)}
          </span>
        </div>
      </div>

      <Tabs value={sectionTab} onValueChange={setSectionTab} className='w-full'>
        <TabsList className='grid w-full grid-cols-2'>
          <TabsTrigger value='sale' disabled={!data.saleData}>
            Sale Market Data
          </TabsTrigger>
          <TabsTrigger value='rental' disabled={!data.rentalData}>
            Rental Market Data
          </TabsTrigger>
        </TabsList>

        {data.saleData && (
          <TabsContent value='sale' className='space-y-4 mt-4'>
            <div className='grid grid-cols-2 sm:grid-cols-4 gap-3'>
              <StatTile
                label='Average Price'
                value={fmtCurrency(data.saleData.averagePrice)}
                sub={`Median: ${fmtCurrency(data.saleData.medianPrice)}`}
              />
              <StatTile
                label='Avg Price / Sq Ft'
                value={fmtCurrency(data.saleData.averagePricePerSquareFoot, true)}
                sub={`Median: ${fmtCurrency(data.saleData.medianPricePerSquareFoot, true)}`}
              />
              <StatTile
                label='Avg Days on Market'
                value={
                  data.saleData.averageDaysOnMarket != null
                    ? `${Math.round(data.saleData.averageDaysOnMarket)} days`
                    : '—'
                }
                sub={`Median: ${data.saleData.medianDaysOnMarket ?? '—'} days`}
              />
              <StatTile
                label='Total Listings'
                value={fmtNumber(data.saleData.totalListings)}
                sub={`New: ${fmtNumber(data.saleData.newListings)}`}
              />
            </div>

            {data.saleData.dataByPropertyType && data.saleData.dataByPropertyType.length > 0 && (
              <div className='rounded-lg border border-border/60 overflow-hidden'>
                <div className='bg-muted/40 px-3 py-2 border-b border-border/60 text-xs font-semibold uppercase tracking-wider text-muted-foreground'>
                  Sales by Property Type
                </div>
                <div className='overflow-x-auto'>
                  <table className='w-full text-xs text-left'>
                    <thead className='bg-muted/20 text-muted-foreground border-b border-border/60'>
                      <tr>
                        <th className='px-3 py-1.5 font-medium'>Type</th>
                        <th className='px-3 py-1.5 font-medium'>Avg Price</th>
                        <th className='px-3 py-1.5 font-medium'>Median Price</th>
                        <th className='px-3 py-1.5 font-medium'>Avg $/SqFt</th>
                        <th className='px-3 py-1.5 font-medium'>Avg DOM</th>
                        <th className='px-3 py-1.5 font-medium'>Listings</th>
                      </tr>
                    </thead>
                    <tbody className='divide-y divide-border/40'>
                      {data.saleData.dataByPropertyType.map((row, i) => (
                        <tr key={row.propertyType || i}>
                          <td className='px-3 py-1.5 font-medium'>{row.propertyType || '—'}</td>
                          <td className='px-3 py-1.5 tabular-nums'>{fmtCurrency(row.averagePrice)}</td>
                          <td className='px-3 py-1.5 tabular-nums'>{fmtCurrency(row.medianPrice)}</td>
                          <td className='px-3 py-1.5 tabular-nums'>
                            {fmtCurrency(row.averagePricePerSquareFoot, true)}
                          </td>
                          <td className='px-3 py-1.5 tabular-nums'>
                            {row.averageDaysOnMarket != null
                              ? row.averageDaysOnMarket.toFixed(1)
                              : '—'}
                          </td>
                          <td className='px-3 py-1.5 tabular-nums'>
                            {fmtNumber(row.totalListings)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {data.saleData.dataByBedrooms && data.saleData.dataByBedrooms.length > 0 && (
              <div className='rounded-lg border border-border/60 overflow-hidden'>
                <div className='bg-muted/40 px-3 py-2 border-b border-border/60 text-xs font-semibold uppercase tracking-wider text-muted-foreground'>
                  Sales by Bedrooms
                </div>
                <div className='overflow-x-auto'>
                  <table className='w-full text-xs text-left'>
                    <thead className='bg-muted/20 text-muted-foreground border-b border-border/60'>
                      <tr>
                        <th className='px-3 py-1.5 font-medium'>Beds</th>
                        <th className='px-3 py-1.5 font-medium'>Avg Price</th>
                        <th className='px-3 py-1.5 font-medium'>Median Price</th>
                        <th className='px-3 py-1.5 font-medium'>Avg Sq Ft</th>
                        <th className='px-3 py-1.5 font-medium'>Avg DOM</th>
                        <th className='px-3 py-1.5 font-medium'>Listings</th>
                      </tr>
                    </thead>
                    <tbody className='divide-y divide-border/40'>
                      {data.saleData.dataByBedrooms.map((row, i) => (
                        <tr key={row.bedrooms ?? i}>
                          <td className='px-3 py-1.5 font-medium'>
                            {row.bedrooms === 0 ? 'Studio' : `${row.bedrooms} bd`}
                          </td>
                          <td className='px-3 py-1.5 tabular-nums'>{fmtCurrency(row.averagePrice)}</td>
                          <td className='px-3 py-1.5 tabular-nums'>{fmtCurrency(row.medianPrice)}</td>
                          <td className='px-3 py-1.5 tabular-nums'>
                            {fmtNumber(row.averageSquareFootage)}
                          </td>
                          <td className='px-3 py-1.5 tabular-nums'>
                            {row.averageDaysOnMarket != null
                              ? row.averageDaysOnMarket.toFixed(1)
                              : '—'}
                          </td>
                          <td className='px-3 py-1.5 tabular-nums'>
                            {fmtNumber(row.totalListings)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {data.saleData.history && data.saleData.history.length > 0 && (
              <div className='rounded-lg border border-border/60 overflow-hidden'>
                <div className='bg-muted/40 px-3 py-2 border-b border-border/60 text-xs font-semibold uppercase tracking-wider text-muted-foreground'>
                  Monthly Sale History
                </div>
                <div className='overflow-x-auto'>
                  <table className='w-full text-xs text-left'>
                    <thead className='bg-muted/20 text-muted-foreground border-b border-border/60'>
                      <tr>
                        <th className='px-3 py-1.5 font-medium'>Month</th>
                        <th className='px-3 py-1.5 font-medium'>Avg Price</th>
                        <th className='px-3 py-1.5 font-medium'>Median Price</th>
                        <th className='px-3 py-1.5 font-medium'>Avg $/SqFt</th>
                        <th className='px-3 py-1.5 font-medium'>Avg DOM</th>
                        <th className='px-3 py-1.5 font-medium'>New / Total</th>
                      </tr>
                    </thead>
                    <tbody className='divide-y divide-border/40'>
                      {data.saleData.history.map((row, i) => (
                        <tr key={row.monthKey || i}>
                          <td className='px-3 py-1.5 font-medium tabular-nums'>
                            {row.monthKey || fmtDate(row.date)}
                          </td>
                          <td className='px-3 py-1.5 tabular-nums'>{fmtCurrency(row.averagePrice)}</td>
                          <td className='px-3 py-1.5 tabular-nums'>{fmtCurrency(row.medianPrice)}</td>
                          <td className='px-3 py-1.5 tabular-nums'>
                            {fmtCurrency(row.averagePricePerSquareFoot, true)}
                          </td>
                          <td className='px-3 py-1.5 tabular-nums'>
                            {row.averageDaysOnMarket != null
                              ? row.averageDaysOnMarket.toFixed(1)
                              : '—'}
                          </td>
                          <td className='px-3 py-1.5 tabular-nums'>
                            {fmtNumber(row.newListings)} / {fmtNumber(row.totalListings)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </TabsContent>
        )}

        {data.rentalData && (
          <TabsContent value='rental' className='space-y-4 mt-4'>
            <div className='grid grid-cols-2 sm:grid-cols-4 gap-3'>
              <StatTile
                label='Average Rent'
                value={fmtCurrency(data.rentalData.averageRent)}
                sub={`Median: ${fmtCurrency(data.rentalData.medianRent)}`}
              />
              <StatTile
                label='Avg Rent / Sq Ft'
                value={fmtCurrency(data.rentalData.averageRentPerSquareFoot, true)}
                sub={`Median: ${fmtCurrency(data.rentalData.medianRentPerSquareFoot, true)}`}
              />
              <StatTile
                label='Avg Days on Market'
                value={
                  data.rentalData.averageDaysOnMarket != null
                    ? `${Math.round(data.rentalData.averageDaysOnMarket)} days`
                    : '—'
                }
                sub={`Median: ${data.rentalData.medianDaysOnMarket ?? '—'} days`}
              />
              <StatTile
                label='Total Listings'
                value={fmtNumber(data.rentalData.totalListings)}
                sub={`New: ${fmtNumber(data.rentalData.newListings)}`}
              />
            </div>

            {data.rentalData.dataByPropertyType &&
              data.rentalData.dataByPropertyType.length > 0 && (
                <div className='rounded-lg border border-border/60 overflow-hidden'>
                  <div className='bg-muted/40 px-3 py-2 border-b border-border/60 text-xs font-semibold uppercase tracking-wider text-muted-foreground'>
                    Rentals by Property Type
                  </div>
                  <div className='overflow-x-auto'>
                    <table className='w-full text-xs text-left'>
                      <thead className='bg-muted/20 text-muted-foreground border-b border-border/60'>
                        <tr>
                          <th className='px-3 py-1.5 font-medium'>Type</th>
                          <th className='px-3 py-1.5 font-medium'>Avg Rent</th>
                          <th className='px-3 py-1.5 font-medium'>Median Rent</th>
                          <th className='px-3 py-1.5 font-medium'>Avg $/SqFt</th>
                          <th className='px-3 py-1.5 font-medium'>Avg DOM</th>
                          <th className='px-3 py-1.5 font-medium'>Listings</th>
                        </tr>
                      </thead>
                      <tbody className='divide-y divide-border/40'>
                        {data.rentalData.dataByPropertyType.map((row, i) => (
                          <tr key={row.propertyType || i}>
                            <td className='px-3 py-1.5 font-medium'>{row.propertyType || '—'}</td>
                            <td className='px-3 py-1.5 tabular-nums'>
                              {fmtCurrency(row.averageRent)}
                            </td>
                            <td className='px-3 py-1.5 tabular-nums'>
                              {fmtCurrency(row.medianRent)}
                            </td>
                            <td className='px-3 py-1.5 tabular-nums'>
                              {fmtCurrency(row.averageRentPerSquareFoot, true)}
                            </td>
                            <td className='px-3 py-1.5 tabular-nums'>
                              {row.averageDaysOnMarket != null
                                ? row.averageDaysOnMarket.toFixed(1)
                                : '—'}
                            </td>
                            <td className='px-3 py-1.5 tabular-nums'>
                              {fmtNumber(row.totalListings)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

            {data.rentalData.dataByBedrooms && data.rentalData.dataByBedrooms.length > 0 && (
              <div className='rounded-lg border border-border/60 overflow-hidden'>
                <div className='bg-muted/40 px-3 py-2 border-b border-border/60 text-xs font-semibold uppercase tracking-wider text-muted-foreground'>
                  Rentals by Bedrooms
                </div>
                <div className='overflow-x-auto'>
                  <table className='w-full text-xs text-left'>
                    <thead className='bg-muted/20 text-muted-foreground border-b border-border/60'>
                      <tr>
                        <th className='px-3 py-1.5 font-medium'>Beds</th>
                        <th className='px-3 py-1.5 font-medium'>Avg Rent</th>
                        <th className='px-3 py-1.5 font-medium'>Median Rent</th>
                        <th className='px-3 py-1.5 font-medium'>Avg Sq Ft</th>
                        <th className='px-3 py-1.5 font-medium'>Avg DOM</th>
                        <th className='px-3 py-1.5 font-medium'>Listings</th>
                      </tr>
                    </thead>
                    <tbody className='divide-y divide-border/40'>
                      {data.rentalData.dataByBedrooms.map((row, i) => (
                        <tr key={row.bedrooms ?? i}>
                          <td className='px-3 py-1.5 font-medium'>
                            {row.bedrooms === 0 ? 'Studio' : `${row.bedrooms} bd`}
                          </td>
                          <td className='px-3 py-1.5 tabular-nums'>{fmtCurrency(row.averageRent)}</td>
                          <td className='px-3 py-1.5 tabular-nums'>{fmtCurrency(row.medianRent)}</td>
                          <td className='px-3 py-1.5 tabular-nums'>
                            {fmtNumber(row.averageSquareFootage)}
                          </td>
                          <td className='px-3 py-1.5 tabular-nums'>
                            {row.averageDaysOnMarket != null
                              ? row.averageDaysOnMarket.toFixed(1)
                              : '—'}
                          </td>
                          <td className='px-3 py-1.5 tabular-nums'>
                            {fmtNumber(row.totalListings)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {data.rentalData.history && data.rentalData.history.length > 0 && (
              <div className='rounded-lg border border-border/60 overflow-hidden'>
                <div className='bg-muted/40 px-3 py-2 border-b border-border/60 text-xs font-semibold uppercase tracking-wider text-muted-foreground'>
                  Monthly Rental History
                </div>
                <div className='overflow-x-auto'>
                  <table className='w-full text-xs text-left'>
                    <thead className='bg-muted/20 text-muted-foreground border-b border-border/60'>
                      <tr>
                        <th className='px-3 py-1.5 font-medium'>Month</th>
                        <th className='px-3 py-1.5 font-medium'>Avg Rent</th>
                        <th className='px-3 py-1.5 font-medium'>Median Rent</th>
                        <th className='px-3 py-1.5 font-medium'>Avg $/SqFt</th>
                        <th className='px-3 py-1.5 font-medium'>Avg DOM</th>
                        <th className='px-3 py-1.5 font-medium'>New / Total</th>
                      </tr>
                    </thead>
                    <tbody className='divide-y divide-border/40'>
                      {data.rentalData.history.map((row, i) => (
                        <tr key={row.monthKey || i}>
                          <td className='px-3 py-1.5 font-medium tabular-nums'>
                            {row.monthKey || fmtDate(row.date)}
                          </td>
                          <td className='px-3 py-1.5 tabular-nums'>{fmtCurrency(row.averageRent)}</td>
                          <td className='px-3 py-1.5 tabular-nums'>{fmtCurrency(row.medianRent)}</td>
                          <td className='px-3 py-1.5 tabular-nums'>
                            {fmtCurrency(row.averageRentPerSquareFoot, true)}
                          </td>
                          <td className='px-3 py-1.5 tabular-nums'>
                            {row.averageDaysOnMarket != null
                              ? row.averageDaysOnMarket.toFixed(1)
                              : '—'}
                          </td>
                          <td className='px-3 py-1.5 tabular-nums'>
                            {fmtNumber(row.newListings)} / {fmtNumber(row.totalListings)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
