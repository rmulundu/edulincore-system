import { PortalSession } from '../types/edulincore.ts';

export function getDashboardPathForSession(session: PortalSession): string {
  if (session.profile?.requiresReset === 1) {
    return '/auth/force_new_password';
  }
  switch (session.role) {
    case 'admin':
      return '/admin/dashboard';
    case 'peo':
      return '/peo/dashboard';
    case 'district_admin':
      return '/district-admin/dashboard';
    case 'debs':
      return '/debs/dashboard';
    case 'school_it':
      return '/it/dashboard';
    case 'headteacher':
      return '/headteacher/dashboard';
    case 'teacher':
      return '/teacher/dashboard';
    case 'parent':
      return '/parent/dashboard';
    case 'student':
      return '/student/dashboard';
    default:
      return '/home';
  }
}
