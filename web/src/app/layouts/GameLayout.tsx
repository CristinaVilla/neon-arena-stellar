import { NavLink, Outlet } from 'react-router-dom';

import { useTranslation } from 'react-i18next';
import LanguageSwitcher from '../../shared/components/LanguageSwitcher';
import './GameLayout.css';

function GameLayout() {
  const { t } = useTranslation();

  return (
    <div className="game-layout">
      <header className="game-header">
        <NavLink to="/" className="game-logo">
          NEON ARENA
        </NavLink>

        <nav className="game-navigation">
          <NavLink to="/" end>
            {t('navigation.home')}
          </NavLink>

          <NavLink to="/modes">
            {t('navigation.modes')}
          </NavLink>

          <NavLink to="/leaderboard">
            {t('navigation.leaderboard')}
          </NavLink>
        </nav>

        <div className="game-header-actions">
          <LanguageSwitcher />
        </div>
      </header>

      <div className="game-content">
        <Outlet />
      </div>

      <footer className="game-footer">
        <span>NEON ARENA · STELLAR ARCADE</span>
        <span>POWERED BY STELLAR</span>
      </footer>
    </div>
  );
}

export default GameLayout;