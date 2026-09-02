'use client';

import { useEffect } from 'react';
import { useStore } from '@/components/store-provider';

export function CheckoutSuccessClear(){
  const {clear}=useStore();
  useEffect(()=>{clear()},[clear]);
  return null;
}
