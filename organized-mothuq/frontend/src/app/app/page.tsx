"use client";

import React, { useState } from "react";

type Role = "admin" | "osama";
type TxType = "income" | "expense";

interface Transaction {
    id: string;
    type: TxType;
    category: string;
    customLabel?: string;
    amount: number;
    date: string;
}

interface ProductionEntry {
    id: string;
    itemName: string;
    quantity: number;
    unitRate: number;
    date: string;
}

interface DamageEntry {
    id: string;
    itemName: string;
    quantity: number;
    reason: string;
    date: string;
}

const DATE_EDIT_PASSCODE = "2027";

export default function MothuqPage() {
    const [role, setRole] = useState<Role>("admin");
    const [activeTab, setActiveTab] = useState<"transactions" | "production" | "damages">("transactions");

    const [transactions, setTransactions] = useState<Transaction[]>([
        { id: "1", type: "income", category: "مبيعات", amount: 1500, date: "2026-12-24" },
        { id: "2", type: "expense", category: "تشغيل", amount: 400, date: "2026-12-24" },
    ]);

    const [production, setProduction] = useState<ProductionEntry[]>([
        { id: "p1", itemName: "إنتاج حليب طازج", quantity: 100, unitRate: 5, date: "2026-12-24" },
    ]);

    const [damages, setDamages] = useState<DamageEntry[]>([
        { id: "d1", itemName: "حليب", quantity: 6, reason: "انتهاء الصلاحية", date: "2026-12-24" },
        { id: "d2", itemName: "علب", quantity: 12, reason: "تلف أثناء النقل", date: "2026-12-24" },
    ]);

    const [txType, setTxType] = useState<TxType>("expense");
    const [txCategory, setTxCategory] = useState<string>("مصروف آخر");
    const [customExpenseName, setCustomExpenseName] = useState<string>("");
    const [txAmount, setTxAmount] = useState<string>("");
    const [txDate, setTxDate] = useState<string>("2026-12-24");

    const [editingTxId, setEditingTxId] = useState<string | null>(null);
    const [newDateValue, setNewDateValue] = useState<string>("");
    const [passcodeInput, setPasscodeInput] = useState<string>("");
    const [passcodeError, setPasscodeError] = useState<string>("");

    const [prodItem, setProdItem] = useState<string>("");
    const [prodQty, setProdQty] = useState<string>("");
    const [prodRate, setProdRate] = useState<string>("5");
    const [prodDate, setProdDate] = useState<string>("2026-12-24");

    const [dmgItem, setDmgItem] = useState<string>("حليب");
    const [customDmgItem, setCustomDmgItem] = useState<string>("");
    const [dmgQty, setDmgQty] = useState<string>("");
    const [dmgReason, setDmgReason] = useState<string>("");
    const [dmgDate, setDmgDate] = useState<string>("2026-12-24");

    const osamaDues = production.reduce((sum, entry) => sum + entry.quantity * entry.unitRate, 0);

    const handleAddTransaction = (e: React.FormEvent) => {
        e.preventDefault();
        const numericAmount = parseFloat(txAmount);
        if (!numericAmount || numericAmount <= 0) return;

        const finalCategory =
            txType === "expense" && txCategory === "مصروف آخر"
                ? customExpenseName.trim() || "مصروف آخر"
                : txCategory;

        const newTx: Transaction = {
            id: Date.now().toString(),
            type: txType,
            category: finalCategory,
            customLabel: txType === "expense" && txCategory === "مصروف آخر" ? customExpenseName.trim() : undefined,
            amount: numericAmount,
            date: txDate,
        };

        setTransactions((prev) => [newTx, ...prev]);
        setTxAmount("");
        setCustomExpenseName("");
    };

    const handleSaveEditedDate = (txId: string) => {
        if (passcodeInput !== DATE_EDIT_PASSCODE) {
            setPasscodeError("رمز المرور غير صحيح.");
            return;
        }
        if (!newDateValue) return;

        setTransactions((prev) =>
            prev.map((item) => (item.id === txId ? { ...item, date: newDateValue } : item))
        );
        setEditingTxId(null);
        setPasscodeInput("");
        setNewDateValue("");
        setPasscodeError("");
    };

    const handleAddProduction = (e: React.FormEvent) => {
        e.preventDefault();
        const qty = parseFloat(prodQty);
        const rate = parseFloat(prodRate) || 0;
        if (!prodItem.trim() || !qty || qty <= 0) return;

        const entry: ProductionEntry = {
            id: Date.now().toString(),
            itemName: prodItem.trim(),
            quantity: qty,
            unitRate: rate,
            date: prodDate,
        };

        setProduction((prev) => [entry, ...prev]);
        setProdItem("");
        setProdQty("");
    };

    const handleAddDamage = (e: React.FormEvent) => {
        e.preventDefault();
        const qty = parseFloat(dmgQty);
        const finalItem = dmgItem === "أخرى" ? customDmgItem.trim() || "صنف تالف" : dmgItem;
        if (!qty || qty <= 0) return;

        const entry: DamageEntry = {
            id: Date.now().toString(),
            itemName: finalItem,
            quantity: qty,
            reason: dmgReason.trim() || "تالف",
            date: dmgDate,
        };

        setDamages((prev) => [entry, ...prev]);
        setDmgQty("");
        setCustomDmgItem("");
        setDmgReason("");
    };

    return (
        <div dir="rtl" className="min-h-screen bg-slate-50 text-slate-900 p-6">
            <div className="max-w-5xl mx-auto space-y-6">
                <header className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 shadow-sm">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900">نظام موثوق</h1>
                        <p className="text-sm text-slate-500">إدارة الإيرادات والمصروفات والإنتاج والتوالف</p>
                    </div>

                    <div className="flex items-center gap-2">
                        <span className="text-sm text-slate-600">المستخدم الحالي:</span>
                        <button
                            type="button"
                            onClick={() => {
                                setRole("admin");
                                setActiveTab("transactions");
                            }}
                            className={`px-3 py-1.5 rounded-lg text-sm font-medium ${role === "admin" ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700"
                                }`}
                        >
                            الأدمن الأساسي
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setRole("osama");
                                setActiveTab("production");
                            }}
                            className={`px-3 py-1.5 rounded-lg text-sm font-medium ${role === "osama" ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-700"
                                }`}
                        >
                            أسامة (إنتاج ومستحقات)
                        </button>
                    </div>
                </header>

                <section className="bg-blue-50 border border-blue-200 rounded-2xl p-4 flex items-center justify-between">
                    <div>
                        <p className="text-sm text-blue-800 font-medium">مستحقات أسامة الحالية</p>
                        <p className="text-xs text-blue-600">تُحتسب تلقائياً من عمليات الإنتاج المسجلة</p>
                    </div>
                    <div className="text-2xl font-bold text-blue-900">{osamaDues.toLocaleString()}</div>
                </section>

                <nav className="flex gap-2">
                    {role === "admin" && (
                        <button
                            type="button"
                            onClick={() => setActiveTab("transactions")}
                            className={`px-4 py-2 rounded-xl text-sm font-medium ${activeTab === "transactions" ? "bg-slate-900 text-white" : "bg-white text-slate-700 border"
                                }`}
                        >
                            الإيرادات والمصروفات
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={() => setActiveTab("production")}
                        className={`px-4 py-2 rounded-xl text-sm font-medium ${activeTab === "production" ? "bg-slate-900 text-white" : "bg-white text-slate-700 border"
                            }`}
                    >
                        عمليات الإنتاج
                    </button>
                    {role === "admin" && (
                        <button
                            type="button"
                            onClick={() => setActiveTab("damages")}
                            className={`px-4 py-2 rounded-xl text-sm font-medium ${activeTab === "damages" ? "bg-slate-900 text-white" : "bg-white text-slate-700 border"
                                }`}
                        >
                            التوالف
                        </button>
                    )}
                </nav>

                {role === "admin" && activeTab === "transactions" && (
                    <div className="space-y-6">
                        <form onSubmit={handleAddTransaction} className="bg-white border rounded-2xl p-5 grid grid-cols-1 md:grid-cols-5 gap-4">
                            <div>
                                <label className="block text-xs font-medium mb-1">نوع العملية</label>
                                <select
                                    value={txType}
                                    onChange={(e) => setTxType(e.target.value as TxType)}
                                    className="w-full border rounded-lg px-3 py-2 text-sm"
                                >
                                    <option value="expense">مصروف</option>
                                    <option value="income">إيراد</option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-xs font-medium mb-1">التصنيف</label>
                                <select
                                    value={txCategory}
                                    onChange={(e) => setTxCategory(e.target.value)}
                                    className="w-full border rounded-lg px-3 py-2 text-sm"
                                >
                                    {txType === "expense" ? (
                                        <>
                                            <option value="تشغيل">تشغيل</option>
                                            <option value="مواد خام">مواد خام</option>
                                            <option value="مصروف آخر">مصروف آخر</option>
                                        </>
                                    ) : (
                                        <>
                                            <option value="مبيعات">مبيعات</option>
                                            <option value="إيراد آخر">إيراد آخر</option>
                                        </>
                                    )}
                                </select>
                            </div>

                            {txType === "expense" && txCategory === "مصروف آخر" && (
                                <div>
                                    <label className="block text-xs font-medium mb-1">مسمى المصروف الآخر</label>
                                    <input
                                        type="text"
                                        placeholder="مثال: صيانة أو نقل"
                                        value={customExpenseName}
                                        onChange={(e) => setCustomExpenseName(e.target.value)}
                                        className="w-full border rounded-lg px-3 py-2 text-sm"
                                        required
                                    />
                                </div>
                            )}

                            <div>
                                <label className="block text-xs font-medium mb-1">المبلغ</label>
                                <input
                                    type="number"
                                    step="0.01"
                                    placeholder="0.00"
                                    value={txAmount}
                                    onChange={(e) => setTxAmount(e.target.value)}
                                    className="w-full border rounded-lg px-3 py-2 text-sm"
                                    required
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-medium mb-1">التاريخ</label>
                                <input
                                    type="date"
                                    value={txDate}
                                    onChange={(e) => setTxDate(e.target.value)}
                                    className="w-full border rounded-lg px-3 py-2 text-sm"
                                    required
                                />
                            </div>

                            <div className="md:col-span-5 flex justify-end">
                                <button type="submit" className="bg-slate-900 text-white px-5 py-2 rounded-xl text-sm font-medium">
                                    حفظ العملية
                                </button>
                            </div>
                        </form>

                        <div className="bg-white border rounded-2xl p-5 space-y-3">
                            <h2 className="font-bold text-base">سجل العمليات</h2>
                            {transactions.map((tx) => (
                                <div key={tx.id} className="border rounded-xl p-3 flex flex-wrap items-center justify-between gap-3">
                                    <div>
                                        <span className={`text-xs px-2 py-0.5 rounded-full ml-2 ${tx.type === "income" ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"}`}>
                                            {tx.type === "income" ? "إيراد" : "مصروف"}
                                        </span>
                                        <span className="font-medium">{tx.category}</span>
                                        <span className="text-sm text-slate-500 mr-3">المبلغ: {tx.amount}</span>
                                        <span className="text-sm text-slate-600 mr-3">التاريخ: {tx.date}</span>
                                    </div>

                                    {editingTxId === tx.id ? (
                                        <div className="flex flex-wrap items-center gap-2">
                                            <input
                                                type="date"
                                                value={newDateValue}
                                                onChange={(e) => setNewDateValue(e.target.value)}
                                                className="border rounded-lg px-2 py-1 text-sm"
                                            />
                                            <input
                                                type="password"
                                                placeholder="رمز المرور"
                                                value={passcodeInput}
                                                onChange={(e) => setPasscodeInput(e.target.value)}
                                                className="border rounded-lg px-2 py-1 text-sm"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => handleSaveEditedDate(tx.id)}
                                                className="bg-blue-600 text-white px-3 py-1 rounded-lg text-xs"
                                            >
                                                تأكيد التاريخ
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setEditingTxId(null);
                                                    setPasscodeError("");
                                                }}
                                                className="bg-slate-200 text-slate-700 px-2 py-1 rounded-lg text-xs"
                                            >
                                                إلغاء
                                            </button>
                                            {passcodeError && <p className="w-full text-xs text-rose-600">{passcodeError}</p>}
                                        </div>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setEditingTxId(tx.id);
                                                setNewDateValue(tx.date);
                                                setPasscodeInput("");
                                                setPasscodeError("");
                                            }}
                                            className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-800 px-3 py-1.5 rounded-lg"
                                        >
                                            تعديل التاريخ (يتطلب رمزاً)
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {activeTab === "production" && (
                    <div className="space-y-6">
                        <form onSubmit={handleAddProduction} className="bg-white border rounded-2xl p-5 grid grid-cols-1 md:grid-cols-4 gap-4">
                            <div>
                                <label className="block text-xs font-medium mb-1">اسم عملية/صنف الإنتاج</label>
                                <input
                                    type="text"
                                    placeholder="مثال: إنتاج حليب"
                                    value={prodItem}
                                    onChange={(e) => setProdItem(e.target.value)}
                                    className="w-full border rounded-lg px-3 py-2 text-sm"
                                    required
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-medium mb-1">الكمية</label>
                                <input
                                    type="number"
                                    step="0.01"
                                    placeholder="0"
                                    value={prodQty}
                                    onChange={(e) => setProdQty(e.target.value)}
                                    className="w-full border rounded-lg px-3 py-2 text-sm"
                                    required
                                />
                            </div>

                            {role === "admin" && (
                                <div>
                                    <label className="block text-xs font-medium mb-1">مستحق الوحدة</label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        value={prodRate}
                                        onChange={(e) => setProdRate(e.target.value)}
                                        className="w-full border rounded-lg px-3 py-2 text-sm"
                                    />
                                </div>
                            )}

                            <div>
                                <label className="block text-xs font-medium mb-1">التاريخ</label>
                                <input
                                    type="date"
                                    value={prodDate}
                                    onChange={(e) => setProdDate(e.target.value)}
                                    className="w-full border rounded-lg px-3 py-2 text-sm"
                                    required
                                />
                            </div>

                            <div className="md:col-span-4 flex justify-end">
                                <button type="submit" className="bg-blue-600 text-white px-5 py-2 rounded-xl text-sm font-medium">
                                    إضافة عملية إنتاج
                                </button>
                            </div>
                        </form>

                        <div className="bg-white border rounded-2xl p-5 space-y-3">
                            <h2 className="font-bold text-base">عمليات الإنتاج المسجلة</h2>
                            {production.map((p) => (
                                <div key={p.id} className="border rounded-xl p-3 flex items-center justify-between text-sm">
                                    <div>
                                        <span className="font-medium">{p.itemName}</span>
                                        <span className="text-slate-500 mr-3">الكمية: {p.quantity}</span>
                                        <span className="text-blue-700 font-medium mr-3">المستحق: {p.quantity * p.unitRate}</span>
                                    </div>
                                    <span className="text-slate-500">{p.date}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {role === "admin" && activeTab === "damages" && (
                    <div className="space-y-6">
                        <form onSubmit={handleAddDamage} className="bg-white border rounded-2xl p-5 grid grid-cols-1 md:grid-cols-4 gap-4">
                            <div>
                                <label className="block text-xs font-medium mb-1">الصنف التالف</label>
                                <select
                                    value={dmgItem}
                                    onChange={(e) => setDmgItem(e.target.value)}
                                    className="w-full border rounded-lg px-3 py-2 text-sm"
                                >
                                    <option value="حليب">حليب</option>
                                    <option value="علب">علب</option>
                                    <option value="أخرى">أخرى</option>
                                </select>
                            </div>

                            {dmgItem === "أخرى" && (
                                <div>
                                    <label className="block text-xs font-medium mb-1">تحديد الصنف الآخر</label>
                                    <input
                                        type="text"
                                        placeholder="اكتب اسم المادة التالفة"
                                        value={customDmgItem}
                                        onChange={(e) => setCustomDmgItem(e.target.value)}
                                        className="w-full border rounded-lg px-3 py-2 text-sm"
                                        required
                                    />
                                </div>
                            )}

                            <div>
                                <label className="block text-xs font-medium mb-1">الكمية التالفة</label>
                                <input
                                    type="number"
                                    step="0.01"
                                    placeholder="0"
                                    value={dmgQty}
                                    onChange={(e) => setDmgQty(e.target.value)}
                                    className="w-full border rounded-lg px-3 py-2 text-sm"
                                    required
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-medium mb-1">السبب والتاريخ</label>
                                <div className="flex gap-2">
                                    <input
                                        type="text"
                                        placeholder="السبب"
                                        value={dmgReason}
                                        onChange={(e) => setDmgReason(e.target.value)}
                                        className="w-full border rounded-lg px-2 py-2 text-sm"
                                    />
                                    <input
                                        type="date"
                                        value={dmgDate}
                                        onChange={(e) => setDmgDate(e.target.value)}
                                        className="border rounded-lg px-2 py-2 text-sm"
                                    />
                                </div>
                            </div>

                            <div className="md:col-span-4 flex justify-end">
                                <button type="submit" className="bg-amber-600 text-white px-5 py-2 rounded-xl text-sm font-medium">
                                    تسجيل تالف
                                </button>
                            </div>
                        </form>

                        <div className="bg-white border rounded-2xl p-5 space-y-3">
                            <h2 className="font-bold text-base">سجل التوالف</h2>
                            {damages.map((d) => (
                                <div key={d.id} className="border rounded-xl p-3 flex items-center justify-between text-sm">
                                    <div>
                                        <span className="font-medium text-amber-800">{d.itemName}</span>
                                        <span className="text-slate-600 mr-3">الكمية: {d.quantity}</span>
                                        <span className="text-slate-500 mr-3">السبب: {d.reason}</span>
                                    </div>
                                    <span className="text-slate-500">{d.date}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}