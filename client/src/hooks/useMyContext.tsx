import { useContext, type Context } from 'react';

export default function useMyContext<T>(myctx: Context<T>) {
  const ctx = useContext(myctx);
  if (!ctx) throw new Error("useMyContext must be used within a Provider");
  return ctx;
}