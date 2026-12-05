import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import type { ConnectedPlayer, RoomConnectionStatus } from '../types/game';
import { buildAppUrl } from '../utils/roomSync';
import { CharacterAvatar } from './icons/CharacterArt';
import { IconCheck, IconClose } from './icons/UiIcons';

interface RoomInviteModalProps {
  roomCode: string;
  status: RoomConnectionStatus;
  players: ConnectedPlayer[];
  onClose: () => void;
}

export const RoomInviteModal: React.FC<RoomInviteModalProps> = ({
  roomCode,
  status,
  players,
  onClose,
}) => {
  const [qrSvgUrl, setQrSvgUrl] = useState<string>('');
  const [copiedType, setCopiedType] = useState<'player' | 'caller' | null>(null);

  const playerJoinUrl = buildAppUrl({ room: roomCode });
  const callerDirectUrl = buildAppUrl({ mode: 'caller', room: roomCode });

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(playerJoinUrl, {
      width: 240,
      margin: 2,
      color: {
        dark: '#1E1B18',
        light: '#FFFFFF',
      },
    })
      .then((dataUrl) => {
        if (active) setQrSvgUrl(dataUrl);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [playerJoinUrl]);

  const copyLink = async (text: string, kind: 'player' | 'caller') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(kind);
      window.setTimeout(() => setCopiedType(null), 2000);
    } catch {
      // Fallback prompt if clipboard unavailable
      window.prompt('Copy this link:', text);
    }
  };

  return (
    <div className="confirm-overlay" role="dialog" aria-modal="true" aria-labelledby="invite-title">
      <div className="invite-card">
        <div className="invite-header">
          <div>
            <h3 id="invite-title" className="invite-title">
              Connect Family iPads
            </h3>
            <p className="invite-subtitle">
              Scan with iPad camera or enter code on the Home Screen
            </p>
          </div>
          <button
            type="button"
            className="icon-pill-btn"
            onClick={onClose}
            aria-label="Close invite modal"
          >
            <IconClose />
          </button>
        </div>

        <div className="invite-body">
          <div className="invite-qr-box">
            {qrSvgUrl ? (
              <img src={qrSvgUrl} alt={`QR code to join room ${roomCode}`} className="invite-qr-img" />
            ) : (
              <div className="invite-qr-placeholder">Generating QR...</div>
            )}
          </div>

          <div className="invite-code-col">
            <span className="invite-code-label">ROOM CODE</span>
            <div className="invite-code-big">{roomCode}</div>
            <div className={`room-status-dot is-${status}`}>
              <span className="status-led" />
              <span>
                {status === 'connected'
                  ? 'Live Room Ready'
                  : status === 'connecting'
                    ? 'Connecting Live Room...'
                    : 'Local / Offline Mode'}
              </span>
            </div>

            <div className="invite-copy-stack">
              <button
                type="button"
                className="invite-copy-btn is-primary"
                onClick={() => copyLink(playerJoinUrl, 'player')}
              >
                {copiedType === 'player' ? <IconCheck /> : null}
                <span>{copiedType === 'player' ? 'Copied Player Link!' : 'Copy Player Join Link'}</span>
              </button>
              <button
                type="button"
                className="invite-copy-btn"
                onClick={() => copyLink(callerDirectUrl, 'caller')}
              >
                {copiedType === 'caller' ? <IconCheck /> : null}
                <span>{copiedType === 'caller' ? 'Copied Caller Link!' : 'Copy Direct Caller Link'}</span>
              </button>
            </div>
          </div>
        </div>

        <div className="invite-players-section">
          <div className="invite-players-heading">
            Joined Players ({players.length})
          </div>
          {players.length === 0 ? (
            <p className="invite-players-empty">
              Waiting for kids to join room <strong>{roomCode}</strong>... When someone wins, their cute trophy picture pops up right here!
            </p>
          ) : (
            <div className="invite-players-list">
              {players.map((p) => (
                <div key={p.playerId} className={`invite-player-chip ${p.hasWon ? 'is-winner' : ''}`}>
                  <span className="invite-player-avatar">
                    <CharacterAvatar character={p.character} />
                  </span>
                  <strong>{p.name}</strong>
                  <span>{p.markedCount}/25</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
