import { gql } from '@apollo/client';

export type UtilityToolId =
  | 'property-records'
  | 'rent-estimate'
  | 'value-estimate'
  | 'market-statistics';

export interface PropertyRecordHoa {
  fee?: number | null;
}

export interface PropertyRecordFeatures {
  architectureType?: string | null;
  cooling?: boolean | null;
  coolingType?: string | null;
  exteriorType?: string | null;
  fireplace?: boolean | null;
  fireplaceType?: string | null;
  floorCount?: number | null;
  foundationType?: string | null;
  garage?: boolean | null;
  garageSpaces?: number | null;
  garageType?: string | null;
  heating?: boolean | null;
  heatingType?: string | null;
  pool?: boolean | null;
  poolType?: string | null;
  roofType?: string | null;
  roomCount?: number | null;
  unitCount?: number | null;
  viewType?: string | null;
}

export interface PropertyTaxAssessment {
  year?: number | null;
  value?: number | null;
  land?: number | null;
  improvements?: number | null;
}

export interface PropertyTax {
  year?: number | null;
  total?: number | null;
}

export interface PropertyHistoryEvent {
  dateKey?: string | null;
  event?: string | null;
  date?: string | null;
  price?: number | null;
}

export interface PropertyMailingAddress {
  id?: string | null;
  formattedAddress?: string | null;
  addressLine1?: string | null;
  addressLine2?: string | null;
  city?: string | null;
  state?: string | null;
  stateFips?: string | null;
  zipCode?: string | null;
}

export interface PropertyOwner {
  names?: string[] | null;
  type?: string | null;
  mailingAddress?: PropertyMailingAddress | null;
}

export interface PropertyRecord {
  id?: string | null;
  formattedAddress?: string | null;
  addressLine1?: string | null;
  addressLine2?: string | null;
  city?: string | null;
  state?: string | null;
  stateFips?: string | null;
  zipCode?: string | null;
  county?: string | null;
  countyFips?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  propertyType?: string | null;
  bedrooms?: number | null;
  bathrooms?: number | null;
  squareFootage?: number | null;
  lotSize?: number | null;
  yearBuilt?: number | null;
  assessorID?: string | null;
  legalDescription?: string | null;
  subdivision?: string | null;
  zoning?: string | null;
  lastSaleDate?: string | null;
  lastSalePrice?: number | null;
  hoa?: PropertyRecordHoa | null;
  features?: PropertyRecordFeatures | null;
  taxAssessments?: PropertyTaxAssessment[] | null;
  propertyTaxes?: PropertyTax[] | null;
  history?: PropertyHistoryEvent[] | null;
  owner?: PropertyOwner | null;
  ownerOccupied?: boolean | null;
}

export interface AvmSubjectProperty {
  id?: string | null;
  formattedAddress?: string | null;
  addressLine1?: string | null;
  addressLine2?: string | null;
  city?: string | null;
  state?: string | null;
  stateFips?: string | null;
  zipCode?: string | null;
  county?: string | null;
  countyFips?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  propertyType?: string | null;
  bedrooms?: number | null;
  bathrooms?: number | null;
  squareFootage?: number | null;
  lotSize?: number | null;
  yearBuilt?: number | null;
  lastSaleDate?: string | null;
  lastSalePrice?: number | null;
}

export interface AvmComparable {
  id?: string | null;
  formattedAddress?: string | null;
  addressLine1?: string | null;
  addressLine2?: string | null;
  city?: string | null;
  state?: string | null;
  zipCode?: string | null;
  propertyType?: string | null;
  bedrooms?: number | null;
  bathrooms?: number | null;
  squareFootage?: number | null;
  lotSize?: number | null;
  yearBuilt?: number | null;
  status?: string | null;
  price?: number | null;
  listingType?: string | null;
  listedDate?: string | null;
  removedDate?: string | null;
  lastSeenDate?: string | null;
  daysOnMarket?: number | null;
  distance?: number | null;
  daysOld?: number | null;
  correlation?: number | null;
}

export interface RentEstimate {
  rent?: number | null;
  rentRangeLow?: number | null;
  rentRangeHigh?: number | null;
  latitude?: number | null;
  longitude?: number | null;
  subjectProperty?: AvmSubjectProperty | null;
  comparables?: AvmComparable[] | null;
}

export interface ValueEstimate {
  price?: number | null;
  priceRangeLow?: number | null;
  priceRangeHigh?: number | null;
  latitude?: number | null;
  longitude?: number | null;
  subjectProperty?: AvmSubjectProperty | null;
  comparables?: AvmComparable[] | null;
}

