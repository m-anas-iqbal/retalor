import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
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
import {Button, Field, Message} from '../components/FormControls';
import {LoadingOverlay} from '../components/Loader';
import {SelectField} from '../components/SelectField';
import {colors} from '../theme/theme';
import type {Category, Product, Shop} from '../types/api';

type Props = {
  token: string;
  shop: Shop;
};

type ProductView = 'list' | 'form';

const PAGE_SIZE = 15;
const LOW_STOCK_LIMIT = 5;

function isCloseToBottom(event: NativeSyntheticEvent<NativeScrollEvent>) {
  const {layoutMeasurement, contentOffset, contentSize} = event.nativeEvent;
  return layoutMeasurement.height + contentOffset.y >= contentSize.height - 80;
}

function money(value: number | string) {
  return `Rs ${Number(value || 0).toLocaleString('en-US', {maximumFractionDigits: 0})}`;
}

export function ProductsScreen({token, shop}: Props) {
  const [view, setView] = useState<ProductView>('list');
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [visibleProductCount, setVisibleProductCount] = useState(PAGE_SIZE);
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
          listProductsApi(token, shop.id),
        ]);

        setCategories(categoryResponse.data?.categories.data || []);
        setProducts(productResponse.data?.products.data || []);
        setVisibleProductCount(PAGE_SIZE);
      } catch (exception) {
        setError(exception instanceof Error ? exception.message : 'Products load failed.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [shop.id, token],
  );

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

  function handleProductScroll(event: NativeSyntheticEvent<NativeScrollEvent>) {
    if (view !== 'list' || !isCloseToBottom(event)) {
      return;
    }

    setVisibleProductCount(current => Math.min(current + PAGE_SIZE, filteredProducts.length));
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
      scrollEventThrottle={16}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={() => refresh(true)} tintColor={colors.primary} />
      }>
      {loading && products.length === 0 ? <LoadingOverlay text="Loading products" /> : null}

      {error ? <Message type="error" text={error} /> : null}
      {message ? <Message type="success" text={message} /> : null}

      {view === 'form' ? (
        <View style={styles.panel}>
          <View style={styles.panelHeaderRow}>
            <Text style={styles.panelTitle}>{editingProductId ? 'Edit Product' : 'Add Product'}</Text>
            <Pressable onPress={backToList} style={styles.linkButton}>
              <Text style={styles.linkText}>Cancel</Text>
            </Pressable>
          </View>
          <Field label="Product Name" value={productName} onChangeText={setProductName} placeholder="e.g. Milk Pack 1L" />
          <SelectField
            label="Category"
            value={productCategoryId}
            options={categoryOptions}
            onChange={setProductCategoryId}
            placeholder="Choose category (optional)"
            emptyLabel="No categories yet"
          />
          <View style={styles.twoCol}>
            <View style={styles.col}>
              <Field
                label="Purchase Price (Rs)"
                value={productPurchasePrice}
                onChangeText={setProductPurchasePrice}
                placeholder="120"
                keyboardType="decimal-pad"
              />
            </View>
            <View style={styles.col}>
              <Field
                label="Sale Price (Rs)"
                value={productSalePrice}
                onChangeText={setProductSalePrice}
                placeholder="150"
                keyboardType="decimal-pad"
              />
            </View>
          </View>
          {!editingProductId ? (
            <Field
              label="Opening Stock"
              value={productStockQuantity}
              onChangeText={setProductStockQuantity}
              placeholder="10"
              keyboardType="number-pad"
            />
          ) : null}
          <Field
            label="Item Code (Optional)"
            value={productSku}
            onChangeText={setProductSku}
            placeholder="e.g. MILK-01"
          />
          <Field
            label="Notes (Optional)"
            value={productDescription}
            onChangeText={setProductDescription}
            placeholder="Short details"
            multiline
          />
          <SelectField label="Status" value={productStatus} options={statusOptions} onChange={setProductStatus} />
          <Button title={editingProductId ? 'Update Product' : 'Save Product'} onPress={saveProduct} loading={loading} />
        </View>
      ) : (
        <>
          <View style={styles.topRow}>
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search product or item code..."
              placeholderTextColor="#94A3B8"
              style={styles.searchInput}
            />
            <Pressable onPress={openAddForm} style={styles.addBtn}>
              <Text style={styles.addBtnText}>+ Add</Text>
            </Pressable>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsScroll}>
            <FilterChip
              label={`All (${products.length})`}
              active={filterCategory === 'all'}
              onPress={() => setFilterCategory('all')}
            />
            <FilterChip
              label={`Low Stock (${lowStockCount})`}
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
              <Text style={styles.panelTitle}>Products & Stock ({filteredProducts.length})</Text>
            </View>

            {filteredProducts.length === 0 ? (
              <Text style={styles.emptyText}>
                {searchQuery || filterCategory !== 'all'
                  ? 'No matching products found.'
                  : 'No products added yet. Tap “+ Add” to add your first item.'}
              </Text>
            ) : (
              filteredProducts.slice(0, visibleProductCount).map(product => {
                const qty = Number(product.stock_quantity || 0);
                const isOut = qty <= 0;
                const isLow = qty > 0 && qty <= LOW_STOCK_LIMIT;
                const busy = updatingStockId === product.id;

                return (
                  <View key={product.id} style={styles.productCard}>
                    <View style={styles.rowBetween}>
                      <View style={styles.titleCol}>
                        <Text style={styles.productName} numberOfLines={1}>
                          {product.name}
                        </Text>
                        <Text style={styles.productMeta}>
                          {product.category?.name || 'Uncategorized'}
                          {product.sku ? ` · ${product.sku}` : ''}
                        </Text>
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
                          {isOut ? 'Out of Stock' : isLow ? `Low: ${qty}` : `In Stock: ${qty}`}
                        </Text>
                      </View>
                    </View>

                    <Text style={styles.priceLine}>
                      Buy {money(product.purchase_price)} · Sell {money(product.sale_price)}
                    </Text>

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
                        <Text style={styles.editText}>Edit</Text>
                      </Pressable>
                    </View>
                  </View>
                );
              })
            )}

            {filteredProducts.length > visibleProductCount ? (
              <Text style={styles.paginationText}>
                Showing {Math.min(visibleProductCount, filteredProducts.length)} of {filteredProducts.length}
              </Text>
            ) : null}
          </View>
        </>
      )}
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
    minHeight: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    color: colors.text,
    fontSize: 14,
  },
  addBtn: {
    minHeight: 46,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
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
    borderRadius: 16,
    padding: 14,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  panelHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 8,
  },
  panelTitle: {
    color: colors.text,
    fontSize: 17,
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
  priceLine: {
    color: colors.text,
    fontSize: 13,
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
});
