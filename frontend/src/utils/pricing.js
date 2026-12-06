export const FREE_SHIPPING_THRESHOLD = 999;

export function calculateOrderSummary(subtotal) {
  const isFreeShipping = subtotal >= FREE_SHIPPING_THRESHOLD;
  const shippingCost = isFreeShipping ? 0 : 99;
  const taxAmount = Math.round(subtotal * 0.10);
  const finalTotal = subtotal + shippingCost + taxAmount;

  return {
    isFreeShipping,
    shippingCost,
    taxAmount,
    finalTotal
  };
}
