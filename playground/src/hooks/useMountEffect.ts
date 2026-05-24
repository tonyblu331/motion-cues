import { useEffect, useRef } from 'react';

export function useMountEffect(effect: () => void | (() => void)) {
  const ref = useRef(effect);
  ref.current = effect;
  useEffect(() => ref.current(), []);
}
