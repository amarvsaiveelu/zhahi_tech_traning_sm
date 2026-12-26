from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import jwt, JWTError
from pydantic import ValidationError
from pymongo.database import Database
from app.core.config import settings
from app.db.database import get_db
from app.modules.auth import models, schemas, services
from app.core.exceptions import CredentialsException, ForbiddenException

oauth2_scheme = OAuth2PasswordBearer(
    tokenUrl=f"{settings.API_V1_STR}/auth/login"
)

def get_current_user(
    db: Database = Depends(get_db), token: str = Depends(oauth2_scheme)
) -> models.User:
    try:
        payload = jwt.decode(
            token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM]
        )
        token_data = schemas.TokenPayload(**payload)
    except (JWTError, ValidationError):
        raise CredentialsException()
    
    user = services.get_user_by_id(db, user_id=token_data.sub)
    if not user:
        raise CredentialsException()
    if not user.is_active:
        raise HTTPException(status_code=400, detail="Inactive user")
    return user

def require_permissions(required_permissions: list[str]):
    def permission_checker(current_user: models.User = Depends(get_current_user)):
        if not current_user.role:
            raise ForbiddenException()
        # SuperAdmin role bypasses all permission checks
        if current_user.role.name == "SuperAdmin":
            return current_user
        user_permissions = current_user.role.permissions or []
        if "*" in user_permissions:
            return current_user
        for perm in required_permissions:
            if perm != "*" and perm not in user_permissions:
                raise ForbiddenException()
        return current_user
    return permission_checker


def require_roles(allowed_roles: list[str]):
    def role_checker(current_user: models.User = Depends(get_current_user)):
        if not current_user.role:
            raise ForbiddenException()
        if current_user.role.name == "SuperAdmin":
            return current_user
        if current_user.role.name not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied. Required role: {', '.join(allowed_roles)}. Your role: {current_user.role.name}"
            )
        return current_user
    return role_checker

