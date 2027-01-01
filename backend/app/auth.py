from fastapi import Header,HTTPException
from supabase import create_client
from .config import SUPABASE_URL,SUPABASE_ANON_KEY
def get_current_user(authorization:str|None=Header(default=None)):
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401,detail="Missing bearer token")
    if not SUPABASE_URL or not SUPABASE_ANON_KEY:
        raise HTTPException(status_code=500,detail="Configure Supabase in backend/.env")
    token=authorization.split(" ",1)[1].strip()
    try:
        response=create_client(SUPABASE_URL,SUPABASE_ANON_KEY).auth.get_user(token)
        if not response.user: raise ValueError("No user")
        return {"id":str(response.user.id),"email":response.user.email}
    except Exception:
        raise HTTPException(status_code=401,detail="Invalid or expired access token")
