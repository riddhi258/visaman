from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, EmailStr
from typing import Optional
from core.database import get_supabase_admin
from core.config import get_settings

router = APIRouter(prefix="/onboarding", tags=["Onboarding"])

DEFAULT_COUNTRIES = [
    {"name": "Canada",      "flag_emoji": "🇨🇦"},
    {"name": "UK",          "flag_emoji": "🇬🇧"},
    {"name": "Australia",   "flag_emoji": "🇦🇺"},
    {"name": "USA",         "flag_emoji": "🇺🇸"},
    {"name": "Germany",     "flag_emoji": "🇩🇪"},
    {"name": "Ireland",     "flag_emoji": "🇮🇪"},
    {"name": "New Zealand", "flag_emoji": "🇳🇿"},
    {"name": "Netherlands", "flag_emoji": "🇳🇱"},
    {"name": "Dubai",       "flag_emoji": "🇦🇪"},
]


class OnboardingRequest(BaseModel):
    consultancy_name: str
    consultancy_email: Optional[str] = None
    consultancy_phone: Optional[str] = None
    consultancy_address: Optional[str] = None
    owner_full_name: str
    owner_email: EmailStr
    owner_password: str
    owner_phone: Optional[str] = None


# ── Diagnostic endpoint ──────────────────────────────────────
@router.get("/test")
async def test_connection():
    """
    Visit http://localhost:8000/api/v1/onboarding/test
    Shows key loading status and Supabase connection test.
    """
    settings = get_settings()

    # Mask keys — show first 20 and last 5 chars only
    def mask(key: str) -> str:
        if not key or len(key) < 10:
            return f"MISSING OR TOO SHORT ({len(key)} chars)"
        return f"{key[:20]}...{key[-5:]} ({len(key)} chars)"

    url       = settings.supabase_url
    anon      = mask(settings.supabase_anon_key)
    svc       = mask(settings.supabase_service_role_key)

    # Test admin DB connection
    db_ok = False
    db_err = None
    try:
        admin = get_supabase_admin()
        admin.table("consultancies").select("id").limit(1).execute()
        db_ok = True
    except Exception as e:
        db_err = str(e)

    # Test admin auth (the actual operation that's failing)
    auth_ok = False
    auth_err = None
    try:
        admin = get_supabase_admin()
        # List users — requires service role
        admin.auth.admin.list_users()
        auth_ok = True
    except Exception as e:
        auth_err = str(e)

    return {
        "keys_loaded": {
            "supabase_url":              url,
            "supabase_anon_key":         anon,
            "supabase_service_role_key": svc,
        },
        "db_connection": {
            "ok":    db_ok,
            "error": db_err,
        },
        "auth_admin_access": {
            "ok":    auth_ok,
            "error": auth_err,
        },
        "diagnosis": (
            "✅ Everything looks good — try onboarding again." if (db_ok and auth_ok)
            else "❌ auth_admin_access failed — service_role key is wrong or env not loaded."
            if (db_ok and not auth_ok)
            else "❌ DB connection failed — check SUPABASE_URL and keys."
        ),
    }


# ── Main onboarding endpoint ─────────────────────────────────
@router.post("/register", status_code=201)
async def register_consultancy(body: OnboardingRequest):
    admin = get_supabase_admin()
    owner_user_id = None

    # Step 1: Create Auth user
    try:
        auth_resp = admin.auth.admin.create_user({
            "email": body.owner_email,
            "password": body.owner_password,
            "email_confirm": True,
        })
        owner_user_id = auth_resp.user.id
    except Exception as e:
        err = str(e)
        if "already registered" in err.lower() or "already exists" in err.lower():
            raise HTTPException(
                status_code=400,
                detail=f"Email '{body.owner_email}' already exists. Use a different email or go to /login.",
            )
        raise HTTPException(
            status_code=400,
            detail=(
                f"Auth error: {err}. "
                "If this is a 401, your SUPABASE_SERVICE_ROLE_KEY is wrong. "
                "Visit /api/v1/onboarding/test for diagnostics."
            ),
        )

    # Step 2: Create consultancy
    try:
        consultancy_resp = admin.table("consultancies").insert({
            "name":    body.consultancy_name,
            "email":   body.consultancy_email,
            "phone":   body.consultancy_phone,
            "address": body.consultancy_address,
        }).execute()
        consultancy = consultancy_resp.data[0]
        consultancy_id = consultancy["id"]
    except Exception as e:
        try:
            admin.auth.admin.delete_user(owner_user_id)
        except Exception:
            pass
        raise HTTPException(status_code=500, detail=f"Consultancy error: {str(e)}")

    # Step 3: Create owner profile
    try:
        admin.table("profiles").insert({
            "id":              owner_user_id,
            "full_name":       body.owner_full_name,
            "email":           body.owner_email,
            "role":            "owner",
            "phone":           body.owner_phone,
            "consultancy_id":  consultancy_id,
        }).execute()
    except Exception as e:
        try:
            admin.auth.admin.delete_user(owner_user_id)
            admin.table("consultancies").delete().eq("id", consultancy_id).execute()
        except Exception:
            pass
        raise HTTPException(status_code=500, detail=f"Profile error: {str(e)}")

    # Step 4: Link owner to consultancy
    try:
        admin.table("consultancies").update({"owner_id": owner_user_id}).eq("id", consultancy_id).execute()
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Link error: {str(e)}")

    # Step 5: Seed default countries
    try:
        admin.table("countries").insert([
            {"consultancy_id": consultancy_id, **c}
            for c in DEFAULT_COUNTRIES
        ]).execute()
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Countries error: {str(e)}")

    return {
        "message":          "Consultancy registered successfully",
        "consultancy_id":   consultancy_id,
        "owner_user_id":    owner_user_id,
        "consultancy_name": body.consultancy_name,
        "countries_seeded": len(DEFAULT_COUNTRIES),
    }
