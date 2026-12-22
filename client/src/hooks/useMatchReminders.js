import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'krikbuzz_reminders';
const REMIND_WINDOW_MS = 15 * 60 * 1000;

function readStoredReminders() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStoredReminders(reminders) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(reminders));
  } catch {
    // Ignore storage quota errors
  }
}

export function useMatchReminders() {
  const [reminders, setReminders] = useState(() => readStoredReminders());
  const [toastMessage, setToastMessage] = useState('');

  const clearToast = useCallback(() => {
    setToastMessage('');
  }, []);

  useEffect(() => {
    if (!toastMessage) {
      return undefined;
    }
    const timer = setTimeout(() => setToastMessage(''), 4000);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const isReminderSet = useCallback(
    (matchId) => reminders.some((item) => item.matchId === matchId),
    [reminders]
  );

  const toggleReminder = useCallback(async (match) => {
    const current = readStoredReminders();
    const exists = current.some((item) => item.matchId === match.matchId);
    let next;

    if (exists) {
      next = current.filter((item) => item.matchId !== match.matchId);
      setToastMessage(`Reminder removed for ${match.title}`);
    } else {
      const entry = {
        matchId: match.matchId,
        title: match.title,
        format: match.format,
        startTime: match.startTime,
        venue: match.venue,
        notified: false,
      };
      next = [...current, entry];
      setToastMessage(`Reminder set for ${match.title}`);
    }

    writeStoredReminders(next);
    setReminders(next);

    if (!exists && typeof Notification !== 'undefined' && Notification.permission === 'default') {
      try {
        const perm = await Notification.requestPermission();
        if (perm === 'denied') {
          setToastMessage(`Reminder saved in-app for ${match.title} (notifications blocked)`);
        }
      } catch {
        // Fallback toast already shown
      }
    }
  }, []);

  useEffect(() => {
    function checkDueReminders() {
      const current = readStoredReminders();
      const now = Date.now();
      let changed = false;

      const next = current.map((rem) => {
        if (rem.notified) {
          return rem;
        }
        const startMs = new Date(rem.startTime).getTime();
        if (Number.isNaN(startMs)) {
          return rem;
        }
        const diff = startMs - now;
        if (diff <= REMIND_WINDOW_MS && diff >= -60 * 60 * 1000) {
          changed = true;
          if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
            try {
              new Notification(`Krikbuzz Live: ${rem.title}`, {
                body: `${rem.format} starts soon at ${rem.venue || 'the ground'}.`,
              });
            } catch {
              // Ignore notification constructor failures
            }
          }
          setToastMessage(`Starting soon: ${rem.title}`);
          return { ...rem, notified: true };
        }
        return rem;
      });

      if (changed) {
        writeStoredReminders(next);
        setReminders(next);
      }
    }

    checkDueReminders();
    const interval = setInterval(checkDueReminders, 30000);
    return () => clearInterval(interval);
  }, []);

  return {
    reminders,
    isReminderSet,
    toggleReminder,
    toastMessage,
    clearToast,
  };
}
