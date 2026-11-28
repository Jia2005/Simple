from datetime import datetime, timezone
from uuid import uuid4
from fastapi import APIRouter
from app.core.database import insert_record, list_records
from app.schemas import DemoPaymentIn

router = APIRouter(prefix="/api", tags=["demo payments"])

@router.post("/payments/simulate")
def simulate_payment(payload: DemoPaymentIn):
    now = datetime.now(timezone.utc).isoformat()
    success = not payload.simulateFailure
    record = {
        "id": f"DEMO-TXN-{uuid4().hex[:10].upper()}",
        "title": payload.recipientName,
        "subtitle": payload.recipientSubtitle,
        "amount": payload.amount,
        "category": payload.category,
        "bankName": payload.bankName,
        "status": "completed" if success else "failed",
        "type": "debit",
        "createdAt": now,
        "upiRef": f"DEMO{uuid4().hex[:12].upper()}",
        "demo": True,
        "note": "Simulated only. No real funds were moved.",
    }
    insert_record("transactions", record["id"], now, record)
    return {"success": success, "transaction": record,
            "failureReason": None if success else "Demo bank decline simulated."}

@router.get("/transactions")
def get_transactions():
    return {"items": list_records("transactions"), "demo": True}
