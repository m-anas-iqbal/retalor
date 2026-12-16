import React, {useCallback, useEffect, useState} from 'react';
import {StatusBar} from 'react-native';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {setUnauthorizedHandler} from './src/api/client';
import {AuthScreen} from './src/screens/AuthScreen';
import {HomeScreen} from './src/screens/HomeScreen';
import {InvestorPortalScreen} from './src/screens/InvestorPortalScreen';
import {SplashScreen} from './src/screens/SplashScreen';
import type {Shop, User} from './src/types/api';
import {clearSession, loadSession, saveSession} from './src/utils/sessionStorage';

function App() {
  const initialSession = loadSession();
  const [booting, setBooting] = useState(true);
  const [token, setToken] = useState<string | null>(initialSession?.token ?? null);
  const [user, setUser] = useState<User | null>(initialSession?.user ?? null);
  const [shop, setShop] = useState<Shop | undefined>(initialSession?.shop);

  const handleLogout = useCallback(() => {
    clearSession();
    setToken(null);
    setUser(null);
    setShop(undefined);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(handleLogout);
    return () => setUnauthorizedHandler(null);
  }, [handleLogout]);

  useEffect(() => {
    const timer = setTimeout(() => setBooting(false), 400);

    return () => clearTimeout(timer);
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar
        barStyle={booting ? 'light-content' : 'dark-content'}
        backgroundColor={booting ? '#064E3B' : '#F6F8F4'}
      />
      {booting ? (
        <SplashScreen />
      ) : token && user ? (
        (user.investor_profiles?.length ?? 0) > 0 && (user.shops?.length ?? 0) === 0 && !shop ? (
          <InvestorPortalScreen token={token} user={user} onLogout={handleLogout} />
        ) : (
          <HomeScreen
            token={token}
            user={user}
            shop={shop}
            onLogout={handleLogout}
          />
        )
      ) : (
        <AuthScreen
          onAuthenticated={(nextToken, nextUser, nextShop) => {
            const resolvedShop = nextShop || nextUser.shops?.[0];
            saveSession({token: nextToken, user: nextUser, shop: resolvedShop});
            setToken(nextToken);
            setUser(nextUser);
            setShop(resolvedShop);
          }}
        />
      )}
    </SafeAreaProvider>
  );
}

export default App;
