from datetime import datetime, timezone
from uuid import uuid4
from fastapi import APIRouter
from app.core.database import insert_record, list_records
from app.schemas import LoanApplicationIn

router = APIRouter(prefix="/api/loans", tags=["loans"])

@router.post("/applications")
def create_loan_application(payload: LoanApplicationIn):
    now = datetime.now(timezone.utc).isoformat()
    record = payload.model_dump()
    record.update({
        "id": f"DEMO-LOAN-{uuid4().hex[:8].upper()}",
        "submittedDate": now[:10],
        "createdAt": now,
        "status": "Submitted",
        "demo": True,
    })
    insert_record("loan_applications", record["id"], now, record)
    return record

@router.get("/applications")
def get_loan_applications():
    return {"items": list_records("loan_applications"), "demo": True}
