import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  MoreVertical,
  Search,
  SlidersHorizontal,
  Trash2,
  X
} from 'lucide-react';

/**
 * Compact White & Dark Blue (#011635) filter card shown only on mobile (< 768px).
 * Displays primary filters cleanly and collapses secondary filters behind a toggle.
 */
export function MobileFilterCard({
  primaryFilters,
  extraFilters = null,
  onResetFilters,
  activeExtraCount = 0
}) {
  const [showMore, setShowMore] = useState(false);

  return (
    <div className="md:hidden bg-white rounded-2xl p-4 border border-slate-200/80 shadow-2xs space-y-3 [&_select]:text-base [&_input]:text-base sm:[&_select]:text-sm sm:[&_input]:text-sm">
      <div className="grid grid-cols-1 gap-3">{primaryFilters}</div>

      {showMore && extraFilters && (
        <div className="grid grid-cols-1 gap-3 pt-2 border-t border-slate-100">
          {extraFilters}
        </div>
      )}

      <div className="flex items-center justify-between pt-1">
        {extraFilters ? (
          <button
            type="button"
            onClick={() => setShowMore((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-[#011635] bg-[#011635]/5 border border-[#011635]/15 cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>{showMore ? 'Fewer Filters' : 'More Filters'}</span>
            {activeExtraCount > 0 && !showMore && (
              <span className="px-1.5 py-0.2 rounded-full bg-[#011635] text-white text-[10px]">
                {activeExtraCount}
              </span>
            )}
            {showMore ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        ) : (
          <span />
        )}

        {onResetFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="text-xs font-semibold text-rose-600 hover:text-rose-700 cursor-pointer"
          >
            Reset Filters
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * Mobile header with module icon, title, count pill, and neat 2x2 action grid
 * styled in Al Zaydan White & Dark Blue (#011635).
 */
export function MobileListHeader({
  icon: Icon,
  title,
  countLabel,
  primaryAction = null,
  secondaryActions = []
}) {
  const hasSecondary = secondaryActions.length > 0;

  return (
    <div className="md:hidden space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          {Icon && (
            <div className="w-9 h-9 rounded-xl bg-[#011635]/8 text-[#011635] flex items-center justify-center shrink-0 border border-[#011635]/10">
              <Icon className="w-4.5 h-4.5" />
            </div>
          )}
          <h3 className="text-base font-extrabold text-[#011635] truncate">{title}</h3>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {countLabel !== undefined && countLabel !== null && (
            <span className="px-2.5 py-1 rounded-full bg-[#011635]/10 text-[#011635] text-[11px] font-bold">
              {countLabel}
            </span>
          )}
          {!hasSecondary && primaryAction && (
            <button
              type="button"
              onClick={primaryAction.onClick}
              disabled={primaryAction.disabled}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#10B981] hover:bg-[#059669] text-white text-xs font-bold shadow-xs transition cursor-pointer disabled:opacity-50"
            >
              {primaryAction.icon}
              <span>{primaryAction.label}</span>
            </button>
          )}
        </div>
      </div>

      {hasSecondary && (
        <div className="grid grid-cols-2 gap-2">
          {secondaryActions.map((act, idx) => (
            <button
              key={idx}
              type="button"
              onClick={act.onClick}
              disabled={act.disabled}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#011635] hover:bg-[#07244a] text-white text-xs font-bold shadow-xs transition cursor-pointer disabled:opacity-50 truncate"
            >
              {act.icon}
              <span className="truncate">{act.label}</span>
            </button>
          ))}
          {primaryAction && (
            <button
              type="button"
              onClick={primaryAction.onClick}
              disabled={primaryAction.disabled}
              className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#10B981] hover:bg-[#059669] text-white text-xs font-bold shadow-xs transition cursor-pointer disabled:opacity-50 truncate ${
                secondaryActions.length % 2 === 0 ? 'col-span-2' : ''
              }`}
            >
              {primaryAction.icon}
              <span className="truncate">{primaryAction.label}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Compact Show Rows + Search toolbar for mobile lists (< 768px).
 */
export function MobileTableToolbar({
  rowsPerPage,
  onRowsPerPageChange,
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search...'
}) {
  return (
    <div className="md:hidden flex flex-wrap items-center justify-between gap-2.5 py-2.5 border-y border-slate-100">
      <div className="flex items-center gap-1.5 text-xs text-slate-600 shrink-0">
        <span>Show</span>
        <select
          value={rowsPerPage}
          onChange={(e) => onRowsPerPageChange(Number(e.target.value))}
          className="px-2 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-bold text-[#011635] focus:outline-none focus:border-[#011635]"
        >
          <option value={10}>10</option>
          <option value={25}>25</option>
          <option value={50}>50</option>
        </select>
        <span>Rows</span>
      </div>

      <div className="relative flex-1 min-w-[170px]">
        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchValue}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={searchPlaceholder}
          className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50/70 text-base sm:text-sm text-[#011635] placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#011635]"
        />
      </div>
    </div>
  );
}

/**
 * Compact stacked table matching user's mockup layout for < 768px screens,
 * paired with a clean Bottom Action Sheet for the three-dot menu so rows at
 * the bottom never clip behind sticky bottom navigation.
 */
export function MobileCompactTable({
  rows = [],
  startIndex = 0,
  selectable = false,
  selectedIds = [],
  onToggleAll = null,
  isAllSelected = false,
  onToggleRow = null,
  detailsLabel = 'Details',
  valueLabel = 'Value (AED)',
  statusLabel = 'Status',
  emptyText = 'No records found.',
  getRowId = (row) => row.id,
  onRowTitleClick = null,
  renderPrimaryTitle,
  renderSubtitle,
  renderMeta = null,
  renderValue,
  renderValueSub = null,
  renderStatus,
  getActions = () => []
}) {
  const [activeActionRow, setActiveActionRow] = useState(null);

  const actionRowData = activeActionRow
    ? {
        row: activeActionRow,
        title: renderPrimaryTitle(activeActionRow),
        subtitle: renderSubtitle ? renderSubtitle(activeActionRow) : '',
        actions: getActions(activeActionRow)
      }
    : null;

  return (
    <div className="md:hidden">
      <div className="overflow-x-hidden">
        <table className="w-full table-fixed text-left border-collapse">
          <thead>
            <tr className="bg-[#F8FAFC] border-b border-slate-200 text-[11px] font-bold text-[#011635]">
              {selectable && (
                <th className="py-2.5 pl-1.5 pr-1 w-7">
                  <input
                    type="checkbox"
                    checked={isAllSelected}
                    onChange={onToggleAll}
                    className="w-3.5 h-3.5 rounded border-slate-300 accent-[#011635] cursor-pointer"
                  />
                </th>
              )}
              <th className="py-2.5 px-1 w-7 text-center">SL</th>
              <th className="py-2.5 px-1.5">{detailsLabel}</th>
              {valueLabel && (
                <th className="py-2.5 px-1.5 w-[84px] text-right">{valueLabel}</th>
              )}
              <th className="py-2.5 px-1.5 w-[78px] text-center">{statusLabel}</th>
              <th className="py-2.5 pr-1 w-7"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={selectable ? 6 : 5}
                  className="py-10 text-center text-xs text-slate-400 font-medium"
                >
                  {emptyText}
                </td>
              </tr>
            ) : (
              rows.map((row, idx) => {
                const rowId = getRowId(row) ?? idx;
                const isChecked = selectable && selectedIds.includes(rowId);

                return (
                  <tr
                    key={rowId}
                    className="bg-white hover:bg-slate-50/70 transition-colors align-middle"
                  >
                    {selectable && (
                      <td className="py-3 pl-1.5 pr-1">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => onToggleRow?.(rowId)}
                          className="w-3.5 h-3.5 rounded border-slate-300 accent-[#011635] cursor-pointer"
                        />
                      </td>
                    )}
                    <td className="py-3 px-1 text-center text-[11px] font-semibold text-slate-500">
                      {startIndex + idx + 1}
                    </td>
                    <td className="py-3 px-1.5 min-w-0">
                      {onRowTitleClick ? (
                        <button
                          type="button"
                          onClick={() => onRowTitleClick(row)}
                          className="text-left text-xs font-extrabold text-[#011635] hover:underline truncate block w-full cursor-pointer"
                        >
                          {renderPrimaryTitle(row)}
                        </button>
                      ) : (
                        <div className="text-xs font-extrabold text-[#011635] truncate">
                          {renderPrimaryTitle(row)}
                        </div>
                      )}
                      {renderSubtitle && (
                        <div className="text-[11px] font-medium text-slate-600 truncate mt-0.5">
                          {renderSubtitle(row)}
                        </div>
                      )}
                      {renderMeta && (
                        <div className="text-[10px] text-slate-400 truncate mt-0.5">
                          {renderMeta(row)}
                        </div>
                      )}
                    </td>
                    {valueLabel && (
                      <td className="py-3 px-1.5 text-right whitespace-nowrap">
                        <div className="text-[11px] font-extrabold text-[#011635]">
                          {renderValue(row)}
                        </div>
                        {renderValueSub && (
                          <div className="text-[10px] text-slate-400 font-medium mt-0.5">
                            {renderValueSub(row)}
                          </div>
                        )}
                      </td>
                    )}
                    <td className="py-3 px-1 text-center">
                      <div className="inline-flex justify-center max-w-full">
                        {renderStatus(row)}
                      </div>
                    </td>
                    <td className="py-3 pr-1 text-right">
                      <button
                        type="button"
                        onClick={() => setActiveActionRow(row)}
                        aria-label="Open row actions"
                        className="p-1.5 rounded-lg text-[#011635]/70 hover:text-[#011635] hover:bg-[#011635]/8 cursor-pointer"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Bottom Action Sheet for ⋮ menu (avoids clipping behind fixed bottom nav) */}
      {actionRowData && (
        <div
          className="fixed inset-0 z-50 bg-[#011635]/50 backdrop-blur-[1px] flex items-end justify-center md:hidden"
          onClick={() => setActiveActionRow(null)}
        >
          <div
            className="w-full bg-white rounded-t-3xl border-t border-slate-200 p-4 pb-6 shadow-2xl space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 pb-2 border-b border-slate-100">
              <div className="min-w-0">
                <div className="text-sm font-extrabold text-[#011635] truncate">
                  {actionRowData.title}
                </div>
                {actionRowData.subtitle && (
                  <div className="text-xs text-slate-500 truncate">
                    {actionRowData.subtitle}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => setActiveActionRow(null)}
                className="p-1.5 rounded-xl bg-slate-100 text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-1.5">
              {actionRowData.actions.map((act, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setActiveActionRow(null);
                    act.onClick?.();
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold text-left transition cursor-pointer ${
                    act.danger
                      ? 'text-rose-600 bg-rose-50/70 hover:bg-rose-50'
                      : 'text-[#011635] bg-slate-50 hover:bg-[#011635]/8'
                  }`}
                >
                  {act.icon && <span className="shrink-0">{act.icon}</span>}
                  <span>{act.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Clean White & Dark Blue (#011635) pagination bar for mobile lists (< 768px).
 */
export function MobilePaginationBar({
  totalItems,
  currentPage,
  rowsPerPage,
  onPageChange
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / rowsPerPage));
  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * rowsPerPage + 1;
  const endItem = Math.min(currentPage * rowsPerPage, totalItems);

  const visiblePages = [];
  const startPage = Math.max(1, Math.min(currentPage - 1, totalPages - 2));
  const endPage = Math.min(totalPages, startPage + 2);
  for (let p = startPage; p <= endPage; p += 1) {
    visiblePages.push(p);
  }

  return (
    <div className="md:hidden pt-3 border-t border-slate-100 flex flex-col gap-2.5 items-center justify-between">
      <div className="text-[11px] text-slate-500 font-medium">
        Showing {startItem} to {endItem} of {totalItems} entries
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-[#011635] disabled:opacity-40 cursor-pointer"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>Previous</span>
        </button>

        {visiblePages.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onPageChange(p)}
            className={`w-7 h-7 rounded-lg text-[11px] font-bold transition cursor-pointer ${
              currentPage === p
                ? 'bg-[#011635] text-white shadow-xs'
                : 'bg-white border border-slate-200 text-[#011635]'
            }`}
          >
            {p}
          </button>
        ))}

        <button
          type="button"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-[#011635] disabled:opacity-40 cursor-pointer"
        >
          <span>Next</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

/**
 * Sticky bottom navigation bar shown only on mobile (< 768px) inside SalesView,
 * styled as a clean White (#FFFFFF) bar with Dark Blue (#011635) active pill & crisp #011635 inactive icons/labels.
 */
export function MobileSalesBottomNav({ tabs = [], activeSubTab, onSelectTab }) {
  return (
    <nav
      aria-label="Sales Navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 shadow-[0_-4px_20px_rgba(1,22,53,0.08)] px-1.5 py-1.5"
    >
      <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${Math.max(1, tabs.length)}, minmax(0, 1fr))` }}>
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive =
            activeSubTab === tab.id ||
            (tab.id === 'Quotation' &&
              (activeSubTab === 'Commercial Offers' ||
                activeSubTab === 'Quotation' ||
                activeSubTab === 'Quotations')) ||
            (tab.id === 'Sales Order' &&
              (activeSubTab === 'Sales Order' || activeSubTab === 'Order')) ||
            (tab.id === 'Tax Invoice' &&
              (activeSubTab === 'Tax Invoice' || activeSubTab === 'Invoice')) ||
            (tab.id === 'Delivery Note' && activeSubTab === 'Delivery Notes');

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              className={`flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-xl transition-all cursor-pointer ${
                isActive
                  ? 'bg-[#011635] text-white shadow-xs'
                  : 'text-[#011635] hover:bg-slate-50'
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 ${
                  isActive ? 'text-white' : 'text-[#011635]'
                }`}
              />
              <span className="text-[10px] font-bold leading-tight truncate max-w-full">
                {tab.id === 'Delivery Note' ? 'Delivery' : tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

/**
 * Stacked mobile product line-item card container replacing wide min-w-[750px]
 * form item tables on < 768px screens.
 */
export function MobileProductItemsList({ items = [], renderItemCard, emptyText = 'No items added.' }) {
  return (
    <div className="md:hidden space-y-3">
      {items.length === 0 ? (
        <div className="p-4 rounded-xl border border-dashed border-slate-200 text-center text-xs text-slate-400">
          {emptyText}
        </div>
      ) : (
        items.map((item, idx) => (
          <div
            key={item.id || idx}
            className="bg-slate-50/70 border border-slate-200 rounded-xl p-3 space-y-2.5 [&_input]:text-base [&_select]:text-base"
          >
            {renderItemCard(item, idx)}
          </div>
        ))
      )}
    </div>
  );
}

/**
 * Standard stacked mobile product cards for Sales forms (Opportunity, Quotation, Order, Invoice).
 */
export function MobileStandardProductRows({
  products = [],
  onUpdateRow,
  onRemoveRow,
  emptyText = 'No items added.'
}) {
  return (
    <MobileProductItemsList
      items={products}
      emptyText={emptyText}
      renderItemCard={(item, idx) => (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold text-[#011635]">
              Item #{String(idx + 1).padStart(2, '0')}
            </span>
            <button
              type="button"
              onClick={() => onRemoveRow(item.id)}
              className="p-1 rounded-md text-rose-500 hover:bg-rose-50 cursor-pointer"
              title="Remove line item"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
          <input
            type="text"
            placeholder="Enter item name..."
            value={item.itemName || ''}
            onChange={(e) => onUpdateRow(item.id, 'itemName', e.target.value)}
            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-semibold text-[#011635] outline-none focus:border-[#011635]"
          />
          <input
            type="text"
            placeholder="Technical description / specs (optional)..."
            value={item.description || ''}
            onChange={(e) => onUpdateRow(item.id, 'description', e.target.value)}
            className="w-full px-3 py-1.5 bg-white border border-dashed border-slate-300 rounded-xl text-slate-600 outline-none focus:border-[#011635]"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              placeholder="Code / SKU"
              value={item.itemCode || ''}
              onChange={(e) => onUpdateRow(item.id, 'itemCode', e.target.value)}
              className="w-full px-2.5 py-2 bg-white border border-slate-200 rounded-xl font-mono text-slate-800 outline-none focus:border-[#011635]"
            />
            <input
              type="text"
              placeholder="Brand"
              value={item.brand || ''}
              onChange={(e) => onUpdateRow(item.id, 'brand', e.target.value)}
              className="w-full px-2.5 py-2 bg-white border border-slate-200 rounded-xl text-slate-800 outline-none focus:border-[#011635]"
            />
            <input
              type="number"
              min="1"
              placeholder="Qty"
              value={item.quantity ?? 1}
              onChange={(e) => onUpdateRow(item.id, 'quantity', e.target.value)}
              className="w-full px-2.5 py-2 bg-white border border-slate-200 rounded-xl font-bold text-[#011635] outline-none focus:border-[#011635]"
            />
            <input
              type="number"
              step="any"
              placeholder="Price (AED)"
              value={item.price ?? ''}
              onChange={(e) => onUpdateRow(item.id, 'price', e.target.value)}
              className="w-full px-2.5 py-2 bg-white border border-slate-200 rounded-xl font-mono text-[#011635] outline-none focus:border-[#011635]"
            />
          </div>
          <div className="flex items-center justify-between pt-1 border-t border-slate-200/70 text-xs">
            <span className="text-slate-500 font-semibold">Line Total</span>
            <span className="font-mono font-extrabold text-[#011635]">
              AED{' '}
              {(
                parseFloat(item.total) ||
                (parseFloat(item.quantity) || 1) * (parseFloat(item.price) || 0)
              ).toLocaleString('en-US', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
              })}
            </span>
          </div>
        </div>
      )}
    />
  );
}
