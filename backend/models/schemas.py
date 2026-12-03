from pydantic import BaseModel, EmailStr
from typing import Optional, Literal
from datetime import date, datetime
from uuid import UUID


# ── AUTH ─────────────────────────────────────────────────────
class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    profile: dict

class RegisterStaffRequest(BaseModel):
    email: EmailStr
    password: str
    role: Literal["counsellor", "doc_officer", "visa_officer", "accounts"]
    # full_name is optional — role-person fills it themselves on Settings page
    full_name: Optional[str] = None
    phone: Optional[str] = None

class RegisterStudentRequest(BaseModel):
    applicant_id: UUID
    full_name: str
    email: EmailStr
    password: str
    phone: Optional[str] = None


# ── PROFILE ──────────────────────────────────────────────────
class ProfileUpdate(BaseModel):
    full_name: Optional[str] = None
    phone: Optional[str] = None
    photo_url: Optional[str] = None
    date_format: Optional[str] = None
    time_format: Optional[str] = None
    theme: Optional[str] = None


# ── APPLICANT ────────────────────────────────────────────────
StageType = Literal[
    "lead_generation", "counselling", "documentation",
    "application", "offer_letter", "visa_filing", "post_visa"
]

class ApplicantCreate(BaseModel):
    full_name: str
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    country_id: Optional[UUID] = None
    course: Optional[str] = None
    university: Optional[str] = None
    stage_deadline: Optional[date] = None
    app_deadline: Optional[date] = None
    lead_source: Optional[str] = None
    referral_agent: Optional[str] = None

class ApplicantUpdate(BaseModel):
    full_name: Optional[str] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    country_id: Optional[UUID] = None
    course: Optional[str] = None
    university: Optional[str] = None
    stage_deadline: Optional[date] = None
    app_deadline: Optional[date] = None
    status: Optional[Literal["new", "on-track", "urgent", "on-hold"]] = None
    lead_source: Optional[str] = None

class StageForwardRequest(BaseModel):
    applicant_id: UUID

class StageBackRequest(BaseModel):
    applicant_id: UUID
    note: str   # Required — cannot be empty

class PickUpRequest(BaseModel):
    applicant_id: UUID

class CloseApplicantRequest(BaseModel):
    applicant_id: UUID


# ── NOTES ────────────────────────────────────────────────────
class NoteCreate(BaseModel):
    applicant_id: UUID
    content: str

class NoteResponse(BaseModel):
    id: UUID
    applicant_id: UUID
    author_id: UUID
    content: str
    is_system: bool
    created_at: datetime
    author_name: Optional[str] = None
    author_initials: Optional[str] = None
    author_role: Optional[str] = None


# ── DOCUMENTS ────────────────────────────────────────────────
class DocumentCreate(BaseModel):
    applicant_id: UUID
    name: str
    is_required: bool = True
    template_id: Optional[UUID] = None

class DocumentVerify(BaseModel):
    document_id: UUID

class DocumentReject(BaseModel):
    document_id: UUID
    rejection_note: str

class DocumentTemplateCreate(BaseModel):
    country_id: Optional[UUID] = None
    name: str
    is_required: bool = True
    sort_order: int = 0


# ── TASKS ────────────────────────────────────────────────────
class TaskCreate(BaseModel):
    assigned_to: UUID
    title: str
    description: Optional[str] = None
    due_date: Optional[date] = None
    applicant_id: Optional[UUID] = None

class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    due_date: Optional[date] = None
    is_done: Optional[bool] = None


# ── REQUESTS ─────────────────────────────────────────────────
RequestTypeEnum = Literal[
    "document_upload", "document_resubmission", "fee_payment",
    "call", "meeting", "follow_up", "additional_info",
    "biometric", "form_signature", "bank_details", "receipt_confirm"
]

class ApplicantRequestCreate(BaseModel):
    applicant_id: UUID
    request_type: RequestTypeEnum
    message: Optional[str] = None


# ── FINANCE ──────────────────────────────────────────────────
class FeeRecordCreate(BaseModel):
    applicant_id: UUID
    fee_type: str
    amount: float
    currency: str = "INR"
    due_date: Optional[date] = None
    payment_method: Optional[str] = None

class FeeRecordUpdate(BaseModel):
    status: Optional[Literal["pending", "paid", "overdue", "partial"]] = None
    paid_on: Optional[date] = None
    payment_method: Optional[str] = None
    razorpay_order_id: Optional[str] = None
    razorpay_payment_id: Optional[str] = None

class CommissionRuleCreate(BaseModel):
    person_id: Optional[UUID] = None
    commission_type: Literal[
        "per_student", "percentage", "per_fees_collected", "target_based", "referral"
    ]
    value: float
    description: Optional[str] = None


# ── COUNTRIES ────────────────────────────────────────────────
class CountryCreate(BaseModel):
    name: str
    flag_emoji: str


# ── AI ───────────────────────────────────────────────────────
class SOPGenerateRequest(BaseModel):
    applicant_id: UUID
    student_name: str
    country: str
    course: str
    university: str
    academic_background: str
    work_experience: Optional[str] = None
    extra_curriculars: Optional[str] = None
    why_this_course: str
    why_this_country: str
    career_goals: str
    mode: Literal["auto", "counsellor"] = "auto"

class VisaRejectionCheckRequest(BaseModel):
    applicant_id: UUID
    country: str
    course: str
    ielts_score: Optional[float] = None
    finances_sufficient: bool = True
    prior_visa_rejection: bool = False
    gap_years: int = 0
    additional_notes: Optional[str] = None


# ── NOTIFICATIONS ────────────────────────────────────────────
class NotificationCreate(BaseModel):
    user_id: UUID
    title: str
    body: Optional[str] = None
    type: Optional[str] = None
    related_id: Optional[UUID] = None
