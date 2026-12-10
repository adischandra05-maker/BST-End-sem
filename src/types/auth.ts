export type AppViewId =
  | 'constellation'
  | 'overview'
  | 'patterns'
  | 'deep-dive'
  | 'high-performers'
  | 'hr-story'
  | 'report-generator'
  | 'data-lab';

export type UserRole = 'HR Head' | 'People Analytics Lead' | 'Department Partner';

export interface UserSession {
  uid: string;
  name: string;
  email: string;
  photoURL: string;
  role: UserRole;
  defaultView: AppViewId;
  enable3DButtons: boolean;
}
