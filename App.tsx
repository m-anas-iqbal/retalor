import React, {useEffect, useState} from 'react';
import {StatusBar} from 'react-native';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {AuthScreen} from './src/screens/AuthScreen';
import {HomeScreen} from './src/screens/HomeScreen';
import {SplashScreen} from './src/screens/SplashScreen';
import type {Shop, User} from './src/types/api';

function App() {
  const [booting, setBooting] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [shop, setShop] = useState<Shop | undefined>();

  useEffect(() => {
    const timer = setTimeout(() => setBooting(false), 1200);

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
        <HomeScreen
          token={token}
          user={user}
          shop={shop}
          onLogout={() => {
            setToken(null);
            setUser(null);
            setShop(undefined);
          }}
        />
      ) : (
        <AuthScreen
          onAuthenticated={(nextToken, nextUser, nextShop) => {
            setToken(nextToken);
            setUser(nextUser);
            setShop(nextShop || nextUser.shops?.[0]);
          }}
        />
      )}
    </SafeAreaProvider>
  );
}

export default App;