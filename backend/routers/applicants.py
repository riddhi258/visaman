from fastapi import APIRouter, HTTPException, Depends, Query
from typing import Optional
from uuid import UUID
from datetime import date
from core.database import get_supabase_admin
from core.auth import get_current_user, require_owner, require_staff
from models.schemas import (
    ApplicantCreate, ApplicantUpdate,
    StageForwardRequest, StageBackRequest,
    PickUpRequest, CloseApplicantRequest,
)

router = APIRouter(prefix="/applicants", tags=["Applicants"])

STAGE_ORDER = [
    "lead_generation", "counselling", "documentation",
    "application", "offer_letter", "visa_filing", "post_visa"
]

STAGE_ROLE_MAP = {
    "lead_generation": "counsellor",
    "counselling":     "counsellor",
    "documentation":   "doc_officer",
    "application":     "visa_officer",
    "offer_letter":    "visa_officer",
    "visa_filing":     "visa_officer",
    "post_visa":       "visa_officer",
}


def _check_consultancy(user: dict, applicant: dict):
    if applicant.get("consultancy_id") != user.get("consultancy_id"):
        raise HTTPException(status_code=403, detail="Access denied")


# ── LIST ─────────────────────────────────────────────────────
@router.get("/")
async def list_applicants(
    closed: Optional[bool] = None,
    stage: Optional[str] = None,
    country_id: Optional[UUID] = None,
    assignee_id: Optional[UUID] = None,
    current_user: dict = Depends(get_current_user),
):
    admin = get_supabase_admin()
    role = current_user["role"]
    cid = current_user["consultancy_id"]

    q = admin.table("applicants")\
        .select("*, country:countries(name, flag_emoji), assignee:profiles!stage_assignee_id(id, full_name, role)")\
        .eq("consultancy_id", cid)

    # Students see only their own
    if role == "student":
        q = q.eq("student_user_id", current_user["id"])

    if closed is not None:
        q = q.eq("closed", closed)
    if stage:
        q = q.eq("current_stage", stage)
    if country_id:
        q = q.eq("country_id", str(country_id))
    if assignee_id:
        q = q.eq("stage_assignee_id", str(assignee_id))

    resp = q.order("created_at", desc=True).execute()
    return resp.data or []


# ── GET ONE ──────────────────────────────────────────────────
@router.get("/{applicant_id}")
async def get_applicant(
    applicant_id: UUID,
    current_user: dict = Depends(get_current_user),
):
    admin = get_supabase_admin()
    resp = admin.table("applicants")\
        .select("*, country:countries(name, flag_emoji), assignee:profiles!stage_assignee_id(id, full_name, role)")\
        .eq("id", str(applicant_id)).single().execute()

    if not resp.data:
        raise HTTPException(status_code=404, detail="Applicant not found")

    _check_consultancy(current_user, resp.data)
    return resp.data


# ── CREATE ───────────────────────────────────────────────────
@router.post("/", status_code=201)
async def create_applicant(
    body: ApplicantCreate,
    current_user: dict = Depends(require_staff),
):
    if current_user["role"] not in ("owner", "counsellor"):
        raise HTTPException(status_code=403, detail="Only owner or counsellor can create applicants")

    admin = get_supabase_admin()
    data = body.model_dump(exclude_none=True)
    data["consultancy_id"] = current_user["consultancy_id"]
    data["current_stage"] = "lead_generation"
    data["status"] = "new"

    if "country_id" in data:
        data["country_id"] = str(data["country_id"])

    resp = admin.table("applicants").insert(data).execute()
    applicant = resp.data[0]

    # Record initial stage history
    admin.table("stage_history").insert({
        "applicant_id": applicant["id"],
        "stage": "lead_generation",
        "assignee_id": current_user["id"],
        "direction": "forward",
    }).execute()

    return applicant


