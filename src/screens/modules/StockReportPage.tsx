import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {getProductDetailsApi, productReportApi} from '../../api/products';
import {Button, Message} from '../../components/FormControls';
import {PageShell} from '../../components/PageShell';
import {ShopRequiredCard} from '../../components/ShopRequiredCard';
import {LoadingOverlay} from '../../components/Loader';
import {colors} from '../../theme/theme';
import type {Product, ProductReportSummary, ProductStockLog, Shop} from '../../types/api';

type Props = {
  token: string;
  shop?: Shop;
};

type ProductHistory = {
  product: Product;
  logs: ProductStockLog[];
};

function currency(value: number | string) {
  return Number(value || 0).toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2});
}

export function StockReportPage({token, shop}: Props) {
  const [summary, setSummary] = useState<ProductReportSummary | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [history, setHistory] = useState<ProductHistory[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const historyCount = useMemo(() => history.reduce((total, item) => total + item.logs.length, 0), [history]);

  const loadReport = useCallback(async () => {
    if (!shop) {
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await productReportApi(token, shop.id);
      const nextProducts = response.data?.products.data || [];
      setSummary(response.data?.summary || null);
      setProducts(nextProducts);

      const nextHistory = await Promise.all(
        nextProducts.map(async product => {
          try {
            const details = await getProductDetailsApi(token, shop.id, product.id);
            return {
              product: details.data?.product || product,
              logs: details.data?.stock_logs.data || [],
            };
          } catch {
            return {
              product,
              logs: [],
            };
          }
        }),
      );

      setHistory(nextHistory);
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Stock report load failed.');
      setSummary(null);
      setProducts([]);
      setHistory([]);
    } finally {
      setLoading(false);
    }
  }, [shop, token]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const historyRows = useMemo(
    () =>
      history.flatMap(item =>
        item.logs.map(log => ({
          product: item.product,
          log,
        })),
      ),
    [history],
  );

  if (!shop) {
    return (
      <PageShell title="Stock Report" copy="Review stock totals, current product balances, and price history.">
        <ShopRequiredCard />
      </PageShell>
    );
  }

  return (
    <PageShell title="Stock Report" copy="Current stock, purchase/sale price, and full stock movement history.">
      {loading ? <LoadingOverlay text="Loading stock report" /> : null}
      {error ? <Message type="error" text={error} /> : null}

      <View style={styles.toolbar}>
        <Button title="Refresh Report" onPress={loadReport} variant="secondary" loading={loading} />
        <View style={styles.countPill}>
          <Text style={styles.countLabel}>History rows</Text>
          <Text style={styles.countValue}>{historyCount}</Text>
        </View>
      </View>

      {summary ? (
        <View style={styles.summaryGrid}>
          <SummaryCard label="Products" value={String(summary.total_products)} />
          <SummaryCard label="Remaining Qty" value={String(summary.total_stock_quantity)} />
          <SummaryCard label="Purchase Value" value={`Rs ${currency(summary.total_purchase_value)}`} />
          <SummaryCard label="Sale Value" value={`Rs ${currency(summary.total_sale_value)}`} />
          <SummaryCard label="Low Stock" value={String(summary.low_stock_products)} />
        </View>
      ) : null}

      <View style={styles.panel}>
        <Text style={styles.panelTitle}>All Products</Text>
        {products.length === 0 ? (
          <Text style={styles.emptyText}>No products found.</Text>
        ) : (
          products.map(product => (
            <View key={product.id} style={styles.productCard}>
              <View style={styles.rowBetween}>
                <View style={styles.productHeader}>
                  <Text style={styles.productName}>{product.name}</Text>
                  <Text style={styles.productMeta}>{product.category?.name || 'Uncategorized'} · {product.status}</Text>
                </View>
                <Text style={styles.stockBadge}>Qty {product.stock_quantity}</Text>
              </View>
              <Text style={styles.productMeta}>Purchase {product.purchase_price} | Sale {product.sale_price}</Text>
              <Text style={styles.productMeta}>Last purchase {product.last_purchase_price ?? '-'} | Last sale {product.last_sale_price ?? '-'}</Text>
              <Text style={styles.productMeta}>Last stock {product.last_stock_quantity ?? '-'}</Text>
            </View>
          ))
        )}
      </View>

      <View style={styles.panel}>
        <Text style={styles.panelTitle}>Stock History</Text>
        {historyRows.length === 0 ? (
          <Text style={styles.emptyText}>No stock history found.</Text>
        ) : (
          history.map(item => (
            <View key={item.product.id} style={styles.historyGroup}>
              <View style={styles.groupHeader}>
                <Text style={styles.groupTitle}>{item.product.name}</Text>
                <Text style={styles.groupMeta}>Current qty {item.product.stock_quantity}</Text>
              </View>

              {item.logs.length === 0 ? (
                <Text style={styles.emptyText}>No logs for this product.</Text>
              ) : (
                item.logs.map(log => (
                  <View key={log.id} style={styles.logCard}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.logTitle}>{log.type}</Text>
                      <Text style={styles.logDelta}>{log.quantity_delta >= 0 ? `+${log.quantity_delta}` : log.quantity_delta}</Text>
                    </View>
                    <Text style={styles.logMeta}>{log.previous_stock_quantity} to {log.new_stock_quantity}</Text>
                    <Text style={styles.logMeta}>Purchase {log.previous_purchase_price ?? '-'} to {log.new_purchase_price ?? '-'}</Text>
                    <Text style={styles.logMeta}>Sale {log.previous_sale_price ?? '-'} to {log.new_sale_price ?? '-'}</Text>
                    {log.note ? <Text style={styles.logNote}>{log.note}</Text> : null}
                    <Text style={styles.logMeta}>{log.user?.name || 'System'}</Text>
                  </View>
                ))
              )}
            </View>
          ))
        )}
      </View>
    </PageShell>
  );
}

function SummaryCard({label, value}: {label: string; value: string}) {
  return (
    <View style={styles.summaryCard}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={styles.summaryValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  countPill: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 14,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  countLabel: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '800',
  },
  countValue: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '900',
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  summaryCard: {
    width: '48%',
    borderRadius: 16,
    padding: 14,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  summaryLabel: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '800',
  },
  summaryValue: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '900',
    marginTop: 4,
  },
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
  emptyText: {
    color: colors.muted,
  },
  productCard: {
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
  productHeader: {
    flex: 1,
    gap: 2,
    paddingRight: 10,
  },
  productName: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '900',
  },
  productMeta: {
    color: colors.muted,
    lineHeight: 18,
  },
  stockBadge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: colors.primary,
    color: '#FFFFFF',
    fontWeight: '900',
    overflow: 'hidden',
  },
  historyGroup: {
    marginBottom: 14,
  },
  groupHeader: {
    marginBottom: 8,
  },
  groupTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '900',
  },
  groupMeta: {
    color: colors.muted,
    marginTop: 2,
  },
  logCard: {
    borderRadius: 14,
    padding: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 8,
    gap: 6,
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

