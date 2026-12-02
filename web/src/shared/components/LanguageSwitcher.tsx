import { useTranslation } from 'react-i18next';
import './LanguageSwitcher.css';

function LanguageSwitcher() {
  const { i18n } = useTranslation();

  const changeLanguage = (language: 'es' | 'en') => {
    i18n.changeLanguage(language);
    localStorage.setItem('neon-arena-language', language);
  };

  return (
    <div className="language-switcher" aria-label="Seleccionar idioma">
      <button
        type="button"
        className={i18n.language === 'es' ? 'active' : ''}
        onClick={() => changeLanguage('es')}
        aria-pressed={i18n.language === 'es'}
      >
        ES
      </button>

      <button
        type="button"
        className={i18n.language === 'en' ? 'active' : ''}
        onClick={() => changeLanguage('en')}
        aria-pressed={i18n.language === 'en'}
      >
        EN
      </button>
    </div>
  );
}

export default LanguageSwitcher;