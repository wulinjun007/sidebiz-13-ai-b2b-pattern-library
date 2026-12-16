// t4：TanStack Table（table-core，无界面）在 Node 里跑 B 端表格的筛选 / 排序 / 分页 / 全选筛选结果 / 批量操作，测 1 千到 10 万行耗时
// 关注一个交互问题：「全选」到底选中当前页、筛选结果还是全部数据
import { createTable, getCoreRowModel, getFilteredRowModel, getSortedRowModel, getPaginationRowModel } from '@tanstack/table-core';
import { readFileSync, writeFileSync } from 'node:fs';
function rand(seed) { return () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296; }
function rows(n) { const r = rand(13), dept = ['财务', '销售', '研发', '行政'], st = ['待审批', '已通过', '已驳回']; return Array.from({ length: n }, (_, i) => ({ id: i, applicant: '员工' + (i % 997), dept: dept[Math.floor(r() * 4)], amount: Math.round(r() * 80000), status: st[Math.floor(r() * 3)] })); }
const columns = [{ accessorKey: 'applicant' }, { accessorKey: 'dept', filterFn: 'equals' }, { accessorKey: 'amount' }, { accessorKey: 'status', filterFn: 'equals' }];
function run(n) {
  const data = rows(n); let state = { columnFilters: [], sorting: [], pagination: { pageIndex: 0, pageSize: 20 }, rowSelection: {}, columnPinning: { left: [], right: [] }, columnVisibility: {}, columnOrder: [], globalFilter: undefined, expanded: {}, grouping: [], columnSizing: {}, columnSizingInfo: {} };
  const table = createTable({ data, columns, getRowId: r => String(r.id), getCoreRowModel: getCoreRowModel(), getFilteredRowModel: getFilteredRowModel(), getSortedRowModel: getSortedRowModel(), getPaginationRowModel: getPaginationRowModel(),
    state, onStateChange: u => { state = typeof u === 'function' ? u(state) : u; table.setOptions(o => ({ ...o, state })); }, renderFallbackValue: null, enableRowSelection: true });
  table.setOptions(o => ({ ...o, state }));
  const T = f => { const t = performance.now(); const v = f(); return [Math.round((performance.now() - t) * 10) / 10, v]; };
  const [core] = T(() => table.getCoreRowModel().rows.length);
  const [filter, filtered] = T(() => { table.setColumnFilters([{ id: 'dept', value: '财务' }, { id: 'status', value: '待审批' }]); return table.getFilteredRowModel().rows.length; });
  const [sort] = T(() => { table.setSorting([{ id: 'amount', desc: true }]); return table.getSortedRowModel().rows.length; });
  const [page, pageRows] = T(() => table.getPaginationRowModel().rows.length);
  table.toggleAllPageRowsSelected(true); const selPage = Object.keys(state.rowSelection).length;
  table.resetRowSelection(); const [selAll] = T(() => table.toggleAllRowsSelected(true)); const selFiltered = Object.keys(state.rowSelection).length;
  // 批量通过：只作用于已选
  const [batch, approved] = T(() => { let k = 0; for (const id of Object.keys(state.rowSelection)) { data[+id].status = '已通过'; k++; } return k; });
  return { rows: n, filtered, pageRows, ms: { core, filter, sort, page, selectAll: selAll, batch }, selectPage: selPage, selectAllAfterFilter: selFiltered, approved };
}
const out = { table_core: JSON.parse(readFileSync('node_modules/@tanstack/table-core/package.json', 'utf8')).version, runs: [1000, 10000, 100000].map(run) };
writeFileSync('t4_out.json', JSON.stringify(out, null, 1));
console.log(JSON.stringify(out));
