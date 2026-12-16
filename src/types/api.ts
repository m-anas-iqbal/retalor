export type ApiResponse<T> = {
  success: boolean;
  message: string;
  data?: T;
  errors?: Record<string, unknown>;
};

export type Paginated<T> = {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
};

export type UploadAsset = {
  uri: string;
  type: string;
  fileName: string;
};

export type ShopMembership = {
  role?: 'owner' | 'manager' | 'staff' | null;
  status?: 'active' | 'inactive' | null;
};

export type CsvPreviewPayload = {
  file_name: string;
  csv_content: string;
  total_rows?: number;
};

export type ProductImportResult = {
  created_count: number;
  updated_count: number;
  failed_count: number;
  errors: Array<{
    row: number;
    message: string;
  }>;
};

export type ShopType = {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  global_categories_count?: number;
  global_products_count?: number;
};

export type CatalogSyncResult = {
  categories_created: number;
  products_created: number;
  products_skipped: number;
};

export type Shop = {
  id: number;
  owner_user_id: number;
  shop_type_id?: number | null;
  name: string;
  slug: string;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  city?: string | null;
  status: string;
  pivot?: ShopMembership;
};

export type ShopQuota = {
  max_shops: number | null;
  used_shops: number;
  remaining_shops: number | null;
};

export type InvestorProfileSummary = {
  id: number;
  shop_id: number;
  shop?: {
    id: number;
    name: string;
    slug: string;
  } | null;
};

export type User = {
  id: number;
  name: string;
  email: string;
  shops?: Shop[];
  investor_profiles?: InvestorProfileSummary[];
};

export type Employee = {
  id: number;
  name: string;
  email: string;
  is_owner: boolean;
  pivot?: ShopMembership;
};

export type EmployeeSummary = {
  total_users: number;
  active_users: number;
  seat_limit?: number | null;
  seats_remaining?: number | null;
};

export type ExpenseType = {
  id: number;
  shop_id: number;
  name: string;
  slug: string;
  status: string;
};

export type Expense = {
  id: number;
  shop_id: number;
  expense_type_id?: number | null;
  user_id?: number | null;
  amount: string;
  expense_date: string;
  description?: string | null;
  type?: ExpenseType | null;
  user?: Pick<User, 'id' | 'name' | 'email'> | null;
};

export type ExpenseSummary = {
  today_total: number;
  month_total: number;
  overall_total: number;
  total_entries: number;
};

export type Sale = {
  id: number;
  shop_id: number;
  user_id?: number | null;
  sale_date: string;
  start_date?: string | null;
  end_date?: string | null;
  start_time?: string | null;
  end_time?: string | null;
  sales: string;
  user?: Pick<User, 'id' | 'name' | 'email'> | null;
};

export type Supplier = {
  id: number;
  shop_id: number;
  name: string;
  company?: string | null;
  phone?: string | null;
  address?: string | null;
  opening_balance: string;
  current_balance: string;
  status: string;
};

export type SupplierSummary = {
  total_suppliers: number;
  total_payable: number;
};

export type SupplierTransaction = {
  id: number;
  shop_id: number;
  supplier_id: number;
  purchase_id?: number | null;
  user_id?: number | null;
  type: 'purchase' | 'payment';
  amount: string;
  balance_after: string;
  transaction_date: string;
  note?: string | null;
  user?: Pick<User, 'id' | 'name' | 'email'> | null;
};

export type Purchase = {
  id: number;
  shop_id: number;
  supplier_id?: number | null;
  user_id?: number | null;
  start_date: string;
  end_date: string;
  start_time?: string | null;
  end_time?: string | null;
  amount: string;
  paid_amount: string;
  payment_status: 'cash' | 'credit' | 'partial';
  description?: string | null;
  slip_path?: string | null;
  slip_url?: string | null;
  supplier?: Pick<Supplier, 'id' | 'name' | 'company' | 'phone'> | null;
  user?: Pick<User, 'id' | 'name' | 'email'> | null;
};

export type PurchaseSummary = {
  today_total: number;
  month_total: number;
  filtered_total: number;
  credit_due: number;
  total_entries: number;
};

export type Customer = {
  id: number;
  shop_id: number;
  name: string;
  phone?: string | null;
  address?: string | null;
  opening_balance: string;
  current_balance: string;
  status: string;
};

export type CustomerSummary = {
  total_customers: number;
  total_receivable: number;
};

export type CustomerTransaction = {
  id: number;
  shop_id: number;
  customer_id: number;
  user_id?: number | null;
  type: 'debit' | 'credit';
  amount: string;
  balance_after: string;
  transaction_date: string;
  note?: string | null;
  user?: Pick<User, 'id' | 'name' | 'email'> | null;
};

export type SaleSummary = {
  today_total: number;
  month_total: number;
  overall_total: number;
  filtered_total?: number;
  total_entries: number;
};

export type Plan = {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  price: string;
  duration_days: number;
  duration_label?: string | null;
  is_trial?: boolean;
  is_one_time?: boolean;
  max_shops: number;
  max_users: number;
  max_investors?: number;
  allow_investor_view?: boolean;
  is_active: boolean;
};

export type SubscriptionPayment = {
  id: number;
  subscription_id?: number;
  payment_method: 'cash' | 'ibft';
  status: 'pending' | 'approved' | 'rejected';
  amount: string;
  reference_no?: string | null;
  screenshot_file?: string | null;
  screenshot_url?: string | null;
  notes?: string | null;
  admin_note?: string | null;
  reviewed_at?: string | null;
};

