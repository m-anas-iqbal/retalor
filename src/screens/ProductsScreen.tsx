import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {Pressable, ScrollView, StyleSheet, Text, View, type NativeScrollEvent, type NativeSyntheticEvent} from 'react-native';
import {createProductApi, listCategoriesApi, listProductsApi, updateProductApi} from '../api/products';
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

const PAGE_SIZE = 5;

function isCloseToBottom(event: NativeSyntheticEvent<NativeScrollEvent>) {
  const {layoutMeasurement, contentOffset, contentSize} = event.nativeEvent;
  return layoutMeasurement.height + contentOffset.y >= contentSize.height - 80;
}

export function ProductsScreen({token, shop}: Props) {
  const [view, setView] = useState<ProductView>('list');
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [visibleProductCount, setVisibleProductCount] = useState(PAGE_SIZE);
  const [editingProductId, setEditingProductId] = useState<number | null>(null);
  const [productName, setProductName] = useState('');
  const [productSku, setProductSku] = useState('');
  const [productDescription, setProductDescription] = useState('');
  const [productCategoryId, setProductCategoryId] = useState('');
  const [productPurchasePrice, setProductPurchasePrice] = useState('');
  const [productSalePrice, setProductSalePrice] = useState('');
  const [productStockQuantity, setProductStockQuantity] = useState('');
  const [productStatus, setProductStatus] = useState('active');
  const [loading, setLoading] = useState(false);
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

  const refresh = useCallback(async () => {
    setLoading(true);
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
    }
  }, [shop.id, token]);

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

    setVisibleProductCount(current => Math.min(current + PAGE_SIZE, products.length));
  }

  async function saveProduct() {
    setLoading(true);
    setError('');
    setMessage('');

    try {
      const payload = {
        category_id: productCategoryId ? Number(productCategoryId) : null,
        name: productName.trim(),
        sku: productSku.trim() || undefined,
        description: productDescription.trim() || undefined,
        purchase_price: Number(productPurchasePrice),
        sale_price: Number(productSalePrice),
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
      scrollEventThrottle={16}>
      {loading && products.length === 0 ? <LoadingOverlay text="Loading products" /> : null}

      {error ? <Message type="error" text={error} /> : null}
      {message ? <Message type="success" text={message} /> : null}

      {view === 'form' ? (
        <ProductForm
          editing={Boolean(editingProductId)}
          loading={loading}
          categoryOptions={categoryOptions}
          statusOptions={statusOptions}
          productName={productName}
          productSku={productSku}
          productDescription={productDescription}
          productCategoryId={productCategoryId}
          productPurchasePrice={productPurchasePrice}
          productSalePrice={productSalePrice}
          productStockQuantity={productStockQuantity}
          productStatus={productStatus}
          onBack={backToList}
          onSave={saveProduct}
          setProductName={setProductName}
          setProductSku={setProductSku}
          setProductDescription={setProductDescription}
          setProductCategoryId={setProductCategoryId}
          setProductPurchasePrice={setProductPurchasePrice}
          setProductSalePrice={setProductSalePrice}
          setProductStockQuantity={setProductStockQuantity}
          setProductStatus={setProductStatus}
        />
      ) : (
        <ProductList
          products={products.slice(0, visibleProductCount)}
          totalProducts={products.length}
          visibleProductCount={visibleProductCount}
          loading={loading}
          onAdd={openAddForm}
          onEdit={openEditForm}
          onRefresh={refresh}
        />
      )}
    </ScrollView>
  );
}

type ProductFormProps = {
  editing: boolean;
  loading: boolean;
  categoryOptions: Array<{label: string; value: string}>;
  statusOptions: Array<{label: string; value: string}>;
  productName: string;
  productSku: string;
  productDescription: string;
  productCategoryId: string;
  productPurchasePrice: string;
  productSalePrice: string;
  productStockQuantity: string;
  productStatus: string;
  onBack: () => void;
  onSave: () => void;
  setProductName: (value: string) => void;
  setProductSku: (value: string) => void;
  setProductDescription: (value: string) => void;
  setProductCategoryId: (value: string) => void;
  setProductPurchasePrice: (value: string) => void;
  setProductSalePrice: (value: string) => void;
  setProductStockQuantity: (value: string) => void;
  setProductStatus: (value: string) => void;
};

function ProductForm({
  editing,
  loading,
  categoryOptions,
  statusOptions,
  productName,
  productSku,
  productDescription,
  productCategoryId,
  productPurchasePrice,
  productSalePrice,
  productStockQuantity,
  productStatus,
  onBack,
  onSave,
  setProductName,
  setProductSku,
  setProductDescription,
  setProductCategoryId,
  setProductPurchasePrice,
  setProductSalePrice,
  setProductStockQuantity,
  setProductStatus,
}: ProductFormProps) {
  return (
    <View style={styles.panel}>
      <View style={styles.panelHeaderRow}>
        <Text style={styles.panelTitle}>{editing ? 'Edit Product' : 'Add Product'}</Text>
        <Pressable onPress={onBack} style={styles.linkButton}>
          <Text style={styles.linkText}>Back</Text>
        </Pressable>
      </View>
      <Field label="Product name" value={productName} onChangeText={setProductName} placeholder="Milk Pack" />
      <Field label="SKU" value={productSku} onChangeText={setProductSku} placeholder="MILK-001" />
      <Field
        label="Description"
        value={productDescription}
        onChangeText={setProductDescription}
        placeholder="Short product description"
        multiline
      />
      <SelectField
        label="Category"
        value={productCategoryId}
        options={categoryOptions}
        onChange={setProductCategoryId}
        placeholder="Select category"
        emptyLabel="Create a category first"
      />
      <Field
        label="Purchase price"
        value={productPurchasePrice}
        onChangeText={setProductPurchasePrice}
        placeholder="120"
        keyboardType="decimal-pad"
      />
      <Field
        label="Sale price"
        value={productSalePrice}
        onChangeText={setProductSalePrice}
        placeholder="150"
        keyboardType="decimal-pad"
      />
      {!editing ? (
        <Field
          label="Opening stock"
          value={productStockQuantity}
          onChangeText={setProductStockQuantity}
          placeholder="10"
          keyboardType="number-pad"
        />
      ) : null}
      <SelectField label="Status" value={productStatus} options={statusOptions} onChange={setProductStatus} />
      <Button title={editing ? 'Update Product' : 'Save Product'} onPress={onSave} loading={loading} />
    </View>
  );
}

function ProductList({
  products,
  totalProducts,
  visibleProductCount,
  loading,
  onAdd,
  onEdit,
  onRefresh,
}: {
  products: Product[];
  totalProducts: number;
  visibleProductCount: number;
  loading: boolean;
  onAdd: () => void;
  onEdit: (product: Product) => void;
  onRefresh: () => void;
}) {
  return (
    <View style={styles.panel}>
      <View style={styles.panelHeaderRow}>
        <Text style={styles.panelTitle}>Product List</Text>
        <View style={styles.headerActions}>
          <Pressable onPress={onRefresh} disabled={loading} style={[styles.linkButton, loading && styles.disabledLink]}>
            <Text style={styles.linkText}>Refresh</Text>
          </Pressable>
          <Pressable onPress={onAdd} style={styles.primarySmallButton}>
            <Text style={styles.primarySmallText}>Add</Text>
          </Pressable>
        </View>
      </View>

      {products.length === 0 ? (
        <Text style={styles.emptyText}>No products yet.</Text>
      ) : (
        products.map(product => (
          <View key={product.id} style={styles.productCard}>
            <View style={styles.productMain}>
              <View style={styles.rowBetween}>
                <Text style={styles.productName} numberOfLines={1}>
                  {product.name}
                </Text>
                <Text style={styles.stockBadge}>Stock {product.stock_quantity}</Text>
              </View>
              <Text style={styles.productMeta}>Category: {product.category?.name || '-'}</Text>
              <Text style={styles.productMeta}>Purchase {product.purchase_price} | Sale {product.sale_price}</Text>
              <Text style={styles.productMeta}>SKU: {product.sku || '-'}</Text>
            </View>
            <View style={styles.cardActions}>
              <Pressable onPress={() => onEdit(product)} style={styles.actionButtonSecondary}>
                <Text style={styles.actionText}>Edit</Text>
              </Pressable>
            </View>
          </View>
        ))
      )}
      {totalProducts > PAGE_SIZE ? (
        <Text style={styles.paginationText}>
          Showing {Math.min(visibleProductCount, totalProducts)} of {totalProducts}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    gap: 14,
    paddingBottom: 28,
  },
  panel: {
    borderRadius: 16,
    padding: 16,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  panelTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '900',
    marginBottom: 10,
  },
  panelHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  linkButton: {
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
    backgroundColor: colors.successSoft,
  },
  linkText: {
    color: colors.primary,
    fontWeight: '900',
  },
  primarySmallButton: {
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 7,
    backgroundColor: colors.primary,
  },
  primarySmallText: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
  disabledLink: {
    opacity: 0.6,
  },
  emptyText: {
    color: colors.muted,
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
  },
  productMain: {
    gap: 6,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  productName: {
    color: colors.text,
    flex: 1,
    fontSize: 16,
    fontWeight: '900',
  },
  stockBadge: {
    color: colors.primary,
    fontWeight: '900',
  },
  productMeta: {
    color: colors.muted,
    lineHeight: 18,
  },
  cardActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  actionButtonSecondary: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
    backgroundColor: colors.successSoft,
  },
  actionText: {
    color: colors.primary,
    fontWeight: '900',
  },
});