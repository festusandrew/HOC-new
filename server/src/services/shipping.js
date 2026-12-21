/**
 * Shipping rate calculator for Nigeria.
 * Ready to plug in Terminal Africa, GIG Logistics, Kwik, or Shipbubble APIs.
 */
export function calculateShippingRates({ state = 'Lagos', subtotal = 0 }) {
  const s = String(state || '').trim().toLowerCase();
  const freeThreshold = 150000;
  const qualifiesFree = subtotal >= freeThreshold;

  const isLagos = s === 'lagos';
  const isMajor = ['fct abuja', 'abuja', 'rivers', 'oyo', 'enugu', 'kano', 'ogun'].includes(s);

  const rates = [];
  if (isLagos) {
    rates.push(
      {
        id: 'lagos-express',
        label: 'Lagos Same-Day / Express Rider',
        eta: 'Same day or next business day',
        fee: 4500,
      },
      {
        id: 'lagos-standard',
        label: 'Lagos Standard Delivery',
        eta: '1–2 business days',
        fee: qualifiesFree ? 0 : 2500,
      }
    );
  } else if (isMajor) {
    rates.push({
      id: 'interstate-major',
      label: `Express Courier to ${state}`,
      eta: '2–4 business days',
      fee: qualifiesFree ? 0 : 5500,
    });
  } else {
    rates.push({
      id: 'nationwide-standard',
      label: 'Nationwide Courier Delivery',
      eta: '4–7 business days',
      fee: qualifiesFree ? 0 : 7000,
    });
  }

  rates.push({
    id: 'studio-pickup',
    label: 'Lagos Studio Pickup (Victoria Island)',
    eta: 'Ready in 24 hours',
    fee: 0,
  });

  return {
    freeShippingThreshold: freeThreshold,
    qualifiesFreeShipping: qualifiesFree,
    rates,
  };
}

export function findShippingRate(state, subtotal, methodId) {
  const { rates } = calculateShippingRates({ state, subtotal });
  return rates.find((r) => r.id === methodId) || rates[0];
}
