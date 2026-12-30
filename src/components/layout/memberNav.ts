import { BookOpen, MessagesSquare, User, Users } from 'lucide-react';

export const memberNav = (userId: string) =>
  [['/community', 'Community', MessagesSquare], ['/modules', 'Learn', BookOpen], ['/twin/connect', 'People', Users], [`/u/${userId}`, 'Me', User]] as const;

export const isActive = (to: string, pathname: string) =>
  pathname === to || pathname.startsWith(`${to}/`) || (to.startsWith('/u/') && pathname === '/account');
