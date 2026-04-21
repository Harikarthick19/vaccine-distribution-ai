from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, EmailStr
from security.auth import (
    get_current_user, 
    PermissionChecker, 
    load_users, 
    save_users, 
    get_password_hash
)

router = APIRouter()

class UserBase(BaseModel):
    email: EmailStr
    name: str
    role: str
    assigned_district: Optional[str] = None

class UserCreate(UserBase):
    password: str

class UserUpdate(BaseModel):
    name: Optional[str] = None
    role: Optional[str] = None
    assigned_district: Optional[str] = None
    password: Optional[str] = None

class UserResponse(UserBase):
    pass

@router.get("", response_model=List[UserResponse])
async def list_users(current_user: dict = Depends(PermissionChecker("admin"))):
    """
    List all users. Admin only.
    """
    users = load_users()
    # Remove password hashes from response
    return [UserResponse(**u) for u in users]

@router.post("", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def create_user(user: UserCreate, current_user: dict = Depends(PermissionChecker("admin"))):
    """
    Create a new user. Admin only.
    """
    users = load_users()
    if any(u["email"] == user.email for u in users):
        raise HTTPException(status_code=400, detail="Email already registered")
    
    new_user = user.dict()
    password = new_user.pop("password")
    new_user["password_hash"] = get_password_hash(password)
    
    users.append(new_user)
    save_users(users)
    
    # Audit log
    from security.hash_chain import append_event
    append_event({
        "event_type": "USER_CREATED",
        "email": user.email,
        "created_by": current_user["email"],
        "role": user.role
    })
    
    return UserResponse(**new_user)

@router.delete("/{email}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_user(email: str, current_user: dict = Depends(PermissionChecker("admin"))):
    """
    Delete a user. Admin only.
    """
    users = load_users()
    user_to_delete = next((u for u in users if u["email"] == email), None)
    
    if not user_to_delete:
        raise HTTPException(status_code=404, detail="User not found")
        
    if email == current_user["email"]:
        raise HTTPException(status_code=400, detail="Cannot delete your own account")
    
    new_users = [u for u in users if u["email"] != email]
    save_users(new_users)
    
    # Audit log
    from security.hash_chain import append_event
    append_event({
        "event_type": "USER_DELETED",
        "email": email,
        "deleted_by": current_user["email"]
    })
    
    return None
