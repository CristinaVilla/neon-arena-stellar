
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Bot, Users, Zap } from 'lucide-react';

import './GameModesPage.css';

type GameMode = 'pvp' | 'pve';

function GameModesPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [selectedMode, setSelectedMode] = useState<GameMode>('pvp');

  return (
    <main className="modes-page">
      <div className="modes-background-glow modes-glow-one" />
      <div className="modes-background-glow modes-glow-two" />

      <header className="modes-header">
        <Link to="/" className="modes-back-link">
          <ArrowLeft size={18} />
          {t('common.back')}
        </Link>

        <span className="modes-header-label">
          <Zap size={15} />
          STELLAR ARCADE
        </span>
      </header>

      <section className="modes-content">
        <div className="modes-heading">
          <span className="modes-eyebrow">
            {t('modes.eyebrow')}
          </span>

          <h1>{t('modes.title')}</h1>

          <p>{t('modes.subtitle')}</p>
        </div>

        <div className="modes-grid">
          <button
            type="button"
            className={`mode-card mode-card-pvp ${
              selectedMode === 'pvp' ? 'mode-card-selected' : ''
            }`}
            onClick={() => setSelectedMode('pvp')}
            aria-pressed={selectedMode === 'pvp'}
          >
            <div className="mode-card-top">
              <span className="mode-number">01</span>
              <span className="mode-status">
                {t('modes.onlineBattle')}
              </span>
            </div>

            <div className="mode-icon mode-icon-pvp">
              <Users size={42} strokeWidth={1.5} />
            </div>

            <div className="mode-card-info">
              <span className="mode-card-tag">
                {t('modes.multiplayer')}
              </span>

              <h2>{t('modes.pvp')}</h2>
              <p>{t('modes.pvpDescription')}</p>
            </div>

            <div className="mode-card-footer">
              <span>{t('modes.playerVsPlayer')}</span>

              <span className="mode-select-indicator">
                {selectedMode === 'pvp' ? '✓' : '+'}
              </span>
            </div>
          </button>

          <button
            type="button"
            className={`mode-card mode-card-pve ${
              selectedMode === 'pve' ? 'mode-card-selected' : ''
            }`}
            onClick={() => setSelectedMode('pve')}
            aria-pressed={selectedMode === 'pve'}
          >
            <div className="mode-card-top">
              <span className="mode-number">02</span>
              <span className="mode-status">
                {t('modes.aiChallenge')}
              </span>
            </div>

            <div className="mode-icon mode-icon-pve">
              <Bot size={42} strokeWidth={1.5} />
            </div>

            <div className="mode-card-info">
              <span className="mode-card-tag">
                {t('modes.singlePlayer')}
              </span>

              <h2>{t('modes.pve')}</h2>
              <p>{t('modes.pveDescription')}</p>
            </div>

            <div className="mode-card-footer">
              <span>{t('modes.playerVsAi')}</span>

              <span className="mode-select-indicator">
                {selectedMode === 'pve' ? '✓' : '+'}
              </span>
            </div>
          </button>
        </div>

        <div className="modes-selection-info" aria-live="polite">
          <span className="selection-indicator" />

          {t('modes.selected')}: {t(
            selectedMode === 'pvp'
              ? 'modes.playerVsPlayer'
              : 'modes.playerVsAi',
          )}
        </div>

        <button
          type="button"
          className="modes-continue-button"
          onClick={() => navigate(`/setup/${selectedMode}`)}
        >
          {t('common.continue')}
          <span aria-hidden="true">→</span>
        </button>
      </section>

      <footer className="modes-footer">
        NEON ARENA <span>·</span> POWERED BY STELLAR
      </footer>
    </main>
  );
}

export default GameModesPage;
