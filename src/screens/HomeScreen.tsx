import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {BackHandler, Modal, Pressable, SafeAreaView, ScrollView, StyleSheet, Switch, Text, View} from 'react-native';
import {logoutApi} from '../api/auth';
import {createShopApi, listShopsApi, listShopTypesApi} from '../api/shop';
import {shopSubscriptionApi} from '../api/subscriptions';
import {AppMenu, type MenuItem} from '../components/AppMenu';
import {Button, Field, Message} from '../components/FormControls';
import {LoadingOverlay} from '../components/Loader';
import {ModuleBadge} from '../components/ModuleBadge';
import {colors} from '../theme/theme';
import type {Shop, ShopQuota, ShopType, User} from '../types/api';
import type {AppPage} from '../types/navigation';
import {useLang} from '../utils/i18n';
import {saveSession} from '../utils/sessionStorage';
import {CategoriesPage} from './modules/CategoriesPage';
import {DashboardPage} from './modules/DashboardPage';
import {EmployeesPage} from './modules/EmployeesPage';
import {ExpensesPage} from './modules/ExpensesPage';
import {InvestorReportsPage} from './modules/InvestorReportsPage';
import {InvestorsPage} from './modules/InvestorsPage';
import {KhataPage} from './modules/KhataPage';
import {ProductStockHistoryPage} from './modules/ProductStockHistoryPage';
import {ProductsPage} from './modules/ProductsPage';
import {ProfilePage} from './modules/ProfilePage';
import {PurchasesPage} from './modules/PurchasesPage';
import {SalesPage} from './modules/SalesPage';
import {ShopPage} from './modules/ShopPage';
import {StockAuditPage} from './modules/StockAuditPage';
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

const ownerOnlyPages: AppPage[] = ['investors', 'investorReports', 'subscription', 'employees'];
const investorPages: AppPage[] = ['investors', 'investorReports'];

