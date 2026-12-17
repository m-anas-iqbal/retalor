import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {ActivityIndicator, Alert, Pressable, StyleSheet, Text, TextInput, View} from 'react-native';
import {listCategoriesApi, listProductsApi} from '../api/products';
import {
  createStockAuditApi,
  deleteStockAuditApi,
  finalizeStockAuditApi,
  getStockAuditApi,
  listStockAuditsApi,
} from '../api/stockAudits';
import {colors} from '../theme/theme';
import type {
  Category,
  Product,
  Shop,
  StockAudit,
  StockAuditFrequency,
  StockAuditItem,
  StockAuditSummary,
} from '../types/api';
import {formatDisplayDate, formatPKR, todayLocalDate} from '../utils/format';
import {useLang} from '../utils/i18n';
import {Button, Field, Message} from './FormControls';
import {LoadingOverlay} from './Loader';
import {useOnScrollEnd} from './PageShell';
import {SelectField} from './SelectField';

type Props = {
  token: string;
  shop: Shop;
  role: string;
};

type AuditView = 'list' | 'new';

const emptySummary: StockAuditSummary = {
  total_audits: 0,
  draft_count: 0,
  completed_count: 0,
};

export function StockAuditPanel({token, shop, role}: Props) {
  const {t} = useLang();
  const isOwner = role === 'owner';

  const [view, setView] = useState<AuditView>('list');
  const [filterFreq, setFilterFreq] = useState<StockAuditFrequency | 'all'>('all');
  const [audits, setAudits] = useState<StockAudit[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [totalAudits, setTotalAudits] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [summary, setSummary] = useState<StockAuditSummary>(emptySummary);

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [newFreq, setNewFreq] = useState<StockAuditFrequency>('daily');
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [notes, setNotes] = useState('');
  const [counts, setCounts] = useState<Record<number, string>>({});

  const [expandedAuditId, setExpandedAuditId] = useState<number | null>(null);
  const [itemsByAudit, setItemsByAudit] = useState<Record<number, StockAuditItem[]>>({});
  const [loadingAuditId, setLoadingAuditId] = useState<number | null>(null);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const categoryOptions = useMemo(
    () => [
      {label: t('All Categories', 'Tamam Qismein', 'تمام زمرے'), value: ''},
      ...categories.map(c => ({label: c.name, value: String(c.id)})),
    ],
    [categories, t],
  );

  const filteredProducts = useMemo(() => {
    if (!selectedCategoryId) {
      return products;
    }
    return products.filter(p => String(p.category_id || '') === selectedCategoryId);
  }, [products, selectedCategoryId]);

  const loadAudits = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await listStockAuditsApi(token, shop.id, {
        ...(filterFreq === 'all' ? {} : {frequency: filterFreq}),
        page: 1,
      });
      const paginated = response.data?.audits;
      setAudits(paginated?.data || []);
      setPage(paginated?.current_page || 1);
      setLastPage(paginated?.last_page || 1);
      setTotalAudits(paginated?.total || paginated?.data?.length || 0);
      setSummary(response.data?.summary || emptySummary);
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : t('Could not load stock audits.', 'Stock ginti load nahi ho saki.', 'اسٹاک گنتی لوڈ نہیں ہو سکی۔'));
    } finally {
      setLoading(false);
    }
  }, [filterFreq, shop.id, t, token]);

  const loadMoreAudits = useCallback(async () => {
    if (view !== 'list' || loadingMore || loading || page >= lastPage) {
      return;
    }

    setLoadingMore(true);
    setError('');
    try {
      const nextPage = page + 1;
      const response = await listStockAuditsApi(token, shop.id, {
        ...(filterFreq === 'all' ? {} : {frequency: filterFreq}),
        page: nextPage,
      });
      const paginated = response.data?.audits;
      const nextItems = paginated?.data || [];
      setAudits(prev => {
        const existingIds = new Set(prev.map(item => item.id));
        return [...prev, ...nextItems.filter(item => !existingIds.has(item.id))];
      });
      setPage(paginated?.current_page || nextPage);
      setLastPage(paginated?.last_page || lastPage);
      setTotalAudits(paginated?.total || totalAudits);
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : t('Could not load more audits.', 'Mazeed stock ginti load nahi ho saki.', 'مزید اسٹاک گنتی لوڈ نہیں ہو سکی۔'));
    } finally {
      setLoadingMore(false);
    }
  }, [filterFreq, lastPage, loading, loadingMore, page, shop.id, t, token, totalAudits, view]);

  useOnScrollEnd(loadMoreAudits);

  useEffect(() => {
    loadAudits();
  }, [loadAudits]);

  async function openNewAudit() {
    setError('');
    setMessage('');
    setNewFreq(filterFreq === 'all' ? 'daily' : filterFreq);
    setSelectedCategoryId('');
    setNotes('');
    setCounts({});
    setView('new');
    setLoading(true);

    try {
      const [productsRes, categoriesRes] = await Promise.all([
        listProductsApi(token, shop.id),
        listCategoriesApi(token, shop.id).catch(() => null),
      ]);
      const nextProducts = productsRes.data?.products.data || [];
      setProducts(nextProducts);
      if (categoriesRes?.data?.categories.data) {
        setCategories(categoriesRes.data.categories.data);
      }
      const initialCounts: Record<number, string> = {};
      nextProducts.forEach(p => {
        initialCounts[p.id] = String(p.stock_quantity ?? 0);
      });
      setCounts(initialCounts);
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Could not load products for audit.');
    } finally {
      setLoading(false);
    }
  }

  function setProductCount(productId: number, value: string) {
    setCounts(prev => ({...prev, [productId]: value}));
  }

  async function saveDraftAudit() {
    if (filteredProducts.length === 0) {
      setError('No products found in this selection to audit.');
      return;
    }

    const items: Array<{product_id: number; counted_quantity: number}> = [];
    for (const product of filteredProducts) {
      const raw = counts[product.id] ?? String(product.stock_quantity ?? 0);
      const parsed = Number(raw);
      if (raw.trim() === '' || !Number.isFinite(parsed) || parsed < 0) {
        setError(`Enter a valid physical count for ${product.name}.`);
        return;
      }
      items.push({
        product_id: product.id,
        counted_quantity: Math.round(parsed),
      });
    }

    setSaving(true);
    setError('');
    setMessage('');

    try {
      await createStockAuditApi(token, shop.id, {
        frequency: newFreq,
        audit_date: todayLocalDate(),
        category_id: selectedCategoryId ? Number(selectedCategoryId) : null,
        notes: notes.trim() || undefined,
        items,
      });
      setMessage(
        isOwner
          ? 'Draft audit saved. Tap "Approve & Finalize Stock" to update live stock.'
          : 'Draft audit saved. Waiting for Owner approval.',
      );
      setView('list');
      await loadAudits();
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Could not save draft audit.');
    } finally {
      setSaving(false);
    }
  }

  async function toggleAuditItems(audit: StockAudit) {
    if (expandedAuditId === audit.id) {
      setExpandedAuditId(null);
      return;
    }

    setExpandedAuditId(audit.id);
    if (itemsByAudit[audit.id]) {
      return;
    }

    setLoadingAuditId(audit.id);
    setError('');
    try {
      const res = await getStockAuditApi(token, shop.id, audit.id);
      setItemsByAudit(prev => ({...prev, [audit.id]: res.data?.audit.items || []}));
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Could not load audit items.');
    } finally {
      setLoadingAuditId(curr => (curr === audit.id ? null : curr));
    }
  }

  function confirmFinalize(audit: StockAudit) {
    Alert.alert(
      'Approve & Finalize Stock',
      `Finalize this ${audit.frequency} audit? Live product stock quantities will be updated for ${audit.variance_items} item(s).`,
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Finalize Stock',
          onPress: async () => {
            setSaving(true);
            setError('');
            setMessage('');
            try {
              await finalizeStockAuditApi(token, shop.id, audit.id);
              setMessage('Stock audit finalized and live stock updated.');
              setItemsByAudit(prev => {
                const copy = {...prev};
                delete copy[audit.id];
                return copy;
              });
              await loadAudits();
            } catch (exception) {
              setError(exception instanceof Error ? exception.message : 'Could not finalize audit.');
            } finally {
              setSaving(false);
            }
          },
        },
      ],
    );
  }

  function confirmDeleteDraft(audit: StockAudit) {
    Alert.alert('Delete Draft Audit', `Delete draft ${audit.frequency} audit from ${formatDisplayDate(audit.audit_date)}?`, [
      {text: 'Cancel', style: 'cancel'},
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setSaving(true);
          setError('');
          setMessage('');
          try {
            await deleteStockAuditApi(token, shop.id, audit.id);
            setMessage('Draft audit deleted.');
            await loadAudits();
          } catch (exception) {
            setError(exception instanceof Error ? exception.message : 'Could not delete draft.');
          } finally {
            setSaving(false);
          }
        },
      },
    ]);
  }

  return (
    <View style={styles.container}>
      {loading && audits.length === 0 && view === 'list' ? (
        <LoadingOverlay text={t('Loading audits', 'Stock ginti load ho rahi hai', 'اسٹاک گنتی لوڈ ہو رہی ہے')} />
      ) : null}
      {error ? <Message type="error" text={error} /> : null}
      {message ? <Message type="success" text={message} /> : null}

      {view === 'new' ? (
        <View style={styles.panel}>
          <View style={styles.rowBetween}>
            <View style={styles.formTitleWrap}>
              <Text style={styles.panelTitle}>{t('New Stock Audit', 'Nayi Stock Ginti', 'نئی اسٹاک گنتی')}</Text>
              <Text style={styles.shopBadge}>{t('Shop:', 'Dukaan:', 'دکان:')} {shop.name}</Text>
            </View>
            <Pressable onPress={() => setView('list')} style={styles.cancelBtn}>
              <Text style={styles.cancelText}>{t('Cancel', 'Mansookh', 'منسوخ کریں')}</Text>
            </Pressable>
          </View>

          <Text style={styles.fieldLabel}>{t('Audit Frequency', 'Ginti Ki Qism', 'گنتی کی نوعیت')}</Text>
          <View style={styles.freqRow}>
            {(['daily', 'weekly', 'monthly'] as const).map(freq => (
              <Pressable
                key={freq}
                onPress={() => setNewFreq(freq)}
                style={[styles.freqBtn, newFreq === freq && styles.freqBtnActive]}>
                <Text style={[styles.freqBtnText, newFreq === freq && styles.freqBtnTextActive]}>
                  {freq === 'daily'
                    ? t('Daily', 'Rozana', 'روزانہ')
                    : freq === 'weekly'
                    ? t('Weekly', 'Hafta Waar', 'ہفتہ وار')
                    : t('Monthly', 'Mahana', 'ماہانہ')}
                </Text>
              </Pressable>
            ))}
          </View>

          <SelectField
            label={t('Category Filter (Optional)', 'Qism Chunein (Ikhtiyari)', 'زمرہ فلٹر (اختیاری)')}
            value={selectedCategoryId}
            options={categoryOptions}
            onChange={setSelectedCategoryId}
            placeholder={t('All Categories', 'Tamam Qismein', 'تمام زمرے')}
          />

          <Field
            label={t('Audit Note (Optional)', 'Note (Ikhtiyari)', 'نوٹ (اختیاری)')}
            value={notes}
            onChangeText={setNotes}
            placeholder={t('e.g. Evening shelf count', 'Maslan shaam ki ginti', 'مثلاً شام کی گنتی')}
          />

          <Text style={styles.fieldLabel}>
            {t(`Count Physical Stock (${filteredProducts.length} items)`, `Asal Ginti (${filteredProducts.length} cheezein)`, `اصل گنتی (${filteredProducts.length} اشیاء)`)}
          </Text>
          {loading ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : filteredProducts.length === 0 ? (
            <Text style={styles.emptyText}>{t('No products available for this category.', 'Is qism mein koi cheez nahi.', 'اس زمرے میں کوئی چیز موجود نہیں۔')}</Text>
          ) : (
            <View style={styles.productList}>
              {filteredProducts.map(product => {
                const systemQty = Number(product.stock_quantity || 0);
                const rawCount = counts[product.id] ?? String(systemQty);
                const parsedCount = Number(rawCount);
                const valid = rawCount.trim() !== '' && Number.isFinite(parsedCount);
                const variance = valid ? Math.round(parsedCount) - systemQty : 0;

                return (
                  <View key={product.id} style={styles.countCard}>
                    <View style={styles.rowBetween}>
                      <View style={styles.titleCol}>
                        <Text style={styles.productName}>{product.name}</Text>
                        <Text style={styles.productMeta}>
                          {t('System Stock:', 'System Stock:', 'سسٹم اسٹاک:')} {systemQty}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.varBadge,
                          variance === 0
                            ? styles.varMatch
                            : variance < 0
                            ? styles.varShort
                            : styles.varOver,
                        ]}>
                        <Text
                          style={[
                            styles.varText,
                            variance === 0
                              ? styles.varMatchText
                              : variance < 0
                              ? styles.varShortText
                              : styles.varOverText,
                          ]}>
                          {variance === 0 ? t('Match', 'Barabar', 'برابر') : variance > 0 ? `+${variance}` : String(variance)}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.countInputRow}>
                      <Text style={styles.countLabel}>{t('Physical:', 'Asal Ginti:', 'اصل گنتی:')}</Text>
                      <TextInput
                        value={rawCount}
                        onChangeText={val => setProductCount(product.id, val)}
                        keyboardType="number-pad"
                        style={styles.countInput}
                        placeholder="0"
                        placeholderTextColor="#94A3B8"
                      />
                      <Pressable
                        onPress={() => setProductCount(product.id, String(systemQty))}
                        style={styles.matchBtn}>
                        <Text style={styles.matchBtnText}>{t('✓ Match', '✓ Barabar', '✓ برابر')}</Text>
                      </Pressable>
                    </View>
                  </View>
                );
              })}
            </View>
          )}

          <Button title={t('Save Draft Audit', 'Kacha Record Mehfooz Karein', 'ڈرافٹ محفوظ کریں')} onPress={saveDraftAudit} loading={saving} />
        </View>
      ) : (
        <>
          <Pressable onPress={openNewAudit} style={styles.addMainBtn}>
            <Text style={styles.addMainText}>{t('+ Start New Audit', '+ Nayi Stock Ginti', '+ نئی اسٹاک گنتی')}</Text>
          </Pressable>

          <View style={styles.freqRow}>
            {(['all', 'daily', 'weekly', 'monthly'] as const).map(freq => (
              <Pressable
                key={freq}
                onPress={() => setFilterFreq(freq)}
                style={[styles.freqBtn, filterFreq === freq && styles.freqBtnActive]}>
                <Text style={[styles.freqBtnText, filterFreq === freq && styles.freqBtnTextActive]}>
                  {freq === 'all'
                    ? t('All', 'Sab', 'سب')
                    : freq === 'daily'
                    ? t('Daily', 'Rozana', 'روزانہ')
                    : freq === 'weekly'
                    ? t('Weekly', 'Hafta Waar', 'ہفتہ وار')
                    : t('Monthly', 'Mahana', 'ماہانہ')}
                </Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.summaryRow}>
            <View style={[styles.summaryCard, styles.summaryAmber]}>
              <Text style={styles.summaryLabel}>{t('Drafts', 'Kacha', 'ڈرافٹ')}</Text>
              <Text style={styles.summaryValueAmber}>{String(summary.draft_count)}</Text>
            </View>
            <View style={[styles.summaryCard, styles.summaryGreen]}>
              <Text style={styles.summaryLabel}>{t('Completed', 'Mukammal', 'مکمل')}</Text>
              <Text style={styles.summaryValueGreen}>{String(summary.completed_count)}</Text>
            </View>
          </View>

          <View style={styles.panel}>
            <Text style={styles.panelTitle}>{t('Audit History', 'Stock Ginti Ka Record', 'اسٹاک گنتی کا ریکارڈ')}</Text>
            {audits.length === 0 ? (
              <Text style={styles.emptyText}>
                {t('No stock audits yet. Tap “+ Start New Audit” to count stock.', 'Abhi koi stock ginti nahi. Oopar "+ Nayi Stock Ginti" dabayein.', 'ابھی کوئی اسٹاک گنتی نہیں۔ اوپر "+ نئی اسٹاک گنتی" دبائیں۔')}
              </Text>
            ) : (
              audits.map(audit => {
                const isDraft = audit.status === 'draft';
                const expanded = expandedAuditId === audit.id;
                const items = itemsByAudit[audit.id] || [];
                const valNum = Number(audit.variance_value || 0);

                return (
                  <View key={audit.id} style={styles.auditCard}>
                    <View style={styles.rowBetween}>
                      <View style={styles.titleCol}>
                        <Text style={styles.auditTitle}>
                          {(audit.frequency === 'daily'
                            ? t('DAILY', 'ROZANA', 'روزانہ')
                            : audit.frequency === 'weekly'
                            ? t('WEEKLY', 'HAFTA WAAR', 'ہفتہ وار')
                            : t('MONTHLY', 'MAHANA', 'ماہانہ'))}{' '}
                          · {formatDisplayDate(audit.audit_date)}
                        </Text>
                        <Text style={styles.productMeta}>
                          {t('Matched:', 'Barabar:', 'برابر:')} {audit.matched_items} · {t('Variance:', 'Farq:', 'فرق:')} {audit.variance_items} / {audit.total_items}
                        </Text>
                      </View>
                      <View style={[styles.statusPill, isDraft ? styles.statusDraft : styles.statusDone]}>
                        <Text style={[styles.statusText, isDraft ? styles.statusDraftText : styles.statusDoneText]}>
                          {isDraft ? t('DRAFT', 'KACHA', 'ڈرافٹ') : t('COMPLETED', 'MUKAMMAL', 'مکمل')}
                        </Text>
                      </View>
                    </View>

                    <Text
                      style={[
                        styles.varianceLine,
                        valNum < 0 ? styles.varShortText : valNum > 0 ? styles.varOverText : styles.varMatchText,
                      ]}>
                      {t('Variance Value:', 'Farq Ki Qeemat:', 'فرق کی قیمت:')} {valNum > 0 ? `+${formatPKR(valNum)}` : formatPKR(valNum)}
                    </Text>

                    {audit.notes ? <Text style={styles.productMeta}>{t('Note:', 'Note:', 'نوٹ:')} {audit.notes}</Text> : null}

                    <View style={styles.auditActions}>
                      <Pressable onPress={() => toggleAuditItems(audit)} style={styles.secondaryBtn}>
                        <Text style={styles.secondaryBtnText}>
                          {expanded ? t('Hide Items', 'Cheezein Chhupayein', 'اشیاء چھپائیں') : t('View Items', 'Cheezein Dekhein', 'اشیاء دیکھیں')}
                        </Text>
                      </Pressable>
                      {isDraft && isOwner ? (
                        <>
                          <Pressable
                            onPress={() => confirmFinalize(audit)}
                            disabled={saving}
                            style={styles.finalizeBtn}>
                            <Text style={styles.finalizeBtnText}>{t('Approve & Finalize', 'Manzoor Karein', 'منظور کریں')}</Text>
                          </Pressable>
                          <Pressable
                            onPress={() => confirmDeleteDraft(audit)}
                            disabled={saving}
                            style={styles.deleteBtn}>
                            <Text style={styles.deleteBtnText}>{t('Delete', 'Mitayein', 'حذف')}</Text>
                          </Pressable>
                        </>
                      ) : isDraft ? (
                        <View style={styles.waitingBadge}>
                          <Text style={styles.waitingText}>{t('Waiting for Owner approval', 'Malik ki manzoori ka intezaar', 'مالک کی منظوری کا انتظار')}</Text>
                        </View>
                      ) : null}
                    </View>

                    {expanded ? (
                      <View style={styles.itemsWrap}>
                        {loadingAuditId === audit.id ? (
                          <ActivityIndicator size="small" color={colors.primary} />
                        ) : items.length === 0 ? (
                          <Text style={styles.emptyText}>{t('No items recorded.', 'Koi cheez darj nahi.', 'کوئی چیز درج نہیں۔')}</Text>
                        ) : (
                          items.map(item => (
                            <View key={item.id} style={styles.itemRow}>
                              <View style={styles.titleCol}>
                                <Text style={styles.itemName}>{item.product?.name || `Product #${item.product_id}`}</Text>
                                <Text style={styles.itemMeta}>
                                  {t('System', 'System', 'سسٹم')} {item.system_quantity} → {t('Counted', 'Ginti', 'گنتی')} {item.counted_quantity}
                                </Text>
                              </View>
                              <Text
                                style={[
                                  styles.itemDelta,
                                  item.variance_quantity === 0
                                    ? styles.varMatchText
                                    : item.variance_quantity < 0
                                    ? styles.varShortText
                                    : styles.varOverText,
                                ]}>
                                {item.variance_quantity === 0
                                  ? t('Match', 'Barabar', 'برابر')
                                  : item.variance_quantity > 0
                                  ? `+${item.variance_quantity}`
                                  : String(item.variance_quantity)}
                              </Text>
                            </View>
                          ))
                        )}
                      </View>
                    ) : null}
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
              <Text style={styles.paginationFooter}>
                {t(`Showing ${audits.length} of ${totalAudits}`, `${totalAudits} mein se ${audits.length} dikhaye ja rahe hain`, `${totalAudits} میں سے ${audits.length} دکھائے جا رہے ہیں`)}
              </Text>
            ) : null}
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
    minHeight: 200,
    position: 'relative',
  },
  addMainBtn: {
    minHeight: 42,
    borderRadius: 10,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addMainText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  freqRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 4,
  },
  freqBtn: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 9,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.border,
  },
  freqBtnActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  freqBtnText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '800',
  },
  freqBtnTextActive: {
    color: '#FFFFFF',
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 10,
  },
  summaryCard: {
    flex: 1,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
  },
  summaryAmber: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FCD34D',
  },
  summaryGreen: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  summaryLabel: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '800',
  },
  summaryValueAmber: {
    color: '#B45309',
    fontSize: 20,
    fontWeight: '900',
    marginTop: 4,
  },
  summaryValueGreen: {
    color: '#047857',
    fontSize: 20,
    fontWeight: '900',
    marginTop: 4,
  },
  panel: {
    borderRadius: 12,
    padding: 12,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 8,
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
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  titleCol: {
    flex: 1,
  },
  panelTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '900',
  },
  cancelBtn: {
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 6,
    backgroundColor: '#F1F5F9',
  },
  cancelText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '800',
  },
  fieldLabel: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '900',
    marginTop: 4,
  },
  emptyText: {
    color: colors.muted,
    lineHeight: 20,
  },
  productList: {
    gap: 8,
    marginBottom: 6,
  },
  countCard: {
    borderRadius: 12,
    padding: 11,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
    gap: 8,
  },
  productName: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '900',
  },
  productMeta: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 2,
  },
  varBadge: {
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderWidth: 1,
  },
  varMatch: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  varShort: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  varOver: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FCD34D',
  },
  varText: {
    fontSize: 11,
    fontWeight: '900',
  },
  varMatchText: {
    color: '#047857',
  },
  varShortText: {
    color: '#B91C1C',
  },
  varOverText: {
    color: '#B45309',
  },
  countInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  countLabel: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '800',
  },
  countInput: {
    flex: 1,
    minHeight: 40,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    color: colors.text,
    fontSize: 14,
    fontWeight: '800',
  },
  matchBtn: {
    minHeight: 40,
    borderRadius: 10,
    paddingHorizontal: 12,
    backgroundColor: colors.successSoft,
    borderWidth: 1,
    borderColor: '#A7F3D0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  matchBtnText: {
    color: colors.primaryDark,
    fontSize: 12,
    fontWeight: '900',
  },
  auditCard: {
    borderRadius: 14,
    padding: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
    gap: 6,
  },
  auditTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '900',
  },
  statusPill: {
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderWidth: 1,
  },
  statusDraft: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FCD34D',
  },
  statusDone: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  statusText: {
    fontSize: 10,
    fontWeight: '900',
  },
  statusDraftText: {
    color: '#B45309',
  },
  statusDoneText: {
    color: '#047857',
  },
  varianceLine: {
    fontSize: 13,
    fontWeight: '900',
  },
  auditActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  secondaryBtn: {
    borderRadius: 9,
    paddingHorizontal: 10,
    paddingVertical: 7,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.border,
  },
  secondaryBtnText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '800',
  },
  finalizeBtn: {
    borderRadius: 9,
    paddingHorizontal: 11,
    paddingVertical: 7,
    backgroundColor: colors.primary,
  },
  finalizeBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900',
  },
  deleteBtn: {
    borderRadius: 9,
    paddingHorizontal: 10,
    paddingVertical: 7,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  deleteBtnText: {
    color: '#B91C1C',
    fontSize: 12,
    fontWeight: '900',
  },
  waitingBadge: {
    borderRadius: 9,
    paddingHorizontal: 10,
    paddingVertical: 7,
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FCD34D',
  },
  waitingText: {
    color: '#B45309',
    fontSize: 11,
    fontWeight: '800',
  },
  itemsWrap: {
    marginTop: 6,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 6,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    borderRadius: 10,
    padding: 9,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.border,
  },
  itemName: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '800',
  },
  itemMeta: {
    color: colors.muted,
    fontSize: 11,
    marginTop: 2,
  },
  itemDelta: {
    fontSize: 12,
    fontWeight: '900',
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
  paginationFooter: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
    paddingVertical: 4,
  },
});
