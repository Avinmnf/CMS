import { useAuth } from '@/context/AuthContext';

export const usePermission = () => {
  const { user } = useAuth();

  const has = (perm: string): boolean => {
    return user?.role?.permissions?.some((p: { name: string }) => p.name === perm) || false;
  };

  return { has };
};
