import { useId } from 'react';
import type { ButtonProps } from './host.tsx';
import { useHost } from './host.tsx';

export type ButtonLook = 'plain' | 'primary' | 'quiet' | 'danger';

export interface OrielButtonProps extends ButtonProps {
  slot: string;
  look?: ButtonLook;
  reason?: string;
}

export function OrielButton({ slot, look = 'plain', reason, onClick, children, ...rest }: OrielButtonProps) {
  const { Button } = useHost();
  const reasonId = useId();
  const unavailable = reason !== undefined;
  return (
    <>
      <Button
        type="button"
        {...rest}
        data-slot={slot}
        data-oriel-button={look}
        aria-disabled={unavailable || undefined}
        aria-describedby={unavailable ? reasonId : rest['aria-describedby']}
        onClick={unavailable ? undefined : onClick}
      >
        {children}
      </Button>
      {unavailable && (
        <span data-slot={`${slot}-reason`} data-oriel-reason="" id={reasonId}>
          {reason}
        </span>
      )}
    </>
  );
}
