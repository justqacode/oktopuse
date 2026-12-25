export type Expenses = {
  id: string;
  propertyID?: string;
  propertyName?: string;
  propertyAddress?: string;
  date: string;
  category: string;
  vendor?: string;
  description?: string;
  amount: string;
  rawAmount?: number;
  status: 'paid' | 'pending' | 'reimbursed' | 'overdue';
  receiptUrl?: string | null;
  receiptName?: string | null;
  receiptMimeType?: string | null;
};

export type Properties = {
  id: number;
  name: string;
  description?: string;
  date: string;
  images?: string;
  propertyType: string;
  amount: string;
  address: string;
};

export type Messages = {
  id: number;
  from: string;
  subject: string;
  date: string;
  status: 'sent' | 'received' | 'pending';
};

export type TenantRequest = {
  id: number;
  date: string;
  property: string;
  tenant: string;
  category: string;
  status: 'pending' | 'in-progress' | 'completed' | 'rejected';
  description: string;
};

export type ManagerRequest = {
  id: number;
  date: string;
  property: any;
  tenant: string;
  category: string;
  status: 'pending' | 'in-progress' | 'completed' | 'rejected';
  maintenanceId: string;
  propertyDetails: {
    name: string;
    propertyType: string;
    address: {
      street: string;
      city: string;
      state: string;
      zip: string;
    };
  };
};

export type LandlordRequest = {
  id: number;
  date: string;
  property: string;
  description: string;
  category: string;
  status: 'pending' | 'in-progress' | 'completed' | 'rejected';
};

export type LandlordRentHistory = {
  id: string;
  date: string;
  amount: string;
  note: string;
  paymentRef: string;
  status: string;
  statement: string;
};

export type PaymentHistoryManager = {
  id: string | number;
  paymentRef: string;
  date: string;
  amountReceived: string;
  note: string;
  status: string;
  docLink: string | string[];
};

export type UserAdmin = {
  userName: string;
  email: string;
  role: 'Admin' | 'PM' | 'Landlord' | 'Tenant';
  accountStatus: 'Active' | 'Suspended' | 'Pending Verification' | 'Not Verified';
  registerdDate: string;
  lastLogin: string;
  verified: boolean;
};
