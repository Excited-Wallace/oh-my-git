export const LOCAL_ANONYMOUS_STORAGE_KEY = 'omg-web-local-anonymous';
export const LOCAL_ANONYMOUS_NAME_STORAGE_KEY = 'omg-web-local-anonymous-name';
export const LOCAL_ANONYMOUS_USER_ID = 'anonymous-local';
export const LOCAL_ANONYMOUS_NAME = '本地学习者';

export function isLocalAnonymousAllowed(_hostname?: string) {
  return true;
}
