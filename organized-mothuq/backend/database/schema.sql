-- =========================================================================
-- نظام موثوق (Mothuq) للإدارة المالية والتشغيلية
-- قاعدة البيانات: PostgreSQL / Supabase
-- تاريخ بداية التشغيل الرسمي: 2027-01-01
-- العملة: الريال اليمني (YER) | الرصيد النقدي الافتتاحي: 0
-- =========================================================================

-- تفعيل امتداد UUID
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. جدول المستخدم (مستخدم واحد فقط: مالك المشروع)
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL, -- مشفر عبر Argon2 أو bcrypt
    full_name TEXT NOT NULL DEFAULT 'مالك المشروع',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. إعدادات النظام العامة
CREATE TABLE user_settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    system_name TEXT NOT NULL DEFAULT 'موثوق',
    currency TEXT NOT NULL DEFAULT 'YER',
    go_live_date DATE NOT NULL DEFAULT '2027-01-01',
    opening_cash_balance NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    -- حدود التنبيه للمخزون الخام
    min_milk_kg NUMERIC(12, 4) NOT NULL DEFAULT 10.0000,
    min_large_cups NUMERIC(12, 2) NOT NULL DEFAULT 100.00,
    min_small_cups NUMERIC(12, 2) NOT NULL DEFAULT 200.00,
    -- إعدادات وحدات الشراء (الأكياس)
    milk_bag_weight_kg NUMERIC(10, 4) NOT NULL DEFAULT 25.0000,
    large_cup_bag_qty INT NOT NULL DEFAULT 200,
    small_cup_bag_qty INT NOT NULL DEFAULT 800,
    -- إعدادات التنبيهات
    inactivity_alert_days INT NOT NULL DEFAULT 3,
    obligation_alert_days_before INT NOT NULL DEFAULT 5,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. تاريخ تعديلات الإعدادات
CREATE TABLE settings_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    setting_key TEXT NOT NULL,
    old_value TEXT,
    new_value TEXT NOT NULL,
    changed_by UUID REFERENCES users(id),
    changed_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. المنتجات النهائية (شدة صغيرة / شدة كبيرة)
CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code TEXT UNIQUE NOT NULL, -- 'small' أو 'large'
    name_ar TEXT NOT NULL,     -- 'شدة صغيرة' أو 'شدة كبيرة'
    default_sale_price NUMERIC(15, 2) NOT NULL,
    -- معادلة الإنتاج المعتمدة:
    milk_per_batch_kg NUMERIC(10, 4) NOT NULL,     -- 2 كيلو
    bundles_per_batch INT NOT NULL,                -- 4 للصغير، 3 للكبير
    cups_per_bundle INT NOT NULL,                  -- 20 للصغير، 12 للكبير
    raw_cup_code TEXT NOT NULL,                    -- 'small_cup' للصغير، 'large_cup' للكبير
    worker_wage_per_bundle NUMERIC(15, 2) NOT NULL DEFAULT 1000.00,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- إدخال المنتجات الأساسية وفق المعادلات المعتمدة
INSERT INTO products (code, name_ar, default_sale_price, milk_per_batch_kg, bundles_per_batch, cups_per_bundle, raw_cup_code, worker_wage_per_bundle)
VALUES
('small', 'شدة صغيرة', 9000.00, 2.0000, 4, 20, 'small_cup', 1000.00),
('large', 'شدة كبيرة', 10000.00, 2.0000, 3, 12, 'large_cup', 1000.00)
ON CONFLICT (code) DO NOTHING;

-- 5. المواد الخام (المخزون)
CREATE TABLE inventory_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code TEXT UNIQUE NOT NULL, -- 'milk', 'large_cup', 'small_cup'
    name_ar TEXT NOT NULL,
    unit_name TEXT NOT NULL,   -- 'كيلو' أو 'علبة'
    current_qty NUMERIC(15, 6) NOT NULL DEFAULT 0.000000 CHECK (current_qty >= 0),
    weighted_avg_cost NUMERIC(15, 6) NOT NULL DEFAULT 0.000000,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

INSERT INTO inventory_items (code, name_ar, unit_name, current_qty, weighted_avg_cost)
VALUES
('milk', 'الحليب', 'كيلو', 0, 0),
('large_cup', 'العلب الكبيرة', 'علبة', 0, 0),
('small_cup', 'العلب الصغيرة', 'علبة', 0, 0)
ON CONFLICT (code) DO NOTHING;

