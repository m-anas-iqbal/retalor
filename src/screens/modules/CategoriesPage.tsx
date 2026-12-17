import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {Pressable, StyleSheet, Text, View, type NativeScrollEvent, type NativeSyntheticEvent} from 'react-native';
import {createCategoryApi, listCategoriesApi, updateCategoryApi} from '../../api/products';
import {Button, Field, Message} from '../../components/FormControls';
import {PageShell} from '../../components/PageShell';
import {ShopRequiredCard} from '../../components/ShopRequiredCard';
import {SelectField} from '../../components/SelectField';
import {colors} from '../../theme/theme';
import type {Category, Shop} from '../../types/api';
import {useLang} from '../../utils/i18n';

type Props = {
  token: string;
  shop?: Shop;
};

type CategoryView = 'list' | 'form';

const PAGE_SIZE = 5;

function isCloseToBottom(event: NativeSyntheticEvent<NativeScrollEvent>) {
  const {layoutMeasurement, contentOffset, contentSize} = event.nativeEvent;
  return layoutMeasurement.height + contentOffset.y >= contentSize.height - 80;
}

export function CategoriesPage({token, shop}: Props) {
  const {t} = useLang();
  const [view, setView] = useState<CategoryView>('list');
  const [categories, setCategories] = useState<Category[]>([]);
  const [visibleCategoryCount, setVisibleCategoryCount] = useState(PAGE_SIZE);
  const [editingCategoryId, setEditingCategoryId] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [status, setStatus] = useState('active');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const statusOptions = useMemo(
    () => [
      {label: t('Active', 'Chalu'), value: 'active'},
      {label: t('Inactive', 'Band'), value: 'inactive'},
    ],
    [t],
  );

  const refresh = useCallback(async () => {
    if (!shop) {
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await listCategoriesApi(token, shop.id);
      setCategories(response.data?.categories.data || []);
      setVisibleCategoryCount(PAGE_SIZE);
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Categories load failed.');
    } finally {
      setLoading(false);
    }
  }, [shop, token]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  function clearForm() {
    setEditingCategoryId(null);
    setName('');
    setSlug('');
    setStatus('active');
  }

  function openAddForm() {
    clearForm();
    setError('');
    setMessage('');
    setView('form');
  }

  function openEditForm(category: Category) {
    setEditingCategoryId(category.id);
    setName(category.name);
    setSlug(category.slug);
    setStatus(category.status || 'active');
    setError('');
    setMessage('');
    setView('form');
  }

  function backToList() {
    clearForm();
    setView('list');
  }

  function handleCategoryScroll(event: NativeSyntheticEvent<NativeScrollEvent>) {
    if (view !== 'list' || !isCloseToBottom(event)) {
      return;
    }

    setVisibleCategoryCount(current => Math.min(current + PAGE_SIZE, categories.length));
  }

  async function saveCategory() {
    if (!shop) {
      return;
    }

    setLoading(true);
    setError('');
    setMessage('');

    try {
      const payload = {name: name.trim(), slug: slug.trim() || undefined, status};

      if (editingCategoryId) {
        await updateCategoryApi(token, shop.id, editingCategoryId, payload);
        setMessage(t('Category updated.', 'Category update ho gayi.'));
      } else {
        await createCategoryApi(token, shop.id, payload);
        setMessage(t('Category added.', 'Nayi category shaamil ho gayi.'));
      }

      clearForm();
      setView('list');
      await refresh();
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : t('Category save failed.', 'Category save nahi ho saki.'));
    } finally {
      setLoading(false);
    }
  }

  if (!shop) {
    return (
      <PageShell title={t('Categories', 'Categories')} copy={t('Manage product categories.', 'Items ki categories manage karein.')}>
        <ShopRequiredCard />
      </PageShell>
    );
  }

  return (
    <PageShell
      title={t('Categories', 'Categories')}
      copy={view === 'form' ? t('Add or edit a category.', 'Category banayein ya tabdeel karein.') : t('Manage product categories.', 'Items ki categories manage karein.')}
      onScroll={view === 'list' ? handleCategoryScroll : undefined}
      scrollEventThrottle={16}>
      {error ? <Message type="error" text={error} /> : null}
      {message ? <Message type="success" text={message} /> : null}

      {view === 'form' ? (
        <CategoryForm
          editing={Boolean(editingCategoryId)}
          loading={loading}
          name={name}
          slug={slug}
          status={status}
          statusOptions={statusOptions}
          onBack={backToList}
          onSave={saveCategory}
          setName={setName}
          setSlug={setSlug}
          setStatus={setStatus}
        />
      ) : (
        <CategoryList
          categories={categories.slice(0, visibleCategoryCount)}
          totalCategories={categories.length}
          visibleCategoryCount={visibleCategoryCount}
          loading={loading}
          onAdd={openAddForm}
          onEdit={openEditForm}
          onRefresh={refresh}
        />
      )}
    </PageShell>
  );
}

