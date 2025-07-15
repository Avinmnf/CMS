import { useAuth } from '@/context/AuthContext';

export const usePermission = () => {
  const user = useAuth();

  const has = (perm: string) => {
    return user?.role?.permissions?.some(p => p.name === perm);
  };

  return { has };
};