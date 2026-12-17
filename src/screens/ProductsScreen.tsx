import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import {
  createProductApi,
  listCategoriesApi,
  listProductsApi,
  updateProductApi,
  updateProductStockApi,
} from '../api/products';
import {copyShopCatalogApi, importGlobalCatalogApi, listShopsApi, listShopTypesApi} from '../api/shop';
import {Button, Field, Message} from '../components/FormControls';
import {LoadingOverlay} from '../components/Loader';
import {SelectField} from '../components/SelectField';
import {colors} from '../theme/theme';
import type {Category, Product, Shop, ShopType} from '../types/api';
import {formatPKR} from '../utils/format';
import {useLang} from '../utils/i18n';

type Props = {
  token: string;
  shop: Shop;
  shops?: Shop[];
  onOpenCategories?: () => void;
  onOpenStockReport?: () => void;
};

type ProductView = 'list' | 'form';

const LOW_STOCK_LIMIT = 5;

function money(value: number | string) {
  return formatPKR(value);
}

export function ProductsScreen({token, shop, shops, onOpenCategories, onOpenStockReport}: Props) {
  const {t} = useLang();
  const lastScrollTriggerRef = useRef(0);
  const [view, setView] = useState<ProductView>('list');
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [totalProducts, setTotalProducts] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [editingProductId, setEditingProductId] = useState<number | null>(null);
  const [updatingStockId, setUpdatingStockId] = useState<number | null>(null);
  const [productName, setProductName] = useState('');
  const [productSku, setProductSku] = useState('');
  const [productDescription, setProductDescription] = useState('');
  const [productCategoryId, setProductCategoryId] = useState('');
  const [productPurchasePrice, setProductPurchasePrice] = useState('');
  const [productSalePrice, setProductSalePrice] = useState('');
  const [productStockQuantity, setProductStockQuantity] = useState('');
  const [productStatus, setProductStatus] = useState('active');
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [catalogModalVisible, setCatalogModalVisible] = useState(false);
  const [catalogTab, setCatalogTab] = useState<'starter' | 'copy'>('starter');
  const [shopTypes, setShopTypes] = useState<ShopType[]>([]);
  const [selectedShopTypeId, setSelectedShopTypeId] = useState<number | null>(shop.shop_type_id ?? null);
  const [otherShops, setOtherShops] = useState<Shop[]>([]);
  const [sourceShopId, setSourceShopId] = useState<number | null>(null);
  const [includeStock, setIncludeStock] = useState(false);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [catalogBusy, setCatalogBusy] = useState(false);
  const [catalogError, setCatalogError] = useState('');

  const statusOptions = useMemo(
    () => [
      {label: 'Active', value: 'active'},
      {label: 'Inactive', value: 'inactive'},
    ],
    [],
  );

  const categoryOptions = useMemo(
    () => categories.map(category => ({label: category.name, value: String(category.id)})),
    [categories],
  );

  const lowStockCount = useMemo(
    () => products.filter(p => Number(p.stock_quantity || 0) <= LOW_STOCK_LIMIT).length,
    [products],
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter(product => {
      if (filterCategory === 'low' && Number(product.stock_quantity || 0) > LOW_STOCK_LIMIT) {
        return false;
      }
      if (filterCategory !== 'all' && filterCategory !== 'low' && String(product.category_id || '') !== filterCategory) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        product.name.toLowerCase().includes(q) ||
        (product.sku || '').toLowerCase().includes(q) ||
        (product.category?.name || '').toLowerCase().includes(q)
      );
    });
  }, [filterCategory, products, searchQuery]);

  const refresh = useCallback(
    async (isPull = false) => {
      if (isPull) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError('');

      try {
        const [categoryResponse, productResponse] = await Promise.all([
          listCategoriesApi(token, shop.id),
          listProductsApi(token, shop.id, {page: 1}),
        ]);

        const paginated = productResponse.data?.products;
        setCategories(categoryResponse.data?.categories.data || []);
        setProducts(paginated?.data || []);
        setPage(paginated?.current_page || 1);
        setLastPage(paginated?.last_page || 1);
        setTotalProducts(paginated?.total || paginated?.data?.length || 0);
      } catch (exception) {
        setError(exception instanceof Error ? exception.message : 'Products load failed.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [shop.id, token],
  );

  async function loadMoreProducts() {
    if (loadingMore || page >= lastPage) {
      return;
    }

    setLoadingMore(true);
    setError('');
    try {
      const nextPage = page + 1;
      const productResponse = await listProductsApi(token, shop.id, {page: nextPage});
      const paginated = productResponse.data?.products;
      const nextItems = paginated?.data || [];
      setProducts(prev => {
        const existingIds = new Set(prev.map(item => item.id));
        return [...prev, ...nextItems.filter(item => !existingIds.has(item.id))];
      });
      setPage(paginated?.current_page || nextPage);
      setLastPage(paginated?.last_page || lastPage);
      setTotalProducts(paginated?.total || totalProducts);
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Could not load more products.');
    } finally {
      setLoadingMore(false);
    }
  }

  useEffect(() => {
    refresh();
  }, [refresh]);

  function clearForm() {
    setEditingProductId(null);
    setProductName('');
    setProductSku('');
    setProductDescription('');
    setProductCategoryId('');
    setProductPurchasePrice('');
    setProductSalePrice('');
    setProductStockQuantity('');
    setProductStatus('active');
  }

  function openAddForm() {
    clearForm();
    setError('');
    setMessage('');
    setView('form');
  }

  function openEditForm(product: Product) {
    setEditingProductId(product.id);
    setProductName(product.name);
    setProductSku(product.sku || '');
    setProductDescription(product.description || '');
    setProductCategoryId(product.category_id ? String(product.category_id) : '');
    setProductPurchasePrice(String(product.purchase_price));
    setProductSalePrice(String(product.sale_price));
    setProductStockQuantity(String(product.stock_quantity));
    setProductStatus(product.status || 'active');
    setError('');
    setMessage('');
    setView('form');
  }

  function backToList() {
    clearForm();
    setView('list');
  }

  async function openCatalogModal() {
    setCatalogError('');
    setCatalogTab('starter');
    setIncludeStock(false);
    setCatalogModalVisible(true);
    setCatalogLoading(true);

    try {
      const [typesResponse, shopsResponse] = await Promise.all([
        listShopTypesApi().catch(() => null),
        listShopsApi(token).catch(() => null),
      ]);

      const nextTypes = typesResponse?.data?.shop_types || [];
      setShopTypes(nextTypes);
      setSelectedShopTypeId(prev => prev || shop.shop_type_id || nextTypes[0]?.id || null);

      const allShops = shopsResponse?.data?.shops || shops || [];
      const copyableShops = allShops.filter(
        item => item.id !== shop.id && (item.pivot?.role === 'owner' || item.owner_user_id === shop.owner_user_id),
      );
      setOtherShops(copyableShops);
      setSourceShopId(prev =>
        copyableShops.some(item => item.id === prev) ? prev : copyableShops[0]?.id || null,
      );
    } catch (exception) {
      setCatalogError(exception instanceof Error ? exception.message : 'Could not load catalog options.');
    } finally {
      setCatalogLoading(false);
    }
  }

  async function runImportGlobalCatalog() {
    if (!selectedShopTypeId) {
      setCatalogError('Please select a shop type.');
      return;
    }

    setCatalogBusy(true);
    setCatalogError('');

    try {
      const response = await importGlobalCatalogApi(token, shop.id, {shop_type_id: selectedShopTypeId});
      const result = response.data;
      setCatalogModalVisible(false);
      setMessage(
        result
          ? `Added ${result.categories_created} categories & ${result.products_created} products, skipped ${result.products_skipped} existing.`
          : 'Starter catalog imported.',
      );
      await refresh();
    } catch (exception) {
      setCatalogError(exception instanceof Error ? exception.message : 'Starter catalog import failed.');
    } finally {
      setCatalogBusy(false);
    }
  }

  async function runCopyFromShop() {
    if (!sourceShopId) {
      setCatalogError('Please choose a source shop.');
      return;
    }

    setCatalogBusy(true);
    setCatalogError('');

    try {
      const response = await copyShopCatalogApi(token, shop.id, sourceShopId, {include_stock: includeStock});
      const result = response.data;
      setCatalogModalVisible(false);
      setMessage(
        result
          ? `Added ${result.categories_created} categories & ${result.products_created} products, skipped ${result.products_skipped} existing.`
          : 'Products copied from shop.',
      );
      await refresh();
    } catch (exception) {
      setCatalogError(exception instanceof Error ? exception.message : 'Copy from shop failed.');
    } finally {
      setCatalogBusy(false);
    }
  }

  function handleProductScroll(event: NativeSyntheticEvent<NativeScrollEvent>) {
    if (view !== 'list' || loadingMore || loading || page >= lastPage) {
      return;
    }

    const {layoutMeasurement, contentOffset, contentSize} = event.nativeEvent;
    if (layoutMeasurement.height + contentOffset.y >= contentSize.height - 240) {
      const now = Date.now();
      if (now - lastScrollTriggerRef.current >= 500) {
        lastScrollTriggerRef.current = now;
        loadMoreProducts();
      }
    }
  }

  async function adjustQuickStock(product: Product, delta: 1 | -1) {
    const currentQty = Number(product.stock_quantity || 0);
    const nextQty = currentQty + delta;
    if (nextQty < 0) {
      return;
    }

    setUpdatingStockId(product.id);
    setError('');
    setMessage('');

    try {
      const response = await updateProductStockApi(token, shop.id, product.id, {
        purchase_price: Number(product.purchase_price || 0),
        sale_price: Number(product.sale_price || 0),
        stock_quantity: nextQty,
        note: delta > 0 ? 'Quick stock +1' : 'Quick stock -1',
      });
      const updated = response.data?.product;
      setProducts(current =>
        current.map(item =>
          item.id === product.id ? (updated ? {...item, ...updated} : {...item, stock_quantity: nextQty}) : item,
        ),
      );
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Stock update failed.');
    } finally {
      setUpdatingStockId(null);
    }
  }

  async function saveProduct() {
    if (!productName.trim()) {
      setError('Product name is required.');
      return;
    }

    setLoading(true);
    setError('');
    setMessage('');

    try {
      const payload = {
        category_id: productCategoryId ? Number(productCategoryId) : null,
        name: productName.trim(),
        sku: productSku.trim() || undefined,
        description: productDescription.trim() || undefined,
        purchase_price: Number(productPurchasePrice || 0),
        sale_price: Number(productSalePrice || 0),
        status: productStatus,
      };

      if (editingProductId) {
        await updateProductApi(token, shop.id, editingProductId, payload);
        setMessage('Product updated.');
      } else {
        await createProductApi(token, shop.id, {
          ...payload,
          stock_quantity: Number(productStockQuantity || 0),
          note: 'Opening stock',
        });
        setMessage('Product added.');
      }

      clearForm();
      setView('list');
      await refresh();
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Product save failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      onScroll={handleProductScroll}
      scrollEventThrottle={200}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={() => refresh(true)} tintColor={colors.primary} />
      }>
      {loading && products.length === 0 ? <LoadingOverlay text={t('Loading products', 'Samaan load ho raha hai', 'سامان لوڈ ہو رہا ہے')} /> : null}

      {error ? <Message type="error" text={error} /> : null}
      {message ? <Message type="success" text={message} /> : null}

      {view === 'form' ? (
        <View style={styles.panel}>
          <View style={styles.panelHeaderRow}>
            <View style={styles.formTitleWrap}>
              <Text style={styles.panelTitle}>
                {editingProductId ? t('Edit Product', 'Cheez Mein Tarmeem', 'آئٹم میں ترمیم کریں') : t('Add Product', 'Nayi Cheez', 'نیا آئٹم')}
              </Text>
              <Text style={styles.shopBadge}>{t('Shop:', 'Dukaan:', 'دکان:')} {shop.name}</Text>
            </View>
            <Pressable onPress={backToList} style={styles.linkButton}>
              <Text style={styles.linkText}>{t('Cancel', 'Mansookh', 'منسوخ کریں')}</Text>
            </Pressable>
          </View>
          <Field label={t('Product Name', 'Cheez Ka Naam', 'آئٹم کا نام')} value={productName} onChangeText={setProductName} placeholder="e.g. Milk Pack 1L" />
          <SelectField
            label={t('Category', 'Qism', 'زمرہ')}
            value={productCategoryId}
            options={categoryOptions}
            onChange={setProductCategoryId}
            placeholder={t('Choose category (optional)', 'Qism chunein (ikhtiyari)', 'زمرہ منتخب کریں (اختیاری)')}
            emptyLabel={t('No categories yet', 'Abhi koi qism nahi', 'ابھی کوئی زمرہ نہیں')}
          />
          <View style={styles.twoCol}>
            <View style={styles.col}>
              <Field
                label={t('Purchase Price (Rs)', 'Kharid Qeemat (Rupees)', 'خرید قیمت (روپے)')}
                value={productPurchasePrice}
                onChangeText={setProductPurchasePrice}
                placeholder="120"
                keyboardType="decimal-pad"
              />
            </View>
            <View style={styles.col}>
              <Field
                label={t('Sale Price (Rs)', 'Farokht Qeemat (Rupees)', 'فروخت قیمت (روپے)')}
                value={productSalePrice}
                onChangeText={setProductSalePrice}
                placeholder="150"
                keyboardType="decimal-pad"
              />
            </View>
          </View>
          {!editingProductId ? (
            <Field
              label={t('Opening Stock', 'Ibtidai Stock', 'ابتدائی اسٹاک')}
              value={productStockQuantity}
              onChangeText={setProductStockQuantity}
              placeholder="10"
              keyboardType="number-pad"
            />
          ) : null}
          <Field
            label={t('Item Code (Optional)', 'Cheez Ka Code (Ikhtiyari)', 'آئٹم کوڈ (اختیاری)')}
            value={productSku}
            onChangeText={setProductSku}
            placeholder="e.g. MILK-01"
          />
          <Field
            label={t('Notes (Optional)', 'Note (Ikhtiyari)', 'نوٹ (اختیاری)')}
            value={productDescription}
            onChangeText={setProductDescription}
            placeholder={t('Short details', 'Mukhtasar tafseel', 'مختصر تفصیل')}
            multiline
          />
          <SelectField label={t('Status', 'Haalat', 'حالت')} value={productStatus} options={statusOptions} onChange={setProductStatus} />
          <Button
            title={editingProductId ? t('Update Product', 'Tabdeel Karein', 'اپ ڈیٹ کریں') : t('Save Product', 'Mehfooz Karein', 'محفوظ کریں')}
            onPress={saveProduct}
            loading={loading}
          />
        </View>
      ) : (
        <>
          <View style={styles.topRow}>
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder={t('Search product or item code...', 'Cheez ya code talash karein...', 'آئٹم یا کوڈ تلاش کریں...')}
              placeholderTextColor="#94A3B8"
              style={styles.searchInput}
            />
            <Pressable onPress={openAddForm} style={styles.addBtn}>
              <Text style={styles.addBtnText}>{t('+ Add', '+ Nayi Cheez', '+ نیا آئٹم')}</Text>
            </Pressable>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsScroll}>
            <FilterChip
              label={`${t('All', 'Sab', 'سب')} (${products.length})`}
              active={filterCategory === 'all'}
              onPress={() => setFilterCategory('all')}
            />
            <FilterChip
              label={`${t('Low Stock', 'Kam Stock', 'کم اسٹاک')} (${lowStockCount})`}
              active={filterCategory === 'low'}
              warn={lowStockCount > 0}
              onPress={() => setFilterCategory('low')}
            />
            {categories.map(category => (
              <FilterChip
                key={category.id}
                label={category.name}
                active={filterCategory === String(category.id)}
                onPress={() => setFilterCategory(String(category.id))}
              />
            ))}
          </ScrollView>

          <View style={styles.panel}>
            <View style={styles.panelHeaderRow}>
              <Text style={styles.panelTitle}>
                {t('Products & Stock', 'Samaan aur Stock', 'سامان اور اسٹاک')} ({filteredProducts.length})
              </Text>
              <Pressable onPress={openCatalogModal} style={styles.importBtn}>
                <Text style={styles.importBtnText}>{t('Import / Copy', 'Daramad / Naqal', 'درآمد / کاپی')}</Text>
              </Pressable>
            </View>

            {onOpenCategories || onOpenStockReport ? (
              <View style={styles.hubShortcuts}>
                {onOpenCategories ? (
                  <Pressable onPress={onOpenCategories} style={styles.hubPill}>
                    <Text style={styles.hubPillText}># {t('Categories', 'Qismein', 'زمرے')}</Text>
                  </Pressable>
                ) : null}
                {onOpenStockReport ? (
                  <Pressable onPress={onOpenStockReport} style={styles.hubPill}>
                    <Text style={styles.hubPillText}>▤ {t('Stock Report', 'Stock Report', 'اسٹاک رپورٹ')}</Text>
                  </Pressable>
                ) : null}
              </View>
            ) : null}

            {filteredProducts.length === 0 ? (
              <Text style={styles.emptyText}>
                {searchQuery || filterCategory !== 'all'
                  ? t('No matching products found.', 'Koi cheez nahi mili.', 'کوئی آئٹم نہیں ملا۔')
                  : t('No products added yet. Tap “+ Add” to add your first item.', 'Abhi koi cheez nahi. Oopar "+ Nayi Cheez" dabayein.', 'ابھی کوئی آئٹم نہیں۔ اوپر "+ نیا آئٹم" دبائیں۔')}
              </Text>
            ) : (
              filteredProducts.map(product => {
                const qty = Number(product.stock_quantity || 0);
                const isOut = qty <= 0;
                const isLow = qty > 0 && qty <= LOW_STOCK_LIMIT;
                const busy = updatingStockId === product.id;
                const margin = Number(product.sale_price || 0) - Number(product.purchase_price || 0);

                return (
                  <View key={product.id} style={styles.productCard}>
                    <View style={styles.rowBetween}>
                      <View style={styles.titleCol}>
                        <Text style={styles.productName} numberOfLines={1}>
                          {product.name}
                        </Text>
                        <View style={styles.metaRow}>
                          <View style={styles.catPill}>
                            <Text style={styles.catPillText}>{product.category?.name || t('Uncategorized', 'Bila Qism', 'بغیر زمرہ')}</Text>
                          </View>
                          {product.sku ? <Text style={styles.skuText}>{product.sku}</Text> : null}
                        </View>
                      </View>
                      <View
                        style={[
                          styles.stockPill,
                          isOut ? styles.stockOut : isLow ? styles.stockLow : styles.stockOk,
                        ]}>
                        <Text
                          style={[
                            styles.stockPillText,
                            isOut ? styles.stockOutText : isLow ? styles.stockLowText : styles.stockOkText,
                          ]}>
                          {isOut ? t('Out', 'Khatam', 'ختم') : isLow ? `${t('Low', 'Kam', 'کم')}: ${qty}` : `${t('Qty', 'Tadaad', 'تعداد')}: ${qty}`}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.priceRow}>
                      <Text style={styles.priceLine}>
                        {t('Buy', 'Kharid', 'خرید')} {money(product.purchase_price)} · {t('Sell', 'Farokht', 'فروخت')} {money(product.sale_price)}
                      </Text>
                      {margin !== 0 ? (
                        <View style={[styles.marginPill, margin < 0 && styles.marginPillLoss]}>
                          <Text style={[styles.marginText, margin < 0 && styles.marginTextLoss]}>
                            {margin > 0 ? `+${money(margin)}` : `-${money(Math.abs(margin))}`}
                          </Text>
                        </View>
                      ) : null}
                    </View>

                    <View style={styles.cardBottomRow}>
                      <View style={styles.stepper}>
                        <Pressable
                          disabled={busy || qty <= 0}
                          onPress={() => adjustQuickStock(product, -1)}
                          style={[styles.stepBtn, (busy || qty <= 0) && styles.stepDisabled]}
                          accessibilityLabel={`Decrease stock for ${product.name}`}>
                          <Text style={styles.stepBtnText}>−</Text>
                        </Pressable>
                        <Text style={styles.stepCount}>{busy ? '...' : qty}</Text>
                        <Pressable
                          disabled={busy}
                          onPress={() => adjustQuickStock(product, 1)}
                          style={[styles.stepBtn, styles.stepPlusBtn, busy && styles.stepDisabled]}
                          accessibilityLabel={`Increase stock for ${product.name}`}>
                          <Text style={styles.stepPlusText}>+</Text>
                        </Pressable>
                      </View>

                      <Pressable onPress={() => openEditForm(product)} style={styles.editButton}>
                        <Text style={styles.editText}>{t('Edit', 'Tarmeem', 'ترمیم')}</Text>
                      </Pressable>
                    </View>
                  </View>
                );
              })
            )}

            {loadingMore ? (
              <View style={styles.loadingMoreRow}>
                <ActivityIndicator size="small" color={colors.primary} />
                <Text style={styles.loadingMoreText}>{t('Loading more...', 'Mazeed load ho raha hai...', 'مزید لوڈ ہو رہا ہے...')}</Text>
              </View>
            ) : page < lastPage ? (
              <Text style={styles.paginationText}>
                {t(`Showing ${products.length} of ${totalProducts}`, `${totalProducts} mein se ${products.length} dikhaye ja rahe hain`, `${totalProducts} میں سے ${products.length} دکھائے جا رہے ہیں`)}
              </Text>
            ) : totalProducts > 0 ? (
              <Text style={styles.paginationText}>
                {t(`Showing ${filteredProducts.length} of ${totalProducts} products`, `${totalProducts} mein se ${filteredProducts.length} cheezein`, `${totalProducts} میں سے ${filteredProducts.length} اشیاء`)}
              </Text>
            ) : null}
          </View>
        </>
      )}

      <Modal
        visible={catalogModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setCatalogModalVisible(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setCatalogModalVisible(false)}>
          <Pressable style={styles.modalSheet} onPress={() => undefined}>
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleWrap}>
                <Text style={styles.modalTitle}>{t('Import / Copy Products', 'Cheezein Daramad Ya Naqal Karein', 'اشیاء درآمد یا کاپی کریں')}</Text>
                <Text style={styles.modalSubtitle}>{t('Add starter items or copy from your other shop.', 'Taiyaar cheezein shamil karein ya doosri dukaan se naqal karein.', 'تیار اشیاء شامل کریں یا اپنی دوسری دکان سے کاپی کریں۔')}</Text>
              </View>
              <Pressable onPress={() => setCatalogModalVisible(false)} style={styles.linkButton}>
                <Text style={styles.linkText}>{t('Close', 'Band Karein', 'بند کریں')}</Text>
              </Pressable>
            </View>

            <View style={styles.tabRow}>
              <Pressable
                onPress={() => {
                  setCatalogTab('starter');
                  setCatalogError('');
                }}
                style={[styles.modalTab, catalogTab === 'starter' && styles.modalTabActive]}>
                <Text style={[styles.modalTabText, catalogTab === 'starter' && styles.modalTabTextActive]}>
                  {t('Starter Catalog', 'Taiyaar Fehrist', 'تیار فہرست')}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setCatalogTab('copy');
                  setCatalogError('');
                }}
                style={[styles.modalTab, catalogTab === 'copy' && styles.modalTabActive]}>
                <Text style={[styles.modalTabText, catalogTab === 'copy' && styles.modalTabTextActive]}>
                  {t('Copy from Shop', 'Dukaan Se Naqal', 'دکان سے کاپی')}
                </Text>
              </Pressable>
            </View>

            {catalogError ? <Message type="error" text={catalogError} /> : null}

            {catalogLoading ? (
              <Text style={styles.emptyText}>Loading options...</Text>
            ) : catalogTab === 'starter' ? (
              <View style={styles.modalBody}>
                <Text style={styles.modalSectionLabel}>Choose Shop Type</Text>
                {shopTypes.length === 0 ? (
                  <Text style={styles.emptyText}>No starter catalogs available yet.</Text>
                ) : (
                  <View style={styles.typeChipWrap}>
                    {shopTypes.map(type => {
                      const active = selectedShopTypeId === type.id;
                      return (
                        <Pressable
                          key={type.id}
                          onPress={() => setSelectedShopTypeId(type.id)}
                          style={[styles.typeChip, active && styles.typeChipActive]}>
                          <Text style={[styles.typeChipText, active && styles.typeChipTextActive]}>
                            {type.name}
                            {typeof type.global_products_count === 'number'
                              ? ` (${type.global_products_count} items)`
                              : ''}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                )}
                <Text style={styles.modalHint}>
                  Existing products are safely skipped. New items start with 0 stock.
                </Text>
                <Button
                  title="Import Items"
                  onPress={runImportGlobalCatalog}
                  loading={catalogBusy}
                />
              </View>
            ) : (
              <View style={styles.modalBody}>
                {otherShops.length === 0 ? (
                  <Text style={styles.emptyText}>
                    You need at least 2 shops to copy products from another shop.
                  </Text>
                ) : (
                  <>
                    <Text style={styles.modalSectionLabel}>Select Source Shop</Text>
                    <View style={styles.sourceList}>
                      {otherShops.map(item => {
                        const active = sourceShopId === item.id;
                        return (
                          <Pressable
                            key={item.id}
                            onPress={() => setSourceShopId(item.id)}
                            style={[styles.sourceCard, active && styles.sourceCardActive]}>
                            <Text style={[styles.sourceName, active && styles.sourceNameActive]}>{item.name}</Text>
                            {item.city ? (
                              <Text style={[styles.sourceMeta, active && styles.sourceMetaActive]}>{item.city}</Text>
                            ) : null}
                          </Pressable>
                        );
                      })}
                    </View>

                    <View style={styles.switchRow}>
                      <View style={styles.switchTextWrap}>
                        <Text style={styles.switchLabel}>Also copy stock quantities</Text>
                        <Text style={styles.switchHint}>OFF = Safe copy with Stock = 0</Text>
                      </View>
                      <Switch
                        value={includeStock}
                        onValueChange={setIncludeStock}
                        trackColor={{false: '#CBD5E1', true: '#86EFAC'}}
                        thumbColor={includeStock ? colors.primary : '#F8FAFC'}
                      />
                    </View>

                    <Button title="Copy Products" onPress={runCopyFromShop} loading={catalogBusy} />
                  </>
                )}
              </View>
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </ScrollView>
  );
}

function FilterChip({
  label,
  active,
  warn = false,
  onPress,
}: {
  label: string;
  active: boolean;
  warn?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.chip,
        warn && !active && styles.chipWarn,
        active && styles.chipActive,
      ]}>
      <Text style={[styles.chipText, warn && !active && styles.chipWarnText, active && styles.chipTextActive]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    gap: 10,
    paddingBottom: 28,
  },
  topRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  searchInput: {
    flex: 1,
    minHeight: 40,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    color: colors.text,
    fontSize: 13,
  },
  addBtn: {
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  chipsScroll: {
    gap: 8,
    paddingVertical: 2,
  },
  chip: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipWarn: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FCD34D',
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '800',
  },
  chipWarnText: {
    color: '#B45309',
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  panel: {
    borderRadius: 12,
    padding: 12,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  panelHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 8,
  },
  formTitleWrap: {
    flex: 1,
    gap: 2,
  },
  shopBadge: {
    color: colors.primaryDark,
    fontSize: 11,
    fontWeight: '800',
  },
  panelTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '900',
  },
  twoCol: {
    flexDirection: 'row',
    gap: 10,
  },
  col: {
    flex: 1,
  },
  linkButton: {
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: '#F1F5F9',
  },
  linkText: {
    color: colors.text,
    fontWeight: '800',
    fontSize: 13,
  },
  emptyText: {
    color: colors.muted,
    lineHeight: 20,
  },
  paginationText: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '800',
    marginTop: 4,
    textAlign: 'center',
  },
  productCard: {
    borderRadius: 14,
    padding: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 10,
    gap: 8,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  titleCol: {
    flex: 1,
  },
  productName: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '900',
  },
  productMeta: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 2,
  },
  stockPill: {
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderWidth: 1,
  },
  stockOk: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  stockLow: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FCD34D',
  },
  stockOut: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  stockPillText: {
    fontSize: 11,
    fontWeight: '900',
  },
  stockOkText: {
    color: '#047857',
  },
  stockLowText: {
    color: '#B45309',
  },
  stockOutText: {
    color: '#B91C1C',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 3,
  },
  catPill: {
    borderRadius: 999,
    paddingHorizontal: 7,
    paddingVertical: 2,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  catPillText: {
    color: '#1D4ED8',
    fontSize: 10,
    fontWeight: '800',
  },
  skuText: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '700',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  marginPill: {
    borderRadius: 999,
    paddingHorizontal: 7,
    paddingVertical: 2,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  marginPillLoss: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  marginText: {
    color: '#047857',
    fontSize: 10,
    fontWeight: '900',
  },
  marginTextLoss: {
    color: '#B91C1C',
  },
  priceLine: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '800',
  },
  cardBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 2,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 4,
  },
  stepBtn: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepPlusBtn: {
    backgroundColor: colors.primary,
  },
  stepDisabled: {
    opacity: 0.45,
  },
  stepBtnText: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '900',
    lineHeight: 20,
  },
  stepPlusText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '900',
    lineHeight: 20,
  },
  stepCount: {
    minWidth: 28,
    textAlign: 'center',
    color: colors.text,
    fontSize: 14,
    fontWeight: '900',
  },
  editButton: {
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: colors.successSoft,
  },
  editText: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '900',
  },
  importBtn: {
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 7,
    backgroundColor: colors.successSoft,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  importBtnText: {
    color: colors.primaryDark,
    fontSize: 12,
    fontWeight: '900',
  },
  hubShortcuts: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  hubPill: {
    flex: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hubPillText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '800',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.48)',
    justifyContent: 'flex-end',
    padding: 12,
  },
  modalSheet: {
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    gap: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  modalTitleWrap: {
    flex: 1,
  },
  modalTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '900',
  },
  modalSubtitle: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 2,
  },
  tabRow: {
    flexDirection: 'row',
    gap: 8,
  },
  modalTab: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalTabActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  modalTabText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '800',
  },
  modalTabTextActive: {
    color: '#FFFFFF',
  },
  modalBody: {
    gap: 10,
  },
  modalSectionLabel: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '900',
  },
  modalHint: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 17,
  },
  typeChipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  typeChip: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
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
  sourceList: {
    gap: 8,
  },
  sourceCard: {
    borderRadius: 12,
    padding: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
  },
  sourceCardActive: {
    backgroundColor: '#ECFDF5',
    borderColor: colors.primary,
  },
  sourceName: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '900',
  },
  sourceNameActive: {
    color: colors.primaryDark,
  },
  sourceMeta: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 2,
  },
  sourceMetaActive: {
    color: colors.primary,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    borderRadius: 12,
    padding: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
  },
  switchTextWrap: {
    flex: 1,
  },
  switchLabel: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '900',
  },
  switchHint: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '700',
    marginTop: 2,
  },
  loadingMoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 8,
  },
  loadingMoreText: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '700',
  },
});
