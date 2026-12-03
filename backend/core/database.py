from supabase import create_client, Client
from core.config import get_settings

_settings = get_settings()

# Public client — respects RLS (use for user-scoped queries with JWT)
def get_supabase() -> Client:
    return create_client(_settings.supabase_url, _settings.supabase_anon_key)

# Service role client — bypasses RLS (use only in trusted server-side operations)
def get_supabase_admin() -> Client:
    return create_client(_settings.supabase_url, _settings.supabase_service_role_key)
