import os
import json
import datetime
from typing import Optional, List, Dict
from pathlib import Path
from jose import JWTError, jwt
from passlib.context import CryptContext
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer

# Security configuration
SECRET_KEY = os.getenv("VAXAI_SECRET_KEY", "b3d9...very-long-and-secure-random-string...f12a")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 8  # 8 hours

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="api/auth/login")

SECURITY_DIR = Path(__file__).parent
USERS_FILE = SECURITY_DIR / "users.json"

# Centralized RBAC Matrix imported from encryption.py
from security.encryption import RBAC as RBAC_POLICIES

def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password):
    return pwd_context.hash(password)

def authenticate_user(email: str, password: str) -> Optional[dict]:
    user = get_user_by_email(email)
    if not user:
        return None
    if not verify_password(password, user["password_hash"]):
        return None
    return user

def create_access_token(data: dict, expires_delta: Optional[datetime.timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.datetime.utcnow() + expires_delta
    else:
        expire = datetime.datetime.utcnow() + datetime.timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

def load_users() -> List[Dict]:
    if not USERS_FILE.exists():
        return []
    with open(USERS_FILE, "r") as f:
        return json.load(f)

def save_users(users: List[Dict]):
    with open(USERS_FILE, "w") as f:
        json.dump(users, f, indent=2)

def get_user_by_email(email: str) -> Optional[Dict]:
    users = load_users()
    for user in users:
        if user["email"] == email:
            return user
    return None

async def get_current_user(token: str = Depends(oauth2_scheme)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        email: str = payload.get("sub")
        if email is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception
    
    user = get_user_by_email(email)
    if user is None:
        raise credentials_exception
    return user

class PermissionChecker:
    def __init__(self, permission_str: str):
        """
        permission_str format: "resource:action" (e.g., "supply:read")
        """
        self.permission_str = permission_str

    def __call__(self, user: dict = Depends(get_current_user)):
        role = user.get("role")
        policies = RBAC_POLICIES.get(role, {})
        
        # Admin bypass
        if role == "admin":
            return True
            
        try:
            resource, action = self.permission_str.split(":")
            if action in policies.get(resource, []):
                return True
        except ValueError:
            # Fallback for simple string checks if any exist
            if self.permission_str in policies:
                return True
            
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Operation '{self.permission_str}' not permitted for role: {role}"
        )

def check_district_access(user: dict, target_district: str):
    """
    ABAC: Check if doctor is assigned to the target district.
    Admins bypass this check.
    """
    if user["role"] == "admin":
        return True
    
    assigned_district = user.get("assigned_district")
    if assigned_district and assigned_district == target_district:
        return True
        
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail=f"Access denied for district: {target_district}. User assigned to: {assigned_district}"
    )
