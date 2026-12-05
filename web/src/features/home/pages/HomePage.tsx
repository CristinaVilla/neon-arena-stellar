import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

import zaraImage from '../../../assets/characters/zara.png';
import axelImage from '../../../assets/characters/axel.png';
import kiraImage from '../../../assets/characters/kira.png';
import orionImage from '../../../assets/characters/orion.png';

import './HomePage.css';

const characters = [
  {
    id: 'zara',
    name: 'ZARA',
    color: 'purple',
    role: 'zara',
    image: zaraImage,
  },
  {
    id: 'axel',
    name: 'AXEL',
    color: 'blue',
    role: 'axel',
    image: axelImage,
  },
  {
    id: 'kira',
    name: 'KIRA',
    color: 'pink',
    role: 'kira',
    image: kiraImage,
  },
  {
    id: 'orion',
    name: 'ORION',
    color: 'green',
    role: 'orion',
    image: orionImage,
  },
];

function HomePage() {
  const { t } = useTranslation();

  const [selectedCharacter, setSelectedCharacter] = useState(() => {
    const savedCharacter = localStorage.getItem('neon-arena-character');

    return characters.some((character) => character.id === savedCharacter)
      ? savedCharacter!
      : 'zara';
  });

  const activeCharacter =
    characters.find((character) => character.id === selectedCharacter) ?? characters[0];

  const handleCharacterSelection = (characterId: string) => {
    setSelectedCharacter(characterId);
    localStorage.setItem('neon-arena-character', characterId);
  };

  return (
    <main className="home-page">
      <section className="home-hero">
        <div className="home-background-glow home-glow-one" />
        <div className="home-background-glow home-glow-two" />

        <div className="home-intro">
          <span className="home-eyebrow">STELLAR ARCADE</span>

          <h1>
            NEON
            <span>ARENA</span>
          </h1>

          <p className="home-subtitle">{t('home.description')}</p>

          <Link to="/modes" className="home-play-button">
            <span className="play-icon">▶</span>
            {t('home.play')}
          </Link>

          <div className="home-player-label">
            <span className="online-indicator" />
            {t('home.ready')}
          </div>
        </div>

        <div className={`home-featured-character character-${activeCharacter.color}`}>
          <div className="character-orbit orbit-one" />
          <div className="character-orbit orbit-two" />

          <img
            className="featured-character-image"
            src={activeCharacter.image}
            alt={activeCharacter.name}
          />

          <div className="featured-character-info">
            <span>{t('home.selectedCharacter')}</span>
            <h2>{activeCharacter.name}</h2>
            <p>{t(`characters.${activeCharacter.role}`)}</p>
          </div>
        </div>
      </section>

      <section className="home-character-section">
        <div className="home-section-heading">
          <div>
            <span className="home-section-eyebrow">{t('home.collection')}</span>
            <h2>{t('home.chooseCharacter')}</h2>
          </div>
          <span className="character-count">04 / 04</span>
        </div>

        <div className="home-character-grid">
          {characters.map((character) => (
            <button
              key={character.id}
              type="button"
              className={`character-card character-${character.color} ${
                selectedCharacter === character.id ? 'selected' : ''
              }`}
              onClick={() => handleCharacterSelection(character.id)}
              aria-pressed={selectedCharacter === character.id}
            >
              <img
                className="character-card-image"
                src={character.image}
                alt=""
                aria-hidden="true"
              />

              <span className="character-card-name">{character.name}</span>

              <span className="character-card-role">
                {t(`characters.${character.role}`)}
              </span>

              {selectedCharacter === character.id && (
                <span className="character-selected-mark">✓</span>
              )}
            </button>
          ))}
        </div>
      </section>

      <section className="home-bottom-grid">
        <article className="home-mode-panel">
          <span className="home-section-eyebrow">{t('home.gameModes')}</span>
          <h2>{t('home.chooseMode')}</h2>

          <div className="home-mode-cards">
            <Link to="/modes" className="home-mode-card mode-pvp">
              <span className="mode-symbol">⚔</span>
              <div>
                <h3>{t('modes.pvp')}</h3>
                <p>{t('modes.pvpDescription')}</p>
              </div>
              <span className="mode-arrow">↗</span>
            </Link>

            <Link to="/modes" className="home-mode-card mode-pve">
              <span className="mode-symbol">◈</span>
              <div>
                <h3>{t('modes.pve')}</h3>
                <p>{t('modes.pveDescription')}</p>
              </div>
              <span className="mode-arrow">↗</span>
            </Link>
          </div>
        </article>

        <article className="home-profile-panel">
          <span className="home-section-eyebrow">{t('home.playerProfile')}</span>
          <h2>{t('home.onChainTitle')}</h2>
          <p className="home-profile-description">
            {t('home.onChainDescription')}
          </p>

          <div className="home-profile-stats">
            <div>
              <strong>5</strong>
              <span>{t('home.maxRounds')}</span>
            </div>
            <div>
              <strong>6</strong>
              <span>{t('home.initialEnergy')}</span>
            </div>
            <div>
              <strong>10</strong>
              <span>{t('home.maxEnergy')}</span>
            </div>
          </div>

          <Link to="/modes" className="home-ranking-link">
            {t('home.startArena')} →
          </Link>
        </article>
      </section>
    </main>
  );
}

export default HomePage;