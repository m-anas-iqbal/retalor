import type {Shop, User} from './api';

export type AuthRoute = 'login' | 'signup' | 'shopRegister' | 'forgotPassword' | 'resetPassword';

export type AppPage =
  | 'dashboard'
  | 'profile'
  | 'shop'
  | 'investors'
  | 'investorReports'
  | 'subscription'
  | 'employees'
  | 'expenses'
  | 'sales'
  | 'purchases'
  | 'khata'
  | 'products'
  | 'stockReport'
  | 'stockAudits'
  | 'categories'
  | 'stockHistory';

export type AuthenticatedHandler = (token: string, user: User, shop?: Shop, rememberMe?: boolean) => void;

export type AuthScreenProps = {
  navigate: (route: AuthRoute, params?: Record<string, string>) => void;
  initialParams?: Record<string, string>;
  onAuthenticated: AuthenticatedHandler;
};
