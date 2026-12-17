import React, {useCallback, useEffect, useState} from 'react';
import {ActivityIndicator, Pressable, StyleSheet, Text, View} from 'react-native';
import {getProductDetailsApi, productReportApi} from '../../api/products';
import {Button, Message} from '../../components/FormControls';
import {LoadingOverlay} from '../../components/Loader';
import {PageShell} from '../../components/PageShell';
import {ShopRequiredCard} from '../../components/ShopRequiredCard';
import {colors} from '../../theme/theme';
import type {Product, ProductReportSummary, ProductStockLog, Shop} from '../../types/api';
import {formatPKR} from '../../utils/format';
import {useLang} from '../../utils/i18n';

type Props = {
  token: string;
  shop?: Shop;
};

export function StockReportPage({token, shop}: Props) {
  const {t} = useLang();
  const [summary, setSummary] = useState<ProductReportSummary | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [expandedProductId, setExpandedProductId] = useState<number | null>(null);
  const [logsByProduct, setLogsByProduct] = useState<Record<number, ProductStockLog[]>>({});
  const [loadingLogsId, setLoadingLogsId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadReport = useCallback(async () => {
    if (!shop) {
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await productReportApi(token, shop.id);
      setSummary(response.data?.summary || null);
      setProducts(response.data?.products.data || []);
      setExpandedProductId(null);
      setLogsByProduct({});
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Stock report load failed.');
      setSummary(null);
      setProducts([]);
      setLogsByProduct({});
    } finally {
      setLoading(false);
    }
  }, [shop, token]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  async function toggleProductHistory(product: Product) {
    if (!shop) {
      return;
    }

    if (expandedProductId === product.id) {
      setExpandedProductId(null);
      return;
    }

    setExpandedProductId(product.id);

    if (logsByProduct[product.id]) {
      return;
    }

    setLoadingLogsId(product.id);
    setError('');

    try {
      const details = await getProductDetailsApi(token, shop.id, product.id);
      setLogsByProduct(prev => ({
        ...prev,
        [product.id]: details.data?.stock_logs.data || [],
      }));
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Stock history load failed.');
    } finally {
      setLoadingLogsId(current => (current === product.id ? null : current));
    }
  }

  if (!shop) {
    return (
      <PageShell title={t('Stock Report', 'Maal ka Hisaab', 'اسٹاک رپورٹ')} copy={t('Review stock totals, current product balances, and price history.', 'Kul maal, qeemat aur maujooda saman ki tafseel dekhein.', 'کل اسٹاک، قیمت اور موجودہ مال کی تفصیل دیکھیں۔')}>
        <ShopRequiredCard />
      </PageShell>
    );
  }

  return (
    <PageShell title={t('Stock Report', 'Maal ka Hisaab', 'اسٹاک رپورٹ')} copy={t('Tap any product to load its stock movement history on demand.', 'Kisi bhi saman par daba kar us ka purana record dekhein.', 'کسی بھی آئٹم پر ٹیپ کر کے اس کی اسٹاک ہسٹری دیکھیں۔')}>
      {loading ? <LoadingOverlay text={t('Loading stock report', 'Maal ka hisaab aa raha hai', 'اسٹاک رپورٹ لوڈ ہو رہی ہے')} /> : null}
      {error ? <Message type="error" text={error} /> : null}

      <View style={styles.toolbar}>
        <Button title={t('Refresh Report', 'Hisaab Taaza Karein', 'رپورٹ تازہ کریں')} onPress={loadReport} variant="secondary" loading={loading} />
      </View>

      {summary ? (
        <View style={styles.summaryGrid}>
          <SummaryCard label={t('Products', 'Kul Saman', 'کل مصنوعات')} value={String(summary.total_products)} />
          <SummaryCard label={t('Remaining Qty', 'Baqi Tadaad', 'موجودہ تعداد')} value={String(summary.total_stock_quantity)} />
          <SummaryCard label={t('Purchase Value', 'Khareed Maliyat', 'خرید کی مالیت')} value={formatPKR(summary.total_purchase_value)} />
          <SummaryCard label={t('Sale Value', 'Bikri Maliyat', 'فروخت کی مالیت')} value={formatPKR(summary.total_sale_value)} />
          <SummaryCard label={t('Low Stock', 'Kam Maal', 'کم اسٹاک')} value={String(summary.low_stock_products)} />
        </View>
      ) : null}

      <View style={styles.panel}>
        <Text style={styles.panelTitle}>{t('All Products', 'Tamam Saman', 'تمام مصنوعات')}</Text>
        <Text style={styles.helperText}>{t('Tap a product card to view its stock history.', 'Maal ka record dekhne ke liye saman par dabayein.', 'اسٹاک ہسٹری دیکھنے کے لیے آئٹم پر ٹیپ کریں۔')}</Text>

        {products.length === 0 ? (
          <Text style={styles.emptyText}>{t('No products found.', 'Koi saman nahi mila.', 'کوئی آئٹم نہیں ملا۔')}</Text>
        ) : (
          products.map(product => {
            const expanded = expandedProductId === product.id;
            const productLogs = logsByProduct[product.id];
            const isLoadingLogs = loadingLogsId === product.id;

            return (
              <Pressable
                key={product.id}
                onPress={() => toggleProductHistory(product)}
                style={[styles.productCard, expanded && styles.productCardExpanded]}>
                <View style={styles.rowBetween}>
                  <View style={styles.productHeader}>
                    <Text style={styles.productName}>{product.name}</Text>
                    <Text style={styles.productMeta}>
                      {product.category?.name || t('Uncategorized', 'Bina Qisam', 'بغیر زمرہ')} · {product.status}
                    </Text>
                  </View>
                  <Text style={styles.stockBadge}>{t('Qty', 'Tadaad', 'تعداد')} {product.stock_quantity}</Text>
                </View>

                <Text style={styles.productMeta}>
                  {t('Purchase', 'Khareed', 'خرید')} {formatPKR(product.purchase_price)} | {t('Sale', 'Bikri', 'فروخت')} {formatPKR(product.sale_price)}
                </Text>
                <Text style={styles.tapHint}>{expanded ? t('Hide history', 'Record chhupayein', 'ہسٹری چھپائیں') : t('Tap to view history', 'Record dekhne ke liye dabayein', 'ہسٹری دیکھنے کے لیے ٹیپ کریں')}</Text>

                {expanded ? (
                  <View style={styles.historyWrap}>
                    {isLoadingLogs ? (
                      <View style={styles.inlineLoader}>
                        <ActivityIndicator size="small" color={colors.primary} />
                        <Text style={styles.emptyText}>{t('Loading history...', 'Record aa raha hai...', 'ہسٹری لوڈ ہو رہی ہے...')}</Text>
                      </View>
                    ) : !productLogs || productLogs.length === 0 ? (
                      <Text style={styles.emptyText}>{t('No stock logs for this product.', 'Is saman ka koi record nahi.', 'اس آئٹم کا کوئی اسٹاک ریکارڈ نہیں ہے۔')}</Text>
                    ) : (
                      productLogs.map(log => (
                        <View key={log.id} style={styles.logCard}>
                          <View style={styles.rowBetween}>
                            <Text style={styles.logTitle}>{log.type}</Text>
                            <Text style={styles.logDelta}>
                              {log.quantity_delta >= 0 ? `+${log.quantity_delta}` : log.quantity_delta}
                            </Text>
                          </View>
                          <Text style={styles.logMeta}>
                            {t('Stock', 'Maal', 'اسٹاک')} {log.previous_stock_quantity} → {log.new_stock_quantity}
                          </Text>
                          <Text style={styles.logMeta}>
                            {t('Purchase', 'Khareed', 'خرید')} {log.previous_purchase_price ?? '-'} → {log.new_purchase_price ?? '-'}
                          </Text>
                          <Text style={styles.logMeta}>
                            {t('Sale', 'Bikri', 'فروخت')} {log.previous_sale_price ?? '-'} → {log.new_sale_price ?? '-'}
                          </Text>
                          {log.note ? <Text style={styles.logNote}>{log.note}</Text> : null}
                          <Text style={styles.logMeta}>{log.user?.name || 'System'}</Text>
                        </View>
                      ))
                    )}
                  </View>
                ) : null}
              </Pressable>
            );
          })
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
    marginBottom: 4,
  },
  helperText: {
    color: colors.muted,
    fontSize: 13,
    marginBottom: 12,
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
  productCardExpanded: {
    borderColor: colors.primary,
    backgroundColor: '#F0FDF4',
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
  tapHint: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '800',
    marginTop: 2,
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
  historyWrap: {
    marginTop: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 8,
  },
  inlineLoader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  logCard: {
    borderRadius: 12,
    padding: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.border,
    gap: 4,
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
    fontSize: 12,
    lineHeight: 17,
  },
  logNote: {
    color: colors.text,
    fontSize: 12,
    lineHeight: 17,
  },
});
