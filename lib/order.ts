export const orderStates = ['pending_payment','paid','in_production','ready_to_ship','shipped','cancelled','refunded'] as const;
export type OrderState = typeof orderStates[number];
export function canTransition(from:OrderState,to:OrderState){
  const transitions:Record<OrderState,OrderState[]>={pending_payment:['paid','cancelled'],paid:['in_production','refunded'],in_production:['ready_to_ship','cancelled','refunded'],ready_to_ship:['shipped','cancelled','refunded'],shipped:['refunded'],cancelled:[],refunded:[]};
  return transitions[from].includes(to);
}

export const adminTransitions:Partial<Record<OrderState,OrderState>>={paid:'in_production',in_production:'ready_to_ship',ready_to_ship:'shipped'};
export const orderStatusLabels:Record<OrderState,string>={pending_payment:'Pending payment',paid:'Paid',in_production:'In production',ready_to_ship:'Ready to ship',shipped:'Shipped',cancelled:'Cancelled',refunded:'Refunded'};
export function validAdminTransition(from:OrderState,to:OrderState){return adminTransitions[from]===to}
export function validTracking(number:string,url:string){try{return number.trim().length>=3&&new URL(url).protocol==='https:'}catch{return false}}
