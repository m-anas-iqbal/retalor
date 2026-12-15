import React, {useEffect, useMemo, useState} from 'react';
import {BackHandler, Pressable, SafeAreaView, StyleSheet, Text, View} from 'react-native';
import {logoutApi} from '../api/auth';
import {AppMenu, type MenuItem} from '../components/AppMenu';
import {LoadingOverlay} from '../components/Loader';
import {Message} from '../components/FormControls';
import {ModuleBadge} from '../components/ModuleBadge';
import {colors} from '../theme/theme';
import type {Shop, User} from '../types/api';
import type {AppPage} from '../types/navigation';
import {CategoriesPage} from './modules/CategoriesPage';
import {DashboardPage} from './modules/DashboardPage';
import {EmployeesPage} from './modules/EmployeesPage';
import {ExpensesPage} from './modules/ExpensesPage';
import {InvestorReportsPage} from './modules/InvestorReportsPage';
import {InvestorsPage} from './modules/InvestorsPage';
import {ProductStockHistoryPage} from './modules/ProductStockHistoryPage';
import {ProductsPage} from './modules/ProductsPage';
import {ProfilePage} from './modules/ProfilePage';
import {SalesPage} from './modules/SalesPage';
import {ShopPage} from './modules/ShopPage';
import {StockReportPage} from './modules/StockReportPage';
import {SubscriptionPage} from './modules/SubscriptionPage';

type Props = {
  token: string;
  user: User;
  shop?: Shop;
  onLogout: () => void;
};

type QuickTab = {
  key: AppPage | 'more';
  label: string;
  icon: string;
};

const allMenuItems: MenuItem[] = [
  {key: 'dashboard', label: 'Home', hint: 'Aaj ka Hisaab & overview', icon: 'view-dashboard-outline', section: 'daily'},
  {key: 'sales', label: 'Sales', hint: 'Daily cash & sales entries', icon: 'chart-bar', section: 'daily'},
  {key: 'expenses', label: 'Expenses', hint: 'Daily shop expenses', icon: 'receipt-text-outline', section: 'daily'},
  {key: 'products', label: 'Products & Stock', hint: 'Items & quick stock +/-', icon: 'cube-outline', section: 'daily'},
  {key: 'categories', label: 'Categories', hint: 'Organize product groups', icon: 'tag-outline', section: 'daily'},
  {key: 'stockReport', label: 'Stock Report', hint: 'Total stock value & alerts', icon: 'chart-box-outline', section: 'daily'},
  {key: 'stockHistory', label: 'Stock History', hint: 'Stock add & remove log', icon: 'history', section: 'daily'},
  {key: 'employees', label: 'Staff / Employees', hint: 'Manage team access', icon: 'account-group-outline', section: 'team'},
  {key: 'investors', label: 'Investors', hint: 'Manage partner shares', icon: 'handshake-outline', section: 'team'},
  {key: 'investorReports', label: 'Investor Reports', hint: 'Daily partner payouts', icon: 'file-chart-outline', section: 'team'},
  {key: 'shop', label: 'Shop Settings', hint: 'Edit shop name & address', icon: 'storefront-outline', section: 'account'},
  {key: 'subscription', label: 'Subscription', hint: 'Plan & payment proof', icon: 'credit-card-outline', section: 'account'},
  {key: 'profile', label: 'My Profile', hint: 'Edit your account', icon: 'account-outline', section: 'account'},
];

const ownerOnlyPages: AppPage[] = ['investors', 'investorReports', 'subscription', 'employees'];

const quickTabs: QuickTab[] = [
  {key: 'dashboard', label: 'Home', icon: 'view-dashboard-outline'},
  {key: 'sales', label: 'Sales', icon: 'chart-bar'},
  {key: 'products', label: 'Stock', icon: 'cube-outline'},
  {key: 'expenses', label: 'Expenses', icon: 'receipt-text-outline'},
  {key: 'more', label: 'More', icon: 'menu'},
];