type CategoryFormProps = {
  editing: boolean;
  loading: boolean;
  name: string;
  slug: string;
  status: string;
  statusOptions: Array<{label: string; value: string}>;
  onBack: () => void;
  onSave: () => void;
  setName: (value: string) => void;
  setSlug: (value: string) => void;
  setStatus: (value: string) => void;
};

function CategoryForm({
  editing,
  loading,
  name,
  status,
  statusOptions,
  onBack,
  onSave,
  setName,
  setStatus,
}: CategoryFormProps) {
  const {t} = useLang();

  return (
    <View style={styles.panel}>
      <View style={styles.panelHeaderRow}>
        <Text style={styles.panelTitle}>{editing ? t('Edit Category', 'Category Tabdeel Karein') : t('Add Category', '+ Nayi Category')}</Text>
        <Pressable onPress={onBack} style={styles.linkButton}>
          <Text style={styles.linkText}>{t('Back', 'Wapas')}</Text>
        </Pressable>
      </View>
      <Field label={t('Category Name', 'Category ka Naam')} value={name} onChangeText={setName} placeholder={t('e.g. Beverages', 'Maslan Cold Drinks')} />
      <SelectField label={t('Status', 'Haalat')} value={status} options={statusOptions} onChange={setStatus} />
      <Button title={editing ? t('Update Category', 'Category Update Karein') : t('Save Category', 'Category Save Karein')} onPress={onSave} loading={loading} />
    </View>
  );
}

function CategoryList({
  categories,
  totalCategories,
  visibleCategoryCount,
  loading,
  onAdd,
  onEdit,
  onRefresh,
}: {
  categories: Category[];
  totalCategories: number;
  visibleCategoryCount: number;
  loading: boolean;
  onAdd: () => void;
  onEdit: (category: Category) => void;
  onRefresh: () => void;
}) {
  const {t} = useLang();

  return (
    <View style={styles.panel}>
      <View style={styles.panelHeaderRow}>
        <Text style={styles.panelTitle}>{t('Category List', 'Categories ki Fehrist')}</Text>
        <View style={styles.headerActions}>
          <Pressable onPress={onRefresh} disabled={loading} style={[styles.linkButton, loading && styles.disabledLink]}>
            <Text style={styles.linkText}>{t('Refresh', 'Refresh')}</Text>
          </Pressable>
          <Pressable onPress={onAdd} style={styles.primarySmallButton}>
            <Text style={styles.primarySmallText}>{t('+ Add', '+ Nayi')}</Text>
          </Pressable>
        </View>
      </View>

      {categories.length === 0 ? (
        <Text style={styles.emptyText}>{t('No categories yet.', 'Abhi koi category nahi bani.')}</Text>
      ) : (
        categories.map(category => (
          <View key={category.id} style={styles.listItem}>
            <View style={styles.listItemBody}>
              <Text style={styles.listItemTitle}>{category.name}</Text>
              <Text style={styles.listItemMeta}>
                {t('Status', 'Haalat')}: {category.status === 'active' ? t('Active', 'Chalu') : t('Inactive', 'Band')}
              </Text>
            </View>
            <Pressable onPress={() => onEdit(category)} style={styles.actionButton}>
              <Text style={styles.actionText}>{t('Edit', 'Tabdeel')}</Text>
            </Pressable>
          </View>
        ))
      )}
      {totalCategories > PAGE_SIZE ? (
        <Text style={styles.paginationText}>
          {t(`Showing ${Math.min(visibleCategoryCount, totalCategories)} of ${totalCategories}`, `${Math.min(visibleCategoryCount, totalCategories)} / ${totalCategories} dikha raha hai`)}
        </Text>
      ) : null}
    </View>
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
  panelTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '900',
    marginBottom: 10,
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
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    borderRadius: 14,
    padding: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 10,
  },
  listItemBody: {
    flex: 1,
  },
  listItemTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '900',
  },
  listItemMeta: {
    color: colors.muted,
    marginTop: 4,
    lineHeight: 18,
  },
  actionButton: {
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: colors.successSoft,
  },
  actionText: {
    color: colors.primary,
    fontWeight: '900',
  },
});