export interface MarketSaleStats {
  averagePrice?: number | null;
  medianPrice?: number | null;
  minPrice?: number | null;
  maxPrice?: number | null;
  averagePricePerSquareFoot?: number | null;
  medianPricePerSquareFoot?: number | null;
  minPricePerSquareFoot?: number | null;
  maxPricePerSquareFoot?: number | null;
  averageSquareFootage?: number | null;
  medianSquareFootage?: number | null;
  minSquareFootage?: number | null;
  maxSquareFootage?: number | null;
  averageDaysOnMarket?: number | null;
  medianDaysOnMarket?: number | null;
  minDaysOnMarket?: number | null;
  maxDaysOnMarket?: number | null;
  newListings?: number | null;
  totalListings?: number | null;
}

export interface MarketSaleByPropertyType extends MarketSaleStats {
  propertyType?: string | null;
}

export interface MarketSaleByBedrooms extends MarketSaleStats {
  bedrooms?: number | null;
}

export interface MarketSaleHistoryEntry extends MarketSaleStats {
  monthKey?: string | null;
  date?: string | null;
}

export interface MarketSaleData extends MarketSaleStats {
  lastUpdatedDate?: string | null;
  dataByPropertyType?: MarketSaleByPropertyType[] | null;
  dataByBedrooms?: MarketSaleByBedrooms[] | null;
  history?: MarketSaleHistoryEntry[] | null;
}

export interface MarketRentalStats {
  averageRent?: number | null;
  medianRent?: number | null;
  minRent?: number | null;
  maxRent?: number | null;
  averageRentPerSquareFoot?: number | null;
  medianRentPerSquareFoot?: number | null;
  minRentPerSquareFoot?: number | null;
  maxRentPerSquareFoot?: number | null;
  averageSquareFootage?: number | null;
  medianSquareFootage?: number | null;
  minSquareFootage?: number | null;
  maxSquareFootage?: number | null;
  averageDaysOnMarket?: number | null;
  medianDaysOnMarket?: number | null;
  minDaysOnMarket?: number | null;
  maxDaysOnMarket?: number | null;
  newListings?: number | null;
  totalListings?: number | null;
}

export interface MarketRentalByPropertyType extends MarketRentalStats {
  propertyType?: string | null;
}

export interface MarketRentalByBedrooms extends MarketRentalStats {
  bedrooms?: number | null;
}

export interface MarketRentalHistoryEntry extends MarketRentalStats {
  monthKey?: string | null;
  date?: string | null;
}

export interface MarketRentalData extends MarketRentalStats {
  lastUpdatedDate?: string | null;
  dataByPropertyType?: MarketRentalByPropertyType[] | null;
  dataByBedrooms?: MarketRentalByBedrooms[] | null;
  history?: MarketRentalHistoryEntry[] | null;
}

export interface MarketStatistics {
  id?: string | null;
  zipCode?: string | null;
  saleData?: MarketSaleData | null;
  rentalData?: MarketRentalData | null;
}

export const GET_PROPERTY_RECORDS = gql`
  query GetPropertyRecords(
    $address: String
    $city: String
    $state: String
    $zipCode: String
    $limit: Int
  ) {
    getPropertyRecords(
      address: $address
      city: $city
      state: $state
      zipCode: $zipCode
      limit: $limit
    ) {
      id
      formattedAddress
      addressLine1
      addressLine2
      city
      state
      zipCode
      county
      latitude
      longitude
      propertyType
      bedrooms
      bathrooms
      squareFootage
      lotSize
      yearBuilt
      assessorID
      legalDescription
      subdivision
      zoning
      lastSaleDate
      lastSalePrice
      hoa {
        fee
      }
      features {
        architectureType
        cooling
        coolingType
        exteriorType
        fireplace
        fireplaceType
        floorCount
        foundationType
        garage
        garageSpaces
        garageType
        heating
        heatingType
        pool
        poolType
        roofType
        roomCount
        unitCount
        viewType
      }
      taxAssessments {
        year
        value
        land
        improvements
      }
      propertyTaxes {
        year
        total
      }
      history {
        dateKey
        event
        date
        price
      }
      owner {
        names
        type
        mailingAddress {
          formattedAddress
          city
          state
          zipCode
        }
      }
      ownerOccupied
    }
  }
`;

