export interface PetugasUser {
  id: number;
  username: string;
  name?: string;
  nama_lengkap?: string;
  nip?: string | null;
  jabatan?: string | null;
  pangkat?: string | null;
  email?: string | null;
  signature_url?: string | null;
  role: string;
}

export interface OfflineSyncItem {
  id: number;
  client_uuid: string;
  endpoint: string;
  method: 'POST' | 'PUT';
  payload_json: string;
  photo_uri: string | null;
  status: 'PENDING' | 'SYNCED' | 'FAILED';
  created_at: string;
}

export interface TenantItem {
  id: number;
  nama_perusahaan?: string;
  company_name?: string;
  name?: string;
}

export interface AssetItem {
  id: number;
  nama_aset?: string;
  name?: string;
  kode_aset?: string;
  code?: string;
  lokasi?: string;
  kategori?: string;
  jenis_aset?: string;
}

export interface FlightSchedule {
  id: number;
  schedule_number?: string;
  registration_number?: string;
  aircraft_reg?: string;
  aircraft_type?: string;
  flight_number?: string;
  airline_name?: string;
  origin?: string;
  destination?: string;
  scheduled_arrival?: string;
  estimated_arrival?: string;
  scheduled_departure?: string;
  parking_location?: string;
  officer_notes?: string;
  created_at?: string;
  tenant_id?: number;
  status: string;
  tenants?: TenantItem;
  tenant?: {
    id?: number;
    nama_perusahaan?: string;
    nomor_telepon?: string;
    email?: string;
    tenant_id_str?: string;
  };
  assets?: AssetItem;
  aircrafts?: { registration_number?: string; model?: string; type?: string };
}

export interface OperationalLog {
  id: number;
  registration_number: string;
  parking_location?: string;
  entry_time: string;
  exit_time?: string | null;
  status?: string;
  is_overstay?: boolean;
  notes?: string | null;
  evidence_photo?: string | null;
  tenants?: TenantItem;
  assets?: AssetItem;
}

export interface ExtensionRequestItem {
  id: number;
  nomor_pengajuan?: string;
  application_number?: string;
  status: string;
  specific_needs?: string | Record<string, unknown>;
  tenants?: TenantItem;
  assets?: AssetItem;
}

export interface OvernightDraftItem {
  log_id?: number;
  operational_log_id?: number | null;
  registration_number: string;
  tenant_id?: number | null;
  tenant_name?: string;
  asset_id?: number | null;
  asset_name?: string;
  aircraft_type?: string;
  parking_location?: string;
  entry_time?: string;
  is_adhoc?: boolean;
  notes?: string;
}

export interface OvernightReportItem {
  id?: number;
  registration_number?: string;
  tenant_name?: string;
  aircraft_type?: string;
  parking_location?: string;
  notes?: string;
  photo_url?: string;
  evidence_photo?: string;
  tenant?: { nama_perusahaan?: string };
}

export interface OvernightReport {
  id: number;
  report_date: string;
  total_aircraft?: number;
  total_aircraft_staying?: number;
  notes?: string | null;
  general_notes?: string | null;
  general_evidence_photo?: string | null;
  status?: string;
  created_at?: string;
  officer?: { username?: string; nama_lengkap?: string };
  items?: OvernightReportItem[];
}