# ── UPDATE ───────────────────────────────────────────────────
@router.patch("/{applicant_id}")
async def update_applicant(
    applicant_id: UUID,
    body: ApplicantUpdate,
    current_user: dict = Depends(require_staff),
):
    admin = get_supabase_admin()
    existing = admin.table("applicants").select("consultancy_id").eq("id", str(applicant_id)).single().execute()
    if not existing.data:
        raise HTTPException(status_code=404, detail="Applicant not found")
    _check_consultancy(current_user, existing.data)

    updates = body.model_dump(exclude_none=True)
    if "country_id" in updates:
        updates["country_id"] = str(updates["country_id"])

    resp = admin.table("applicants").update(updates).eq("id", str(applicant_id)).execute()
    return resp.data[0]


# ── PICK UP ──────────────────────────────────────────────────
@router.post("/pick-up")
async def pick_up_applicant(
    body: PickUpRequest,
    current_user: dict = Depends(require_staff),
):
    """Role-person picks up an unassigned applicant at their stage."""
    admin = get_supabase_admin()
    ap = admin.table("applicants").select("*").eq("id", str(body.applicant_id)).single().execute()
    if not ap.data:
        raise HTTPException(status_code=404, detail="Applicant not found")

    applicant = ap.data
    _check_consultancy(current_user, applicant)

    expected_role = STAGE_ROLE_MAP.get(applicant["current_stage"])
    if current_user["role"] not in ("owner", expected_role):
        raise HTTPException(
            status_code=403,
            detail=f"Only '{expected_role}' can pick up applicants at this stage"
        )

    if applicant["stage_assignee_id"]:
        raise HTTPException(status_code=409, detail="Applicant is already assigned")

    admin.table("applicants")\
        .update({"stage_assignee_id": current_user["id"]})\
        .eq("id", str(body.applicant_id)).execute()

    # Update stage history
    admin.table("stage_history")\
        .update({"assignee_id": current_user["id"]})\
        .eq("applicant_id", str(body.applicant_id))\
        .eq("stage", applicant["current_stage"])\
        .is_("completed_at", "null").execute()

    return {"message": "Applicant picked up successfully"}


