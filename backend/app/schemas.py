from typing import Literal, Optional
from pydantic import BaseModel, Field, ConfigDict

class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)

class ChatAction(BaseModel):
    label: str
    route: str
    subtitle: Optional[str] = None

class ChatResponse(BaseModel):
    text: str
    actions: list[ChatAction] = Field(default_factory=list)

class LoanApplicationIn(BaseModel):
    model_config = ConfigDict(extra="allow")
    type: Literal["personal", "merchant"]
    lenderName: str = "Demo Partner Lender"
    amount: float = Field(gt=0, le=10_000_000)
    tenureMonths: int = Field(gt=0, le=120)
    interestRate: float = Field(ge=0, le=100)
    emiOrInstallment: float = Field(ge=0)
    installmentLabel: str = "Monthly EMI"
    processingFee: float = Field(ge=0)
    applicantName: str = Field(min_length=2, max_length=120)
    businessName: Optional[str] = None
    bankSummary: str = "Demo bank account"
    status: str = "Submitted"

class InsuranceApplicationIn(BaseModel):
    model_config = ConfigDict(extra="allow")
    productType: Literal["health", "life", "car", "bike"]
    insurer: str
    planName: str
    coverageLabel: str
    premium: float = Field(ge=0)
    holderName: str = Field(min_length=2, max_length=120)
    status: str = "Application Submitted"

class DemoPaymentIn(BaseModel):
    recipientName: str = Field(min_length=1, max_length=120)
    recipientSubtitle: str = ""
    amount: float = Field(gt=0, le=1_000_000)
    category: str = "upi"
    bankName: str = "Demo Bank"
    simulateFailure: bool = False
