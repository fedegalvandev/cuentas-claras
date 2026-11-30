import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { messageOf } from '../api/client';
import { currenciesApi } from '../api/endpoints';
import type { Currency } from '../api/types';

/** Carga datos al enfocar la pantalla (también al volver desde otra) y expone reload(). */
export function useLoad<T>(fn: () => Promise<T>) {
  const fnRef = useRef(fn);
  useEffect(() => {
    fnRef.current = fn;
  });
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    try {
      setError(null);
      setData(await fnRef.current());
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );
  return { data, error, loading, reload };
}

// La lista de monedas casi no cambia: se pide una vez por sesión de la app.
let currenciesPromise: Promise<Currency[]> | null = null;

export function useCurrencies(): Currency[] {
  const [list, setList] = useState<Currency[]>([]);
  useEffect(() => {
    currenciesPromise ??= currenciesApi.list().catch((e) => {
      currenciesPromise = null;
      throw e;
    });
    currenciesPromise.then(setList).catch(() => undefined);
  }, []);
  return list;
}
