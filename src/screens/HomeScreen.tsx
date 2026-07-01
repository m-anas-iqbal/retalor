import React, {useMemo, useState} from 'react';
import {Pressable, SafeAreaView, StyleSheet, Text, View} from 'react-native';
import {logoutApi} from '../api/auth';
import {AppMenu} from '../components/AppMenu';
import {Brand} from '../components/Brand';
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

type MenuItem = {
  key: AppPage;
  label: string;
  hint: string;
  icon: string;
};

type QuickTab = {
  key: AppPage;
  label: string;
  icon: string;
};

const menuItems: MenuItem[] = [
  {key: 'dashboard', label: 'Dashboard', hint: 'Overview and quick status', icon: 'view-dashboard-outline'},
  {key: 'profile', label: 'Profile', hint: 'Edit your account', icon: 'account-outline'},
  {key: 'shop', label: 'Shop', hint: 'Edit shop details', icon: 'storefront-outline'},
  {key: 'investors', label: 'Investors', hint: 'Manage investor setup', icon: 'handshake-outline'},
  {key: 'investorReports', label: 'Investor Reports', hint: 'Daily payout reports', icon: 'file-chart-outline'},
  {key: 'subscription', label: 'Subscription', hint: 'Plans and payments', icon: 'credit-card-outline'},
  {key: 'employees', label: 'Employees', hint: 'Manage staff access', icon: 'account-group-outline'},
  {key: 'expenses', label: 'Expenses', hint: 'Daily expense entries', icon: 'receipt-text-outline'},
  {key: 'sales', label: 'Sales', hint: 'Daily and hourly sales', icon: 'chart-bar'},
  {key: 'products', label: 'Products', hint: 'Add and edit products', icon: 'cube-outline'},
  {key: 'stockReport', label: 'Stock Report', hint: 'Totals and stock history', icon: 'chart-box-outline'},
  {key: 'categories', label: 'Categories', hint: 'Manage product categories', icon: 'tag-outline'},
  {key: 'stockHistory', label: 'Stock History', hint: 'Stock plus and minus log', icon: 'history'},
];

const quickTabs: QuickTab[] = [
  {key: 'expenses', label: 'Expense', icon: 'receipt-text-outline'},
  {key: 'products', label: 'Product', icon: 'cube-outline'},
  {key: 'sales', label: 'Sales', icon: 'chart-bar'},
  {key: 'dashboard', label: 'Dashboard', icon: 'view-dashboard-outline'},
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
  const pageLabel = useMemo(() => menuItems.find(item => item.key === activePage)?.label || 'Dashboard', [activePage]);

  async function logout() {
    setLoading(true);
    setError('');

    try {
      await logoutApi(token);
      onLogout();
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Logout failed.');
    } finally {
      setLoading(false);
    }
  }

  function renderPage() {
    if (activePage === 'dashboard') {
      return <DashboardPage user={currentUser} shop={activeShop} role={String(currentRole)} />;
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

    return <DashboardPage user={currentUser} shop={activeShop} role={String(currentRole)} />;
  }

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.shell}>
        <View style={styles.hero}>
          <View style={styles.heroTop}>
            <View style={styles.brandWrap}>
              <Brand size="lg" tone="light" />
              <Text style={styles.pageLabel}>{pageLabel}</Text>
            </View>
            <Pressable onPress={() => setMenuVisible(true)} style={styles.menuButton} accessibilityLabel="Open menu">
              <Text style={styles.menuButtonText}>Menu</Text>
            </Pressable>
          </View>

          <View style={styles.heroContent}>
            <View style={styles.heroText}>
              <Text style={styles.heroKicker}>Retail control center</Text>
              <Text style={styles.heroTitle}>{activeShop?.name || currentUser.name}</Text>
            </View>
          </View>
        </View>

        {error ? <Message type="error" text={error} /> : null}
        <View style={styles.pageWrap}>{renderPage()}</View>
      </View>

      <View style={styles.bottomBar}>
        {quickTabs.map(item => {
          const active = item.key === activePage;
          return (
            <Pressable
              key={item.key}
              onPress={() => setActivePage(item.key)}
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
        items={menuItems}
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
  shell: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
    gap: 14,
  },
  hero: {
    borderRadius: 24,
    padding: 18,
    backgroundColor: '#166A4F',
    overflow: 'hidden',
    minHeight: 158,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 14,
  },
  brandWrap: {
    flex: 1,
    gap: 4,
    minWidth: 0,
  },
  pageLabel: {
    color: '#E8FFF4',
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  menuButton: {
    minWidth: 64,
    minHeight: 36,
    borderRadius: 12,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
  },
  menuButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  heroContent: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  heroText: {
    gap: 6,
  },
  heroKicker: {
    color: '#D8F5E7',
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '900',
    lineHeight: 33,
  },
  pageWrap: {
    flex: 1,
  },
  bottomBar: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 12,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 14,
    paddingVertical: 8,
  },
  tabItemActive: {
    backgroundColor: '#F0FDF4',
  },
  tabAccent: {
    position: 'absolute',
    top: 0,
    left: 14,
    right: 14,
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
