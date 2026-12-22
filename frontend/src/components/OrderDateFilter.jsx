import React from 'react';
import { ChevronDown, RotateCw } from 'lucide-react';
import { ALL_ORDER_DATES, CUSTOM_ORDER_DATE } from '../utils/orderDateFilter';

export default function OrderDateFilter({
  value,
  customDate,
  monthOptions,
  onChange,
  onCustomDateChange,
  onReset,
  className = ''
}) {
  const fieldClass = `w-full pl-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#011635] outline-none cursor-pointer ${className}`;

  return (
    <div className="space-y-1.5">
      <div className="relative">
        <select
          aria-label="Order Date"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`${fieldClass} pr-14 appearance-none`}
        >
          <option value={ALL_ORDER_DATES}>All Month &amp; Year</option>
          <option value="today">Today</option>
          <option value="this-month">This Month</option>
          <option value="last-month">Last Month</option>
          {monthOptions.length > 0 && (
            <optgroup label="Months with orders">
              {monthOptions.map((month) => (
                <option key={month.value} value={month.value}>
                  {month.label}
                </option>
              ))}
            </optgroup>
          )}
          <option value={CUSTOM_ORDER_DATE}>Custom Date</option>
        </select>
        <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-8 top-1/2 -translate-y-1/2 pointer-events-none" />
        <button
          type="button"
          onClick={onReset}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
          title="Reset date"
          aria-label="Reset order date"
        >
          <RotateCw className="w-3.5 h-3.5" />
        </button>
      </div>
      {value === CUSTOM_ORDER_DATE && (
        <input
          type="date"
          aria-label="Custom order date"
          value={customDate}
          onChange={(e) => onCustomDateChange(e.target.value)}
          className={`${fieldClass} pr-3`}
        />
      )}
    </div>
  );
}
