from pydantic import BaseModel, EmailStr
from uuid import UUID
from typing import List, Optional

# Shared properties
class UserBase(BaseModel):
    email: EmailStr
    first_name: str
    last_name: str
    is_active: Optional[bool] = True
    role_id: Optional[int] = None

# Properties to receive via API on creation
class UserCreate(UserBase):
    password: str

# Properties to receive via API on update
class UserUpdate(UserBase):
    password: Optional[str] = None

class RoleBase(BaseModel):
    name: str
    permissions: List[str] = []

class Role(RoleBase):
    id: int
    class Config:
        from_attributes = True

class UserInDBBase(UserBase):
    id: UUID
    role: Optional[Role] = None

    class Config:
        from_attributes = True

# Additional properties to return via API
class User(UserInDBBase):
    photo_url: Optional[str] = None

# Token schemas
class Token(BaseModel):
    access_token: str
    token_type: str

class TokenPayload(BaseModel):
    sub: Optional[str] = None
