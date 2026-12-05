import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Crosshair,
  Eye,
  LockKeyhole,
  Shield,
  Users,
  Zap,
  Wallet,
} from 'lucide-react';

import { useVarial } from '../../wallet/hooks/useVarial';

import { getLatestLedgerSequence } from '../../../services/stellar/stellarClient';

import {
  commitGameAction,
  createPveMatch,
  createPvpMatch,
  expireGamePhase,
  getGameMatch,
  joinPvpMatch,
  revealGameAction,
} from '../services/matchService';

import {
  createCommitment,
  generateCommitmentSalt,
  type CommitmentAction,
} from '../../../services/stellar/commitmentService';

import { STELLAR_CONFIG } from '../../../services/stellar/config';

import type {
  GameAction,
  GameMatch,
} from '../../../services/stellar/bindings/src/index.js';

import './ArenaPage.css';

type StoredSecret = {
  action: CommitmentAction;
  salt: string;
  round: number;
};

const ACTIONS: Array<{
  id: CommitmentAction;
  label: string;
  description: string;
  costLabel: string;
}> = [
    {
      id: 'Capture',
      label: 'CAPTURE',
      description: 'Acción ofensiva',
      costLabel: 'COSTO: 2 ENERGÍA',
    },
    {
      id: 'Shield',
      label: 'SHIELD',
      description: 'Acción defensiva',
      costLabel: 'COSTO: 1 ENERGÍA',
    },
    {
      id: 'Recharge',
      label: 'RECHARGE',
      description: 'Recuperar energía',
      costLabel: 'COSTO: 0 · RECUPERA 3',
    },
  ];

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
function getActionLabel(action: GameAction): string {
  switch (action.tag) {
    case 'Capture':
      return 'CAPTURE';
    case 'Shield':
      return 'SHIELD';
    case 'Recharge':
      return 'RECHARGE';
  }
}

function getPlayerLabel(
  address: string | null | undefined,
  players: GameMatch['players'],
): string {
  if (!address) {
    return 'EMPATE';
  }

  if (address === STELLAR_CONFIG.contractId) {
    return 'NEON AI';
  }

  const index = players.findIndex(
    (player) => player.address === address,
  );

  if (index === -1) {
    return shortAddress(address);
  }

  return `JUGADOR ${index + 1}`;
}

function toGameAction(action: CommitmentAction): GameAction {
  return {
    tag: action,
    values: undefined,
  };
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex: string): Uint8Array {
  if (!/^[0-9a-f]{64}$/i.test(hex)) {
    throw new Error('El secreto guardado no tiene un formato válido.');
  }

  return new Uint8Array(
    hex.match(/.{2}/g)!.map((byte) => parseInt(byte, 16)),
  );
}

function isCommitmentAction(value: unknown): value is CommitmentAction {
  return (
    value === 'Capture' ||
    value === 'Shield' ||
    value === 'Recharge'
  );
}

function getSecretKey(
  address: string,
  matchId: string,
  round: number,
): string {
  return `neon-arena:secret:${matchId}:${round}:${address}`;
}

function getStoredSecret(key: string): StoredSecret | null {
  const stored = localStorage.getItem(key);

  if (!stored) {
    return null;
  }

  try {
    const parsed: unknown = JSON.parse(stored);

    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      !('action' in parsed) ||
      !('salt' in parsed) ||
      !('round' in parsed)
    ) {
      return null;
    }

    const secret = parsed as StoredSecret;

    if (
      !isCommitmentAction(secret.action) ||
      typeof secret.salt !== 'string' ||
      !/^[0-9a-f]{64}$/i.test(secret.salt) ||
      !Number.isInteger(secret.round)
    ) {
      return null;
    }

    return secret;
  } catch {
    return null;
  }
}

