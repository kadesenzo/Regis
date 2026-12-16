export type UserRole = 'owner' | 'seller' | 'technician' | 'finance' | 'customer';

export type VehicleAvailability = 'disponivel' | 'sob_encomenda' | 'indisponivel';

export type ServiceRequestStatus = 'novo' | 'em_contato' | 'agendado' | 'concluido';

export interface VehicleSpec {
  label: string;
  value: string;
}

export interface VehicleRecord {
  id: number;
  slug: string;
  name: string;
  brand: string;
  model: string;
  category: string;
  description: string;
  autonomy: string;
  topSpeed: string;
  chargeTime: string;
  powerSpec: string;
  priceCents: number | null;
  availability: VehicleAvailability;
  featured: boolean;
  active: boolean;
  images: string[];
  specs: VehicleSpec[];
  createdAt: string;
  updatedAt: string;
}

export interface StoreSettingsRecord {
  id: number;
  brandName: string;
  slogan: string;
  address: string;
  city: string;
  whatsappNumber: string;
  contactEmail: string;
  instagramHandle: string;
  businessHours: string;
  logoUrl: string;
  updatedAt: string;
}

export interface ServiceRequestRecord {
  id: number;
  customerName: string;
  whatsapp: string;
  vehicleModel: string;
  serviceType: string;
  problemDescription: string;
  preferredDate: string;
  status: ServiceRequestStatus;
  internalNotes: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuthUser {
  id: number;
  email: string;
  name: string;
  role: UserRole;
}
