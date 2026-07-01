import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {getProductDetailsApi, listProductsApi, updateProductStockApi} from '../../api/products';
import {Button, Field, Message} from '../../components/FormControls';
import {PageShell} from '../../components/PageShell';
import {ShopRequiredCard} from '../../components/ShopRequiredCard';
import {SelectField} from '../../components/SelectField';
import {colors} from '../../theme/theme';
import type {Product, ProductStockLog, Shop} from '../../types/api';

type Props = {
  token: string;
  shop?: Shop;
};

export function ProductStockHistoryPage({token, shop}: Props) {
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [stockLogs, setStockLogs] = useState<ProductStockLog[]>([]);
  const [mode, setMode] = useState<'add' | 'minus'>('add');
  const [quantity, setQuantity] = useState('1');
  const [purchasePrice, setPurchasePrice] = useState('');
  const [salePrice, setSalePrice] = useState('');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const productOptions = useMemo(
    () => products.map(product => ({label: `${product.name} (${product.stock_quantity})`, value: String(product.id)})),
    [products],
  );

  const modeOptions = useMemo(
    () => [
      {label: 'Add stock', value: 'add'},
      {label: 'Minus stock', value: 'minus'},
    ],
    [],
  );

  const refreshProducts = useCallback(async () => {
    if (!shop) {
      return;
    }

    try {
      const response = await listProductsApi(token, shop.id);
      const nextProducts = response.data?.products.data || [];
      setProducts(nextProducts);

      if (!selectedProductId && nextProducts.length > 0) {
        setSelectedProductId(String(nextProducts[0].id));
      }
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Products load failed.');
    }
  }, [selectedProductId, shop, token]);

  const refreshSelectedProduct = useCallback(
    async (productId: string) => {
      if (!shop || !productId) {
        setSelectedProduct(null);
        setStockLogs([]);
        return;
      }

      setLoading(true);
      setError('');

      try {
        const response = await getProductDetailsApi(token, shop.id, Number(productId));
        setSelectedProduct(response.data?.product || null);
        setStockLogs(response.data?.stock_logs.data || []);
        setPurchasePrice(String(response.data?.product.purchase_price || ''));
        setSalePrice(String(response.data?.product.sale_price || ''));
      } catch (exception) {
        setError(exception instanceof Error ? exception.message : 'Stock history load failed.');
      } finally {
        setLoading(false);
      }
    },
    [shop, token],
  );

  useEffect(() => {
    refreshProducts();
  }, [refreshProducts]);

  useEffect(() => {
    refreshSelectedProduct(selectedProductId);
  }, [refreshSelectedProduct, selectedProductId]);

  async function saveStockChange() {
    if (!shop || !selectedProduct) {
      setError('Select a product first.');
      return;
    }

    const step = Number(quantity || 0);
    if (!step || step <= 0) {
      setError('Enter a valid quantity.');
      return;
    }

    const currentStock = Number(selectedProduct.stock_quantity || 0);
    const nextStock = mode === 'add' ? currentStock + step : currentStock - step;

    if (nextStock < 0) {
      setError('Stock cannot go below zero.');
      return;
    }

    setLoading(true);
    setError('');
    setMessage('');

    try {
      await updateProductStockApi(token, shop.id, selectedProduct.id, {
        purchase_price: Number(purchasePrice || selectedProduct.purchase_price),
        sale_price: Number(salePrice || selectedProduct.sale_price),
        stock_quantity: nextStock,
        note: note.trim() || `${mode === 'add' ? 'Added' : 'Removed'} ${step} stock`,
      });

      setMessage('Stock updated.');
      setQuantity('1');
      setNote('');
      await Promise.all([refreshProducts(), refreshSelectedProduct(String(selectedProduct.id))]);
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Stock update failed.');
    } finally {
      setLoading(false);
    }
  }

  if (!shop) {
    return (
      <PageShell title="Stock History" copy="Track stock adds, minus, and the full product log separately.">
        <ShopRequiredCard />
      </PageShell>
    );
  }

  return (
    <PageShell title="Stock History" copy="Select a product to view its history and update stock in one place.">
      {error ? <Message type="error" text={error} /> : null}
      {message ? <Message type="success" text={message} /> : null}

      <View style={styles.panel}>
        <Text style={styles.panelTitle}>Select Product</Text>
        <SelectField
          label="Product"
          value={selectedProductId}
          options={productOptions}
          onChange={setSelectedProductId}
          placeholder="Choose a product"
          emptyLabel="No products found"
        />
        {selectedProduct ? (
          <View style={styles.summaryCard}>
            <Text style={styles.summaryTitle}>{selectedProduct.name}</Text>
            <Text style={styles.summaryText}>Current stock: {selectedProduct.stock_quantity}</Text>
            <Text style={styles.summaryText}>Category: {selectedProduct.category?.name || '-'}</Text>
            <Text style={styles.summaryText}>Purchase: {selectedProduct.purchase_price} | Sale: {selectedProduct.sale_price}</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.panel}>
        <Text style={styles.panelTitle}>Update Stock</Text>
        <SelectField label="Mode" value={mode} options={modeOptions} onChange={value => setMode(value as 'add' | 'minus')} />
        <Field label="Quantity" value={quantity} onChangeText={setQuantity} placeholder="1" keyboardType="number-pad" />
        <Field label="Purchase price" value={purchasePrice} onChangeText={setPurchasePrice} placeholder="120" keyboardType="decimal-pad" />
        <Field label="Sale price" value={salePrice} onChangeText={setSalePrice} placeholder="150" keyboardType="decimal-pad" />
        <Field label="Note" value={note} onChangeText={setNote} placeholder="Optional note" />
        {selectedProduct ? (
          <Text style={styles.helperText}>
            Next stock: {mode === 'add'
              ? Number(selectedProduct.stock_quantity || 0) + Number(quantity || 0)
              : Number(selectedProduct.stock_quantity || 0) - Number(quantity || 0)}
          </Text>
        ) : null}
        <Button title="Save Stock Change" onPress={saveStockChange} loading={loading} />
      </View>

      <View style={styles.panel}>
        <Text style={styles.panelTitle}>Stock History</Text>
        {selectedProduct ? (
          stockLogs.length === 0 ? (
            <Text style={styles.emptyText}>No stock logs found.</Text>
          ) : (
            stockLogs.map(log => (
              <View key={log.id} style={styles.logItem}>
                <View style={styles.rowBetween}>
                  <Text style={styles.logTitle}>{log.type}</Text>
                  <Text style={styles.logDelta}>{log.quantity_delta >= 0 ? `+${log.quantity_delta}` : log.quantity_delta}</Text>
                </View>
                <Text style={styles.logMeta}>
                  {log.previous_stock_quantity} to {log.new_stock_quantity}
                </Text>
                <Text style={styles.logMeta}>
                  Purchase {log.previous_purchase_price ?? '-'} to {log.new_purchase_price ?? '-'} | Sale {log.previous_sale_price ?? '-'} to {log.new_sale_price ?? '-'}
                </Text>
                {log.note ? <Text style={styles.logNote}>{log.note}</Text> : null}
                <Text style={styles.logMeta}>{log.user?.name || 'System'}</Text>
              </View>
            ))
          )
        ) : (
          <Text style={styles.emptyText}>Choose a product to see its history.</Text>
        )}
      </View>
    </PageShell>
  );
}

const styles = StyleSheet.create({
  panel: {
    borderRadius: 18,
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
  summaryCard: {
    borderRadius: 14,
    padding: 14,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
    gap: 4,
    marginTop: 10,
  },
  summaryTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '900',
  },
  summaryText: {
    color: colors.muted,
    lineHeight: 18,
  },
  helperText: {
    color: colors.muted,
    marginBottom: 10,
  },
  emptyText: {
    color: colors.muted,
  },
  logItem: {
    borderRadius: 14,
    padding: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 10,
    gap: 6,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  logTitle: {
    color: colors.text,
    fontWeight: '900',
  },
  logDelta: {
    color: colors.primary,
    fontWeight: '900',
  },
  logMeta: {
    color: colors.muted,
    lineHeight: 18,
  },
  logNote: {
    color: colors.text,
    lineHeight: 18,
  },
});