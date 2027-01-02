export interface Service {
  id: string;
  name: string;
  description: string | null;
  category?: string | null;
  basePrice?: number | string | null;
  durationMinutes?: number | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}
