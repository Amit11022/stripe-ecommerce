const http = require('http');
const Stripe = require('./backend/node_modules/stripe');

const BASE_URL = (process.env.API_BASE_URL || 'http://localhost:5000').replace(/\/$/, '');

function request(pathOrUrl, options = {}, body = null) {
  const url = pathOrUrl.startsWith('http') ? pathOrUrl : `${BASE_URL}${pathOrUrl}`;
  return new Promise((resolve, reject) => {
    const req = http.request(url, options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(data || '{}') });
        } catch {
          resolve({ status: res.statusCode, data });
        }
      });
    });
    req.on('error', reject);
    if (body !== null) {
      req.write(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
    }
    req.end();
  });
}

function assert(cond, msg) {
  if (!cond) {
    throw new Error(`Assertion failed: ${msg}`);
  }
}

async function runTests() {
  console.log('==============================================');
  console.log('⚡ ShopEase Fullstack & Stripe E2E Verification');
  console.log('==============================================');

  console.log('\n[1/12] Checking Backend Server...');
  const health = await request('/');
  assert(health.status === 200, 'Health endpoint should return 200');
  console.log('✓ Health Status:', health.status, health.data.message);

  console.log('\n[2/12] Checking Stripe Gateway Configuration...');
  const config = await request('/api/orders/config');
  assert(config.status === 200, 'Config endpoint should return 200');
  console.log(`✓ Stripe Gateway Status: ${config.data.isConfigured ? 'LIVE STRIPE ACTIVE' : 'SIMULATOR ACTIVE'}`);

  console.log('\n[3/12] Checking Products Catalog...');
  const productsRes = await request('/api/products');
  assert(productsRes.status === 200 && productsRes.data.products?.length > 0, 'Products should load');
  console.log(`✓ Products available: ${productsRes.data.count}`);
  const firstProd = productsRes.data.products[0];

  console.log('\n[4/12] Testing Authentication (Register & Login)...');
  const testEmail = 'shopper_' + Date.now() + '@shopease.io';
  await request('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, { name: 'Demo Shopper', email: testEmail, password: 'SecurePassword123!' });

  const loginRes = await request('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, { email: testEmail, password: 'SecurePassword123!' });
  const token = loginRes.data.token;
  assert(Boolean(token), 'Login must return JWT token');
  console.log('✓ Authenticated successfully! User:', loginRes.data.user.name);

  console.log('\n[5/12] Testing Cart Synchronization...');
  const variant = firstProd.variants[0];
  await request('/api/cart/add', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token }
  }, { product_id: firstProd._id, variant_sku: variant.sku, quantity: 1 });

  const cartRes = await request('/api/cart', {
    method: 'GET',
    headers: { 'Authorization': 'Bearer ' + token }
  });
  assert(cartRes.data.items?.length === 1, 'Cart should have 1 item');
  console.log(`✓ Cart synchronized: ${cartRes.data.items.length} line item, Subtotal: ₹${cartRes.data.total}`);

  console.log('\n[6/12] Testing Live Stripe Checkout Session Creation...');
  const stripeSessionRes = await request('/api/orders/checkout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token }
  }, {
    use_demo_mode: false,
    shipping_address: {
      name: 'Demo Shopper',
      street: '123 Innovation Way',
      city: 'Bengaluru',
      state: 'Karnataka',
      postal_code: '560001',
      country: 'IN'
    }
  });
  assert(stripeSessionRes.status === 200 && stripeSessionRes.data.order?._id, 'Stripe checkout session should be created');
  if (stripeSessionRes.data.isStripeRedirect && stripeSessionRes.data.url) {
    console.log('✓ Stripe Checkout Session created:', stripeSessionRes.data.sessionId);
  }

  console.log('\n[7/12] Testing Payment Failure / Cancellation Handling...');
  const failMarkRes = await request('/api/orders/fail', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token }
  }, { order_id: stripeSessionRes.data.order._id, reason: 'User cancelled Stripe session' });
  assert(failMarkRes.status === 200 && failMarkRes.data.order?.payment_status === 'failed', `Pending order should be marked failed: ${JSON.stringify(failMarkRes)}`);
  console.log('✓ Pending order marked failed cleanly:', failMarkRes.data.order.order_number);

  const simFailRes = await request('/api/orders/checkout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token }
  }, { use_demo_mode: true, simulate_failure: true });
  assert(simFailRes.data.isPaymentFailed && simFailRes.data.order?.payment_status === 'failed', 'Simulated failure should return failed order');
  console.log('✓ Simulated card decline recorded:', simFailRes.data.order.order_number);

  console.log('\n[8/12] Completing Order (Success + Email + Idempotent Verify + Cart Clear)...');
  const checkoutRes = await request('/api/orders/checkout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token }
  }, { use_demo_mode: true });
  const paidOrder = checkoutRes.data.order;
  assert(checkoutRes.status === 201 && paidOrder?.payment_status === 'paid', 'Demo order should be paid');
  assert(paidOrder?.email_confirmation?.sent === true, 'Order confirmation email should be sent');

  const verifyAgain = await request('/api/orders/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token }
  }, { order_id: paidOrder._id });
  assert(verifyAgain.status === 200 && verifyAgain.data.order?.payment_status === 'paid', 'verifySession must be idempotent for paid orders');

  const afterCartRes = await request('/api/cart', {
    method: 'GET',
    headers: { 'Authorization': 'Bearer ' + token }
  });
  assert(afterCartRes.data.items?.length === 0, 'Cart should be empty after paid order');
  console.log(`✓ Order ${paidOrder.order_number} confirmed, verifySession idempotent, cart cleared`);

  console.log('\n[9/12] Testing Invoice Generation (JSON & HTML)...');
  const invoiceJson = await request(`/api/orders/${paidOrder._id}/invoice`, {
    method: 'GET',
    headers: { 'Authorization': 'Bearer ' + token }
  });
  assert(invoiceJson.status === 200 && invoiceJson.data.invoice?.invoice_number, 'Invoice JSON should be generated');
  const invoiceHtml = await request(`/api/orders/${paidOrder._id}/invoice?format=html`, {
    method: 'GET',
    headers: { 'Authorization': 'Bearer ' + token }
  });
  assert(invoiceHtml.status === 200 && typeof invoiceHtml.data === 'string' && invoiceHtml.data.includes('TAX INVOICE'), 'Invoice HTML should render');
  console.log(`✓ Invoice generated: ${invoiceJson.data.invoice.invoice_number}`);

  console.log('\n[10/12] Testing Resend Confirmation Email...');
  const resendRes = await request(`/api/orders/${paidOrder._id}/resend-email`, {
    method: 'POST',
    headers: { 'Authorization': 'Bearer ' + token }
  });
  assert(resendRes.status === 200 && resendRes.data.email_confirmation?.sent === true, 'Resend email should succeed');
  console.log('✓ Confirmation email resent:', resendRes.data.email_confirmation.message_id);

  console.log('\n[11/12] Testing Refund Request & Order History...');
  const refundRes = await request(`/api/orders/${paidOrder._id}/refund`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token }
  }, { reason: 'Wrong size/variant selected' });
  assert(refundRes.status === 200 && refundRes.data.order?.payment_status === 'refunded', 'Refund should mark order refunded');
  assert(refundRes.data.order?.refund_status === 'processed', 'Refund status should be processed');

  const ordersRes = await request('/api/orders', {
    method: 'GET',
    headers: { 'Authorization': 'Bearer ' + token }
  });
  assert(ordersRes.status === 200 && ordersRes.data.count >= 3, 'Order history should include failed and refunded orders');
  console.log(`✓ Refund processed (${refundRes.data.order.stripe_refund_id}); Order history count: ${ordersRes.data.count}`);

  console.log('\n[12/12] Testing Stripe Webhook Endpoint...');
  const webhookSecret = process.env.TEST_WEBHOOK_SECRET;
  if (webhookSecret) {
    const stripe = new Stripe('sk_test_dummy_for_header');
    await request('/api/cart/add', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token }
    }, { product_id: firstProd._id, variant_sku: variant.sku, quantity: 1 });
    const pendingRes = await request('/api/orders/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token }
    }, { use_demo_mode: false });
    const pendingOrder = pendingRes.data.order;
    assert(pendingOrder.payment_status === 'pending', 'New Stripe order must start pending');

    const completedPayload = JSON.stringify({
      id: 'evt_test_completed_' + Date.now(),
      type: 'checkout.session.completed',
      data: {
        object: {
          id: pendingOrder.stripe_session_id,
          payment_status: 'paid',
          payment_intent: 'pi_test_webhook_123',
          client_reference_id: pendingOrder._id,
          metadata: { order_id: pendingOrder._id }
        }
      }
    });

    const badSigRes = await request('/api/orders/webhook', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'stripe-signature': 't=123,v1=invalidsig' }
    }, completedPayload);
    assert(badSigRes.status === 400, `Invalid signature should return 400, got ${badSigRes.status}`);

    const stillPending = await request(`/api/orders/${pendingOrder._id}`, {
      method: 'GET',
      headers: { 'Authorization': 'Bearer ' + token }
    });
    assert(stillPending.data.order.payment_status === 'pending', 'Invalid signature must not touch database');

    const validSig = stripe.webhooks.generateTestHeaderString({
      payload: completedPayload,
      secret: webhookSecret
    });
    const goodRes = await request('/api/orders/webhook', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'stripe-signature': validSig }
    }, completedPayload);
    assert(goodRes.status === 200 && goodRes.data.received === true, 'Valid webhook must return 200 received:true');

    const nowPaid = await request(`/api/orders/${pendingOrder._id}`, {
      method: 'GET',
      headers: { 'Authorization': 'Bearer ' + token }
    });
    assert(nowPaid.data.order.payment_status === 'paid' && nowPaid.data.order.order_status === 'confirmed', 'Webhook must mark order paid/confirmed');
    assert(nowPaid.data.order.stripe_payment_intent_id === 'pi_test_webhook_123', 'Webhook must save payment intent ID');

    const cartAfterWebhook = await request('/api/cart', {
      method: 'GET',
      headers: { 'Authorization': 'Bearer ' + token }
    });
    assert(cartAfterWebhook.data.items.length === 0, 'Webhook must empty user cart');

    const dupRes = await request('/api/orders/webhook', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'stripe-signature': validSig }
    }, completedPayload);
    assert(dupRes.status === 200 && dupRes.data.received === true, 'Duplicate webhook must return 200');

    const otherPayload = JSON.stringify({ id: 'evt_other', type: 'payment_intent.created', data: { object: {} } });
    const otherSig = stripe.webhooks.generateTestHeaderString({ payload: otherPayload, secret: webhookSecret });
    const otherRes = await request('/api/orders/webhook', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'stripe-signature': otherSig }
    }, otherPayload);
    assert(otherRes.status === 200 && otherRes.data.received === true, 'Unhandled event must return 200');

    console.log('✓ Webhook passed: invalid sig -> 400, valid sig -> paid + cart cleared, duplicate & unhandled -> 200!');
  } else {
    const missingRes = await request('/api/orders/webhook', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    }, '{}');
    assert(missingRes.status === 500, 'Missing/placeholder STRIPE_WEBHOOK_SECRET should return clear 500 error');
    console.log('✓ Placeholder webhook secret handled cleanly without crashing:', missingRes.status);
  }

  console.log('\n🎉 ALL 12 E2E CHECKS PASSED!');
}

runTests().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