-- 6. مخزون المنتجات النهائية
CREATE TABLE finished_goods_inventory (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_id UUID UNIQUE REFERENCES products(id),
    current_qty INT NOT NULL DEFAULT 0 CHECK (current_qty >= 0),
    weighted_avg_cost NUMERIC(15, 6) NOT NULL DEFAULT 0.000000,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

INSERT INTO finished_goods_inventory (product_id, current_qty, weighted_avg_cost)
SELECT id, 0, 0 FROM products
ON CONFLICT (product_id) DO NOTHING;

-- 7. الأرصدة الافتتاحية (مواد خام ومنتجات نهائية مع تمييز التكلفة الفعلية/التقديرية)
CREATE TABLE inventory_opening_balances (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    target_type TEXT NOT NULL CHECK (target_type IN ('raw_material', 'finished_good')),
    item_code TEXT NOT NULL, -- 'milk', 'large_cup', 'small_cup', 'small', 'large'
    qty NUMERIC(15, 6) NOT NULL CHECK (qty >= 0),
    unit_cost NUMERIC(15, 6) NOT NULL CHECK (unit_cost >= 0),
    cost_source_type TEXT NOT NULL CHECK (cost_source_type IN ('actual', 'estimated')),
    cost_source_note TEXT,
    effective_date DATE NOT NULL DEFAULT '2027-01-01',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. حركات المخزون الخام
CREATE TABLE inventory_transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    item_id UUID REFERENCES inventory_items(id),
    tx_type TEXT NOT NULL CHECK (tx_type IN ('opening', 'purchase', 'production_consume', 'adjustment', 'void_reversal')),
    qty_change NUMERIC(15, 6) NOT NULL, -- موجب للإضافة، سالب للخصم
    unit_cost NUMERIC(15, 6) NOT NULL,
    reference_id UUID,
    reference_type TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. حركات المنتجات النهائية
CREATE TABLE finished_goods_transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_id UUID REFERENCES products(id),
    tx_type TEXT NOT NULL CHECK (tx_type IN ('opening', 'production_add', 'sale_deduct', 'adjustment', 'void_reversal')),
    qty_change INT NOT NULL,
    unit_cost NUMERIC(15, 6) NOT NULL,
    reference_id UUID,
    reference_type TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 10. المشتريات (نقدية فقط، مواد مخزون)
CREATE TABLE purchases (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    item_id UUID REFERENCES inventory_items(id),
    bags_count NUMERIC(10, 2) NOT NULL CHECK (bags_count > 0),
    qty_per_bag NUMERIC(10, 4) NOT NULL,
    total_qty NUMERIC(15, 6) NOT NULL,
    price_per_bag NUMERIC(15, 2) NOT NULL CHECK (price_per_bag > 0),
    total_amount NUMERIC(15, 2) NOT NULL,
    supplier_name TEXT,
    purchase_date DATE NOT NULL,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'voided')),
    void_reason TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 11. العامل (أسامة)
CREATE TABLE workers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT UNIQUE NOT NULL,
    default_wage_per_bundle NUMERIC(15, 2) NOT NULL DEFAULT 1000.00,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

INSERT INTO workers (name, default_wage_per_bundle)
VALUES ('أسامة', 1000.00)
ON CONFLICT (name) DO NOTHING;

-- 12. الإنتاج (مع حفظ Snapshot للإعدادات وقت التنفيذ)
CREATE TABLE production_batches (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_id UUID REFERENCES products(id),
    worker_id UUID REFERENCES workers(id),
    bundles_produced INT NOT NULL CHECK (bundles_produced > 0),
    -- Snapshot لقيم المعادلة وقت العملية
    milk_per_bundle_snapshot NUMERIC(10, 6) NOT NULL,
    cups_per_bundle_snapshot INT NOT NULL,
    wage_per_bundle_snapshot NUMERIC(15, 2) NOT NULL,
    -- الكميات والتكاليف المحسوبة
    milk_consumed_kg NUMERIC(15, 6) NOT NULL,
    cups_consumed INT NOT NULL,
    raw_materials_cost NUMERIC(15, 2) NOT NULL,
    worker_wage_total NUMERIC(15, 2) NOT NULL,
    total_production_cost NUMERIC(15, 2) NOT NULL,
    unit_production_cost NUMERIC(15, 6) NOT NULL,
    production_date DATE NOT NULL,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'voided')),
    void_reason TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 13. مستحقات العامل
