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
  /** Condições de pagamento padrão da proposta */
  defaultPaymentTerms?: string;
  /** Termos de garantia padrão da proposta */
  defaultWarrantyTerms?: string;
  defaultValidityDays?: number;
  /** Textos padrão da proposta técnica */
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
  /** Detalhamento técnico (carrega na proposta técnica) */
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


/** Turno de trabalho vinculado a contrato */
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
  /** HH:mm */
  entryTime: string;
  /** HH:mm */
  exitTime: string;
  /** Intervalo em minutos (almoço etc.) */
  breakMinutes?: number;
  /** % adicional após horário normal (ex: 50 = 50%) */
  overtimePercent?: number;
  /** % adicional em fim de semana */
  weekendPercent?: number;
  /** % adicional em feriado */
  holidayPercent?: number;
  /** % adicional noturno */
  nightPercent?: number;
  /** Início do período noturno HH:mm */
  nightStart?: string;
  /** Fim do período noturno HH:mm */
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
  /** Turno padrão do contrato */
  shiftId?: string;
  shiftName?: string;
  notes?: string;
  priceItems?: unknown[];
  createdAt?: string;
  updatedAt?: string;
  tenantId?: string;
  [key: string]: unknown;
}

export interface Quote {
  id: string;
  number?: string;
  clientId?: string;
  clientName?: string;
  clientDocument?: string;
  clientPhone?: string;
  clientAddress?: string;
  title?: string;
  status?: QuoteStatus | string;
  issueDate?: string;
  validUntil?: string;
  items?: unknown[];
  materials?: unknown[];
  discount?: number;
  totalAmount?: number;
  totalCost?: number;
  estimatedProfit?: number;
  paymentTerms?: string;
  warrantyTerms?: string;
  executionDays?: number;
  notes?: string;
  contractNumber?: string;
  projectName?: string;
  projectCode?: string;
  purchaseOrderNumber?: string;
  companyId?: string;
  requesterId?: string;
  requesterName?: string;
  requesterRole?: string;
  requesterPhone?: string;
  technicalProposal?: unknown;
  clientSignature?: string;
  convertedWorkOrderId?: string;
  createdAt?: string;
  tenantId?: string;
  [key: string]: unknown;
}

export interface WorkOrder {
  id: string;
  number?: string;
  quoteId?: string;
  clientId?: string;
  clientName?: string;
  clientPhone?: string;
  clientDocument?: string;
  title?: string;
  technician?: string;
  priority?: string;
  status?: OSStatus | string;
  startDate?: string;
  expectedEndDate?: string;
  completionDate?: string;
  location?: string;
  contractNumber?: string;
  projectName?: string;
  projectCode?: string;
  companyId?: string;
  requesterId?: string;
  requesterName?: string;
  requesterRole?: string;
  requesterPhone?: string;
  items?: unknown[];
  materials?: unknown[];
  checklist?: unknown[];
  serviceNotes?: string;
  totalPrice?: number;
  totalCost?: number;
  paymentStatus?: string;
  history?: unknown[];
  createdAt?: string;
  tenantId?: string;
  [key: string]: unknown;
}

export interface DailyReport {
  id: string;
  workOrderId?: string;
  clientId?: string;
  clientName?: string;
  date?: string;
  weather?: string;
  status?: string;
  activities?: string;
  team?: unknown[];
  materials?: unknown[];
  photos?: unknown[];
  observations?: string;
  safetyDDS?: string;
  requesterId?: string;
  createdAt?: string;
  tenantId?: string;
  [key: string]: unknown;
}

export interface TimeSheetItem {
  id: string;
  date?: string;
  professionalName?: string;
  role?: string;
  function?: string;
  serviceId?: string;
  startTime?: string;
  endTime?: string;
  breakMinutes?: number;
  normalHours?: number;
  /** Extra após horário (ex. 50%) */
  extraHours50?: number;
  /** Extra fim de semana / feriado */
  extraHours100?: number;
  /** Horas com adicional noturno */
  nightHours?: number;
  hourlyRate?: number;
  overtimePercent?: number;
  weekendPercent?: number;
  holidayPercent?: number;
  nightPercent?: number;
  totalHours?: number;
  totalAmount?: number;
  taskDescription?: string;
  isHoliday?: boolean;
  isWeekend?: boolean;
  [key: string]: unknown;
}

export interface TimeSheetReport {

  id: string;
  workOrderId?: string;
  clientId?: string;
  clientName?: string;
  date?: string;
  periodStart?: string;
  periodEnd?: string;
  entries?: unknown[];
  totalHours?: number;
  status?: string;
  notes?: string;
  requesterId?: string;
  createdAt?: string;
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


/** Participante / linha de efetivo de campo no RDO */
export interface TeamLaborCount {
  id: string;
  /** Função no campo (pode vir do cadastro de funcionário) */
  role?: string;
  serviceId?: string;
  serviceName?: string;
  unit?: string;
  quantity?: number;
  shift?: string;
  /** Entrada HH:mm */
  entryTime?: string;
  /** Saída HH:mm */
  exitTime?: string;
  /** Marca dia como feriado (extra) */
  isHoliday?: boolean;
  /** IDs dos membros da equipe vinculados */
  memberIds?: string[];
  memberNames?: string[];
  /** Campos por participante (quando 1 pessoa por linha) */
  memberId?: string;
  registration?: string;
  name?: string;
  function?: string;
}

export interface TeamMember {
  id: string;
  name: string;
  role?: string;
  /** Função / cargo */
  function?: string;
  registration?: string;
  /** Matrícula */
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

/** Detalhe técnico por item da proposta */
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

/** Proposta técnica vinculada ao orçamento */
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
