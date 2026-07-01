import React, {useState} from 'react';
import type {Shop, User} from '../types/api';
import type {AuthRoute} from '../types/navigation';
import {ForgotPasswordScreen} from './auth/ForgotPasswordScreen';
import {LoginScreen} from './auth/LoginScreen';
import {ResetPasswordScreen} from './auth/ResetPasswordScreen';
import {ShopRegistrationScreen} from './auth/ShopRegistrationScreen';
import {SignupScreen} from './auth/SignupScreen';

type Props = {
  onAuthenticated: (token: string, user: User, shop?: Shop) => void;
};

export function AuthScreen({onAuthenticated}: Props) {
  const [route, setRoute] = useState<AuthRoute>('login');
  const [params, setParams] = useState<Record<string, string>>({});

  const navigate = (nextRoute: AuthRoute, nextParams: Record<string, string> = {}) => {
    setRoute(nextRoute);
    setParams(nextParams);
  };

  const props = {navigate, initialParams: params, onAuthenticated};

  if (route === 'signup') {
    return <SignupScreen {...props} />;
  }

  if (route === 'shopRegister') {
    return <ShopRegistrationScreen {...props} />;
  }

  if (route === 'forgotPassword') {
    return <ForgotPasswordScreen {...props} />;
  }

  if (route === 'resetPassword') {
    return <ResetPasswordScreen {...props} />;
  }

  return <LoginScreen {...props} />;
}