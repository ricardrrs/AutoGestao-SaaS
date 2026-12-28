/** Tipos do domínio AutoGestão Serviços */

export type UserRole =
  | 'admin'
  | 'manager'
  | 'technician'
  | 'finance'
  | 'requester'
  | 'operator';

export type UserStatus = 'active' | 'inactive' | 'pending';

export type OSStatus =
  | 'pending'
  | 'in_progress'
  | 'waiting_materials'
  | 'completed'
  | 'cancelled';

export type QuoteStatus =
  | 'draft'
  | 'sent'
  | 'approved'
  | 'rejected'
  | 'expired'
  | 'converted';

export interface UserPermissions {
  [key: string]: boolean | undefined;
  dashboard?: boolean;
  workOrders?: boolean;
  dailyReports?: boolean;
  timeSheets?: boolean;
  measurementBulletins?: boolean;
  quotes?: boolean;
  clients?: boolean;
  financial?: boolean;
  services?: boolean;
  contracts?: boolean;
  equipmentTags?: boolean;
  teamMembers?: boolean;
  companies?: boolean;
  users?: boolean;
  settings?: boolean;
  managerialReport?: boolean;
}

export interface SystemUser {
  id: string;
  name: string;
  email: string;
  password?: string;
  phone?: string;
  role: UserRole | string;
  status?: UserStatus | string;
  department?: string;
  companyIds?: string[];
  clientIds?: string[];
  clientId?: string;
  clientRequesterId?: string;
  permissions?: UserPermissions;
  notes?: string;
  createdAt?: string;
  lastLogin?: string;
  tenantId?: string;
  isOwner?: boolean;
  tourCompletedAt?: string;
}

export interface CompanyProfile {
  id?: string;
  name: string;
  legalName?: string;
  document?: string;
  stateRegistration?: string;
  municipalRegistration?: string;
  email?: string;
  phone?: string;
  whatsapp?: string;
  address?: string;
  neighborhood?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  pixKey?: string;
  logoUrl?: string;
  defaultTerms?: string;
  defaultPaymentTerms?: string;
  defaultWarrantyTerms?: string;
  defaultValidityDays?: number;
  defaultTechMethodology?: string;
  defaultTechMaterials?: string;
  defaultTechEquipment?: string;
  defaultTechPremises?: string;
  defaultTechExclusions?: string;
  defaultTechTeam?: string;
  defaultTechSchedule?: string;
  defaultTechQuality?: string;
  defaultTechSafety?: string;
  isDefault?: boolean;
  isActive?: boolean;
  createdAt?: string;
  tenantId?: string;
  [key: string]: unknown;
}

export type Company = CompanyProfile;

export interface Client {
  id: string;
  name: string;
  tradeName?: string;
  document?: string;
  stateRegistration?: string;
  email?: string;
  phone?: string;
  whatsapp?: string;
  address?: string;
  neighborhood?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  contactPerson?: string;
  contactRole?: string;
  segment?: string;
  type?: string;
  companyId?: string;
  assignedUserId?: string;
  requesters?: Array<{ id?: string; name?: string; role?: string; phone?: string; email?: string; department?: string }>;
  createdAt?: string;
  tenantId?: string;
  [key: string]: unknown;
}

export interface ServiceItem {
  id: string;
  code?: string;
  name: string;
  title?: string;
  category?: string;
  itemType?: string;
  description?: string;
  unit?: string;
  unitPrice?: number;
  unitCost?: number;
  defaultPrice?: number;
  costPrice?: number;
  estimatedCost?: number;
  estimatedHours?: number;
  criterionFactor?: number;
  isActive?: boolean;
  technicalSpec?: string;
  applicationMethod?: string;
  thickness?: string;
  density?: string;
  operatingTemp?: string;
  finish?: string;
  norms?: string;
  technicalNotes?: string;
  createdAt?: string;
  tenantId?: string;
  [key: string]: unknown;
}

export interface ContractPriceItem {
  id: string;
  serviceId?: string;
  code?: string;
  description?: string;
  unit?: string;
  unitPrice?: number;
  unitCost?: number;
  category?: string;
  isActive?: boolean;
  [key: string]: unknown;
}

export interface ShiftSchedule {
  id: string;
  name: string;
  entryTime: string;
  exitTime: string;
  breakMinutes?: number;
  overtimePercent?: number;
  weekendPercent?: number;
  holidayPercent?: number;
  nightPercent?: number;
  nightStart?: string;
  nightEnd?: string;
  isActive?: boolean;
  notes?: string;
  tenantId?: string;
  [key: string]: unknown;
}

export interface Contract {
  id: string;
  number?: string;
  contractNumber?: string;
  clientId?: string;
  clientName?: string;
  title?: string;
  startDate?: string;
  endDate?: string;
  status?: string;
  companyId?: string;
  value?: number;
  notes?: string;
  priceItems?: ContractPriceItem[];
  shifts?: ShiftSchedule[];
  createdAt?: string;
  tenantId?: string;
  [key: string]: unknown;
}

export interface QuoteLineItem {
  id: string;
  serviceId?: string;
  code?: string;
  description?: string;
  unit?: string;
  quantity?: number;
  unitPrice?: number;
  unitCost?: number;
  total?: number;
  discount?: number;
  notes?: string;
  [key: string]: unknown;
}

