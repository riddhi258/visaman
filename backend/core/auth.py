from datetime import datetime, timedelta
from typing import Optional
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import JWTError, jwt
from core.config import get_settings
from core.database import get_supabase_admin

settings = get_settings()
bearer_scheme = HTTPBearer()


def create_access_token(user_id: str, extra: dict = {}) -> str:
    payload = {
        "sub": user_id,
        "exp": datetime.utcnow() + timedelta(minutes=settings.access_token_expire_minutes),
        **extra,
    }
    return jwt.encode(payload, settings.jwt_secret, algorithm=settings.jwt_algorithm)


def decode_token(token: str) -> dict:
    try:
        return jwt.decode(token, settings.jwt_secret, algorithms=[settings.jwt_algorithm])
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
            headers={"WWW-Authenticate": "Bearer"},
        )


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
) -> dict:
    """Returns full profile dict for the authenticated user."""
    payload = decode_token(credentials.credentials)
    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid token payload")

    admin = get_supabase_admin()
    resp = admin.table("profiles").select("*").eq("id", user_id).single().execute()
    if not resp.data:
        raise HTTPException(status_code=404, detail="User profile not found")
    return resp.data


def require_roles(*roles: str):
    """Dependency factory — raises 403 if caller's role is not in allowed list."""
    async def _check(user: dict = Depends(get_current_user)):
        if user["role"] not in roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Role '{user['role']}' is not allowed to perform this action.",
            )
        return user
    return _check


# Pre-built role dependencies
require_owner          = require_roles("owner")
require_counsellor     = require_roles("owner", "counsellor")
require_doc_officer    = require_roles("owner", "doc_officer")
require_visa_officer   = require_roles("owner", "visa_officer")
require_accounts       = require_roles("owner", "accounts")
require_staff          = require_roles("owner", "counsellor", "doc_officer", "visa_officer", "accounts")
