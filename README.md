# ShopEase — Fullstack E-Commerce with Stripe

A production-ready fullstack e-commerce application featuring a Node.js/Express/MongoDB backend, a modern Vite/React frontend, and integrated Stripe payment processing.

---

## ⚡ Quick Start

### 1. Prerequisites
- **Node.js** (v18+)
- **MongoDB** running locally on `mongodb://localhost:27017` (or configured via `backend/.env`)

### 2. Seed Database
Populate the database with high-resolution curated products across multiple categories:
```bash
npm run seed
```

### 3. Start Both Backend & Frontend
Run the unified runner from the root directory:
```bash
npm run dev
```
- **Backend API:** `http://localhost:5000`
- **Frontend App:** `http://localhost:5173`

---

## 💳 Stripe Integration Details

This project is configured to support both live/test Stripe Hosted Checkout and an instant test simulator:

1. **Stripe Test / Live Mode**:
   - Add your Stripe API keys to `backend/.env` (see [`backend/.env.example`](backend/.env.example)):
     ```env
     STRIPE_SECRET_KEY=sk_test_...
     STRIPE_PUBLISHABLE_KEY=pk_test_...
     STRIPE_WEBHOOK_SECRET=whsec_...
     ```
   - When configured, clicking **"⚡ Proceed to Stripe Checkout"** generates a secure Stripe Checkout Session and redirects to Stripe's hosted checkout page.
   - Upon completion, Stripe redirects to `/payment-success` (with `POST /api/orders/verify` as an idempotent fallback) or `/payment-failure` on cancellation. The Stripe webhook (`POST /api/orders/webhook`) acts as the source of truth so orders are still marked paid even if the browser is closed before returning.

2. **Local Stripe Webhook Testing (Stripe CLI)**:
   ```bash
   stripe login
   stripe listen --all-snapshot --forward-to localhost:5000/api/orders/webhook
   ```
   - Copy the `whsec_...` signing secret printed by `stripe listen` into `backend/.env` as `STRIPE_WEBHOOK_SECRET=...`, then restart the backend.
   - Trigger a synthetic test event:
     ```bash
     stripe trigger checkout.session.completed
     ```
   - To test full checkout end-to-end, proceed to Stripe Checkout in the app and pay with Stripe's test card **`4242 4242 4242 4242`** (any future expiry date and any 3-digit CVC).

3. **Instant Simulator Mode (No Stripe Keys Required)**:
   - If keys are not set (or when selecting **Instant Test Simulator** at checkout), the simulator creates confirmed orders, sends a confirmation email preview, generates an invoice, and supports failure simulation and refunds.

---

## 🏗️ Architecture

```
Stripe/
├── backend/
│   ├── config/            # Database connection
│   ├── controllers/       # Auth, Cart, Product, Order & Stripe controllers
│   ├── middleware/        # JWT Authentication middleware
│   ├── models/            # User, Product, Cart, Order Mongoose schemas
│   ├── routes/            # REST API endpoints (/api/auth, /api/products, /api/cart, /api/orders)
│   ├── .env               # Environment configuration
│   ├── seed.js            # Curated catalog seeder
│   └── server.js          # Express entrypoint
├── frontend/
│   ├── src/
│   │   ├── api/           # Axios client with JWT interceptors
│   │   ├── components/    # Navbar, CheckoutModal, OrdersModal, AuthModal, Toast
│   │   ├── pages/         # Products (Catalog showcase), Cart (Slide-over drawer)
│   │   ├── services/      # AuthService, CartService, OrderService, ProductService
│   │   ├── App.jsx        # Main application layout and state
│   │   ├── App.css        # Glassmorphic dark design system
│   │   └── index.css      # Design tokens, typography, gradients
│   └── index.html
├── start.js               # Concurrent process manager
└── package.json           # Root package script runner
```
