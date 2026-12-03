from fastapi import APIRouter, HTTPException, Depends, UploadFile, File
from uuid import UUID
from core.database import get_supabase_admin
from core.auth import get_current_user, require_owner, require_staff
from models.schemas import (
    NoteCreate, DocumentCreate, DocumentVerify, DocumentReject,
    TaskCreate, TaskUpdate, FeeRecordCreate, FeeRecordUpdate,
    CommissionRuleCreate, ApplicantRequestCreate,
    SOPGenerateRequest, VisaRejectionCheckRequest,
    CountryCreate, NotificationCreate,
)

# ─────────────────────────────────────────────────────────────
# NOTES
# ─────────────────────────────────────────────────────────────
notes_router = APIRouter(prefix="/notes", tags=["Notes"])

@notes_router.get("/{applicant_id}")
async def get_notes(applicant_id: UUID, current_user: dict = Depends(get_current_user)):
    admin = get_supabase_admin()
    resp = admin.table("notes")\
        .select("*, author:profiles!author_id(id, full_name, role)")\
        .eq("applicant_id", str(applicant_id))\
        .order("created_at", desc=True).execute()
    return resp.data or []

@notes_router.post("/", status_code=201)
async def create_note(body: NoteCreate, current_user: dict = Depends(get_current_user)):
    if not body.content.strip():
        raise HTTPException(status_code=422, detail="Note content cannot be empty")
    admin = get_supabase_admin()
    resp = admin.table("notes").insert({
        "applicant_id": str(body.applicant_id),
        "author_id": current_user["id"],
        "content": body.content.strip(),
        "is_system": False,
    }).execute()
    return resp.data[0]

@notes_router.delete("/{note_id}")
async def delete_note(note_id: UUID, current_user: dict = Depends(get_current_user)):
    admin = get_supabase_admin()
    note = admin.table("notes").select("author_id").eq("id", str(note_id)).single().execute()
    if not note.data:
        raise HTTPException(status_code=404, detail="Note not found")
    if note.data["author_id"] != current_user["id"] and current_user["role"] != "owner":
        raise HTTPException(status_code=403, detail="Cannot delete another person's note")
    admin.table("notes").delete().eq("id", str(note_id)).execute()
    return {"message": "Note deleted"}


# ─────────────────────────────────────────────────────────────
# DOCUMENTS
# ─────────────────────────────────────────────────────────────
docs_router = APIRouter(prefix="/documents", tags=["Documents"])

@docs_router.get("/{applicant_id}")
async def get_documents(applicant_id: UUID, current_user: dict = Depends(get_current_user)):
    admin = get_supabase_admin()
    resp = admin.table("applicant_documents")\
        .select("*, uploader:profiles!uploaded_by(full_name), verifier:profiles!verified_by(full_name)")\
        .eq("applicant_id", str(applicant_id))\
        .order("created_at").execute()
    return resp.data or []

@docs_router.post("/", status_code=201)
async def create_document(body: DocumentCreate, current_user: dict = Depends(get_current_user)):
    admin = get_supabase_admin()
    resp = admin.table("applicant_documents").insert({
        "applicant_id": str(body.applicant_id),
        "name": body.name,
        "is_required": body.is_required,
        "template_id": str(body.template_id) if body.template_id else None,
        "status": "pending",
    }).execute()
    return resp.data[0]

@docs_router.post("/upload/{document_id}")
async def upload_document(
    document_id: UUID,
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user),
):
    """Upload a document file to Supabase Storage and update record."""
    if current_user["role"] not in ("owner", "doc_officer", "student"):
        raise HTTPException(status_code=403, detail="Not allowed to upload documents")

    admin = get_supabase_admin()
    doc = admin.table("applicant_documents").select("applicant_id").eq("id", str(document_id)).single().execute()
    if not doc.data:
        raise HTTPException(status_code=404, detail="Document not found")

    # Upload to Supabase Storage
    content = await file.read()
    path = f"documents/{doc.data['applicant_id']}/{document_id}/{file.filename}"
    admin.storage.from_("visman-docs").upload(path, content, {"content-type": file.content_type})
    file_url = admin.storage.from_("visman-docs").get_public_url(path)

    from datetime import datetime
    admin.table("applicant_documents").update({
        "file_url": file_url,
        "file_name": file.filename,
        "file_size": len(content),
        "status": "uploaded",
        "uploaded_by": current_user["id"],
        "uploaded_at": datetime.utcnow().isoformat(),
    }).eq("id", str(document_id)).execute()

    return {"message": "Document uploaded", "file_url": file_url}

