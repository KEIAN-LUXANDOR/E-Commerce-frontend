# Storefront and admin compatibility

Target backend 246de12. Keep existing market, authentication and API proxy boundaries.

1. Customer release. Signed-in shoppers can apply and remove coupons in the cart. Use server totals throughout checkout and order review. Check eligibility before order creation. Keep guest shopping local.
2. Admin release. Surface operational queues and filters, paginate returns and enquiries, and expose order activity, notes, payments and refunds. Keep financial operations on the backend.

Acceptance checks include contract tests, type checking, lint, production compilation and local browser checks with controlled API responses. No live transactions or deployment.

## Release checks

- Start with the customer changes. Check the coupon on the cart, mini cart and checkout, including a rejected code and removal. Compare the resulting order with the server total. An email verification failure must prevent order creation. Tracking should only show recorded events and the limited destination returned by the API.
- Follow with the admin changes. Only ADMIN can open admin screens. Check dashboard links, order counts, failed payments, refunds and private notes. Check the second page and a filter change in both returns and consultations. Only paid orders with a payment timestamp can offer invoices.
- Before deploying, use a staging account and Razorpay test mode to verify a completed payment, invoice PDF, cancellation and refund. Check CSV validation with a staging file before importing. The local browser fixture cannot verify persistence, email delivery or payment provider callbacks.

The current backend supplies the required routes. No backend patch is included. The storefront and admin share order types. Keep the API tests with the functions they import when splitting commits.
