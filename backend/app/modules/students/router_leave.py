from fastapi import APIRouter, Depends, HTTPException
from pymongo.database import Database
from uuid import UUID

from app.db.database import get_db
from app.modules.auth.models import User
from app.api.dependencies import get_current_user, require_permissions
from app.modules.students import schemas_leave, services_leave

router = APIRouter()


@router.post("", response_model=schemas_leave.StudentLeaveResponse)
def request_leave(
    *,
    db: Database = Depends(get_db),
    leave_in: schemas_leave.StudentLeaveCreate,
    current_user: User = Depends(get_current_user)
):
    return services_leave.request_leave(db, leave_in=leave_in)


@router.get("/my/{student_id}")
def get_my_leaves(
    *,
    db: Database = Depends(get_db),
    student_id: UUID,
    current_user: User = Depends(get_current_user)
):
    return services_leave.get_student_leaves(db, student_id=student_id)


@router.get("/pending")
def get_pending_leaves(
    *,
    db: Database = Depends(get_db),
    current_user: User = Depends(require_permissions(["*"]))
):
    return services_leave.get_pending_leaves(db)


@router.put("/{leave_id}/approve")
def approve_leave(
    *,
    db: Database = Depends(get_db),
    leave_id: UUID,
    current_user: User = Depends(require_permissions(["*"]))
):
    leave = services_leave.approve_leave(db, leave_id=leave_id, approved_by=current_user.id)
    return {"message": "Leave approved", "id": str(leave.id), "status": leave.status}


@router.put("/{leave_id}/reject")
def reject_leave(
    *,
    db: Database = Depends(get_db),
    leave_id: UUID,
    current_user: User = Depends(require_permissions(["*"]))
):
    leave = services_leave.reject_leave(db, leave_id=leave_id)
    return {"message": "Leave rejected", "id": str(leave.id), "status": leave.status}
