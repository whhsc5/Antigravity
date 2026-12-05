import React from 'react';
import { IconClose, IconShuffle } from './icons/UiIcons';

interface ConfirmModalProps {
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  title,
  message,
  confirmLabel,
  onConfirm,
  onCancel,
}) => {
  return (
    <div className="confirm-overlay" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
      <div className="confirm-card">
        <h3 id="confirm-title" className="confirm-title">
          {title}
        </h3>
        <p className="confirm-message">{message}</p>
        <div className="confirm-actions">
          <button type="button" className="confirm-btn confirm-cancel" onClick={onCancel}>
            <IconClose />
            <span>Keep Playing</span>
          </button>
          <button type="button" className="confirm-btn confirm-ok" onClick={onConfirm}>
            <IconShuffle />
            <span>{confirmLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