export interface Quote {
  id: string;
  number?: string;
  title?: string;
  clientId?: string;
  clientName?: string;
  companyId?: string;
  status?: QuoteStatus | string;
  items?: QuoteLineItem[];
  subtotal?: number;
  discount?: number;
  total?: number;
  validUntil?: string;
  notes?: string;
  paymentTerms?: string;
  warrantyTerms?: string;
  technicalProposal?: TechnicalProposal;
  contractId?: string;
  contractNumber?: string;
  projectName?: string;
  wbs?: string;
  createdAt?: string;
  tenantId?: string;
  [key: string]: unknown;
}

export interface WorkOrder {
  id: string;
  number?: string;
  title?: string;
  clientId?: string;
  clientName?: string;
  quoteId?: string;
  quoteNumber?: string;
  contractId?: string;
  contractNumber?: string;
  status?: OSStatus | string;
  companyId?: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  priority?: string;
  location?: string;
  notes?: string;
  createdAt?: string;
  tenantId?: string;
  [key: string]: unknown;
}

export interface DailyReport {
  id: string;
  workOrderId?: string;
  workOrderNumber?: string;
  clientId?: string;
  clientName?: string;
  date?: string;
  status?: string;
  weather?: string;
  notes?: string;
  photos?: unknown[];
  labor?: TeamLaborCount[];
  createdAt?: string;
  tenantId?: string;
  [key: string]: unknown;
}

export interface TimeSheetReport {
  id: string;
  title?: string;
  workOrderId?: string;
  workOrderNumber?: string;
  clientId?: string;
  clientName?: string;
  periodStart?: string;
  periodEnd?: string;
  totalHours?: number;
  totalBilledAmount?: number;
  status?: string;
  notes?: string;
  createdAt?: string;
  tenantId?: string;
  [key: string]: unknown;
}

export interface MeasurementBulletin {
  id: string;
  workOrderId?: string;
  workOrderNumber?: string;
  clientId?: string;
  clientName?: string;
  contractNumber?: string;
  bulletinNumber?: string;
  number?: string;
  periodStart?: string;
  periodEnd?: string;
  title?: string;
  items?: unknown[];
  subtotalCurrentPeriod?: number;
  subtotal?: number;
  total?: number;
  retentionPercent?: number;
  retentionAmount?: number;
  taxRetentionPercent?: number;
  taxRetentionAmount?: number;
  netAmountToInvoice?: number;
  status?: string;
  notes?: string;
  requesterId?: string;
  createdAt?: string;
  tenantId?: string;
  [key: string]: unknown;
}

export type TransactionType = 'income' | 'expense' | string;
export type TransactionStatus = 'paid' | 'pending' | string;
export type TransactionCategory =
  | 'servico_os'
  | 'orcamento_sinal'
  | 'insumos_materiais'
  | 'salarios_equipe'
  | 'transporte_combustivel'
  | 'ferramentas_maquinas'
  | 'impostos'
  | 'aluguel_fixo'
  | 'outros'
  | string;

export interface Transaction {
  id: string;
  type?: 'income' | 'expense' | string;
  description?: string;
  amount?: number;
  category?: string;
  date?: string;
  status?: string;
  paymentMethod?: string;
  clientId?: string;
  clientName?: string;
  relatedWorkOrderId?: string;
  /** Vínculo com Boletim de Medição (BM) — origem preferencial de recebimento */
  relatedMeasurementBulletinId?: string;
  notes?: string;
  createdAt?: string;
  tenantId?: string;
  [key: string]: unknown;
}

export interface EquipmentTag {
  id: string;
  clientId?: string;
  clientName?: string;
  code?: string;
  name?: string;
  type?: string;
  location?: string;
  notes?: string;
  isActive?: boolean;
  createdAt?: string;
  tenantId?: string;
  [key: string]: unknown;
}

export interface LaunchAsset {
  id: string;
  tagId?: string;
  tagCode?: string;
  tagName?: string;
  clientId?: string;
  clientName?: string;
  assetType?: string;
  code?: string;
  name?: string;
  kind?: string;
  diameter?: number;
  length?: number;
  height?: number;
  unit?: string;
  notes?: string;
  isActive?: boolean;
  createdAt?: string;
  tenantId?: string;
  [key: string]: unknown;
}

export interface TeamLaborCount {
  id: string;
  role?: string;
  serviceId?: string;
  serviceName?: string;
  unit?: string;
  quantity?: number;
  shift?: string;
  entryTime?: string;
  exitTime?: string;
  isHoliday?: boolean;
  memberIds?: string[];
  memberNames?: string[];
  memberId?: string;
  registration?: string;
  name?: string;
  function?: string;
}

export interface TeamMember {
  id: string;
  name: string;
  role?: string;
  function?: string;
  registration?: string;
  matricula?: string;
  phone?: string;
  email?: string;
  shift?: string;
  hourlyCost?: number;
  isActive?: boolean;
  companyId?: string;
  createdAt?: string;
  tenantId?: string;
  [key: string]: unknown;
}

export interface TechnicalServiceDetail {
  id?: string;
  lineItemId?: string;
  serviceId?: string;
  description?: string;
  equipmentTag?: string;
  equipmentName?: string;
  technicalSpec?: string;
  applicationMethod?: string;
  thickness?: string;
  density?: string;
  operatingTemp?: string;
  finish?: string;
  norms?: string;
  notes?: string;
  launchAssets?: unknown[];
  [key: string]: unknown;
}

export interface TechnicalProposal {
  methodology?: string;
  materials?: string;
  equipmentTools?: string;
  premises?: string;
  exclusions?: string;
  teamNotes?: string;
  scheduleNotes?: string;
  quality?: string;
  safety?: string;
  serviceDetails?: TechnicalServiceDetail[];
  [key: string]: unknown;
}
