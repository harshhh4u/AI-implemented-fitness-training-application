from pydantic import BaseModel, EmailStr, ConfigDict, Field
from uuid import UUID
from typing import Literal

class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8)
    role: Literal['TRAINER', 'CLIENT'] = 'CLIENT'

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str = 'bearer'

class UserOut(BaseModel):
    id: UUID
    email: str
    role: str
    assigned_trainer_id: UUID | None = None
    
    model_config = ConfigDict(from_attributes=True)

class TokenData(BaseModel):
    user_id: UUID | None = None
