const BASE_URL = 'http://localhost:5000/api';

// Helper: get auth token from localStorage
function getToken(): string | null {
  return localStorage.getItem('sahayathrika_token');
}

// Helper: store auth token
export function setToken(token: string): void {
  localStorage.setItem('sahayathrika_token', token);
}

// Helper: store user info
export function setUser(user: object, role: string): void {
  localStorage.setItem('sahayathrika_user', JSON.stringify(user));
  localStorage.setItem('sahayathrika_role', role);
}

// Helper: clear auth data
export function clearAuth(): void {
  localStorage.removeItem('sahayathrika_token');
  localStorage.removeItem('sahayathrika_user');
  localStorage.removeItem('sahayathrika_role');
}

// Helper: get stored user
export function getUser(): { user: object | null; role: string | null } {
  const user = localStorage.getItem('sahayathrika_user');
  const role = localStorage.getItem('sahayathrika_role');
  return { user: user ? JSON.parse(user) : null, role };
}

// Generic fetch wrapper
async function apiFetch(
  path: string,
  options: RequestInit = {}
): Promise<{ success: boolean; message?: string; [key: string]: unknown }> {
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };

  const token = getToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  // Only set Content-Type for JSON (not for FormData)
  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json();
  return data;
}

// ─────────────────────────────────────────────────────────────────────────────
// Auth API calls
// ─────────────────────────────────────────────────────────────────────────────

export interface OtpResponse {
  success: boolean;
  message: string;
  devOtp?: string; // Only in development
}

export interface AuthResponse {
  success: boolean;
  message: string;
  token?: string;
  user?: object;
  role?: string;
}

/** Send OTP to a phone number for registration */
export async function sendOtp(phone: string, role: 'patient' | 'companion'): Promise<OtpResponse> {
  return apiFetch('/auth/send-otp', {
    method: 'POST',
    body: JSON.stringify({ phone, role }),
  }) as Promise<OtpResponse>;
}

/** Resend OTP */
export async function resendOtp(phone: string, role: 'patient' | 'companion'): Promise<OtpResponse> {
  return apiFetch('/auth/resend-otp', {
    method: 'POST',
    body: JSON.stringify({ phone, role }),
  }) as Promise<OtpResponse>;
}

/** Verify OTP */
export async function verifyOtp(phone: string, otp: string, role: 'patient' | 'companion'): Promise<{ success: boolean; message: string }> {
  return apiFetch('/auth/verify-otp', {
    method: 'POST',
    body: JSON.stringify({ phone, otp, role }),
  }) as Promise<{ success: boolean; message: string }>;
}

/** Register a patient (after backend OTP verified) */
export async function registerPatient(data: {
  phone: string;
  name: string;
  password: string;
  dob: string;
  aadhaar: string;
}): Promise<AuthResponse> {
  return apiFetch('/auth/register/patient', {
    method: 'POST',
    body: JSON.stringify(data),
  }) as Promise<AuthResponse>;
}

/** Register a companion (after OTP verified) — multipart/form-data */
export async function registerCompanion(formData: FormData): Promise<AuthResponse> {
  return apiFetch('/auth/register/companion', {
    method: 'POST',
    body: formData, // FormData — no Content-Type header (set automatically by browser)
  }) as Promise<AuthResponse>;
}

/** Login */
export async function login(phone: string, password: string, role: 'patient' | 'companion'): Promise<AuthResponse> {
  return apiFetch('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ phone, password, role }),
  }) as Promise<AuthResponse>;
}

// ─────────────────────────────────────────────────────────────────────────────
// Hospital API calls
// ─────────────────────────────────────────────────────────────────────────────

export interface Hospital {
  _id: string;
  name: string;
  address: string;
  location: {
    type: string;
    coordinates: [number, number]; // [lng, lat]
  };
  city: string;
  state: string;
  pincode?: string;
  phone?: string;
  safetyRating: 'green' | 'yellow' | 'red';
  safetyFeatures: {
    womenOnlyStaff: boolean;
    privateRooms: boolean;
    femaleDoctor: boolean;
    security: boolean;
  };
  safetyNote: string;
  specialties: string[];
  imageUrls: string[];
  verified: boolean;
  rating: number;
  reviewCount: number;
  distance?: number; // Distance in km (only in nearby search)
}

export interface HospitalsResponse {
  success: boolean;
  count: number;
  hospitals: Hospital[];
  message?: string;
}

/** Get nearby hospitals based on user location */
export async function getNearbyHospitals(
  lat: number,
  lng: number,
  radius?: number,
  safetyRating?: 'green' | 'yellow' | 'red'
): Promise<HospitalsResponse> {
  const params = new URLSearchParams({
    lat: lat.toString(),
    lng: lng.toString(),
  });
  
  if (radius) params.append('radius', radius.toString());
  if (safetyRating) params.append('safetyRating', safetyRating);
  
  return apiFetch(`/hospitals/nearby?${params.toString()}`, {
    method: 'GET',
  }) as Promise<HospitalsResponse>;
}

/** Search hospitals by name, address, or specialties */
export async function searchHospitals(query: string, city?: string): Promise<HospitalsResponse> {
  const params = new URLSearchParams({ q: query });
  if (city) params.append('city', city);
  
  return apiFetch(`/hospitals/search?${params.toString()}`, {
    method: 'GET',
  }) as Promise<HospitalsResponse>;
}

/** Get single hospital details */
export async function getHospital(id: string): Promise<{ success: boolean; hospital: Hospital }> {
  return apiFetch(`/hospitals/${id}`, {
    method: 'GET',
  }) as Promise<{ success: boolean; hospital: Hospital }>;
}

/** Seed sample hospital data (development only) */
export async function seedHospitals(): Promise<{ success: boolean; message: string; count: number }> {
  return apiFetch('/hospitals/seed', {
    method: 'POST',
  }) as Promise<{ success: boolean; message: string; count: number }>;
}
