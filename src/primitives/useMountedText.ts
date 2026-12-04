import { useEffect, useState } from 'react';

export function useMountedText(text: string): string {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setMounted(true), 0);
    return () => clearTimeout(timer);
  }, []);
  return mounted ? text : '';
}
