import { useSelector } from 'react-redux';

export const useAuth = () => {
  const { token, userId, email, role, isAuthenticated } = useSelector((state) => state.auth);
  const isAdmin = role === 'PLATFORM_ADMIN';
  const isBoardOwner = role === 'BOARD_OWNER' || role === 'PLATFORM_ADMIN';
  return { token, userId, email, role, isAuthenticated, isAdmin, isBoardOwner };
};