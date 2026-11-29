
export type ElevatorType = "passenger" | "cargo";

export type ElevatorStatus =
  | "operational"
  | "unavailable"
  | "under_review"
  | "unknown";

export interface Company {
  id: string;
  name: string;
  cnpj: string;
  phone: string;
  email: string;
  address: string;
}

export interface Client {
  id: string;
  companyId: string;
  name: string;
  document: string;
  phone: string;
  email: string;
  address: string;
}

export interface Elevator {
  id: string;
  companyId: string;
  clientId: string;
  identification: string;
  type: ElevatorType;
  manufacturer: string;
  model: string;
  serialNumber: string;
  status: ElevatorStatus;
}

export interface Technician {
  id: string;
  companyId: string;
  name: string;
  phone: string;
  qualifications: string[];
  available: boolean;

  code?: string;
  email?: string;
  professionalRegistration?: string;
  admissionDate?: string;
  serviceRegion?: string;
  certifications?: string[];
  status?: "active" | "inactive" | "on_leave";
  photoPath?: string | null;
}

export interface TechnicalEvent {
  id: string;
  companyId: string;
  clientId: string;
  elevatorId: string;
  type: string;
  description: string;
  createdAt: string;
}

export interface MaintenanceOrder {
  id: string;
  companyId: string;
  clientId: string;
  elevatorId: string;
  technicianId: string | null;
  type: "preventive" | "corrective";
  status: string;
  title: string;
  description: string;
  urgency: "P1" | "P2" | "P3" | "P4";
  scheduledAt: string | null;
}

export type TechnicianAvailability =
  | "available"
  | "unavailable"
  | "busy";

export interface TechnicianPresence {
  id: string;
  companyId: string;
  technicianId: string;
  isOnline: boolean;
  availability: TechnicianAvailability;
  lastSeenAt: string | null;
  availabilityUpdatedAt: string | null;
  activeOrderId: string | null;
  locationPermission: boolean;
}
