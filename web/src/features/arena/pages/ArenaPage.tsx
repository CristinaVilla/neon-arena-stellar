
import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Shield, Users, Zap, Wallet } from 'lucide-react';

import { useVarial } from '../../wallet/hooks/useVarial';
import { getPvpMatch, joinPvpMatch } from '../services/matchService';
import './ArenaPage.css';

import type { GameMatch } from '../../../services/stellar/bindings/src/index.js';

function shortAddress(address: string): string {
  return `${address.slice(0, 6)}...${address.slice(-6)}`;
}

function getStatusLabel(status: GameMatch['status']): string {
  switch (status.tag) {
    case 'Waiting':
      return 'Esperando oponente';
    case 'Active':
      return 'Partida activa';
    case 'Completed':
      return 'Partida finalizada';
    case 'Cancelled':
      return 'Partida cancelada';
  }
}

function ArenaPage() {
  const { matchId } = useParams<{ matchId: string }>();
  const wallet = useVarial();

  const [match, setMatch] = useState<GameMatch | null>(null);
  const [isLoadingMatch, setIsLoadingMatch] = useState(true);
  const [matchError, setMatchError] = useState<string | null>(null);
  const [isJoiningMatch, setIsJoiningMatch] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [joinSuccess, setJoinSuccess] = useState(false);

  const isTestnet = wallet.network === 'TESTNET';

  const loadMatch = useCallback(async (): Promise<GameMatch> => {
    if (!matchId || !wallet.address) {
      throw new Error('No se encontró el identificador de la partida.');
    }

    return getPvpMatch(wallet.address, matchId);
  }, [matchId, wallet.address]);

  const handleJoinMatch = async () => {
    if (!wallet.address || !matchId || !match) {
      return;
    }

    setIsJoiningMatch(true);
    setJoinError(null);
    setJoinSuccess(false);

    try {
      await joinPvpMatch(wallet.address, matchId);

      const updatedMatch = await loadMatch();
      setMatch(updatedMatch);
      setJoinSuccess(true);
    } catch (error) {
      setJoinError(
        error instanceof Error
          ? error.message
          : 'No se pudo unir a la partida.',
      );
    } finally {
      setIsJoiningMatch(false);
    }
  };

  useEffect(() => {
    if (wallet.loading) {
      return;
    }

    if (!wallet.connected || !wallet.address) {
      setMatch(null);
      setIsLoadingMatch(false);
      setMatchError(null);
      return;
    }

    if (!isTestnet) {
      setMatch(null);
      setIsLoadingMatch(false);
      setMatchError(
        'Conectá tu wallet a Stellar Testnet para consultar la partida.',
      );
      return;
    }

    let isActive = true;
    let isRequesting = false;

    async function refreshMatch() {
      if (isRequesting || !isActive) {
        return;
      }

      isRequesting = true;

      try {
        const result = await loadMatch();

        if (isActive) {
          setMatch(result);
          setMatchError(null);
        }
      } catch (error) {
        if (isActive) {
          setMatchError(
            error instanceof Error
              ? error.message
              : 'No se pudo consultar la partida.',
          );
        }
      } finally {
        isRequesting = false;

        if (isActive) {
          setIsLoadingMatch(false);
        }
      }
    }

    setIsLoadingMatch(true);
    void refreshMatch();

    const intervalId = window.setInterval(() => {
      void refreshMatch();
    }, 5000);

    return () => {
      isActive = false;
      window.clearInterval(intervalId);
    };
  }, [
    loadMatch,
    wallet.connected,
    wallet.loading,
    wallet.address,
    isTestnet,
  ]);

  if (wallet.loading) {
    return (
      <main className="arena-page">
        <p>Comprobando conexión con Varial...</p>
      </main>
    );
  }

  if (!wallet.connected) {
    return (
      <main className="arena-page">
        <Wallet size={32} />
        <h1>NEON ARENA</h1>
        <h2>Conectá tu wallet</h2>
        <p>Necesitás conectar Varial para consultar esta partida.</p>

        {wallet.error && <p role="alert">{wallet.error}</p>}

        <button type="button" onClick={() => void wallet.connect()}>
          Conectar wallet
        </button>
      </main>
    );
  }

  if (!isTestnet) {
    return (
      <main className="arena-page">
        <h1>NEON ARENA</h1>
        <p role="alert">
          Conectá tu wallet a Stellar Testnet para continuar.
        </p>
      </main>
    );
  }

  if (isLoadingMatch) {
    return (
      <main className="arena-page">
        <Zap size={32} />
        <h1>NEON ARENA</h1>
        <p>Consultando partida en Stellar...</p>
        <p>Match: {matchId}</p>
      </main>
    );
  }

  if (!match) {
    return (
      <main className="arena-page">
        <h1>NEON ARENA</h1>
        <h2>No se pudo cargar la partida</h2>
        <p role="alert">
          {matchError ?? 'No se encontró información de esta partida.'}
        </p>
        <p>Match: {matchId}</p>
      </main>
    );
  }

  const isPlayer = match.players.some(
    (player) => player.address === wallet.address,
  );

  const canJoin =
    match.mode.tag === 'Pvp' &&
    match.status.tag === 'Waiting' &&
    match.players.length === 1 &&
    !isPlayer;

  return (
    <main className="arena-page">
      <header className="arena-header">
        <span>NEON ARENA</span>
        <span>STELLAR ARCADE</span>
      </header>

      <section className="arena-match-info">
        <p>PARTIDA #{match.match_id.toString()}</p>
        <h1>{getStatusLabel(match.status)}</h1>

        <div className="arena-match-stats">
          <div>
            <span>RONDA</span>
            <strong>
              {match.current_round} / {match.max_rounds}
            </strong>
          </div>

          <div>
            <span>MODO</span>
            <strong>{match.mode.tag === 'Pvp' ? 'PvP' : 'PvE'}</strong>
          </div>

          <div>
            <span>FASE</span>
            <strong>{match.round_phase.tag}</strong>
          </div>
        </div>
      </section>

      <section className="arena-players">
        <div className="arena-section-heading">
          <Users size={20} />
          <h2>JUGADORES</h2>
        </div>

        {match.players.map((player, index) => (
          <article className="arena-player-card" key={player.address}>
            <div className="arena-player-icon">
              <Shield size={22} />
            </div>

            <div className="arena-player-info">
              <strong>
                {index === 0 ? 'JUGADOR 1' : 'JUGADOR 2'}
              </strong>
              <span>{shortAddress(player.address)}</span>
            </div>

            <div className="arena-player-stats">
              <span>
                <Zap size={14} />
                {player.energy}
              </span>
              <span>{player.rounds_won} victorias</span>
            </div>
          </article>
        ))}

        {match.status.tag === 'Waiting' && match.players.length < 2 && (
          <div className="arena-waiting">
            <Users size={24} />
            <p>Esperando al segundo jugador...</p>
          </div>
        )}

        {canJoin && (
          <div className="arena-join">
            <button
              type="button"
              onClick={() => void handleJoinMatch()}
              disabled={isJoiningMatch}
            >
              {isJoiningMatch ? 'UNIÉNDOTE...' : 'UNIRME A LA PARTIDA'}
            </button>

            {joinError && <p role="alert">{joinError}</p>}

            {joinSuccess && (
              <p role="status">
                ¡Te uniste correctamente a la partida!
              </p>
            )}
          </div>
        )}

        {isPlayer && match.status.tag === 'Waiting' && (
          <p>Estás dentro de esta partida. Esperando al oponente...</p>
        )}

        {matchError && (
          <p role="status">
            No se pudo actualizar la información. Reintentando...
          </p>
        )}
      </section>

      {match.winner && (
        <section className="arena-winner">
          <h2>GANADOR</h2>
          <p>{shortAddress(match.winner)}</p>
        </section>
      )}

      <footer className="arena-footer">
        CONECTADO A STELLAR TESTNET
      </footer>
    </main>
  );
}

export default ArenaPage;