CREATE TABLE worker_earnings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    worker_id UUID REFERENCES workers(id),
    production_batch_id UUID REFERENCES production_batches(id),
    bundles_count INT NOT NULL,
    amount NUMERIC(15, 2) NOT NULL,
    earning_date DATE NOT NULL,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'voided')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 14. سداد أجور العامل
CREATE TABLE worker_payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    worker_id UUID REFERENCES workers(id),
    amount NUMERIC(15, 2) NOT NULL CHECK (amount > 0),
    payment_date DATE NOT NULL,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'voided')),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 15. المبيعات (نقدية فقط)
CREATE TABLE sales (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_id UUID REFERENCES products(id),
    bundles_sold INT NOT NULL CHECK (bundles_sold > 0),
    unit_sale_price NUMERIC(15, 2) NOT NULL CHECK (unit_sale_price >= 0),
    total_revenue NUMERIC(15, 2) NOT NULL,
    unit_cogs NUMERIC(15, 6) NOT NULL, -- تكلفة البضاعة المباعة للشدة وقت البيع
    total_cogs NUMERIC(15, 2) NOT NULL,
    sale_date DATE NOT NULL,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'voided')),
    void_reason TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 16. تصنيفات المصروفات التشغيلية العامة (لا تشمل الحليب والعلب)
CREATE TABLE expense_categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name_ar TEXT UNIQUE NOT NULL,
    category_type TEXT NOT NULL CHECK (category_type IN ('fixed', 'periodic', 'operational')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

INSERT INTO expense_categories (name_ar, category_type) VALUES
('الإيجار', 'fixed'),
('الكهرباء', 'periodic'),
('الماء', 'periodic'),
('الغاز', 'operational'),
('الأكياس البلاستيكية', 'operational'),
('البهارات', 'operational'),
('مصروفات أخرى', 'operational')
ON CONFLICT (name_ar) DO NOTHING;

-- 17. المصروفات التشغيلية العامة
CREATE TABLE expenses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    category_id UUID REFERENCES expense_categories(id),
    title TEXT NOT NULL,
    qty NUMERIC(10, 2) DEFAULT 1,
    unit_price NUMERIC(15, 2) NOT NULL,
    total_amount NUMERIC(15, 2) NOT NULL,
    expense_date DATE NOT NULL,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'voided')),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 18. الالتزامات الدورية
CREATE TABLE recurring_obligations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name_ar TEXT NOT NULL, -- الإيجار / الكهرباء / الماء
    amount NUMERIC(15, 2) NOT NULL,
    cycle_months INT NOT NULL, -- 1 للإيجار، 3 للكهرباء والماء
    next_due_date DATE NOT NULL,
    alert_days_before INT NOT NULL DEFAULT 5,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid')),
    notes TEXT,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 19. حركات النقدية (Cash Ledger)
CREATE TABLE cash_transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    direction TEXT NOT NULL CHECK (direction IN ('in', 'out')),
    amount NUMERIC(15, 2) NOT NULL CHECK (amount > 0),
    tx_source TEXT NOT NULL, -- 'sale', 'purchase', 'expense', 'worker_payment', 'void_reversal'
    reference_id UUID,
    tx_date DATE NOT NULL,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 20. التنبيهات والإشعارات
CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    notif_type TEXT NOT NULL, -- 'inactivity', 'low_stock', 'obligation_due', 'worker_due'
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    dedup_key TEXT, -- لمنع تكرار نفس التنبيه
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 21. سجل العمليات والتدقيق (Audit Log)
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_type TEXT NOT NULL,
    entity_id UUID,
    action TEXT NOT NULL, -- 'create', 'update', 'void', 'login'
    amount NUMERIC(15, 2),
    details JSONB,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 22. المرفقات والصور
CREATE TABLE attachments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_type TEXT NOT NULL,
    entity_id UUID NOT NULL,
    file_url TEXT NOT NULL,
    file_name TEXT,
    uploaded_at TIMESTAMPTZ DEFAULT NOW()
);

-- 23. سجل النسخ الاحتياطي
CREATE TABLE backup_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    backup_type TEXT NOT NULL, -- 'scheduled', 'manual'
    status TEXT NOT NULL,      -- 'success', 'failed'
    storage_path TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- تفعيل سياسات الحماية RLS على الجداول الحساسة
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE production_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE cash_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