export type Subscription = {
  id: number;
  shop_id: number;
  plan_id: number;
  plan: Plan;
  status: 'pending' | 'trial' | 'active' | 'expired' | 'cancelled';
  price: string;
  starts_at?: string | null;
  ends_at?: string | null;
  trial_ends_at?: string | null;
  subscribed_at?: string | null;
  notes?: string | null;
  payments?: SubscriptionPayment[];
};

export type Category = {
  id: number;
  shop_id: number;
  name: string;
  slug: string;
  status: string;
};

export type Product = {
  id: number;
  shop_id: number;
  category_id?: number | null;
  category?: Category | null;
  name: string;
  slug: string;
  sku?: string | null;
  description?: string | null;
  purchase_price: string;
  sale_price: string;
  stock_quantity: number;
  last_purchase_price?: string | null;
  last_sale_price?: string | null;
  last_stock_quantity?: number | null;
  status: string;
};

export type ProductStockLog = {
  id: number;
  product_id: number;
  type: string;
  previous_stock_quantity: number;
  new_stock_quantity: number;
  quantity_delta: number;
  previous_purchase_price?: string | null;
  new_purchase_price?: string | null;
  previous_sale_price?: string | null;
  new_sale_price?: string | null;
  note?: string | null;
  user?: Pick<User, 'id' | 'name' | 'email'> | null;
};

export type ProductReportSummary = {
  total_products: number;
  total_stock_quantity: number;
  total_purchase_value: number;
  total_sale_value: number;
  low_stock_products: number;
};

export type StockAuditFrequency = 'daily' | 'weekly' | 'monthly';

export type StockAuditItem = {
  id: number;
  stock_audit_id: number;
  product_id: number;
  system_quantity: number;
  counted_quantity: number;
  variance_quantity: number;
  unit_cost: string;
  variance_value: string;
  note?: string | null;
  product?: Pick<Product, 'id' | 'name' | 'sku' | 'stock_quantity' | 'purchase_price'> | null;
};

export type StockAudit = {
  id: number;
  shop_id: number;
  created_by_user_id?: number | null;
  finalized_by_user_id?: number | null;
  frequency: StockAuditFrequency;
  audit_date: string;
  category_id?: number | null;
  status: 'draft' | 'completed';
  total_items: number;
  matched_items: number;
  variance_items: number;
  variance_value: string;
  notes?: string | null;
  completed_at?: string | null;
  items?: StockAuditItem[];
  created_by?: Pick<User, 'id' | 'name' | 'email'> | null;
  finalized_by?: Pick<User, 'id' | 'name' | 'email'> | null;
  category?: Pick<Category, 'id' | 'name'> | null;
};

export type StockAuditSummary = {
  total_audits: number;
  draft_count: number;
  completed_count: number;
  last_daily_at?: string | null;
  last_weekly_at?: string | null;
  last_monthly_at?: string | null;
};

export type Investor = {
  id: number;
  shop_id: number;
  user_id?: number | null;
  name: string;
  email?: string | null;
  payout_type: 'percentage' | 'fixed_amount';
  payout_value: string;
  status: 'active' | 'inactive';
  notes?: string | null;
  user?: Pick<User, 'id' | 'name' | 'email'> | null;
};

export type InvestorDailyEarning = {
  id: number;
  shop_id: number;
  shop_investor_id: number;
  generated_by_user_id?: number | null;
  report_date: string;
  total_sales: string;
  operating_expenses: string;
  investor_expenses: string;
  profit_before_investor_payout: string;
  total_expenses: string;
  net_profit: string;
  payout_type: 'percentage' | 'fixed_amount';
  payout_value: string;
  payout_amount: string;
  status: 'generated' | 'paid';
  notes?: string | null;
  investor?: Investor | null;
  generated_by?: Pick<User, 'id' | 'name' | 'email'> | null;
};

export type InvestorSummary = {
  total_investors: number;
  investor_limit: number | null;
  investors_remaining: number | null;
  allow_investor_view: boolean;
};

export type InvestorPortalInvestment = {
  id: number;
  shop_id: number;
  shop_name: string;
  payout_type: 'percentage' | 'fixed_amount';
  payout_value: string;
  total_payout: number;
  reports_count: number;
};

export type InvestorPortalDashboard = {
  investments: InvestorPortalInvestment[];
  recent_reports: InvestorDailyEarning[];
};

export type InvestorReportSummary = {
  total_reports: number;
  total_sales: number;
  operating_expenses: number;
  investor_expenses: number;
  profit_before_investor_payout: number;
  total_expenses: number;
  total_net_profit: number;
  total_payout: number;
};

export type DashboardSummary = {
  today_sales: number;
  today_expenses: number;
  today_net: number;
  today_purchases?: number;
  month_sales: number;
  month_expenses: number;
  month_purchases?: number;
  customer_receivable?: number;
  supplier_payable?: number;
  draft_audits_count?: number;
  shop_type_name?: string | null;
  low_stock_count: number;
  total_products: number;
  subscription?: {
    status: string;
    plan_name?: string | null;
    ends_at?: string | null;
    days_remaining?: number | null;
  } | null;
};

export type AuthPayload = {
  token_type: 'Bearer';
  access_token: string;
  user: User;
};

export type ShopRegistrationPayload = {
  token_type: 'Bearer';
  access_token: string;
  owner: User;
  shop: Shop;
  subscription: Subscription;
  payment: SubscriptionPayment | null;
};