# ── MOVE FORWARD ─────────────────────────────────────────────
@router.post("/forward")
async def move_forward(
    body: StageForwardRequest,
    current_user: dict = Depends(require_staff),
):
    """Move applicant to the next stage. Becomes unassigned for next role."""
    admin = get_supabase_admin()
    ap = admin.table("applicants").select("*").eq("id", str(body.applicant_id)).single().execute()
    if not ap.data:
        raise HTTPException(status_code=404, detail="Applicant not found")

    applicant = ap.data
    _check_consultancy(current_user, applicant)

    # Only assignee or owner can move forward
    if current_user["role"] != "owner" and applicant["stage_assignee_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="You are not assigned to this applicant")

    current_idx = STAGE_ORDER.index(applicant["current_stage"])
    if current_idx >= len(STAGE_ORDER) - 1:
        raise HTTPException(status_code=400, detail="Applicant is already at the final stage")

    next_stage = STAGE_ORDER[current_idx + 1]

    # Complete current stage history
    from datetime import datetime
    admin.table("stage_history")\
        .update({"completed_at": datetime.utcnow().isoformat()})\
        .eq("applicant_id", str(body.applicant_id))\
        .eq("stage", applicant["current_stage"])\
        .is_("completed_at", "null").execute()

    # Update applicant
    admin.table("applicants").update({
        "current_stage": next_stage,
        "stage_assignee_id": None,
        "status": "on-track",
    }).eq("id", str(body.applicant_id)).execute()

    # Create next stage history entry
    admin.table("stage_history").insert({
        "applicant_id": str(body.applicant_id),
        "stage": next_stage,
        "direction": "forward",
    }).execute()

    # Notify owner of unassigned applicant
    _notify_owner_unassigned(admin, applicant, next_stage, current_user)

    return {"message": f"Applicant moved to {next_stage}", "new_stage": next_stage}


# ── SEND BACK ────────────────────────────────────────────────
@router.post("/send-back")
async def send_back(
    body: StageBackRequest,
    current_user: dict = Depends(require_staff),
):
    """Send applicant back to previous stage with a mandatory note."""
    if not body.note.strip():
        raise HTTPException(status_code=422, detail="Note cannot be empty when sending back")

    admin = get_supabase_admin()
    ap = admin.table("applicants").select("*").eq("id", str(body.applicant_id)).single().execute()
    if not ap.data:
        raise HTTPException(status_code=404, detail="Applicant not found")

    applicant = ap.data
    _check_consultancy(current_user, applicant)

    if current_user["role"] != "owner" and applicant["stage_assignee_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="You are not assigned to this applicant")

    current_idx = STAGE_ORDER.index(applicant["current_stage"])
    if current_idx <= 0:
        raise HTTPException(status_code=400, detail="Applicant is already at the first stage")

    prev_stage = STAGE_ORDER[current_idx - 1]

    # Add system note
    admin.table("notes").insert({
        "applicant_id": str(body.applicant_id),
        "author_id": current_user["id"],
        "content": f"[Sent back to {prev_stage.replace('_', ' ').title()}] {body.note}",
        "is_system": True,
    }).execute()

    # Record backward stage history
    admin.table("stage_history").insert({
        "applicant_id": str(body.applicant_id),
        "stage": prev_stage,
        "direction": "backward",
        "note": body.note,
    }).execute()

    # Update applicant
    admin.table("applicants").update({
        "current_stage": prev_stage,
        "stage_assignee_id": None,
    }).eq("id", str(body.applicant_id)).execute()

    return {"message": f"Applicant sent back to {prev_stage}", "new_stage": prev_stage}


# ── CLOSE ────────────────────────────────────────────────────
@router.post("/close")
async def close_applicant(
    body: CloseApplicantRequest,
    current_user: dict = Depends(require_owner),
):
    """Owner closes an applicant after post-visa stage is complete."""
    admin = get_supabase_admin()
    ap = admin.table("applicants").select("*").eq("id", str(body.applicant_id)).single().execute()
    if not ap.data:
        raise HTTPException(status_code=404, detail="Applicant not found")

    applicant = ap.data
    _check_consultancy(current_user, applicant)

    if applicant["current_stage"] != "post_visa":
        raise HTTPException(status_code=400, detail="Applicant must be in Post-Visa stage to close")

    if applicant["closed"]:
        raise HTTPException(status_code=409, detail="Applicant is already closed")

    from datetime import datetime
    today = datetime.utcnow().date().isoformat()

    admin.table("applicants").update({
        "closed": True,
        "closed_on": today,
        "closed_by": current_user["id"],
        "status": "closed",
        "stage_assignee_id": None,
    }).eq("id", str(body.applicant_id)).execute()

    # System note
    admin.table("notes").insert({
        "applicant_id": str(body.applicant_id),
        "author_id": current_user["id"],
        "content": f"Applicant closed by {current_user['full_name']} on {today}. Visa process complete.",
        "is_system": True,
    }).execute()

    return {"message": "Applicant closed and archived successfully"}


# ── STAGE HISTORY ────────────────────────────────────────────
@router.get("/{applicant_id}/journey")
async def get_journey(
    applicant_id: UUID,
    current_user: dict = Depends(get_current_user),
):
    """Return full stage journey with handler names for an applicant."""
    admin = get_supabase_admin()
    ap = admin.table("applicants").select("consultancy_id, student_user_id").eq("id", str(applicant_id)).single().execute()
    if not ap.data:
        raise HTTPException(status_code=404, detail="Applicant not found")
    _check_consultancy(current_user, ap.data)

    hist = admin.table("stage_history")\
        .select("*, handler:profiles!assignee_id(id, full_name, role)")\
        .eq("applicant_id", str(applicant_id))\
        .order("started_at").execute()

    return hist.data or []


# ── HELPER ───────────────────────────────────────────────────
def _notify_owner_unassigned(admin, applicant, stage, moved_by):
    """Create an in-app notification for owner about unassigned applicant."""
    try:
        owner_resp = admin.table("profiles")\
            .select("id")\
            .eq("consultancy_id", applicant["consultancy_id"])\
            .eq("role", "owner").execute()
        for owner in (owner_resp.data or []):
            admin.table("notifications").insert({
                "user_id": owner["id"],
                "title": f"{applicant['full_name']} moved to {stage.replace('_',' ').title()}",
                "body": f"Moved by {moved_by['full_name']}. Waiting to be assigned.",
                "type": "stage_change",
                "related_id": applicant["id"],
            }).execute()
    except Exception:
        pass  # Non-critical — do not fail the main request
