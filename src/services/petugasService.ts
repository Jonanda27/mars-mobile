import { api } from './api';
import {
  AssetItem,
  ExtensionRequestItem,
  FlightSchedule,
  OperationalLog,
  OvernightDraftItem,
  OvernightReport,
  PetugasUser,
  TenantItem,
} from '../types';

interface OvernightDraftResponse {
  candidate_roster?: OvernightDraftItem[];
  roster?: OvernightDraftItem[];
  is_already_submitted?: boolean;
}

function unwrap<T>(res: { data?: { data?: T } | T }): T {
  const body = res?.data;
  if (body && typeof body === 'object' && 'data' in body && body.data !== undefined) {
    return body.data as T;
  }
  return body as T;
}

export const petugasService = {
  async getSchedules(): Promise<FlightSchedule[]> {
    const res = await api.get('/schedules');
    return unwrap<FlightSchedule[]>(res) || [];
  },

  async getExpectedToday(): Promise<FlightSchedule[]> {
    const res = await api.get('/schedules/expected-today');
    return unwrap<FlightSchedule[]>(res) || [];
  },

  async verifySchedule(
    id: number,
    payload: { status: 'Disetujui' | 'Ditolak'; parking_location?: string; officer_notes?: string }
  ): Promise<FlightSchedule> {
    const res = await api.put(`/schedules/${id}/verify`, payload);
    return unwrap<FlightSchedule>(res);
  },

  async checkInFromSchedule(
    id: number,
    payload: { parking_location?: string; notes?: string }
  ): Promise<OperationalLog> {
    const res = await api.post(`/schedules/${id}/check-in`, payload);
    return unwrap<OperationalLog>(res);
  },

  async getPendingExtensions(): Promise<ExtensionRequestItem[]> {
    const res = await api.get('/rentals/extensions/pending');
    return unwrap<ExtensionRequestItem[]>(res) || [];
  },

  async reviewExtension(
    id: number,
    action: 'APPROVE' | 'REJECT',
    adminNotes?: string
  ): Promise<unknown> {
    const res = await api.post(`/rentals/${id}/review-extension`, {
      action,
      admin_notes: adminNotes || '',
    });
    return unwrap(res);
  },

  async getActiveLogs(): Promise<OperationalLog[]> {
    const res = await api.get('/logs/active');
    return unwrap<OperationalLog[]>(res) || [];
  },

  async getAllLogs(): Promise<OperationalLog[]> {
    const res = await api.get('/logs');
    return unwrap<OperationalLog[]>(res) || [];
  },

  async createLogEntry(formData: FormData): Promise<OperationalLog> {
    const res = await api.post('/logs/entry', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return unwrap<OperationalLog>(res);
  },

  async updateLogExit(id: number, notes?: string): Promise<OperationalLog> {
    const res = await api.put(`/logs/exit/${id}`, {
      exit_time: new Date().toISOString(),
      notes: notes || '',
    });
    return unwrap<OperationalLog>(res);
  },

  async emergencyCheckin(formData: FormData): Promise<unknown> {
    const res = await api.post('/logs/emergency-checkin', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return unwrap(res);
  },

  async getOvernightDraftToday(): Promise<{
    roster: OvernightDraftItem[];
    isAlreadySubmitted: boolean;
  }> {
    const res = await api.get('/overnight-reports/draft-today');
    const data = unwrap<OvernightDraftItem[] | OvernightDraftResponse>(res);
    if (Array.isArray(data)) {
      return { roster: data, isAlreadySubmitted: false };
    }
    return {
      roster: data?.candidate_roster || data?.roster || [],
      isAlreadySubmitted: Boolean(data?.is_already_submitted),
    };
  },

  async getOvernightReports(): Promise<OvernightReport[]> {
    const res = await api.get('/overnight-reports');
    return unwrap<OvernightReport[]>(res) || [];
  },

  async submitOvernightReport(formData: FormData): Promise<OvernightReport> {
    const res = await api.post('/overnight-reports', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return unwrap<OvernightReport>(res);
  },

  async getAssets(): Promise<AssetItem[]> {
    const res = await api.get('/assets');
    return unwrap<AssetItem[]>(res) || [];
  },

  async getTenants(): Promise<TenantItem[]> {
    const res = await api.get('/tenants');
    return unwrap<TenantItem[]>(res) || [];
  },

  async getMe(): Promise<PetugasUser> {
    const res = await api.get('/auth/me');
    return unwrap<PetugasUser>(res);
  },

  async updateProfile(payload: {
    nama_lengkap: string;
    nip?: string | null;
    jabatan?: string | null;
    pangkat?: string | null;
    signature_url?: string | null;
  }): Promise<PetugasUser> {
    const res = await api.put('/auth/profile', payload);
    return unwrap<PetugasUser>(res);
  },

  async changePassword(payload: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }): Promise<{ success?: boolean; message?: string }> {
    const res = await api.put('/auth/change-password', payload);
    return res.data;
  },
};
