type AlertHandler = (title?: string, message?: string) => void;

let handler: AlertHandler | null = null;

export const registerAlertHandler = (h: AlertHandler) => {
  handler = h;
};

export const unregisterAlertHandler = () => {
  handler = null;
};

export const showAlert = (title?: string, message?: string) => {
  if (handler) {
    handler(title, message);
  } else {
    // fallback: console
    // In production we could fallback to native Alert, but we keep silent here
    console.warn('Alert handler not registered:', title, message);
  }
};
