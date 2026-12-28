/** Tipos do domínio AutoGestão Serviços */

export type UserRole =
  | 'admin'
  | 'manager'
  | 'operator'
  | 'requester'
  | 'viewer'
  | string;

export interface User {
  id: string;
  name?: string;
  email?: string;
  role?: UserRole;
  companyId?: string;
  tenantId?: string;
  isActive?: boolean;
  createdAt?: string;
  [key: string]: unknown;
}

export interface Company {
  id: string;
  name: string;
  legalName?: string;
  tradeName?: string;
  document?: string;
  cnpj?: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  zip?: string;
  logoUrl?: string;
  tenantId?: string;
  [key: string]: unknown;
}

export interface Client {
  id: string;
  name?: string;
  document?: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  companyId?: string;
  tenantId?: string;
  [key: string]: unknown;
}

export interface Contract {
  id: string;
  number?: string;
  clientId?: string;
  clientName?: string;
  title?: string;
  status?: string;
  companyId?: string;
  tenantId?: string;
  [key: string]: unknown;
}

export interface Service {
  id: string;
  code?: string;
  description?: string;
  unit?: string;
  unitPrice?: number;
  category?: string;
  tenantId?: string;
  [key: string]: unknown;
}

export interface QuoteItem {
  id?: string;
  serviceId?: string;
  description?: string;
  quantity?: number;
  unitPrice?: number;
  total?: number;
  unit?: string;
  [key: string]: unknown;
}

export interface Quote {
  id: string;
  number?: string;
  title?: string;
  clientId?: string;
  clientName?: string;
  status?: string;
  items?: QuoteItem[];
  total?: number;
  companyId?: string;
  tenantId?: string;
  createdAt?: string;
  [key: string]: unknown;
}

export interface WorkOrder {
  id: string;
  number?: string;
  title?: string;
  clientId?: string;
  clientName?: string;
  status?: string;
  quoteId?: string;
  companyId?: string;
  tenantId?: string;
  [key: string]: unknown;
}

export interface DailyReport {
  id: string;
  workOrderId?: string;
  date?: string;
  status?: string;
  notes?: string;
  tenantId?: string;
  [key: string]: unknown;
}

export interface TimeSheetReport {
  id: string;
  workOrderId?: string;
  totalHours?: number;
  status?: string;
  tenantId?: string;
  [key: string]: unknown;
}

export interface MeasurementBulletin {
  id: string;
  workOrderId?: string;
  clientId?: string;
  clientName?: string;
  contractNumber?: string;
  periodStart?: string;
  periodEnd?: string;
  title?: string;
  items?: unknown[];
  subtotalCurrentPeriod?: number;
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
  [key: string]: unknown;
}

export interface TeamMember {
  id: string;
  name?: string;
  role?: string;
  tenantId?: string;
  [key: string]: unknown;
}

export interface AppPermissions {
  measurementBulletins?: boolean;
  [key: string]: unknown;
}