export const GET_RENT_ESTIMATE = gql`
  query GetRentEstimate(
    $address: String
    $propertyType: String
    $bedrooms: Int
    $bathrooms: Float
    $squareFootage: Int
    $compCount: Int
  ) {
    getRentEstimate(
      address: $address
      propertyType: $propertyType
      bedrooms: $bedrooms
      bathrooms: $bathrooms
      squareFootage: $squareFootage
      compCount: $compCount
    ) {
      rent
      rentRangeLow
      rentRangeHigh
      subjectProperty {
        id
        formattedAddress
        propertyType
        bedrooms
        bathrooms
        squareFootage
        lotSize
        yearBuilt
        lastSaleDate
        lastSalePrice
      }
      comparables {
        id
        formattedAddress
        propertyType
        bedrooms
        bathrooms
        squareFootage
        lotSize
        yearBuilt
        status
        price
        listingType
        listedDate
        removedDate
        daysOnMarket
        distance
        daysOld
        correlation
      }
    }
  }
`;

export const GET_VALUE_ESTIMATE = gql`
  query GetValueEstimate(
    $address: String
    $propertyType: String
    $bedrooms: Int
    $bathrooms: Float
    $squareFootage: Int
    $compCount: Int
  ) {
    getValueEstimate(
      address: $address
      propertyType: $propertyType
      bedrooms: $bedrooms
      bathrooms: $bathrooms
      squareFootage: $squareFootage
      compCount: $compCount
    ) {
      price
      priceRangeLow
      priceRangeHigh
      subjectProperty {
        id
        formattedAddress
        propertyType
        bedrooms
        bathrooms
        squareFootage
        lotSize
        yearBuilt
        lastSaleDate
        lastSalePrice
      }
      comparables {
        id
        formattedAddress
        propertyType
        bedrooms
        bathrooms
        squareFootage
        lotSize
        yearBuilt
        status
        price
        listingType
        listedDate
        removedDate
        daysOnMarket
        distance
        daysOld
        correlation
      }
    }
  }
`;

export const GET_MARKET_STATISTICS = gql`
  query GetMarketStatistics($zipCode: String!, $dataType: String, $historyRange: Int) {
    getMarketStatistics(zipCode: $zipCode, dataType: $dataType, historyRange: $historyRange) {
      id
      zipCode
      saleData {
        lastUpdatedDate
        averagePrice
        medianPrice
        minPrice
        maxPrice
        averagePricePerSquareFoot
        medianPricePerSquareFoot
        minPricePerSquareFoot
        maxPricePerSquareFoot
        averageSquareFootage
        medianSquareFootage
        averageDaysOnMarket
        medianDaysOnMarket
        newListings
        totalListings
        dataByPropertyType {
          propertyType
          averagePrice
          medianPrice
          averagePricePerSquareFoot
          averageSquareFootage
          averageDaysOnMarket
          newListings
          totalListings
        }
        dataByBedrooms {
          bedrooms
          averagePrice
          medianPrice
          averagePricePerSquareFoot
          averageSquareFootage
          averageDaysOnMarket
          newListings
          totalListings
        }
        history {
          monthKey
          date
          averagePrice
          medianPrice
          averagePricePerSquareFoot
          averageDaysOnMarket
          newListings
          totalListings
        }
      }
      rentalData {
        lastUpdatedDate
        averageRent
        medianRent
        minRent
        maxRent
        averageRentPerSquareFoot
        medianRentPerSquareFoot
        minRentPerSquareFoot
        maxRentPerSquareFoot
        averageSquareFootage
        medianSquareFootage
        averageDaysOnMarket
        medianDaysOnMarket
        newListings
        totalListings
        dataByPropertyType {
          propertyType
          averageRent
          medianRent
          averageRentPerSquareFoot
          averageSquareFootage
          averageDaysOnMarket
          newListings
          totalListings
        }
        dataByBedrooms {
          bedrooms
          averageRent
          medianRent
          averageRentPerSquareFoot
          averageSquareFootage
          averageDaysOnMarket
          newListings
          totalListings
        }
        history {
          monthKey
          date
          averageRent
          medianRent
          averageRentPerSquareFoot
          averageDaysOnMarket
          newListings
          totalListings
        }
      }
    }
  }
`;

export const GENERATE_UTILITY_REPORT_PDF = gql`
  mutation GenerateUtilityReportPDF(
    $title: String
    $payloadJson: String!
    $clientTimestamp: String
  ) {
    generateUtilityReportPDF(
      title: $title
      payloadJson: $payloadJson
      clientTimestamp: $clientTimestamp
    ) {
      filename
      pdfBase64
      generatedAt
    }
  }
`;

export function downloadBase64Pdf(base64: string, filename: string) {
  const binaryStr = window.atob(base64);
  const bytes = new Uint8Array(binaryStr.length);
  for (let i = 0; i < binaryStr.length; i++) {
    bytes[i] = binaryStr.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename || 'oktopuse-report.pdf';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
