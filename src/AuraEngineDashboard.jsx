import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { Search, Download, Layers, DollarSign, AlertTriangle, ArrowUpDown, Filter, RefreshCw } from 'lucide-react';

// --- 1. MOCK DATABASE GENERATOR (Simulating 50,000 backend records) ---
const CATEGORIES = ['Electronics', 'Apparel', 'Home & Kitchen', 'Automotive', 'Beauty'];
const generateMockDatabase = () => {
    const data = [];
    for (let i = 1; i <= 50000; i++) {
        const category = CATEGORIES[i % CATEGORIES.length];
        const stockLevel = (i * 13) % 150; // Creates realistic variation including 0 stock
        const price = Math.round(((i * 7) % 490 + 10) * 100) / 100;
        data.push({
            id: `SKU-${10000 + i}`,
            name: `${category} Premium Item ${i}`,
            category,
            stockLevel,
            price,
        });
    }
    return data;
};

const MOCK_DATABASE = generateMockDatabase();

export default function AuraEngineDashboard() {
    // --- 2. STATE MANAGEMENT ---
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 50;

    // Filter States
    const [searchQuery, setSearchQuery] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('All');
    const [maxStock, setMaxStock] = useState(150);
    const [priceRange, setPriceRange] = useState('All');

    // Sorting State
    const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });

    // --- 3. REQUIREMENT 1: 500ms DEBOUNCED OMNISEARCH ---
    useEffect(() => {
        const handler = setTimeout(() => {
            setDebouncedSearch(searchQuery);
            setCurrentPage(1); // Reset to page 1 on new search
        }, 500);

        return () => clearTimeout(handler);
    }, [searchQuery]);

    // --- 4. SIMULATED SERVER-SIDE FILTERING & SORTING ---
    const processedData = useMemo(() => {
        let result = [...MOCK_DATABASE];

        // Omnisearch
        if (debouncedSearch) {
            const query = debouncedSearch.toLowerCase();
            result = result.filter(item =>
                item.id.toLowerCase().includes(query) ||
                item.name.toLowerCase().includes(query)
            );
        }

        // Category Filter
        if (selectedCategory !== 'All') {
            result = result.filter(item => item.category === selectedCategory);
        }

        // Stock Level Slider Filter
        result = result.filter(item => item.stockLevel <= maxStock);

        // Price Bounds Filter
        if (priceRange !== 'All') {
            const [min, max] = priceRange.split('-').map(Number);
            result = result.filter(item => item.price >= min && (max ? item.price <= max : true));
        }

        // Column Sorting
        if (sortConfig.key) {
            result.sort((a, b) => {
                if (a[sortConfig.key] < b[sortConfig.key]) return sortConfig.direction === 'asc' ? -1 : 1;
                if (a[sortConfig.key] > b[sortConfig.key]) return sortConfig.direction === 'asc' ? 1 : -1;
                return 0;
            });
        }

        return result;
    }, [debouncedSearch, selectedCategory, maxStock, priceRange, sortConfig]);

    // --- 5. SERVER-SIDE PAGINATION (Extracts exactly 50 rows) ---
    const paginatedData = useMemo(() => {
        const startIndex = (currentPage - 1) * itemsPerPage;
        return processedData.slice(startIndex, startIndex + itemsPerPage);
    }, [processedData, currentPage]);

    const totalPages = Math.ceil(processedData.length / itemsPerPage);

    const handleSort = (key) => {
        let direction = 'asc';
        if (sortConfig.key === key && sortConfig.direction === 'asc') {
            direction = 'desc';
        }
        setSortConfig({ key, direction });
    };

    // --- 6. REQUIREMENT 2: COMMAND CENTER ANALYTICS MATH ---
    const globalMetrics = useMemo(() => {
        let totalSKUs = MOCK_DATABASE.length;
        let totalValue = MOCK_DATABASE.reduce((acc, item) => acc + (item.price * item.stockLevel), 0);
        let outOfStock = MOCK_DATABASE.filter(item => item.stockLevel === 0).length;

        // Widget 1: Top 10 Restock Priority
        const restockPriority = [...MOCK_DATABASE]
            .sort((a, b) => a.stockLevel - b.stockLevel)
            .slice(0, 10)
            .map(item => ({ name: item.id, Stock: item.stockLevel }));

        // Widget 2: Portfolio Valuation
        const portfolioBreakdown = CATEGORIES.map(cat => {
            const value = MOCK_DATABASE
                .filter(item => item.category === cat)
                .reduce((acc, item) => acc + (item.price * item.stockLevel), 0);
            return { name: cat, value: Math.round(value) };
        });

        return { totalSKUs, totalValue, outOfStock, restockPriority, portfolioBreakdown };
    }, []);

    const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#a855f7'];

    // --- 7. REQUIREMENT 3: EXPORT TO CSV BLOB ---
    const exportToCSV = useCallback(() => {
        const headers = ['SKU ID', 'Product Name', 'Category', 'Stock Level', 'Price ($)'];
        const rows = processedData.map(item => [
            item.id,
            `"${item.name.replace(/"/g, '""')}"`,
            item.category,
            item.stockLevel,
            item.price
        ]);

        const csvContent = [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);

        const link = document.createElement('a');
        link.setAttribute('href', url);
        link.setAttribute('download', `AuraEngine_Filtered_Export.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }, [processedData]);

    // Reset Filters helper
    const resetFilters = () => {
        setSearchQuery('');
        setSelectedCategory('All');
        setMaxStock(150);
        setPriceRange('All');
        setSortConfig({ key: null, direction: 'asc' });
        setCurrentPage(1);
    };

    return (
        <div className="min-h-screen bg-[#0b0f19] text-slate-100 p-4 sm:p-8 font-sans selection:bg-blue-500/30 selection:text-blue-200">

            {/* GLOWING BACKGROUND DECORATIONS (Modern UI Aesthetic Element) */}
            <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-500/5 rounded-full blur-[120px] pointer-events-none" />
            <div className="absolute bottom-10 right-1/4 w-96 h-96 bg-purple-500/5 rounded-full blur-[120px] pointer-events-none" />

            {/* HEADER NODE */}
            <header className="relative z-10 mb-8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-800/60 pb-6">
                <div>
                    <div className="flex items-center gap-2 text-xs font-mono tracking-widest text-blue-400 uppercase bg-blue-500/10 px-2.5 py-1 rounded-md border border-blue-500/20 w-fit">
                        <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" /> Project Codename: Aura Engine
                    </div>
                    <h1 className="text-3xl font-extrabold tracking-tight text-white mt-2">
                        Enterprise Logistics Dashboard
                    </h1>
                </div>
                <div className="text-right sm:block font-mono text-xs text-slate-500 bg-slate-900/40 p-3 rounded-xl border border-slate-800/40 backdrop-blur-md">
                    <div>SECURE INTERFACE // PRODESK IT MVP</div>
                    <div className="text-[10px] text-slate-600 mt-0.5">AUTH_USER: JONATHAN_HAYES_VP</div>
                </div>
            </header>

            {/* REQUIREMENT 2: WIDGET 3 - METRIC SUMMARY CARDS */}
            <section className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
                <div className="bg-[#111827]/40 border border-slate-800/80 rounded-2xl p-6 backdrop-blur-xl hover:border-slate-700/60 transition-all shadow-xl group">
                    <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Tracked SKUs</p>
                        <div className="p-2.5 bg-blue-500/10 text-blue-400 rounded-xl group-hover:scale-110 transition-transform"><Layers size={20} /></div>
                    </div>
                    <h3 className="text-3xl font-bold tracking-tight text-white mt-4">{globalMetrics.totalSKUs.toLocaleString()}</h3>
                    <p className="text-[11px] text-slate-500 mt-1">Live indexing complete across database</p>
                </div>

                <div className="bg-[#111827]/40 border border-slate-800/80 rounded-2xl p-6 backdrop-blur-xl hover:border-slate-700/60 transition-all shadow-xl group">
                    <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Portfolio valuation</p>
                        <div className="p-2.5 bg-emerald-500/10 text-emerald-400 rounded-xl group-hover:scale-110 transition-transform"><DollarSign size={20} /></div>
                    </div>
                    <h3 className="text-3xl font-bold tracking-tight text-emerald-400 mt-4">${globalMetrics.totalValue.toLocaleString(undefined, { maximumFractionDigits: 0 })}</h3>
                    <p className="text-[11px] text-slate-500 mt-1">Sum of total stock values across categories</p>
                </div>

                <div className="bg-[#111827]/40 border border-slate-800/80 rounded-2xl p-6 backdrop-blur-xl hover:border-slate-700/60 transition-all shadow-xl group">
                    <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Out of Stock Alert</p>
                        <div className="p-2.5 bg-rose-500/10 text-rose-400 rounded-xl group-hover:scale-110 transition-transform"><AlertTriangle size={20} /></div>
                    </div>
                    <h3 className="text-3xl font-bold tracking-tight text-rose-400 mt-4">{globalMetrics.outOfStock.toLocaleString()} <span className="text-xs font-medium text-slate-500">SKUs</span></h3>
                    <p className="text-[11px] text-rose-400/70 mt-1 bg-rose-500/5 px-2 py-0.5 rounded border border-rose-500/10 w-fit">Requires immediate stock reorder</p>
                </div>
            </section>

            {/* REQUIREMENT 2: COMMAND CENTER VISUAL ANALYTICS */}
            <section className="relative z-10 grid grid-cols-1 lg:grid-cols-5 gap-6 mb-8">

                {/* Widget 1: Risk Assessment Bar Chart */}
                <div className="bg-[#111827]/40 border border-slate-800/80 rounded-2xl p-5 shadow-xl backdrop-blur-xl lg:col-span-3 flex flex-col">
                    <div className="mb-4">
                        <h4 className="text-sm font-semibold tracking-wide text-slate-200">Widget 1: Risk Assessment Module</h4>
                        <p className="text-xs text-slate-500">Top 10 items with lowest units left (Restock Priority list)</p>
                    </div>
                    <div className="h-64 mt-auto">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={globalMetrics.restockPriority} margin={{ left: -20, bottom: 0 }}>
                                <XAxis dataKey="name" stroke="#475569" fontSize={10} tickLine={false} />
                                <YAxis stroke="#475569" fontSize={10} tickLine={false} />
                                <Tooltip cursor={{ fill: 'rgba(255,255,255,0.03)' }} contentStyle={{ backgroundColor: '#111827', borderColor: '#334155', borderRadius: '12px', color: '#fff', fontSize: '12px' }} />
                                <Bar dataKey="Stock" fill="#f59e0b" radius={[6, 6, 0, 0]} barSize={24} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Widget 2: Portfolio Distribution Pie Chart */}
                <div className="bg-[#111827]/40 border border-slate-800/80 rounded-2xl p-5 shadow-xl backdrop-blur-xl lg:col-span-2 flex flex-col">
                    <div className="mb-2">
                        <h4 className="text-sm font-semibold tracking-wide text-slate-200">Widget 2: Valuation Distribution</h4>
                        <p className="text-xs text-slate-500">Breakdown of inventory investment by category</p>
                    </div>
                    <div className="h-64 flex items-center justify-center mt-auto relative">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie data={globalMetrics.portfolioBreakdown} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={75} innerRadius={50} paddingAngle={3}>
                                    {globalMetrics.portfolioBreakdown.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} stroke="#0b0f19" strokeWidth={2} />
                                    ))}
                                </Pie>
                                <Tooltip formatter={(value) => `$${value.toLocaleString()}`} contentStyle={{ backgroundColor: '#111827', borderColor: '#334155', borderRadius: '12px', color: '#fff', fontSize: '12px' }} />
                                <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{ fontSize: '11px', color: '#94a3b8' }} />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </section>

            {/* REQUIREMENT 1 & 3: ADVANCED DATA GRID LAYOUT */}
            <section className="relative z-10 bg-[#111827]/40 border border-slate-800/80 rounded-2xl p-6 shadow-2xl backdrop-blur-xl">

                {/* ACTION BAR TOP */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-6 border-b border-slate-800/60">
                    <div className="flex items-center gap-2">
                        <div className="p-2 bg-blue-500/10 text-blue-400 rounded-lg"><Filter size={16} /></div>
                        <div>
                            <h2 className="text-base font-semibold tracking-wide text-white">Requirement 1: Enterprise Data Grid</h2>
                            <p className="text-xs text-slate-500">Server-side paginated stream matching filters</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            onClick={resetFilters}
                            className="p-2 text-slate-400 bg-slate-800/40 hover:bg-slate-800 border border-slate-700/50 hover:text-white rounded-xl transition-all"
                            title="Reset Filters"
                        >
                            <RefreshCw size={16} />
                        </button>

                        {/* REQUIREMENT 3: EXPORT TO CSV ACTION BUTTON */}
                        <button
                            onClick={exportToCSV}
                            className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 transition-all px-4 py-2 rounded-xl font-medium text-xs text-white shadow-lg shadow-blue-500/10 hover:shadow-blue-500/20 border border-blue-400/20"
                        >
                            <Download size={14} /> Export Active View ({processedData.length.toLocaleString()} Rows)
                        </button>
                    </div>
                </div>

                {/* INPUT AND SLIDER CONTROLS ROW */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-6 text-xs">
                    {/* Omnisearch */}
                    <div className="flex flex-col">
                        <label className="text-slate-400 font-medium uppercase tracking-wider mb-2">Omnisearch (500ms Delay)</label>
                        <div className="relative">
                            <Search className="absolute left-3 top-2.5 text-slate-500" size={14} />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search by exact SKU or code..."
                                className="w-full bg-[#0b0f19] border border-slate-800 rounded-xl pl-9 pr-4 py-2.5 text-slate-200 focus:outline-none focus:border-blue-500/80 focus:ring-1 focus:ring-blue-500/30 transition-all font-mono"
                            />
                        </div>
                    </div>

                    {/* Category Dropdown Selector */}
                    <div className="flex flex-col">
                        <label className="text-slate-400 font-medium uppercase tracking-wider mb-2">Category Segment</label>
                        <select
                            value={selectedCategory}
                            onChange={(e) => { setSelectedCategory(e.target.value); setCurrentPage(1); }}
                            className="w-full bg-[#0b0f19] border border-slate-800 rounded-xl px-3 py-2.5 text-slate-300 focus:outline-none focus:border-blue-500/80 appearance-none cursor-pointer"
                        >
                            <option value="All">All Categories</option>
                            {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                        </select>
                    </div>

                    {/* Advanced Stock Slider */}
                    <div className="flex flex-col">
                        <div className="flex justify-between font-medium uppercase tracking-wider mb-2 text-slate-400">
                            <span>Max Stock Level</span>
                            <span className="font-mono text-amber-500 font-bold">&le; {maxStock} items</span>
                        </div>
                        <div className="bg-[#0b0f19] border border-slate-800 rounded-xl px-4 py-3 flex items-center h-[42px]">
                            <input
                                type="range"
                                min="0"
                                max="150"
                                value={maxStock}
                                onChange={(e) => { setMaxStock(Number(e.target.value)); setCurrentPage(1); }}
                                className="w-full accent-blue-500 bg-slate-800 rounded-lg cursor-pointer h-1.5"
                            />
                        </div>
                    </div>

                    {/* Price Range Tier Selector */}
                    <div className="flex flex-col">
                        <label className="text-slate-400 font-medium uppercase tracking-wider mb-2">Price Bracket Threshold</label>
                        <select
                            value={priceRange}
                            onChange={(e) => { setPriceRange(e.target.value); setCurrentPage(1); }}
                            className="w-full bg-[#0b0f19] border border-slate-800 rounded-xl px-3 py-2.5 text-slate-300 focus:outline-none focus:border-blue-500/80 appearance-none cursor-pointer"
                        >
                            <option value="All">All Pricing Levels ($0 - $500)</option>
                            <option value="0-50">Economy Tier ($0 - $50)</option>
                            <option value="51-200">Mid Market ($51 - $200)</option>
                            <option value="201-500">Premium Valuation ($201+)</option>
                        </select>
                    </div>
                </div>

                {/* DATA CONTAINER (FIXED CONTAINER PREVENTS DOM BLOWOUT) */}
                <div className="overflow-x-auto border border-slate-800/80 rounded-xl max-h-[460px] overflow-y-auto bg-[#0b0f19]/60 shadow-inner">
                    <table className="w-full text-left border-collapse font-mono text-[11px]">
                        <thead className="sticky top-0 bg-[#0e1322] z-10 text-slate-400 border-b border-slate-800 uppercase text-[10px] tracking-widest font-sans">
                            <tr>
                                <th className="p-4 font-semibold">SKU Reference</th>
                                <th className="p-4 font-semibold">Product Entity Name</th>
                                <th className="p-4 font-semibold">Asset Category</th>
                                <th className="p-4 font-semibold cursor-pointer hover:text-white select-none transition-colors" onClick={() => handleSort('stockLevel')}>
                                    <div className="flex items-center gap-1.5">Stock Level <ArrowUpDown size={12} className="text-slate-500" /></div>
                                </th>
                                <th className="p-4 font-semibold cursor-pointer hover:text-white select-none transition-colors" onClick={() => handleSort('price')}>
                                    <div className="flex items-center gap-1.5">Unit Value <ArrowUpDown size={12} className="text-slate-500" /></div>
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/40">
                            {paginatedData.length > 0 ? (
                                paginatedData.map((item) => (
                                    <tr key={item.id} className="hover:bg-slate-800/20 transition-colors group">
                                        <td className="p-4 text-blue-400 font-bold tracking-wide group-hover:text-blue-300">{item.id}</td>
                                        <td className="p-4 text-slate-200 font-sans max-w-xs truncate">{item.name}</td>
                                        <td className="p-4 text-slate-400">{item.category}</td>
                                        <td className="p-4">
                                            <span className={`px-2 py-0.5 rounded-md font-bold text-[10px] tracking-wide ${item.stockLevel === 0 ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' :
                                                    item.stockLevel < 20 ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                                                        'bg-slate-800/60 text-slate-300'
                                                }`}>
                                                {item.stockLevel} units
                                            </span>
                                        </td>
                                        <td className="p-4 font-semibold text-slate-300">${item.price.toFixed(2)}</td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="5" className="p-12 text-center text-slate-500 font-sans text-sm">
                                        No structural records matching data matrix filters found.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                {/* FOOTER CONTROL GRID PAGINATION */}
                {totalPages > 1 && (
                    <div className="flex flex-col sm:flex-row items-center justify-between mt-5 pt-4 border-t border-slate-800/60 gap-4 text-xs">
                        <p className="text-slate-500">
                            Viewing entries <span className="text-slate-300 font-semibold font-mono">{((currentPage - 1) * itemsPerPage) + 1}–{Math.min(currentPage * itemsPerPage, processedData.length)}</span> of <span className="text-blue-400 font-semibold font-mono">{processedData.length.toLocaleString()}</span> items matching criteria.
                        </p>
                        <div className="flex items-center gap-1.5">
                            <button
                                disabled={currentPage === 1}
                                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                className="px-3 py-2 bg-slate-800/50 hover:bg-slate-800 border border-slate-700/60 rounded-xl disabled:opacity-30 disabled:cursor-not-allowed hover:text-white transition-all font-medium"
                            >
                                Prev
                            </button>
                            <div className="bg-slate-900/80 px-3 py-2 border border-slate-800 rounded-xl text-slate-400 font-mono">
                                Page <span className="text-white font-bold">{currentPage}</span> / {totalPages}
                            </div>
                            <button
                                disabled={currentPage === totalPages}
                                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                                className="px-3 py-2 bg-slate-800/50 hover:bg-slate-800 border border-slate-700/60 rounded-xl disabled:opacity-30 disabled:cursor-not-allowed hover:text-white transition-all font-medium"
                            >
                                Next
                            </button>
                        </div>
                    </div>
                )}
            </section>
        </div>
    );
}