function ArenaPage() {
  const { matchId } = useParams<{ matchId: string }>();
  const navigate = useNavigate();
  const wallet = useVarial();

  // Nueva partida
  const [isCreatingRematch, setIsCreatingRematch] = useState(false);
  const [rematchError, setRematchError] = useState<string | null>(null);

  // Información de la partida
  const [match, setMatch] = useState<GameMatch | null>(null);
  const [isLoadingMatch, setIsLoadingMatch] = useState(true);
  const [matchError, setMatchError] = useState<string | null>(null);

  // Unirse a la partida
  const [isJoiningMatch, setIsJoiningMatch] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [joinSuccess, setJoinSuccess] = useState(false);

  // Acciones de juego
  const [selectedAction, setSelectedAction] =
    useState<CommitmentAction | null>(null);

  const [isSubmittingAction, setIsSubmittingAction] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  // Ledger y expiración
  const [currentLedger, setCurrentLedger] = useState<number | null>(null);
  const [isExpiringPhase, setIsExpiringPhase] = useState(false);
  const [expireError, setExpireError] = useState<string | null>(null);
  const [expireSuccess, setExpireSuccess] = useState<string | null>(null);
  const [ledgerError, setLedgerError] = useState<string | null>(null);

  const isTestnet = wallet.network === 'TESTNET';

  const loadMatch = useCallback(async (): Promise<GameMatch> => {
    if (!matchId || !wallet.address) {
      throw new Error('No se encontró el identificador de la partida.');
    }

    return getGameMatch(wallet.address, matchId);
  }, [matchId, wallet.address]);

  const refreshMatch = useCallback(async () => {
    const updatedMatch = await loadMatch();

    setMatch(updatedMatch);
    setMatchError(null);

    return updatedMatch;
  }, [loadMatch]);

  const refreshLedger = useCallback(async () => {
    const sequence = await getLatestLedgerSequence();

    setCurrentLedger(sequence);
    setLedgerError(null);

    return sequence;
  }, []);

  // Crear una nueva partida PvP
  const handlePlayAgain = async () => {
    if (!wallet.address || isCreatingRematch) {
      return;
    }

    setIsCreatingRematch(true);
    setRematchError(null);

    try {
      const newMatchId =
        match?.mode.tag === 'Pve'
          ? await createPveMatch(wallet.address)
          : await createPvpMatch(wallet.address);

      navigate(`/arena/${newMatchId}`);
    } catch (error) {
      setRematchError(
        error instanceof Error
          ? error.message
          : 'No se pudo crear una nueva partida.',
      );
    } finally {
      setIsCreatingRematch(false);
    }
  };

  const handleJoinMatch = async () => {
    if (!wallet.address || !matchId || !match) {
      return;
    }

    setIsJoiningMatch(true);
    setJoinError(null);
    setJoinSuccess(false);

    try {
      await joinPvpMatch(wallet.address, matchId);

      await refreshMatch();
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

  const handleCommitAction = async () => {
    if (!wallet.address || !matchId || !match) {
      return;
    }

    if (!selectedAction) {
      setActionError('Seleccioná una acción antes de continuar.');
      return;
    }

    const key = getSecretKey(
      wallet.address,
      matchId,
      match.current_round,
    );

    setIsSubmittingAction(true);
    setActionError(null);
    setActionSuccess(null);

    try {
      let secret = getStoredSecret(key);

      if (!secret) {
        const salt = generateCommitmentSalt();

        secret = {
          action: selectedAction,
          salt: bytesToHex(salt),
          round: match.current_round,
        };

        localStorage.setItem(key, JSON.stringify(secret));
      }

      if (secret.round !== match.current_round) {
        throw new Error('El secreto guardado pertenece a otra ronda.');
      }

      setSelectedAction(secret.action);

      const commitment = await createCommitment(
        STELLAR_CONFIG.contractId,
        BigInt(matchId),
        match.current_round,
        wallet.address,
        secret.action,
        hexToBytes(secret.salt),
      );

      await commitGameAction(
        wallet.address,
        matchId,
        commitment,
      );

      const updatedMatch = await refreshMatch();

      setActionSuccess(
        updatedMatch.round_phase.tag === 'Reveal'
          ? 'Compromiso confirmado. Ya podés revelar tu acción.'
          : 'Compromiso enviado. Esperando al otro jugador...',
      );
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : 'No se pudo confirmar la acción.',
      );
    } finally {
      setIsSubmittingAction(false);
    }
  };

  const handleRevealAction = async () => {
    if (!wallet.address || !matchId || !match) {
      return;
    }

    const key = getSecretKey(
      wallet.address,
      matchId,
      match.current_round,
    );

    setIsSubmittingAction(true);
    setActionError(null);
    setActionSuccess(null);

    try {
      const secret = getStoredSecret(key);

      if (!secret) {
        throw new Error(
          'No se encontró tu secreto local. No es posible revelar esta jugada desde este navegador.',
        );
      }

      if (secret.round !== match.current_round) {
        throw new Error('El secreto guardado pertenece a otra ronda.');
      }

      await revealGameAction(
        wallet.address,
        matchId,
        toGameAction(secret.action),
        hexToBytes(secret.salt),
      );

      const updatedMatch = await refreshMatch();

      // The contract accepted and verified this reveal, so the local secret
      // is no longer needed (whether PvP is waiting or PvE resolved instantly).
      localStorage.removeItem(key);

      setActionSuccess(
        updatedMatch.current_round !== match.current_round
          ? '¡Ronda completada! Preparando la siguiente...'
          : 'Acción revelada correctamente. Esperando al rival...',
      );
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : 'No se pudo revelar la acción.',
      );
    } finally {
      setIsSubmittingAction(false);
    }
  };

  const handleExpirePhase = async () => {
    if (
      !wallet.address ||
      !matchId ||
      !match ||
      match.status.tag !== 'Active'
    ) {
      return;
    }

    setIsExpiringPhase(true);
    setExpireError(null);
    setExpireSuccess(null);

    try {
      const ledger = await getLatestLedgerSequence();

      setCurrentLedger(ledger);

      if (ledger <= match.phase_deadline) {
        throw new Error(
          'La fase todavía no venció. Actualizá la información e intentá nuevamente.',
        );
      }

      await expireGamePhase(wallet.address, matchId);

      await refreshMatch();
      await refreshLedger();

      setExpireSuccess(
        'La fase vencida se procesó correctamente en Stellar.',
      );
    } catch (error) {
      setExpireError(
        error instanceof Error
          ? error.message
          : 'No se pudo finalizar la fase vencida.',
      );

      // Si otra persona procesó la expiración primero,
      // actualizamos el estado real de la partida.
      try {
        await refreshMatch();
        await refreshLedger();
      } catch {
        // Conservamos el error original.
      }
    } finally {
      setIsExpiringPhase(false);
    }
  };

  // Actualización automática de partida y ledger
  useEffect(() => {
    if (
      wallet.loading ||
      !wallet.connected ||
      !wallet.address ||
      !isTestnet
    ) {
      return;
    }

    let isActive = true;
    let isRequesting = false;

    async function refresh() {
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

        try {
          const sequence = await getLatestLedgerSequence();

          if (isActive) {
            setCurrentLedger(sequence);
            setLedgerError(null);
          }
        } catch (error) {
          if (isActive) {
            setLedgerError(
              error instanceof Error
                ? error.message
                : 'No se pudo consultar el ledger de Stellar.',
            );
          }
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

    void refresh();

    const intervalId = window.setInterval(() => {
      void refresh();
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

  const ownPlayer = match.players.find(
    (player) => player.address === wallet.address,
  );

  const canJoin =
    match.mode.tag === 'Pvp' &&
    match.status.tag === 'Waiting' &&
    match.players.length === 1 &&
    !isPlayer;

  const hasCommitted =
    ownPlayer?.commitment !== null &&
    ownPlayer?.commitment !== undefined;

  const hasRevealed = (ownPlayer?.revealed_action ?? 0) !== 0;

  const canPlay =
    isPlayer &&
    match.status.tag === 'Active';

  const canCommit =
    canPlay &&
    match.round_phase.tag === 'Commit' &&
    !hasCommitted;

  const canReveal =
    canPlay &&
    match.round_phase.tag === 'Reveal' &&
    hasCommitted &&
    !hasRevealed;

  const isPhaseExpired =
    match.status.tag === 'Active' &&
    currentLedger !== null &&
    currentLedger > match.phase_deadline;

  const secretKey =
    wallet.address && matchId
      ? getSecretKey(wallet.address, matchId, match.current_round)
      : '';

  const localSecret = secretKey
    ? getStoredSecret(secretKey)
    : null;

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

      {/* Estado del ledger y expiración */}
      {match.status.tag === 'Active' && (
        <section className="arena-expiration">
          <div className="arena-section-heading">
            <Zap size={20} />
            <h2>ESTADO DE LA FASE</h2>
          </div>

          <div className="arena-expiration-details">
            <div>
              <span>LEDGER ACTUAL</span>
              <strong>
                {currentLedger !== null
                  ? currentLedger.toLocaleString()
                  : 'Consultando...'}
              </strong>
            </div>

            <div>
              <span>LEDGER LÍMITE</span>
              <strong>
                {match.phase_deadline.toLocaleString()}
              </strong>
            </div>
          </div>

          {ledgerError && (
            <p className="arena-expiration-error" role="alert">
              {ledgerError}
            </p>
          )}

          {isPhaseExpired ? (
            <div className="arena-expiration-warning">
              <p>
                Esta fase superó su ledger límite y puede finalizarse.
              </p>

              <button
                className="arena-expiration-button"
                type="button"
                disabled={isExpiringPhase}
                onClick={() => void handleExpirePhase()}
              >
                {isExpiringPhase
                  ? 'PROCESANDO EN STELLAR...'
                  : 'FINALIZAR FASE VENCIDA'}
              </button>
            </div>
          ) : (
            <p className="arena-gameplay-note">
              {currentLedger === null
                ? 'Esperando información del ledger de Stellar...'
                : 'La fase todavía está dentro de su período permitido.'}
            </p>
          )}

          {expireError && (
            <p className="arena-expiration-error" role="alert">
              {expireError}
            </p>
          )}

          {expireSuccess && (
            <p className="arena-expiration-success" role="status">
              {expireSuccess}
            </p>
          )}
        </section>
      )}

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
                {match.mode.tag === 'Pve' && index === 1
                  ? 'NEON AI'
                  : index === 0
                    ? 'JUGADOR 1'
                    : 'JUGADOR 2'}
                {player.address === wallet.address ? ' (VOS)' : ''}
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

        {canPlay && (
          <section className="arena-gameplay">
            <div className="arena-section-heading">
              <Crosshair size={20} />
              <h2>SELECCIONÁ TU ACCIÓN</h2>
            </div>

            <p className="arena-gameplay-description">
              {match.round_phase.tag === 'Commit'
                ? 'Elegí tu movimiento. Tu rival no podrá verlo hasta que ambos revelen.'
                : 'Los compromisos están registrados. Es momento de revelar tu movimiento.'}
            </p>

            <div className="arena-action-grid">
              {ACTIONS.map((action) => (
                <button
                  className={`arena-action-card ${selectedAction === action.id ? 'is-selected' : ''
                    }`}
                  key={action.id}
                  type="button"
                  disabled={
                    !canCommit ||
                    isSubmittingAction ||
                    hasCommitted
                  }
                  onClick={() => {
                    setSelectedAction(action.id);
                    setActionError(null);
                    setActionSuccess(null);
                  }}
                >
                  {action.id === 'Capture' && <Crosshair size={25} />}
                  {action.id === 'Shield' && <Shield size={25} />}
                  {action.id === 'Recharge' && <Zap size={25} />}

                  <strong>{action.label}</strong>
                  <span>{action.description}</span>
                  <span className="arena-action-cost">
                    {action.costLabel}
                  </span>
                </button>
              ))}
            </div>

            <div className="arena-commit-status">
              <div>
                <LockKeyhole size={18} />
                <span>JUGADOR 1</span>
                <strong>
                  {match.players[0]?.commitment
                    ? 'CONFIRMADO'
                    : 'PENDIENTE'}
                </strong>
              </div>

              <div>
                <LockKeyhole size={18} />
                <span>{match.mode.tag === 'Pve' ? 'NEON AI' : 'JUGADOR 2'}</span>
                <strong>
                  {match.mode.tag === 'Pve'
                    ? 'AUTOMÁTICA'
                    : match.players[1]?.commitment
                      ? 'CONFIRMADO'
                      : 'PENDIENTE'}
                </strong>
              </div>
            </div>

            {canCommit && (
              <button
                className="arena-gameplay-button"
                type="button"
                disabled={!selectedAction || isSubmittingAction}
                onClick={() => void handleCommitAction()}
              >
                {isSubmittingAction
                  ? 'CONFIRMANDO...'
                  : 'CONFIRMAR JUGADA'}
              </button>
            )}

            {hasCommitted && match.round_phase.tag === 'Commit' && (
              <div className="arena-waiting">
                <LockKeyhole size={24} />
                <p>Tu compromiso ya está registrado.</p>
                <p>Esperando la confirmación del rival...</p>
              </div>
            )}

            {canReveal && (
              <div className="arena-reveal">
                <Eye size={24} />
                <h3>REVELÁ TU JUGADA</h3>
                <p>
                  Tu acción está guardada localmente y lista para verificarse
                  en el contrato.
                </p>

                <button
                  className="arena-gameplay-button"
                  type="button"
                  disabled={isSubmittingAction || !localSecret}
                  onClick={() => void handleRevealAction()}
                >
                  {isSubmittingAction
                    ? 'REVELANDO...'
                    : 'REVELAR ACCIÓN'}
                </button>

                {!localSecret && (
                  <p role="alert">
                    No se encontró el secreto de esta ronda en este navegador.
                  </p>
                )}
              </div>
            )}

            {hasRevealed && (
              <div className="arena-waiting">
                <Eye size={24} />
                <p>Tu acción ya fue revelada correctamente.</p>
                <p>Esperando al otro jugador...</p>
              </div>
            )}

            {actionError && (
              <p className="arena-action-error" role="alert">
                {actionError}
              </p>
            )}

            {actionSuccess && (
              <p className="arena-action-success" role="status">
                {actionSuccess}
              </p>
            )}

            <p className="arena-gameplay-note">
              La partida se actualiza automáticamente cada cinco segundos.
            </p>
          </section>
        )}

        {matchError && (
          <p role="status">
            No se pudo actualizar la información. Reintentando...
          </p>
        )}
      </section>

      {/* Historial de rondas */}
      {(match.round_history ?? []).length > 0 && (
        <section className="arena-history">
          <div className="arena-section-heading">
            <Eye size={20} />
            <h2>HISTORIAL DE RONDAS</h2>
          </div>

          {(match.round_history ?? []).map((round) => (
            <article
              className="arena-round-card"
              key={round.round}
            >
              <div className="arena-round-header">
                <h3>RONDA {round.round}</h3>

                <strong className="arena-round-winner">
                  {round.winner
                    ? `${getPlayerLabel(round.winner, match.players)} GANÓ`
                    : 'EMPATE'}
                </strong>
              </div>

              <div className="arena-round-players">
                <div className="arena-round-player">
                  <span>JUGADOR 1</span>

                  <strong>
                    {getActionLabel(round.player_one_action)}
                  </strong>

                  <span
                    className={
                      round.player_one_valid
                        ? 'arena-round-valid'
                        : 'arena-round-invalid'
                    }
                  >
                    {round.player_one_valid
                      ? 'JUGADA VÁLIDA'
                      : 'SIN ENERGÍA SUFICIENTE'}
                  </span>

                  <small>
                    Energía restante: {round.player_one_energy}
                  </small>
                </div>

                <div className="arena-round-player">
                  <span>JUGADOR 2</span>

                  <strong>
                    {getActionLabel(round.player_two_action)}
                  </strong>

                  <span
                    className={
                      round.player_two_valid
                        ? 'arena-round-valid'
                        : 'arena-round-invalid'
                    }
                  >
                    {round.player_two_valid
                      ? 'JUGADA VÁLIDA'
                      : 'SIN ENERGÍA SUFICIENTE'}
                  </span>

                  <small>
                    Energía restante: {round.player_two_energy}
                  </small>
                </div>
              </div>

              <div className="arena-round-result">
                {round.winner
                  ? `Ganador de la ronda: ${getPlayerLabel(
                    round.winner,
                    match.players,
                  )}`
                  : 'La ronda terminó en empate.'}
              </div>
            </article>
          ))}
        </section>
      )}

      {/* Resultado de la partida */}
      {match.winner && (
        <section className="arena-winner">
          <h2>¡PARTIDA FINALIZADA!</h2>

          <p className="arena-final-winner">
            {getPlayerLabel(match.winner, match.players)}
          </p>

          <span>
            {shortAddress(match.winner)}
          </span>
        </section>
      )}

      {match.status.tag === 'Completed' && !match.winner && (
        <section className="arena-winner">
          <h2>EMPATE</h2>
          <p>La partida terminó sin un ganador.</p>
        </section>
      )}

      {match.status.tag === 'Cancelled' && (
        <section className="arena-winner">
          <h2>PARTIDA CANCELADA</h2>
          <p>Esta partida ha finalizado.</p>
        </section>
      )}

      {/* Volver a jugar */}
      {(match.status.tag === 'Completed' ||
        match.status.tag === 'Cancelled') && (
          <section className="arena-rematch">
            <h2>¿LISTO PARA OTRA PARTIDA?</h2>

            <p>
              {match.mode.tag === 'Pvp'
                ? 'Creá una nueva partida y desafiá nuevamente a otro jugador.'
                : 'Volvé a la arena para enfrentarte otra vez a NEON AI.'}
            </p>

            <button
              type="button"
              onClick={() => void handlePlayAgain()}
              disabled={isCreatingRematch}
            >
              {isCreatingRematch
                ? 'CREANDO PARTIDA...'
                : 'JUGAR OTRA VEZ'}
            </button>

            {rematchError && (
              <p role="alert" className="arena-expiration-error">
                {rematchError}
              </p>
            )}
          </section>
        )}

      <footer className="arena-footer">
        CONECTADO A STELLAR TESTNET
      </footer>
    </main>
  );
}

export default ArenaPage;