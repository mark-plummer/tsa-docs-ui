import { Icon } from './Icon';

export const Toast = ({ message, exiting, onClose }: { message: string; exiting: boolean; onClose: () => void }) => (
  <div className={`fa-toast${exiting ? ' fa-toast--exit' : ''}`} role="status">
    <span>{message}</span>
    <button className="fa-toast__close" onClick={onClose} aria-label="Dismiss">
      <Icon name="cross" size={12} />
    </button>
  </div>
);
