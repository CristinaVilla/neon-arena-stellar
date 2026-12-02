
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
    ArrowLeft,
    Bot,
    CheckCircle2,
    Shield,
    Users,
    Wallet,
    Zap,
} from 'lucide-react';

import { useVarial } from '../../wallet/hooks/useVarial';
import { createPvpMatch } from '../services/matchService';

import zaraImage from '../../../assets/characters/zara.png';
import axelImage from '../../../assets/characters/axel.png';
import kiraImage from '../../../assets/characters/kira.png';
import orionImage from '../../../assets/characters/orion.png';

import './MatchSetupPage.css';

type GameMode = 'pvp' | 'pve';

const characters = [
    { id: 'zara', name: 'ZARA', color: 'purple', image: zaraImage },
    { id: 'axel', name: 'AXEL', color: 'blue', image: axelImage },
    { id: 'kira', name: 'KIRA', color: 'pink', image: kiraImage },
    { id: 'orion', name: 'ORION', color: 'green', image: orionImage },
];

function MatchSetupPage() {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { mode } = useParams<{ mode: string }>();
    const wallet = useVarial();
    const [isCreatingMatch, setIsCreatingMatch] = useState(false);
    const [matchError, setMatchError] = useState<string | null>(null);

    const handleStartMatch = async () => {
        if (!isPvp || !wallet.connected || !wallet.address || !isTestnet) {
            return;
        }

        setIsCreatingMatch(true);
        setMatchError(null);

        try {
            const matchId = await createPvpMatch(wallet.address);

            navigate(`/arena/${matchId}`);
        } catch (error) {
            setMatchError(
                error instanceof Error
                    ? error.message
                    : 'No se pudo crear la partida.',
            );
        } finally {
            setIsCreatingMatch(false);
        }
    };

    const validMode: GameMode | null =
        mode === 'pvp' || mode === 'pve' ? mode : null;

    const isPvp = validMode === 'pvp';
    const isTestnet = wallet.network === 'TESTNET';

    const shortAddress = wallet.address
        ? `${wallet.address.slice(0, 6)}...${wallet.address.slice(-6)}`
        : null;

    const activeCharacter = useMemo(() => {
        const savedCharacter = localStorage.getItem('neon-arena-character');

        return (
            characters.find((character) => character.id === savedCharacter) ??
            characters[0]
        );
    }, []);

    if (!validMode) {
        return (
            <main className="setup-page">
                <div className="setup-error">
                    <h1>{t('setup.invalidMode')}</h1>
                    <Link to="/modes">{t('common.back')}</Link>
                </div>
            </main>
        );
    }

    return (
        <main className="setup-page">
            <div className="setup-background-glow setup-glow-one" />
            <div className="setup-background-glow setup-glow-two" />

            <header className="setup-header">
                <button
                    type="button"
                    className="setup-back-button"
                    onClick={() => navigate('/modes')}
                >
                    <ArrowLeft size={18} />
                    {t('common.back')}
                </button>

                <span className="setup-brand">
                    <Zap size={15} />
                    NEON ARENA
                </span>
            </header>

            <section className="setup-content">
                <div className="setup-heading">
                    <span className="setup-eyebrow">{t('setup.eyebrow')}</span>
                    <h1>{t('setup.title')}</h1>
                    <p>{t('setup.subtitle')}</p>
                </div>

                <div className="setup-grid">
                    <section className={`setup-character character-${activeCharacter.color}`}>
                        <div className="setup-character-label">
                            {t('home.selectedCharacter')}
                        </div>

                        <div className="setup-character-art">
                            <div className="setup-character-orbit" />
                            <img src={activeCharacter.image} alt={activeCharacter.name} />
                        </div>

                        <div className="setup-character-info">
                            <span>{t('setup.yourFighter')}</span>
                            <h2>{activeCharacter.name}</h2>
                            <p>{t(`characters.${activeCharacter.id}`)}</p>
                        </div>
                    </section>

                    <section className="setup-details">
                        <div className="setup-mode-card">
                            <div className="setup-detail-icon">
                                {isPvp ? <Users size={25} /> : <Bot size={25} />}
                            </div>

                            <div>
                                <span className="setup-detail-label">
                                    {t('setup.selectedMode')}
                                </span>
                                <h2>{t(isPvp ? 'modes.pvp' : 'modes.pve')}</h2>
                                <p>
                                    {t(isPvp ? 'modes.pvpDescription' : 'modes.pveDescription')}
                                </p>
                            </div>

                            <CheckCircle2 className="setup-check" size={22} />
                        </div>

                        <div className="setup-rules-card">
                            <div className="setup-card-heading">
                                <Shield size={19} />
                                <h3>{t('setup.matchRules')}</h3>
                            </div>

                            <div className="setup-rule">
                                <span>{t('setup.rounds')}</span>
                                <strong>5</strong>
                            </div>

                            <div className="setup-rule">
                                <span>{t('setup.initialEnergy')}</span>
                                <strong>6</strong>
                            </div>

                            <div className="setup-rule">
                                <span>{t('setup.maxEnergy')}</span>
                                <strong>10</strong>
                            </div>

                            <div className="setup-rule">
                                <span>{t('setup.actions')}</span>
                                <strong>{t('setup.threeActions')}</strong>
                            </div>
                        </div>

                        <div className="setup-wallet-card">
                            <div className="setup-wallet-icon">
                                <Wallet size={22} />
                            </div>

                            <div className="setup-wallet-info">
                                <h3>{t('setup.walletTitle')}</h3>

                                {wallet.loading ? (
                                    <p>{t('setup.walletChecking')}</p>
                                ) : wallet.connected ? (
                                    <>
                                        <p>{shortAddress}</p>
                                        <p>{wallet.network}</p>
                                    </>
                                ) : (
                                    <p>{t('setup.walletDescription')}</p>
                                )}
                            </div>

                            <span
                                className={`setup-wallet-status ${wallet.connected && isTestnet ? 'wallet-connected' : ''
                                    }`}
                            >
                                {wallet.loading
                                    ? t('setup.walletChecking')
                                    : wallet.connected
                                        ? wallet.network
                                        : wallet.installed
                                            ? t('setup.notConnected')
                                            : t('setup.walletNotInstalled')}
                            </span>
                        </div>

                        {wallet.error && (
                            <p className="setup-wallet-error" role="alert">
                                {wallet.error}
                            </p>
                        )}

                        <button
                            type="button"
                            className={`setup-start-button wallet-connect-button ${wallet.connected ? 'wallet-disconnect-button' : ''
                                }`}
                            disabled={wallet.loading}
                            onClick={() => {
                                if (wallet.connected) {
                                    void wallet.disconnect();
                                } else {
                                    void wallet.connect();
                                }
                            }}
                        >
                            {wallet.loading
                                ? t('setup.walletChecking')
                                : wallet.connected
                                    ? t('setup.disconnectWallet')
                                    : t('setup.connectWallet')}

                            <Wallet size={18} />
                        </button>

                        {wallet.connected && !isTestnet && (
                            <p className="setup-wallet-error">
                                {t('setup.testnetRequired')}
                            </p>
                        )}

                        {matchError && (
                            <p className="setup-wallet-error" role="alert">
                                {matchError}
                            </p>
                        )}

                        <button
                            type="button"
                            className="setup-start-button"
                            disabled={
                                isCreatingMatch ||
                                wallet.loading ||
                                !wallet.connected ||
                                !isTestnet ||
                                !isPvp
                            }
                            onClick={() => void handleStartMatch()}
                        >
                            {isCreatingMatch
                                ? t('setup.creatingMatch', 'Creando partida...')
                                : t('setup.startMatch', 'Iniciar partida')}

                            <Zap size={18} />
                        </button>

                        {!isPvp && (
                            <p className="setup-coming-soon">
                                {t('setup.pveComingSoon', 'El modo PvE estará disponible próximamente.')}
                            </p>
                        )}
                    </section>
                </div>
            </section>

            <footer className="setup-footer">
                STELLAR ARCADE <span>·</span> POWERED BY STELLAR
            </footer>
        </main>
    );
}

export default MatchSetupPage;
