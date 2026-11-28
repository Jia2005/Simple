from datetime import datetime, timezone
from uuid import uuid4
from fastapi import APIRouter
from app.core.database import insert_record, list_records
from app.schemas import InsuranceApplicationIn

router = APIRouter(prefix="/api/insurance", tags=["insurance"])

@router.post("/applications")
def create_insurance_application(payload: InsuranceApplicationIn):
    now = datetime.now(timezone.utc).isoformat()
    record = payload.model_dump()
    record.update({
        "id": f"DEMO-INS-{uuid4().hex[:8].upper()}",
        "submittedDate": now[:10],
        "createdAt": now,
        "status": "Application Submitted",
        "demo": True,
    })
    insert_record("insurance_applications", record["id"], now, record)
    return record

@router.get("/applications")
def get_insurance_applications():
    return {"items": list_records("insurance_applications"), "demo": True}
