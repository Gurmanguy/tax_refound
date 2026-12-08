export const BOX_PRICE = 78;
export const DELIVERY_FEE = 27;

export function computeTotal(deliveryMethod) {
  return deliveryMethod === "delivery" ? BOX_PRICE + DELIVERY_FEE : BOX_PRICE;
}
