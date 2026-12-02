
import { useCallback, useEffect, useState } from 'react';
import {
  disconnect as disconnectVarial,
  getAddress,
  getNetwork,
  isConnected,
  requestAccess,
} from '@stellar/varial-sdk';

interface VarialState {
  installed: boolean;
  connected: boolean;
  address: string | null;
  network: string | null;
  loading: boolean;
  error: string | null;
}

const initialState: VarialState = {
  installed: false,
  connected: false,
  address: null,
  network: null,
  loading: true,
  error: null,
};

export function useVarial() {
  const [state, setState] = useState<VarialState>(initialState);

  const refresh = useCallback(async () => {
    try {
      const installation = await isConnected();

      if (installation.error) {
        throw new Error(installation.error.message);
      }

      if (!installation.isConnected) {
        setState({
          ...initialState,
          installed: false,
          loading: false,
        });
        return;
      }

      const account = await getAddress();

      if (account.error) {
        throw new Error(account.error.message);
      }

      if (!account.address) {
        setState({
          ...initialState,
          installed: true,
          loading: false,
        });
        return;
      }

      const activeNetwork = await getNetwork();

      if (activeNetwork.error) {
        throw new Error(activeNetwork.error.message);
      }

      setState({
        installed: true,
        connected: true,
        address: account.address,
        network: activeNetwork.network,
        loading: false,
        error: null,
      });
    } catch (error) {
      setState((previous) => ({
        ...previous,
        loading: false,
        error: error instanceof Error ? error.message : 'Error desconocido',
      }));
    }
  }, []);

  const connect = useCallback(async () => {
    setState((previous) => ({
      ...previous,
      loading: true,
      error: null,
    }));

    try {
      const installation = await isConnected();

      if (installation.error) {
        throw new Error(installation.error.message);
      }

      if (!installation.isConnected) {
        throw new Error('Varial no está instalada en este navegador.');
      }

      const access = await requestAccess();

      if (access.error) {
        throw new Error(access.error.message);
      }

      await refresh();

      return access.address;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'No se pudo conectar la billetera.';

      setState((previous) => ({
        ...previous,
        loading: false,
        error: message,
      }));

      throw error;
    }
  }, [refresh]);

  const disconnect = useCallback(async () => {
    setState((previous) => ({
      ...previous,
      loading: true,
      error: null,
    }));

    try {
      const result = await disconnectVarial();

      if (result.error) {
        throw new Error(result.error.message);
      }

      setState({
        ...initialState,
        installed: true,
        loading: false,
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'No se pudo desconectar la billetera.';

      setState((previous) => ({
        ...previous,
        loading: false,
        error: message,
      }));

      throw error;
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return {
    ...state,
    connect,
    disconnect,
    refresh,
  };
}
