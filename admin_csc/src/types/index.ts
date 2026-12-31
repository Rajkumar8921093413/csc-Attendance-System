export interface CourseItem {
  id: string;
  name: string;
  category: string;
  description: string;
  duration: string;
  hours: number;
  status: string;
  topics: string[];
}

export interface StudentSibling {
  id?: number;
  student_id?: number;
  sibling_name: string;
  relationship?: string;
  dob?: string;
  category?: 'School' | 'College' | 'Employee' | string;
  school_company?: string;
  standard?: string;
  manager_name?: string;
  mobile?: string;
}

export interface Student {
  id: string;
  code: string;
  name: string;
  type: 'School' | 'College' | 'Employee';
  schoolCollegeCompany: string;
  detail: string;
  mobile: string;
  package: string;
  package_id?: number | null;
  fee_status?: 'Paid' | 'Partial' | 'Pending' | 'No Fee' | string;
  latest_fee_id?: number | null;
  pending_amount?: number;
  status: 'Active' | 'Inactive' | 'Completed' | 'Transfer' | 'Dropout' | string;
  enrollment_no?: string;
  common_ent_no?: string;
  face_encoding?: string;
  fingerprint_template?: string;
  device_user_id?: string | number | null;
  certificate_status?: 'Not Issued' | 'Issued' | string;
  book_status?: 'Not Issued' | 'Partial' | 'Issued' | 'Not Applicable' | string;
  book_summary?: {
    required_books: Array<{
      id: number;
      item_code: string;
      name: string;
      unit: string;
      current_stock: number;
      low_stock_threshold: number;
      is_low_stock: boolean;
      effective_packages_count?: number;
      is_issued: boolean;
      issue_id?: number | null;
      issued_date?: string | null;
    }>;
    required_count: number;
    issued_count: number;
    pending_count: number;
    book_status: 'Not Issued' | 'Partial' | 'Issued' | string;
    is_full_fees_paid: boolean;
    needs_book_attention: boolean;
  } | null;
}

export interface StaffMember {
  id: string;
  code: string;
  name: string;
  email: string;
  mobile: string;
  gender: string;
  dob: string;
  department: string;
  designation: string;
  qualification: string;
  experience?: string;
  salary: number;
  joining_date: string;
  emergency_contact: string;
  address: string;
  status: 'Active' | 'Inactive';
  courses?: Array<{
    id: number | string;
    course_name?: string;
    name?: string;
    level?: string | null;
  }>;
  active_batches_count?: number;
  batches?: any[];
  attendance?: any[];
  permissions?: Record<string, boolean>;
  shift_time_from?: string;
  shift_time_to?: string;
  user?: {
    role_id: number;
    role?: {
      role_name: string;
    };
  };
}

export interface PackageItem {
  id: string;
  package_name: string;
  description: string;
  original_amount: number;
  discount_amount: number;
  gst_percentage: number;
  final_amount: number;
  duration_hours: number;
  daily_hours: number;
  status: 'Active' | 'Inactive';
  courses?: CourseItem[];
}

export interface AttendanceLog {
  id: string;
  name: string;
  code: string;
  type: 'Student' | 'Staff';
  time: string;
  method: 'Face AI' | 'Fingerprint' | 'Manual';
  status: 'Present' | 'Late' | 'Absent';
}

export interface User {
  id?: number;
  name: string;
  role: string;
  email: string;
  permissions?: any[];
}

export interface ToastConfig {
  show: boolean;
  message: string;
  type: 'success' | 'info' | 'warning';
}

export interface Offer {
  id: number | string;
  offer_name: string;
  from_date: string;
  to_date: string;
  discount_percentage?: number | string | null;
  status: 'Active' | 'Inactive';
  is_merit_based: boolean;
  merit_brackets?: {
    from_mark: number | string;
    to_mark: number | string;
    percentage: number | string;
  }[];
}

export interface InstituteProfile {
  name: string;
  phone: string;
  email: string;
  gstin: string;
  address: string;
  logoUrl: string | null;
  unlocked_attendance_dates?: string[] | null;
}

export interface StudentLeadSibling {
  id?: number;
  student_lead_id?: number;
  sibling_name: string;
  age?: number | string;
  sex?: 'Male' | 'Female' | 'Other' | string;
  education_details?: string;
}

export interface StudentLead {
  id: number;
  name: string;
  dob?: string | null;
  gender?: 'Male' | 'Female' | 'Other';
  school_name?: string | null;
  standard?: string | null;
  admit_card_number?: string | null;
  section?: string | null;
  father_guardian_name?: string | null;
  father_guardian_mobile?: string | null;
  residential_address?: string | null;
  pincode?: string | null;
  student_mobile_number?: string | null;
  instagram_id?: string | null;
  lead_status: 'New' | 'Follow_up' | 'Interested' | 'Admitted' | 'Dropped';
  notes?: string | null;
  converted_student_id?: number | null;
  converted_at?: string | null;
  created_at?: string;
  updated_at?: string;
  siblings?: StudentLeadSibling[];
  converted_student?: any;
}

export interface LeadStats {
  total: number;
  new: number;
  follow_up: number;
  interested: number;
  admitted: number;
  dropped: number;
  schools_count: number;
}

export type DirectEnquiryStatus = 'New' | 'Follow_up' | 'Interested' | 'Admitted' | 'Dropped';

export interface DirectEnquiry {
  id: number;
  enquiry_code: string;
  enquiry_date?: string | null;
  name: string;
  dob?: string | null;
  gender?: 'Male' | 'Female' | 'Other' | string | null;
  mobile: string;
  alternate_mobile?: string | null;
  email?: string | null;
  father_guardian_name?: string | null;
  father_guardian_mobile?: string | null;
  address?: string | null;
  pincode?: string | null;
  area_city?: string | null;
  category: string;
  qualification_institution?: string | null;
  standard_course?: string | null;
  interested_course?: string | null;
  interested_package_id?: number | null;
  preferred_timing?: string | null;
  enquiry_source: string;
  referred_by?: string | null;
  handled_by?: string | null;
  lead_status: DirectEnquiryStatus;
  next_follow_up_date?: string | null;
  notes?: string | null;
  converted_student_id?: number | null;
  converted_at?: string | null;
  created_at?: string;
  updated_at?: string;
  converted_student?: any;
  interested_package?: PackageItem | null;
  latest_whatsapp_log?: {
    id: number;
    status: string;
    provider_message_id?: string | null;
    error_message?: string | null;
    created_at?: string;
  } | null;
}

export interface DirectEnquiryStats {
  total: number;
  new: number;
  follow_up: number;
  interested: number;
  admitted: number;
  dropped: number;
  today_followups: number;
}

export interface DirectEnquiryFilters {
  page?: number;
  per_page?: number;
  search?: string;
  enquiry_code?: string;
  name?: string;
  mobile?: string;
  category?: string;
  interested_course?: string;
  enquiry_source?: string;
  lead_status?: string;
  area_city?: string;
  handled_by?: string;
  enquiry_date_from?: string;
  enquiry_date_to?: string;
  follow_up_filter?: string;
  sortField?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface BirthdayItem {
  type: 'student' | 'school_lead' | 'direct_enquiry';
  id: number;
  name: string;
  code: string;
  phone: string | null;
  dob: string;
  age_turning: number | null;
  status: string;
  wished_today?: boolean;
}

