import React from 'react';
import { WiredButton, WiredCard } from 'wired-elements-react';
import { RoughBanner } from './rough/RoughBanner.js';
import { RoughBox } from './rough/RoughBox.js';
import { RoughDivider } from './rough/RoughDivider.js';
import { RoughPill } from './rough/RoughPill.js';

/**
 * Edit this object to customize your game version, description, and "About Me" details.
 */
export const GAME_INFO = {
  title: 'اسکربل فارسی',
  version: __APP_VERSION__,
  gameDescription:
    'بازی آنلاین نقاشی و حدس کلمات فارسی با دوستان! یک نفر می‌کشد و بقیه با توجه به راهنماها کلمه را حدس می‌زنند.',
  authorName: 'مهدی',
  authorBio: 'توسعه‌دهنده و سازنده این بازی. امیدوارم از بازی کنار دوستانتان لذت ببرید!',
  links: [
    { label: 'گیت‌هاب', url: 'https://github.com/pmahdicheraghi' },
    { label: 'تلگرام', url: 'https://t.me/pmahdicheraghi' },
  ] as Array<{ label: string; url: string }>
};

interface AboutModalProps {
  onClose: () => void;
}

export const AboutModal: React.FC<AboutModalProps> = ({ onClose }) => {
  return (
    <div
      className="modal-overlay"
      style={{ zIndex: 9999 }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <WiredCard
        elevation={4}
        style={{
          maxWidth: '460px',
          width: '92%',
          padding: '24px',
          direction: 'rtl',
          textAlign: 'right'
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
            <RoughBanner fill="#fef3c7" stroke="#d97706" notchSize={10} style={{ flex: 1 }}>
              <span style={{ fontSize: '1.2rem', fontWeight: 700, color: '#92400e' }}>
                🎨 {GAME_INFO.title}
              </span>
            </RoughBanner>
            <RoughPill fill="#e0f2fe" stroke="#0284c7" style={{ padding: '4px 12px', flexShrink: 0 }}>
              <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0369a1' }}>
                نسخه {GAME_INFO.version}
              </span>
            </RoughPill>
          </div>

          <RoughBox fill="#fffdf7" stroke="#475569" strokeWidth={1.3} style={{ padding: '12px 14px' }}>
            <h3 style={{ fontSize: '1rem', color: '#e67e22', marginBottom: '6px' }}>
              درباره بازی
            </h3>
            <p style={{ fontSize: '0.92rem', color: '#374151', lineHeight: 1.6, margin: 0 }}>
              {GAME_INFO.gameDescription}
            </p>
          </RoughBox>

          <RoughBox fill="#f8fafc" stroke="#475569" strokeWidth={1.3} style={{ padding: '12px 14px' }}>
            <h3 style={{ fontSize: '1rem', color: '#0f766e', marginBottom: '6px' }}>
              درباره سازنده
            </h3>
            <p style={{ fontSize: '0.95rem', fontWeight: 700, color: '#1f2937', margin: '0 0 4px 0' }}>
              {GAME_INFO.authorName}
            </p>
            <p style={{ fontSize: '0.9rem', color: '#4b5563', lineHeight: 1.6, margin: 0 }}>
              {GAME_INFO.authorBio}
            </p>
            {GAME_INFO.links.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '10px' }}>
                {GAME_INFO.links.map((link) => (
                  <a
                    key={link.url}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ textDecoration: 'none' }}
                  >
                    <RoughPill fill="#fef9c3" stroke="#ca8a04" style={{ padding: '3px 10px' }}>
                      <span style={{ fontSize: '0.85rem', color: '#854d0e', fontWeight: 600 }}>
                        {link.label}
                      </span>
                    </RoughPill>
                  </a>
                ))}
              </div>
            )}
          </RoughBox>

          <RoughDivider />

          <WiredButton
            elevation={2}
            onClick={onClose}
            style={{ width: '100%', fontWeight: 700 }}
          >
            بستن
          </WiredButton>
        </div>
      </WiredCard>
    </div>
  );
};
