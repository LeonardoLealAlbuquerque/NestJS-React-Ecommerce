import { useCallback, useEffect, useRef, useState } from "react";

import type { IAddress } from "../interfaces/IAdress";
import { getAddressByCEP } from "../services/cep";

export function useCepLookup(onAddressFound: (address: IAddress) => void) {
  const requestId = useRef(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const lookupCep = useCallback(async (value: string) => {
    const cep = value.replace(/\D/g, "").slice(0, 8);
    const currentRequestId = ++requestId.current;

    if (cep.length !== 8) {
      setIsLoading(false);
      setError(null);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const { response } = await getAddressByCEP(cep);
      if (currentRequestId === requestId.current) {
        onAddressFound(response);
      }
    } catch (lookupError) {
      if (currentRequestId === requestId.current) {
        setError(
          lookupError instanceof Error
            ? lookupError.message
            : "Não foi possível consultar o CEP.",
        );
      }
    } finally {
      if (currentRequestId === requestId.current) {
        setIsLoading(false);
      }
    }
  }, [onAddressFound]);

  useEffect(
    () => () => {
      requestId.current += 1;
    },
    [],
  );

  return { lookupCep, isLoading, error };
}
