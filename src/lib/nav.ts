import type { useRouter } from 'expo-router';

/** Go back if there is a previous screen; otherwise land on Home (e.g. after a reload or deep link). */
export const goBack = (router: ReturnType<typeof useRouter>) => (router.canGoBack() ? router.back() : router.replace('/'));
