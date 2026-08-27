export const orderStates = ['pending_payment','paid','in_production','ready_to_ship','shipped','cancelled','refunded'] as const;
export type OrderState = typeof orderStates[number];
export function canTransition(from:OrderState,to:OrderState){
  const transitions:Record<OrderState,OrderState[]>={pending_payment:['paid','cancelled'],paid:['in_production','refunded'],in_production:['ready_to_ship','cancelled','refunded'],ready_to_ship:['shipped','cancelled','refunded'],shipped:['refunded'],cancelled:[],refunded:[]};
  return transitions[from].includes(to);
}
