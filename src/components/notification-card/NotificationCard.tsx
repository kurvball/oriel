import { useId, type ReactNode } from 'react';
import { ChevronMark, CloseMark } from '../../primitives/icons.tsx';
import { OrielTip } from '../../primitives/popups.tsx';
import { useWords } from '../../primitives/words.tsx';

export interface NotificationCardWords {
  dismiss: (title: string) => string;
}

export const NOTIFICATION_CARD_WORDS: NotificationCardWords = {
  dismiss: (title) => `Dismiss ${title}`,
};

export interface NotificationCardProps {
  app: string;
  icon?: ReactNode;
  title: string;
  text: string;
  waits?: string;
  time?: string;
  at?: string;
  onFollow?: () => void;
  unavailable?: string;
  onDismiss?: () => void;
  words?: Partial<NotificationCardWords>;
}

export function NotificationCard({
  app,
  icon,
  title,
  text,
  waits,
  time,
  at,
  onFollow,
  unavailable,
  onDismiss,
  words,
}: NotificationCardProps) {
  const said = useWords('NotificationCard', NOTIFICATION_CARD_WORDS, words);
  const id = useId();
  const why = unavailable || undefined;
  const follows = onFollow !== undefined || why !== undefined;
  const work = (
    <>
      <span data-slot="notification-card-title">{title}</span>{' '}
      <span data-slot="notification-card-text">{text}</span>
    </>
  );
  return (
    <div
      data-slot="notification-card"
      data-follows={follows || undefined}
      data-unavailable={why !== undefined || undefined}
    >
      <span data-slot="notification-card-mark" aria-hidden="true">
        {icon ?? (Array.from(app.trim())[0] ?? '').toUpperCase()}
      </span>
      <span data-slot="notification-card-body">
        <span data-slot="notification-card-head" id={`${id}-head`}>
          <span data-slot="notification-card-app">{app}</span>
          {time && ' '}
          {time &&
            (at ? (
              <time data-slot="notification-card-time" dateTime={at}>
                {time}
              </time>
            ) : (
              <span data-slot="notification-card-time">{time}</span>
            ))}
        </span>{' '}
        {follows ? (
          <button
            type="button"
            data-slot="notification-card-main"
            aria-describedby={[`${id}-head`, waits ? `${id}-waits` : '', why ? `${id}-why` : '']
              .filter(Boolean)
              .join(' ')}
            aria-disabled={why !== undefined || undefined}
            onClick={why === undefined ? onFollow : undefined}
          >
            {work}
          </button>
        ) : (
          <span data-slot="notification-card-main">{work}</span>
        )}
        {waits && ' '}
        {waits && (
          <span data-slot="notification-card-waits" id={`${id}-waits`}>
            {waits}
          </span>
        )}
        {why && ' '}
        {why && (
          <span data-slot="notification-card-why" id={`${id}-why`}>
            {why}
          </span>
        )}
      </span>
      {follows && (
        <span data-slot="notification-card-go">
          <ChevronMark />
        </span>
      )}
      {onDismiss && (
        <OrielTip content={said.dismiss(title)}>
          <button
            type="button"
            data-slot="notification-card-dismiss"
            aria-label={said.dismiss(title)}
            onClick={onDismiss}
          >
            <CloseMark />
          </button>
        </OrielTip>
      )}
    </div>
  );
}