@docs_router.post("/verify")
async def verify_document(body: DocumentVerify, current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in ("owner", "doc_officer"):
        raise HTTPException(status_code=403, detail="Only doc officer or owner can verify documents")
    admin = get_supabase_admin()
    from datetime import datetime
    admin.table("applicant_documents").update({
        "status": "verified",
        "verified_by": current_user["id"],
        "verified_at": datetime.utcnow().isoformat(),
    }).eq("id", str(body.document_id)).execute()
    return {"message": "Document verified"}

@docs_router.post("/reject")
async def reject_document(body: DocumentReject, current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in ("owner", "doc_officer"):
        raise HTTPException(status_code=403, detail="Only doc officer or owner can reject documents")
    admin = get_supabase_admin()
    admin.table("applicant_documents").update({
        "status": "rejected",
        "rejection_note": body.rejection_note,
    }).eq("id", str(body.document_id)).execute()
    return {"message": "Document rejected"}

@docs_router.get("/templates/{consultancy_id}")
async def get_templates(consultancy_id: UUID, current_user: dict = Depends(get_current_user)):
    admin = get_supabase_admin()
    resp = admin.table("document_templates")\
        .select("*")\
        .eq("consultancy_id", str(consultancy_id))\
        .order("sort_order").execute()
    return resp.data or []


# ─────────────────────────────────────────────────────────────
# TASKS
# ─────────────────────────────────────────────────────────────
tasks_router = APIRouter(prefix="/tasks", tags=["Tasks"])

@tasks_router.get("/")
async def get_tasks(current_user: dict = Depends(get_current_user)):
    admin = get_supabase_admin()
    q = admin.table("tasks")\
        .select("*, assigned_to_profile:profiles!assigned_to(id, full_name, role), assigned_by_profile:profiles!assigned_by(id, full_name)")\
        .eq("consultancy_id", current_user["consultancy_id"])

    if current_user["role"] != "owner":
        q = q.eq("assigned_to", current_user["id"])

    resp = q.order("created_at", desc=True).execute()
    return resp.data or []

@tasks_router.post("/", status_code=201)
async def create_task(body: TaskCreate, current_user: dict = Depends(require_owner)):
    admin = get_supabase_admin()
    resp = admin.table("tasks").insert({
        "consultancy_id": current_user["consultancy_id"],
        "assigned_to": str(body.assigned_to),
        "assigned_by": current_user["id"],
        "title": body.title,
        "description": body.description,
        "due_date": body.due_date.isoformat() if body.due_date else None,
        "applicant_id": str(body.applicant_id) if body.applicant_id else None,
    }).execute()

    # Notify assignee
    admin.table("notifications").insert({
        "user_id": str(body.assigned_to),
        "title": "New task assigned",
        "body": body.title,
        "type": "task",
    }).execute()

    return resp.data[0]

@tasks_router.patch("/{task_id}")
async def update_task(task_id: UUID, body: TaskUpdate, current_user: dict = Depends(get_current_user)):
    admin = get_supabase_admin()
    updates = body.model_dump(exclude_none=True)
    if "due_date" in updates and updates["due_date"]:
        updates["due_date"] = updates["due_date"].isoformat()
    if updates.get("is_done"):
        from datetime import datetime
        updates["done_at"] = datetime.utcnow().isoformat()
    admin.table("tasks").update(updates).eq("id", str(task_id)).execute()
    return {"message": "Task updated"}

@tasks_router.delete("/{task_id}")
async def delete_task(task_id: UUID, current_user: dict = Depends(require_owner)):
    admin = get_supabase_admin()
    admin.table("tasks").delete().eq("id", str(task_id)).execute()
    return {"message": "Task deleted"}


# ─────────────────────────────────────────────────────────────
# REQUESTS (role → applicant)
# ─────────────────────────────────────────────────────────────
requests_router = APIRouter(prefix="/requests", tags=["Requests"])

@requests_router.get("/{applicant_id}")
async def get_requests(applicant_id: UUID, current_user: dict = Depends(get_current_user)):
    admin = get_supabase_admin()
    resp = admin.table("applicant_requests")\
        .select("*, sender:profiles!sent_by(full_name, role)")\
        .eq("applicant_id", str(applicant_id))\
        .order("created_at", desc=True).execute()
    return resp.data or []

@requests_router.post("/", status_code=201)
async def send_request(body: ApplicantRequestCreate, current_user: dict = Depends(require_staff)):
    admin = get_supabase_admin()
    # Validate role can send this request type
    ROLE_ALLOWED = {
        "counsellor":  ["call", "meeting", "follow_up"],
        "doc_officer": ["document_upload", "document_resubmission"],
        "visa_officer":["additional_info", "biometric", "form_signature"],
        "accounts":    ["fee_payment", "bank_details", "receipt_confirm"],
        "owner":       list({"call","meeting","follow_up","document_upload","document_resubmission",
                             "fee_payment","bank_details","receipt_confirm","additional_info",
                             "biometric","form_signature"}),
    }
    allowed = ROLE_ALLOWED.get(current_user["role"], [])
    if body.request_type not in allowed:
        raise HTTPException(status_code=403, detail=f"Your role cannot send '{body.request_type}' requests")

    resp = admin.table("applicant_requests").insert({
        "applicant_id": str(body.applicant_id),
        "sent_by": current_user["id"],
        "request_type": body.request_type,
        "message": body.message,
    }).execute()
    return resp.data[0]


# ─────────────────────────────────────────────────────────────
# FINANCE
# ─────────────────────────────────────────────────────────────
finance_router = APIRouter(prefix="/finance", tags=["Finance"])

@finance_router.get("/")
async def list_fees(current_user: dict = Depends(get_current_user)):
    admin = get_supabase_admin()
    if current_user["role"] not in ("owner", "accounts"):
        raise HTTPException(status_code=403, detail="Access denied")
    resp = admin.table("fee_records")\
        .select("*, applicant:applicants(full_name, country:countries(name, flag_emoji))")\
        .eq("consultancy_id", current_user["consultancy_id"])\
        .order("created_at", desc=True).execute()
    return resp.data or []

@finance_router.post("/", status_code=201)
async def create_fee(body: FeeRecordCreate, current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in ("owner", "accounts"):
        raise HTTPException(status_code=403, detail="Only accounts or owner can record fees")
    admin = get_supabase_admin()
    data = body.model_dump(exclude_none=True)
    data["consultancy_id"] = current_user["consultancy_id"]
    data["recorded_by"] = current_user["id"]
    data["applicant_id"] = str(data["applicant_id"])
    if "due_date" in data and data["due_date"]:
        data["due_date"] = data["due_date"].isoformat()
    resp = admin.table("fee_records").insert(data).execute()
    return resp.data[0]

@finance_router.patch("/{fee_id}")
async def update_fee(fee_id: UUID, body: FeeRecordUpdate, current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in ("owner", "accounts"):
        raise HTTPException(status_code=403, detail="Access denied")
    admin = get_supabase_admin()
    updates = body.model_dump(exclude_none=True)
    if "paid_on" in updates and updates["paid_on"]:
        updates["paid_on"] = updates["paid_on"].isoformat()
    admin.table("fee_records").update(updates).eq("id", str(fee_id)).execute()
    return {"message": "Fee record updated"}

@finance_router.get("/summary")
async def finance_summary(current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in ("owner", "accounts"):
        raise HTTPException(status_code=403, detail="Access denied")
    admin = get_supabase_admin()
    resp = admin.table("fee_records")\
        .select("amount, status")\
        .eq("consultancy_id", current_user["consultancy_id"]).execute()
    records = resp.data or []
    total = sum(r["amount"] for r in records)
    collected = sum(r["amount"] for r in records if r["status"] == "paid")
    pending = sum(r["amount"] for r in records if r["status"] == "pending")
    overdue = sum(r["amount"] for r in records if r["status"] == "overdue")
    return {"total": total, "collected": collected, "pending": pending, "overdue": overdue}


# ─────────────────────────────────────────────────────────────
# COUNTRIES
# ─────────────────────────────────────────────────────────────
countries_router = APIRouter(prefix="/countries", tags=["Countries"])

@countries_router.get("/")
async def list_countries(current_user: dict = Depends(get_current_user)):
    admin = get_supabase_admin()
    resp = admin.table("countries")\
        .select("*")\
        .eq("consultancy_id", current_user["consultancy_id"])\
        .eq("is_active", True)\
        .order("name").execute()
    return resp.data or []

@countries_router.post("/", status_code=201)
async def add_country(body: CountryCreate, current_user: dict = Depends(require_owner)):
    admin = get_supabase_admin()
    resp = admin.table("countries").insert({
        "consultancy_id": current_user["consultancy_id"],
        "name": body.name,
        "flag_emoji": body.flag_emoji,
    }).execute()
    return resp.data[0]


# ─────────────────────────────────────────────────────────────
# ANALYTICS
# ─────────────────────────────────────────────────────────────
analytics_router = APIRouter(prefix="/analytics", tags=["Analytics"])

@analytics_router.get("/overview")
async def analytics_overview(current_user: dict = Depends(require_owner)):
    admin = get_supabase_admin()
    cid = current_user["consultancy_id"]

    aps = admin.table("applicants").select("current_stage, status, closed, stage_assignee_id").eq("consultancy_id", cid).execute().data or []
    fees = admin.table("fee_records").select("amount, status").eq("consultancy_id", cid).execute().data or []

    total = len(aps)
    active = len([a for a in aps if not a["closed"]])
    closed = len([a for a in aps if a["closed"]])
    unassigned = len([a for a in aps if not a["closed"] and not a["stage_assignee_id"]])
    conversion = round(closed / total * 100, 1) if total else 0

    stage_counts = {}
    for a in aps:
        if not a["closed"]:
            stage_counts[a["current_stage"]] = stage_counts.get(a["current_stage"], 0) + 1

    return {
        "total": total,
        "active": active,
        "closed": closed,
        "unassigned": unassigned,
        "conversion_ratio": conversion,
        "stage_distribution": stage_counts,
        "finance": {
            "collected": sum(r["amount"] for r in fees if r["status"] == "paid"),
            "pending": sum(r["amount"] for r in fees if r["status"] == "pending"),
        }
    }

@analytics_router.get("/team")
async def team_analytics(current_user: dict = Depends(require_owner)):
    admin = get_supabase_admin()
    cid = current_user["consultancy_id"]
    staff = admin.table("profiles").select("id, full_name, role")\
        .eq("consultancy_id", cid)\
        .neq("role", "owner").neq("role", "student").execute().data or []

    result = []
    for person in staff:
        active = admin.table("applicants").select("id")\
            .eq("stage_assignee_id", person["id"])\
            .eq("closed", False).execute().data or []
        pending_tasks = admin.table("tasks").select("id")\
            .eq("assigned_to", person["id"])\
            .eq("is_done", False).execute().data or []
        result.append({
            **person,
            "active_applicants": len(active),
            "pending_tasks": len(pending_tasks),
        })
    return result


# ─────────────────────────────────────────────────────────────
# NOTIFICATIONS
# ─────────────────────────────────────────────────────────────
notifs_router = APIRouter(prefix="/notifications", tags=["Notifications"])

@notifs_router.get("/")
async def get_notifications(current_user: dict = Depends(get_current_user)):
    admin = get_supabase_admin()
    resp = admin.table("notifications")\
        .select("*")\
        .eq("user_id", current_user["id"])\
        .order("created_at", desc=True)\
        .limit(50).execute()
    return resp.data or []

@notifs_router.patch("/{notif_id}/read")
async def mark_read(notif_id: UUID, current_user: dict = Depends(get_current_user)):
    admin = get_supabase_admin()
    admin.table("notifications").update({"is_read": True}).eq("id", str(notif_id)).execute()
    return {"message": "Marked as read"}

@notifs_router.patch("/read-all")
async def mark_all_read(current_user: dict = Depends(get_current_user)):
    admin = get_supabase_admin()
    admin.table("notifications").update({"is_read": True})\
        .eq("user_id", current_user["id"]).execute()
    return {"message": "All marked as read"}


# ─────────────────────────────────────────────────────────────
# AI — SOP Generator + Visa Rejection Predictor
# ─────────────────────────────────────────────────────────────
ai_router = APIRouter(prefix="/ai", tags=["AI"])

@ai_router.post("/sop")
async def generate_sop(body: SOPGenerateRequest, current_user: dict = Depends(require_staff)):
    """Generate a Statement of Purpose using Claude API."""
    from core.config import get_settings
    import anthropic

    settings = get_settings()
    client = anthropic.Anthropic(api_key=settings.anthropic_api_key)

    prompt = f"""You are an expert Statement of Purpose (SOP) writer for international student visa applications.

Write a professional, compelling, and authentic SOP for the following student:

**Student:** {body.student_name}
**Target Country:** {body.country}
**Course:** {body.course}
**University:** {body.university}
**Academic Background:** {body.academic_background}
**Work Experience:** {body.work_experience or 'None'}
**Extra-Curriculars:** {body.extra_curriculars or 'None'}
**Why This Course:** {body.why_this_course}
**Why This Country:** {body.why_this_country}
**Career Goals:** {body.career_goals}

Write a 600-800 word SOP that is:
- Genuine and specific to this student
- Structured: Introduction → Academic Background → Why This Course → Why This Country → Career Goals → Conclusion
- Free of clichés
- Visa-officer appropriate

Return only the SOP text, no extra commentary."""

    message = client.messages.create(
        model="claude-sonnet-4-20250514",
        max_tokens=1500,
        messages=[{"role": "user", "content": prompt}],
    )

    sop_text = message.content[0].text

    # Save SOP as a note on the applicant
    admin = get_supabase_admin()
    admin.table("notes").insert({
        "applicant_id": str(body.applicant_id),
        "author_id": current_user["id"],
        "content": f"[AI-Generated SOP]\n\n{sop_text}",
        "is_system": False,
    }).execute()

    return {"sop": sop_text}


@ai_router.post("/visa-check")
async def visa_rejection_check(body: VisaRejectionCheckRequest, current_user: dict = Depends(require_staff)):
    """AI-based visa rejection risk assessment."""
    from core.config import get_settings
    import anthropic

    settings = get_settings()
    client = anthropic.Anthropic(api_key=settings.anthropic_api_key)

    prompt = f"""You are a visa application risk assessment expert specializing in Indian student visas.

Assess the risk of visa rejection for this applicant and provide a detailed report:

**Country:** {body.country}
**Course:** {body.course}
**IELTS Score:** {body.ielts_score or 'Not provided'}
**Finances Sufficient:** {'Yes' if body.finances_sufficient else 'No'}
**Prior Visa Rejection:** {'Yes' if body.prior_visa_rejection else 'No'}
**Gap Years:** {body.gap_years}
**Additional Notes:** {body.additional_notes or 'None'}

Respond in this exact JSON format:
{{
  "risk_level": "Low|Medium|High",
  "risk_score": <0-100>,
  "key_concerns": ["concern 1", "concern 2"],
  "strengths": ["strength 1", "strength 2"],
  "recommendations": ["action 1", "action 2"],
  "summary": "2-3 sentence overall assessment"
}}"""

    message = client.messages.create(
        model="claude-sonnet-4-20250514",
        max_tokens=800,
        messages=[{"role": "user", "content": prompt}],
    )

    import json
    try:
        result = json.loads(message.content[0].text)
    except Exception:
        result = {"raw": message.content[0].text}

    # Save assessment as a note
    admin = get_supabase_admin()
    admin.table("notes").insert({
        "applicant_id": str(body.applicant_id),
        "author_id": current_user["id"],
        "content": f"[AI Visa Risk Assessment — {result.get('risk_level','Unknown')} Risk]\n{result.get('summary','')}",
        "is_system": False,
    }).execute()

    return result


# ─────────────────────────────────────────────────────────────
# TEAM (staff list for owner)
# ─────────────────────────────────────────────────────────────
team_router = APIRouter(prefix="/team", tags=["Team"])

@team_router.get("/")
async def get_team(current_user: dict = Depends(require_owner)):
    admin = get_supabase_admin()
    resp = admin.table("profiles")\
        .select("id, full_name, role, email, phone, photo_url")\
        .eq("consultancy_id", current_user["consultancy_id"])\
        .neq("role", "student").execute()
    return resp.data or []