export function HomeScreen({token, user, shop, onLogout}: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [menuVisible, setMenuVisible] = useState(false);
  const [activePage, setActivePage] = useState<AppPage>('dashboard');
  const [currentUser, setCurrentUser] = useState(user);
  const [currentShop, setCurrentShop] = useState<Shop | undefined>(shop || user.shops?.[0]);

  const activeShop = currentUser.shops?.find(item => item.id === currentShop?.id) || currentShop;
  const currentRole = activeShop?.pivot?.role || (activeShop ? 'staff' : 'user');
  const isStaff = currentRole === 'staff';

  const visibleMenuItems = useMemo(
    () => (isStaff ? allMenuItems.filter(item => !ownerOnlyPages.includes(item.key)) : allMenuItems),
    [isStaff],
  );

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (menuVisible) {
        setMenuVisible(false);
        return true;
      }

      if (activePage !== 'dashboard') {
        setActivePage('dashboard');
        return true;
      }

      return false;
    });

    return () => subscription.remove();
  }, [activePage, menuVisible]);

  async function logout() {
    setLoading(true);
    setError('');

    try {
      await logoutApi(token);
    } catch {
      // Clear local session even if device is offline or token expired
    } finally {
      setLoading(false);
      setMenuVisible(false);
      onLogout();
    }
  }

  function renderPage() {
    if (activePage === 'dashboard') {
      return (
        <DashboardPage
          token={token}
          user={currentUser}
          shop={activeShop}
          role={String(currentRole)}
          onNavigate={setActivePage}
        />
      );
    }

    if (activePage === 'profile') {
      return <ProfilePage token={token} user={currentUser} onUpdated={nextUser => setCurrentUser(nextUser)} />;
    }

    if (activePage === 'shop') {
      return (
        <ShopPage
          token={token}
          user={currentUser}
          shop={activeShop}
          onUpdated={nextShop => {
            setCurrentShop(nextShop);
            setCurrentUser(prevUser => ({
              ...prevUser,
              shops: prevUser.shops?.map(item => (item.id === nextShop.id ? nextShop : item)),
            }));
          }}
        />
      );
    }

    if (activePage === 'investors') {
      return <InvestorsPage token={token} shop={activeShop} />;
    }

    if (activePage === 'investorReports') {
      return <InvestorReportsPage token={token} shop={activeShop} />;
    }

    if (activePage === 'subscription') {
      return <SubscriptionPage token={token} shop={activeShop} />;
    }

    if (activePage === 'employees') {
      return <EmployeesPage token={token} shop={activeShop} user={currentUser} />;
    }

    if (activePage === 'expenses') {
      return <ExpensesPage token={token} shop={activeShop} />;
    }

    if (activePage === 'sales') {
      return <SalesPage token={token} shop={activeShop} />;
    }

    if (activePage === 'products') {
      return <ProductsPage token={token} shop={activeShop} />;
    }

    if (activePage === 'stockReport') {
      return <StockReportPage token={token} shop={activeShop} />;
    }

    if (activePage === 'categories') {
      return <CategoriesPage token={token} shop={activeShop} />;
    }

    if (activePage === 'stockHistory') {
      return <ProductStockHistoryPage token={token} shop={activeShop} />;
    }

    return (
      <DashboardPage
        token={token}
        user={currentUser}
        shop={activeShop}
        role={String(currentRole)}
        onNavigate={setActivePage}
      />
    );
  }

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.topBar}>
        <Pressable onPress={() => setActivePage('dashboard')} style={styles.shopWrap}>
          <Text style={styles.shopName} numberOfLines={1}>
            {activeShop?.name || currentUser.name}
          </Text>
          <View style={styles.rolePill}>
            <Text style={styles.roleText}>{String(currentRole)}</Text>
          </View>
        </Pressable>

        <Pressable onPress={() => setMenuVisible(true)} style={styles.menuButton} accessibilityLabel="Open menu">
          <Text style={styles.menuButtonText}>☰ Menu</Text>
        </Pressable>
      </View>

      <View style={styles.shell}>
        {error ? <Message type="error" text={error} /> : null}
        <View style={styles.pageWrap}>{renderPage()}</View>
      </View>

      <View style={styles.bottomBar}>
        {quickTabs.map(item => {
          const isMore = item.key === 'more';
          const active = isMore
            ? menuVisible || !['dashboard', 'sales', 'products', 'expenses'].includes(activePage)
            : item.key === activePage;
          return (
            <Pressable
              key={item.key}
              onPress={() => {
                if (isMore) {
                  setMenuVisible(true);
                } else {
                  setActivePage(item.key as AppPage);
                }
              }}
              style={[styles.tabItem, active && styles.tabItemActive]}>
              {active ? <View style={styles.tabAccent} /> : null}
              <ModuleBadge icon={item.icon} active={active} compact />
              <Text style={[styles.tabText, active && styles.tabTextActive]} numberOfLines={1}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <AppMenu
        visible={menuVisible}
        items={visibleMenuItems}
        activePage={activePage}
        shopName={activeShop?.name}
        userName={currentUser.name}
        role={String(currentRole)}
        onSelect={page => {
          setActivePage(page);
          setMenuVisible(false);
        }}
        onLogout={logout}
        onClose={() => setMenuVisible(false)}
      />

      {loading ? <LoadingOverlay text="Signing out" /> : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topBar: {
    minHeight: 56,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#166A4F',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  shopWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minWidth: 0,
  },
  shopName: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '900',
    flexShrink: 1,
  },
  rolePill: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
  },
  roleText: {
    color: '#E8FFF4',
    fontSize: 10,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  menuButton: {
    minHeight: 36,
    borderRadius: 10,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  menuButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900',
  },
  shell: {
    flex: 1,
    paddingHorizontal: 14,
    paddingTop: 12,
    gap: 10,
  },
  pageWrap: {
    flex: 1,
  },
  bottomBar: {
    flexDirection: 'row',
    gap: 4,
    paddingHorizontal: 8,
    paddingTop: 8,
    paddingBottom: 10,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderRadius: 12,
    paddingVertical: 6,
  },
  tabItemActive: {
    backgroundColor: '#F0FDF4',
  },
  tabAccent: {
    position: 'absolute',
    top: 0,
    left: 12,
    right: 12,
    height: 3,
    borderRadius: 999,
    backgroundColor: colors.primary,
  },
  tabText: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: '800',
  },
  tabTextActive: {
    color: colors.primaryDark,
  },
});
