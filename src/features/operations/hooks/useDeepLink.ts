import { useEffect, useMemo } from 'react';
import { useRouterState } from '@tanstack/react-router';
import { useCurrentProperty } from './useCurrentProperty';

/**
 * Notification links look like "/operations/tickets?property={id}&ticket={id}". This switches
 * to that hotel and returns the record id from the URL, so the page can open or highlight it.
 * Reactive: clicking another notification while on the same page works too.
 */
export function useDeepLink(param: string): string | null {
  const { properties, current, select } = useCurrentProperty();
  const searchStr = useRouterState({ select: (s) => s.location.searchStr });
  const search = useMemo(() => new URLSearchParams(searchStr), [searchStr]);
  const property = search.get('property');
  const id = search.get(param);

  useEffect(() => {
    if (property && current?.id !== property && properties.some((p) => p.id === property)) select(property);
    // Follow the link's hotel only when the link changes, not on every hotel switch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [property, properties.length]);

  return id;
}
