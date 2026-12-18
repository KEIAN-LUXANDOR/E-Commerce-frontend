# Seller email and approval flow

The frontend matches backend 246de12. No change to the backend approval policy is needed.

1. Seller registration creates a pending application. The backend sends the verification link and notifies the shop admin after saving. Do not request a second email automatically.
2. The emailed /verify-email?token=… URL submits the token to POST /api/v1/auth/verify-email. Tokens are single-use and valid for 24 hours. Verification alone does not approve the seller.
3. POST /api/v1/auth/resend-verification accepts an email. The generic 202 response protects account privacy and does not confirm delivery. The server limits requests to one per minute per address and enforces an hourly mail budget.
4. Review the application at /admin/sellers. Refresh the verification status after the applicant verifies. Only verified applicants can be approved. Rejection requires a reason and is limited to pending applications. Suspension requires a reason and is limited to approved sellers.
5. The backend sends approval, rejection and suspension notifications. Approved sellers can use /seller/login. A suspended session loses access on the next seller profile request.

## Deployment checks

Use a controlled test mailbox to confirm receipt, sender, frontend link origin, the admin notification and decision emails. Spring JavaMailSender handles delivery on the backend. If messages are missing, check mail enablement, SMTP configuration, the configured shop inbox, rate limits and backend delivery logs. Do not put mail credentials or verification tokens in frontend settings, analytics or logs.