export function HomeScreen({token, user, shop, onLogout}: Props) {
  const {t} = useLang();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [menuVisible, setMenuVisible] = useState(false);
  const [shopModalVisible, setShopModalVisible] = useState(false);
  const [activePage, setActivePage] = useState<AppPage>('dashboard');
  const [currentUser, setCurrentUser] = useState(user);
  const [currentShop, setCurrentShop] = useState<Shop | undefined>(shop || user.shops?.[0]);
  const [hideInvestors, setHideInvestors] = useState(false);

  const [shopQuota, setShopQuota] = useState<ShopQuota | null>(null);
  const [shopTypes, setShopTypes] = useState<ShopType[]>([]);
  const [shopsLoading, setShopsLoading] = useState(false);
  const [showAddShopForm, setShowAddShopForm] = useState(false);
  const [newShopName, setNewShopName] = useState('');
  const [newShopPhone, setNewShopPhone] = useState('');
  const [newShopCity, setNewShopCity] = useState('');
  const [newShopAddress, setNewShopAddress] = useState('');
  const [newShopTypeId, setNewShopTypeId] = useState<number | null>(null);
  const [newShopImportStarter, setNewShopImportStarter] = useState(true);
  const [creatingShop, setCreatingShop] = useState(false);
  const [shopModalError, setShopModalError] = useState('');

  const activeShop = currentUser.shops?.find(item => item.id === currentShop?.id) || currentShop;
  const currentRole = activeShop?.pivot?.role || (activeShop ? 'staff' : 'user');
  const isStaff = currentRole === 'staff';
  const shopList = currentUser.shops || [];
  const shopLimitReached = shopQuota !== null && shopQuota.remaining_shops === 0;

  const visibleMenuItems = useMemo(() => {
    const items: MenuItem[] = [
      {key: 'dashboard', label: t('Home', 'Home', 'ہوم'), hint: t('Today’s summary ', 'Aaj ka khulasa aur jaiza', 'آج کا خلاصہہ'), icon: 'view-dashboard-outline', section: 'daily'},
      {key: 'sales', label: t('Sales', 'Farokht', 'فروخت'), hint: t('Daily cash & sales entries', 'Rozana naqad aur farokht ka indiraaj', 'روزانہ نقد اور فروخت کا اندراج'), icon: 'chart-bar', section: 'daily'},
      {key: 'purchases', label: t('Purchases', 'Kharidari', 'خریداری'), hint: t('Supplier bills & slips', 'Supplier ke bill aur raseedein', 'سپلائر کے بل اور رسیدیں'), icon: 'cart-outline', section: 'daily'},
      {key: 'khata', label: t('Ledger', 'Khata', 'کھاتہ'), hint: t('Customer & supplier balances', 'Gahak aur supplier ka hisaab', 'گاہک اور سپلائر کا حساب'), icon: 'book-open-outline', section: 'daily'},
      {key: 'expenses', label: t('Expenses', 'Akhrajaat', 'اخراجات'), hint: t('Daily shop expenses', 'Rozana dukaan ke akhrajaat', 'روزانہ دکان کے اخراجات'), icon: 'receipt-text-outline', section: 'daily'},
      {key: 'products', label: t('Products & Stock', 'Samaan aur Stock', 'سامان اور اسٹاک'), hint: t('Items, categories & reports', 'Cheezein, qismein aur stock report', 'اشیاء، زمرے اور اسٹاک رپورٹ'), icon: 'cube-outline', section: 'daily'},
      {key: 'stockAudits', label: t('Stock Audits', 'Stock Ginti', 'اسٹاک گنتی'), hint: t('Daily, weekly & monthly counts', 'Rozana, hafta waar aur mahana ginti', 'روزانہ، ہفتہ وار اور ماہانہ گنتی'), icon: 'clipboard-check-outline', section: 'daily'},
      {key: 'employees', label: t('Staff', 'Amla', 'عملہ'), hint: t('Manage team access', 'Amle ki rasai ka intezaam', 'عملے کی رسائی منظم کریں'), icon: 'account-group-outline', section: 'team'},
      {key: 'investors', label: t('Investors', 'Sarmayakaar', 'سرمایہ کار'), hint: t('Investor shares & setup', 'Sarmayakaaron ka hissa aur tafseel', 'سرمایہ کاروں کا حصہ اور تفصیل'), icon: 'handshake-outline', section: 'team'},
      {key: 'investorReports', label: t('Investor Reports', 'Sarmayakaar Report', 'سرمایہ کار رپورٹس'), hint: t('Daily investor payouts', 'Rozana sarmayakaar adaigi', 'روزانہ سرمایہ کار ادائیگی'), icon: 'file-chart-outline', section: 'team'},
      {key: 'shop', label: t('Shop Info', 'Dukaan Ki Maloomat', 'دکان کی معلومات'), hint: t('Shop name, phone & address', 'Dukaan ka naam, phone aur pata', 'دکان کا نام، فون اور پتہ'), icon: 'storefront-outline', section: 'account'},
      {key: 'subscription', label: t('Plan & Billing', 'Plan aur Adaigi', 'پلان اور بلنگ'), hint: t('Plan limits & payments', 'Plan ki hudood aur adaigi', 'پلان کی حدود اور ادائیگی'), icon: 'credit-card-outline', section: 'account'},
      {key: 'profile', label: t('Profile', 'Mera Khaata', 'میرا اکاؤنٹ'), hint: t('Your account & password', 'Aapka khaata aur khufiya lafz', 'آپ کا اکاؤنٹ اور پاس ورڈ'), icon: 'account-outline', section: 'account'},
    ];

    return items.filter(item => {
      if (isStaff && ownerOnlyPages.includes(item.key)) {
        return false;
      }
      if (hideInvestors && investorPages.includes(item.key)) {
        return false;
      }
      return true;
    });
  }, [hideInvestors, isStaff, t]);

  const quickTabs = useMemo<QuickTab[]>(
    () => [
      {key: 'dashboard', label: t('Home', 'Ghar', 'ہوم'), icon: 'view-dashboard-outline'},
      {key: 'sales', label: t('Sales', 'Farokht', 'فروخت'), icon: 'chart-bar'},
      {key: 'products', label: t('Stock', 'Samaan', 'اسٹاک'), icon: 'cube-outline'},
      {key: 'khata', label: t('Ledger', 'Khata', 'کھاتہ'), icon: 'book-open-outline'},
      {key: 'more', label: t('More', 'Mazeed', 'مزید'), icon: 'menu'},
    ],
    [t],
  );

  useEffect(() => {
    let cancelled = false;
    if (!activeShop?.id || isStaff) {
      setHideInvestors(false);
      return;
    }

    shopSubscriptionApi(token, activeShop.id)
      .then(response => {
        if (!cancelled) {
          const maxInvestors = response.data?.subscription?.plan?.max_investors;
          setHideInvestors(maxInvestors === 0);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setHideInvestors(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activeShop?.id, isStaff, token]);

  const loadShops = useCallback(async () => {
    setShopsLoading(true);
    setShopModalError('');

    try {
      const [shopsResult, typesResult] = await Promise.all([
        listShopsApi(token),
        listShopTypesApi().catch(() => null),
      ]);
      const nextShops = shopsResult.data?.shops || [];
      setShopQuota(shopsResult.data?.shop_quota || null);
      if (typesResult?.data?.shop_types) {
        setShopTypes(typesResult.data.shop_types);
      }
      setCurrentUser(prev => ({
        ...prev,
        shops: nextShops,
      }));
      if (nextShops.length > 0) {
        setCurrentShop(prev => nextShops.find(item => item.id === prev?.id) || nextShops[0]);
      }
    } catch (exception) {
      setShopModalError(exception instanceof Error ? exception.message : 'Could not load shops.');
    } finally {
      setShopsLoading(false);
    }
  }, [token]);

  function openShopSwitcher() {
    setShowAddShopForm(false);
    setShopModalError('');
    setShopModalVisible(true);
    loadShops();
  }

  function closeShopSwitcher() {
    setShopModalVisible(false);
    setShowAddShopForm(false);
    setShopModalError('');
  }

  async function handleCreateShop() {
    if (!newShopName.trim()) {
      setShopModalError('Please enter a shop name.');
      return;
    }

    setCreatingShop(true);
    setShopModalError('');

    try {
      const response = await createShopApi(token, {
        name: newShopName.trim(),
        phone: newShopPhone.trim() || undefined,
        city: newShopCity.trim() || undefined,
        address: newShopAddress.trim() || undefined,
        shop_type_id: newShopTypeId || undefined,
        import_starter_catalog: newShopTypeId ? newShopImportStarter : undefined,
      });

      const createdShop = response.data!.shop;
      if (response.data?.shop_quota) {
        setShopQuota(response.data.shop_quota);
      }

      const nextUser: User = {
        ...currentUser,
        shops: [...(currentUser.shops || []), createdShop],
      };
      setCurrentUser(nextUser);
      setCurrentShop(createdShop);
      saveSession({token, user: nextUser, shop: createdShop});
      setNewShopName('');
      setNewShopPhone('');
      setNewShopCity('');
      setNewShopAddress('');
      setNewShopTypeId(null);
      setNewShopImportStarter(true);
      setShowAddShopForm(false);
      setShopModalVisible(false);
    } catch (exception) {
      setShopModalError(exception instanceof Error ? exception.message : 'Could not create shop.');
    } finally {
      setCreatingShop(false);
    }
  }

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (shopModalVisible) {
        closeShopSwitcher();
        return true;
      }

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
  }, [activePage, menuVisible, shopModalVisible]);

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
      setShopModalVisible(false);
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

    if (activePage === 'purchases') {
      return <PurchasesPage token={token} shop={activeShop} />;
    }

    if (activePage === 'khata') {
      return <KhataPage token={token} shop={activeShop} />;
    }

    if (activePage === 'products') {
      return (
        <ProductsPage
          token={token}
          shop={activeShop}
          onOpenCategories={() => setActivePage('categories')}
          onOpenStockReport={() => setActivePage('stockReport')}
        />
      );
    }

    if (activePage === 'stockReport') {
      return <StockReportPage token={token} shop={activeShop} />;
    }

    if (activePage === 'stockAudits') {
      return <StockAuditPage token={token} shop={activeShop} role={String(currentRole)} />;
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
        <Pressable onPress={openShopSwitcher} style={styles.shopPill} accessibilityLabel="Switch or add shop">
          <Text style={styles.shopName} numberOfLines={1}>
            {activeShop?.name || currentUser.name} ▾
          </Text>
          <View style={styles.rolePill}>
            <Text style={styles.roleText}>{String(currentRole)}</Text>
          </View>
        </Pressable>

        <Pressable onPress={() => setMenuVisible(true)} style={styles.menuButton} accessibilityLabel="Open menu">
          <Text style={styles.menuButtonText}>☰ {t('Menu', 'Fehrist', 'مینو')}</Text>
        </Pressable>
      </View>

      <View style={styles.shell}>
        {error ? <Message type="error" text={error} /> : null}
        <View key={activeShop?.id ?? 'no-shop'} style={styles.pageWrap}>
          {renderPage()}
        </View>
      </View>

      <View style={styles.bottomBar}>
        {quickTabs.map(item => {
          const isMore = item.key === 'more';
          const active = isMore
            ? menuVisible || !['dashboard', 'sales', 'products', 'khata'].includes(activePage)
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

      <Modal visible={shopModalVisible} transparent animationType="fade" onRequestClose={closeShopSwitcher}>
        <Pressable style={styles.modalBackdrop} onPress={closeShopSwitcher}>
          <Pressable style={styles.modalSheet} onPress={() => undefined}>
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleWrap}>
                <Text style={styles.modalTitle}>Your Shops</Text>
                <Text style={styles.modalSubtitle}>
                  {shopQuota
                    ? `Shops: ${shopQuota.used_shops} / ${shopQuota.max_shops ?? 'Unlimited'}`
                    : `${shopList.length} shop${shopList.length === 1 ? '' : 's'}`}
                </Text>
              </View>
              <Pressable onPress={closeShopSwitcher} style={styles.modalCloseBtn}>
                <Text style={styles.modalCloseText}>Close</Text>
              </Pressable>
            </View>

            {shopModalError ? <Message type="error" text={shopModalError} /> : null}

            <ScrollView style={styles.modalScroll} contentContainerStyle={styles.modalScrollContent}>
              {shopsLoading && shopList.length === 0 ? (
                <Text style={styles.modalEmpty}>Loading shops...</Text>
              ) : shopList.length === 0 ? (
                <Text style={styles.modalEmpty}>No shops linked to your account yet.</Text>
              ) : (
                shopList.map(item => {
                  const selected = item.id === activeShop?.id;
                  return (
                    <Pressable
                      key={item.id}
                      onPress={() => {
                        setCurrentShop(item);
                        saveSession({token, user: currentUser, shop: item});
                        closeShopSwitcher();
                      }}
                      style={[styles.shopOption, selected && styles.shopOptionActive]}>
                      <View style={styles.shopOptionBody}>
                        <Text style={[styles.shopOptionName, selected && styles.shopOptionNameActive]}>
                          {item.name}
                        </Text>
                        <Text style={[styles.shopOptionMeta, selected && styles.shopOptionMetaActive]}>
                          {(item.pivot?.role || 'staff').toUpperCase()}
                          {item.city ? ` · ${item.city}` : ''}
                        </Text>
                      </View>
                      {selected ? <Text style={styles.shopOptionCheck}>Active</Text> : null}
                    </Pressable>
                  );
                })
              )}

              {shopLimitReached ? (
                <View style={styles.limitBanner}>
                  <Text style={styles.limitBannerTitle}>Shop limit reached — Upgrade plan</Text>
                  <Text style={styles.limitBannerCopy}>
                    Your current plan allows up to {shopQuota?.max_shops} shop
                    {shopQuota?.max_shops === 1 ? '' : 's'}. Upgrade to add more shops.
                  </Text>
                  <Button
                    title="View Plans"
                    variant="secondary"
                    onPress={() => {
                      closeShopSwitcher();
                      setActivePage('subscription');
                    }}
                  />
                </View>
              ) : showAddShopForm ? (
                <View style={styles.addShopForm}>
                  <Text style={styles.addShopTitle}>Add New Shop</Text>
                  <Field
                    label="Shop Name"
                    value={newShopName}
                    onChangeText={setNewShopName}
                    placeholder="e.g. City Mart Branch 2"
                  />
                  <Field
                    label="Phone (Optional)"
                    value={newShopPhone}
                    onChangeText={setNewShopPhone}
                    placeholder="03001234567"
                    keyboardType="phone-pad"
                  />
                  <Field
                    label="City (Optional)"
                    value={newShopCity}
                    onChangeText={setNewShopCity}
                    placeholder="e.g. Lahore"
                  />
                  <Field
                    label="Address (Optional)"
                    value={newShopAddress}
                    onChangeText={setNewShopAddress}
                    placeholder="Main Market"
                  />
                  {shopTypes.length > 0 ? (
                    <View style={styles.shopTypeBlock}>
                      <Text style={styles.shopTypeLabel}>Shop Type (Optional)</Text>
                      <View style={styles.typeChips}>
                        {shopTypes.map(type => {
                          const selected = newShopTypeId === type.id;
                          return (
                            <Pressable
                              key={type.id}
                              onPress={() => setNewShopTypeId(selected ? null : type.id)}
                              style={[styles.typeChip, selected && styles.typeChipActive]}>
                              <Text style={[styles.typeChipText, selected && styles.typeChipTextActive]}>
                                {type.name}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>
                      {newShopTypeId ? (
                        <View style={styles.switchRow}>
                          <View style={styles.switchTextWrap}>
                            <Text style={styles.switchLabel}>Import starter items automatically</Text>
                            <Text style={styles.switchHint}>Adds ready-made items with 0 stock.</Text>
                          </View>
                          <Switch
                            value={newShopImportStarter}
                            onValueChange={setNewShopImportStarter}
                            trackColor={{false: '#CBD5E1', true: '#86EFAC'}}
                            thumbColor={newShopImportStarter ? colors.primary : '#F8FAFC'}
                          />
                        </View>
                      ) : null}
                    </View>
                  ) : null}
                  <View style={styles.addShopActions}>
                    <View style={styles.addShopBtnCell}>
                      <Button title="Cancel" variant="secondary" onPress={() => setShowAddShopForm(false)} />
                    </View>
                    <View style={styles.addShopBtnCell}>
                      <Button title="Create Shop" onPress={handleCreateShop} loading={creatingShop} />
                    </View>
                  </View>
                </View>
              ) : (
                <Button title="+ Add New Shop" onPress={() => setShowAddShopForm(true)} />
              )}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>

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
    minHeight: 48,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#166A4F',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  shopPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minWidth: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  shopName: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
    flexShrink: 1,
  },
  rolePill: {
    borderRadius: 999,
    paddingHorizontal: 6,
    paddingVertical: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  roleText: {
    color: '#E8FFF4',
    fontSize: 9,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  menuButton: {
    minHeight: 34,
    borderRadius: 9,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  menuButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  shell: {
    flex: 1,
    paddingHorizontal: 12,
    paddingTop: 8,
    gap: 8,
  },
  pageWrap: {
    flex: 1,
  },
  bottomBar: {
    flexDirection: 'row',
    gap: 4,
    paddingHorizontal: 6,
    paddingTop: 6,
    paddingBottom: 8,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    borderRadius: 10,
    paddingVertical: 5,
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
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.48)',
    justifyContent: 'flex-end',
    padding: 12,
  },
  modalSheet: {
    maxHeight: '85%',
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 12,
  },
  modalTitleWrap: {
    flex: 1,
  },
  modalTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '900',
  },
  modalSubtitle: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '800',
    marginTop: 2,
  },
  modalCloseBtn: {
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: '#F1F5F9',
  },
  modalCloseText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '800',
  },
  modalScroll: {
    maxHeight: 460,
  },
  modalScrollContent: {
    gap: 10,
    paddingBottom: 6,
  },
  modalEmpty: {
    color: colors.muted,
    fontSize: 13,
    marginBottom: 6,
  },
  shopOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    borderRadius: 14,
    padding: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
  },
  shopOptionActive: {
    backgroundColor: '#ECFDF5',
    borderColor: colors.primary,
  },
  shopOptionBody: {
    flex: 1,
  },
  shopOptionName: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '900',
  },
  shopOptionNameActive: {
    color: colors.primaryDark,
  },
  shopOptionMeta: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },
  shopOptionMetaActive: {
    color: colors.primary,
  },
  shopOptionCheck: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '900',
  },
  limitBanner: {
    borderRadius: 14,
    padding: 12,
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FED7AA',
    gap: 6,
    marginTop: 4,
  },
  limitBannerTitle: {
    color: '#C2410C',
    fontSize: 13,
    fontWeight: '900',
  },
  limitBannerCopy: {
    color: '#9A3412',
    fontSize: 12,
    lineHeight: 17,
  },
  addShopForm: {
    marginTop: 6,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  addShopTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '900',
    marginBottom: 10,
  },
  addShopActions: {
    flexDirection: 'row',
    gap: 8,
  },
  addShopBtnCell: {
    flex: 1,
  },
  shopTypeBlock: {
    marginBottom: 12,
  },
  shopTypeLabel: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 8,
  },
  typeChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  typeChip: {
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 7,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.border,
  },
  typeChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  typeChipText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '800',
  },
  typeChipTextActive: {
    color: '#FFFFFF',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    borderRadius: 12,
    padding: 10,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  switchTextWrap: {
    flex: 1,
  },
  switchLabel: {
    color: colors.primaryDark,
    fontSize: 12,
    fontWeight: '900',
  },
  switchHint: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '700',
    marginTop: 2,
  },
});
