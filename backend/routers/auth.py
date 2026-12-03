from fastapi import APIRouter, HTTPException, Depends
from core.database import get_supabase_admin, get_supabase
from core.auth import get_current_user, create_access_token, require_owner
from models.schemas import (
    LoginRequest, LoginResponse,
    RegisterStaffRequest, RegisterStudentRequest,
    ProfileUpdate,
)

router = APIRouter(prefix="/auth", tags=["Auth"])


@router.post("/login", response_model=LoginResponse)
async def login(body: LoginRequest):
    """Authenticate any user (all roles) and return a JWT + profile."""
    admin = get_supabase_admin()
    anon  = get_supabase()

    # Sign in via anon client (required for sign_in_with_password)
    try:
        resp = anon.auth.sign_in_with_password({
            "email": body.email,
            "password": body.password,
        })
    except Exception as e:
        raise HTTPException(status_code=401, detail="Invalid email or password")

    if not resp.user:
        raise HTTPException(status_code=401, detail="Invalid email or password")

    # Fetch profile using admin client
    profile_resp = admin.table("profiles").select("*").eq("id", resp.user.id).single().execute()
    if not profile_resp.data:
        raise HTTPException(status_code=404, detail="Profile not found")

    profile = profile_resp.data
    token = create_access_token(str(resp.user.id), {"role": profile["role"]})

    return LoginResponse(access_token=token, profile=profile)


@router.post("/register/staff", status_code=201)
async def register_staff(
    body: RegisterStaffRequest,
    current_user: dict = Depends(require_owner),
):
    """Owner creates a new staff account (counsellor / doc_officer / visa_officer / accounts)."""
    admin = get_supabase_admin()

    # Create Supabase Auth user
    try:
        auth_resp = admin.auth.admin.create_user({
            "email": body.email,
            "password": body.password,
            "email_confirm": True,
        })
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Could not create user: {str(e)}")

    user_id = auth_resp.user.id

    # full_name defaults to email prefix — role-person completes their profile on Settings page
    display_name = body.full_name.strip() if body.full_name else body.email.split("@")[0]

    # Create profile
    profile = {
        "id": user_id,
        "full_name": display_name,
        "email": body.email,
        "role": body.role,
        "phone": body.phone,
        "consultancy_id": current_user["consultancy_id"],
    }
    admin.table("profiles").insert(profile).execute()

    return {"message": "Staff member created successfully", "user_id": user_id}


@router.post("/register/student", status_code=201)
async def register_student(
    body: RegisterStudentRequest,
    current_user: dict = Depends(require_owner),
):
    """Owner creates a login for an existing applicant (student role)."""
    admin = get_supabase_admin()

    # Verify applicant exists in this consultancy
    ap_resp = admin.table("applicants")\
        .select("id, full_name")\
        .eq("id", str(body.applicant_id))\
        .eq("consultancy_id", current_user["consultancy_id"])\
        .single().execute()

    if not ap_resp.data:
        raise HTTPException(status_code=404, detail="Applicant not found in your consultancy")

    # Create Supabase Auth user
    try:
        auth_resp = admin.auth.admin.create_user({
            "email": body.email,
            "password": body.password,
            "email_confirm": True,
        })
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Could not create user: {str(e)}")

    user_id = auth_resp.user.id

    # Create profile
    admin.table("profiles").insert({
        "id": user_id,
        "full_name": body.full_name,
        "email": body.email,
        "phone": body.phone,
        "role": "student",
        "consultancy_id": current_user["consultancy_id"],
    }).execute()

    # Link profile to applicant
    admin.table("applicants")\
        .update({"student_user_id": user_id})\
        .eq("id", str(body.applicant_id)).execute()

    return {"message": "Student login created", "user_id": user_id}


@router.get("/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    """Return current user's profile."""
    return current_user


@router.patch("/me")
async def update_me(
    body: ProfileUpdate,
    current_user: dict = Depends(get_current_user),
):
    """Update own profile."""
    admin = get_supabase_admin()
    updates = body.model_dump(exclude_none=True)
    if not updates:
        raise HTTPException(status_code=400, detail="No fields to update")

    resp = admin.table("profiles")\
        .update(updates)\
        .eq("id", current_user["id"])\
        .execute()
    return resp.data[0] if resp.data else {}


@router.post("/logout")
async def logout(current_user: dict = Depends(get_current_user)):
    """Invalidate session. Frontend should clear token from storage."""
    return {"message": "Logged out successfully"}
