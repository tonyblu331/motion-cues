import { useState } from 'react';
import { useMotionValue } from 'motion/react';
import { useMountEffect } from '../../hooks/useMountEffect';

export function DemoSlider({ progress }: { progress: ReturnType<typeof useMotionValue> }) {
  const [val, setVal] = useState(0);
  useMountEffect(() => progress.on('change', setVal));

  return (
    <input className="demo-slider" type="range" min="0" max="1" step="0.001" value={val}
      onChange={(e) => progress.set(parseFloat(e.target.value))} />
  );
}
