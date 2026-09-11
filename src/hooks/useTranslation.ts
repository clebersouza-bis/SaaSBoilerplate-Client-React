// hooks/useTranslation.ts
import { useCallback } from 'react';
import { useTranslation as useI18nTranslation } from 'react-i18next';
import { LanguageCode, LanguageName, LANGUAGES } from '@/lib/i18n/config';

// Tipo para variáveis de tradução
export type TranslationVariables = Record<string, string | number | Date>;

export function useTranslation() {
  const { t, i18n, ready } = useI18nTranslation();

  const currentLanguage = i18n.language as LanguageCode;
  const currentLanguageName = i18n.language as LanguageName;

  // Memoized: consumers use these as useCallback/useEffect deps (e.g. data-loading
  // hooks). An unstable reference here previously caused those effects to
  // re-fire every render, triggering infinite fetch loops (e.g. /settings).
  const changeLanguage = useCallback(async (lang: LanguageCode) => {
    await i18n.changeLanguage(lang);
    localStorage.setItem('i18nextLng', lang);

    // Atualiza atributo HTML lang para acessibilidade
    document.documentElement.lang = lang;

    // Atualiza título da página se houver
    const pageTitle = t('common.pageTitle', { defaultValue: '' });
    if (pageTitle) {
      document.title = pageTitle;
    }
  }, [i18n, t]);

  const getCurrentLanguage = useCallback(() => {
    return LANGUAGES.find(lang => lang.code === currentLanguage) || LANGUAGES[0];
  }, [currentLanguage]);

  // Função t tipada com suporte a variáveis
  const typedT = useCallback((key: string, variables?: TranslationVariables): string => {
    return t(key, variables);
  }, [t]);

  // Helper para formatação de números/datas específica por idioma
  const formatNumber = useCallback((value: number, options?: Intl.NumberFormatOptions) => {
    return new Intl.NumberFormat(currentLanguage, options).format(value);
  }, [currentLanguage]);

  const formatDate = useCallback((date: Date | string, options?: Intl.DateTimeFormatOptions) => {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    return new Intl.DateTimeFormat(currentLanguage, options).format(dateObj);
  }, [currentLanguage]);

  const formatCurrency = useCallback((value: number, currency: string = 'USD') => {
    return new Intl.NumberFormat(currentLanguage, {
      style: 'currency',
      currency,
    }).format(value);
  }, [currentLanguage]);

  // Verifica se uma chave existe
  const hasTranslation = useCallback((key: string): boolean => {
    return i18n.exists(key);
  }, [i18n]);

  // Obtém tradução com fallback explícito
  const getTranslation = useCallback((
    key: string,
    variables?: TranslationVariables,
    fallback?: string
  ): string => {
    if (hasTranslation(key)) {
      return t(key, variables);
    }
    return fallback || key;
  }, [hasTranslation, t]);

  return {
    // Função principal de tradução
    t: typedT,
    
    // Funções auxiliares
    formatNumber,
    formatDate,
    formatCurrency,
    hasTranslation,
    getTranslation,
    
    // Estado e controle
    i18n,
    ready,
    currentLanguage,
    currentLanguageName,
    changeLanguage,
    getCurrentLanguage,
    languages: LANGUAGES,
    
    // Informações do idioma atual
    isRTL: ['ar', 'he', 'fa'].includes(currentLanguage), // Exemplo para RTL
    direction: ['ar', 'he', 'fa'].includes(currentLanguage) ? 'rtl' : 'ltr',
  };
}

// Hook específico para namespaces (opcional)
export function useNamespaceTranslation(namespace: string) {
  const { t, i18n, ready } = useI18nTranslation(namespace);
  
  const typedT = (key: string, variables?: TranslationVariables): string => {
    return t(key, variables);
  };
  
  return {
    t: typedT,
    i18n,
    ready,
  };
}