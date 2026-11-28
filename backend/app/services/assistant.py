from app.schemas import ChatAction, ChatResponse

def reply_to_message(message: str) -> ChatResponse:
    q = message.lower()

    if any(word in q for word in ("merchant loan", "business loan", "working capital", "shop")):
        return ChatResponse(
            text="I can help you explore the demo merchant-loan journey. You can review an illustrative repayment estimate and submit a simulated application.",
            actions=[
                ChatAction(label="Apply for Business Loan", route="/loans/merchant", subtitle="Demo merchant-loan journey"),
                ChatAction(label="Track Loan Status", route="/loans/status", subtitle="View demo application status"),
            ],
        )
    if any(word in q for word in ("personal loan", "loan", "emi", "credit")):
        return ChatResponse(
            text="Let's explore the demo personal-loan journey. The eligibility and offers shown here are illustrative and are not a lender decision or credit check.",
            actions=[
                ChatAction(label="Apply for Personal Loan", route="/loans/personal", subtitle="Demo application"),
                ChatAction(label="My Loans", route="/loans/my-loans", subtitle="View demo loan records"),
            ],
        )
    if any(word in q for word in ("health insurance", "medical", "hospital", "insurance", "policy")):
        return ChatResponse(
            text="I can help you explore the demo insurance journeys. Coverage, premiums and insurer names are illustrative until connected to an authorised insurer.",
            actions=[
                ChatAction(label="Compare Health Plans", route="/insurance/health", subtitle="Demo health plans"),
                ChatAction(label="Explore Insurance", route="/insurance", subtitle="Health, life, car and bike"),
            ],
        )
    if any(word in q for word in ("transfer", "send money", "upi", "bank")):
        return ChatResponse(
            text="You can open the simulated bank and UPI transfer flow. No real money movement is performed by this demo backend.",
            actions=[
                ChatAction(label="Bank & UPI Transfers", route="/payments/bank-transfer", subtitle="Simulated transfer flow"),
                ChatAction(label="Beneficiaries", route="/payments/beneficiaries", subtitle="Manage demo beneficiaries"),
            ],
        )
    if any(word in q for word in ("electricity", "bill", "recharge", "mobile", "fastag", "dth")):
        return ChatResponse(
            text="I can guide you through the simulated recharge and bill-payment screens. Live bill fetching and payment require an authorised BBPS or service-provider integration.",
            actions=[
                ChatAction(label="Electricity Bill", route="/bills/electricity", subtitle="Demo bill flow"),
                ChatAction(label="Recharges", route="/recharge", subtitle="Demo recharge options"),
            ],
        )

    return ChatResponse(
        text="I'm your demo financial-services assistant. Ask about personal loans, merchant loans, insurance, bank transfers, recharges, bills or document extraction.",
        actions=[
            ChatAction(label="Personal Loans", route="/loans/personal"),
            ChatAction(label="Insurance", route="/insurance"),
            ChatAction(label="Bank Transfer", route="/payments/bank-transfer"),
            ChatAction(label="All Services", route="/services"),
        ],
    )
