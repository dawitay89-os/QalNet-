'use client';

import { motion } from 'framer-motion';
import { equbCategories, EqubCategory } from '@/app/data/equbCategories';
import { useState, useMemo } from 'react';

interface EqubSelectionStepProps {
  onSelect: (equb: EqubCategory) => void;
  selected?: EqubCategory | null;
}

type IncomeFilter = 'all' | 'low' | 'medium' | 'high';

export default function EqubSelectionStep({ onSelect, selected }: EqubSelectionStepProps) {
  const [search, setSearch] = useState('');
  const [incomeFilter, setIncomeFilter] = useState<IncomeFilter>('all');

  const filteredEqubs = useMemo(() => {
    let result = equbCategories;

    if (incomeFilter !== 'all') {
      result = result.filter((equb) => equb.incomeLevel === incomeFilter);
    }

    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (equb) =>
          equb.name.toLowerCase().includes(q) ||
          equb.profession.toLowerCase().includes(q) ||
          equb.description.toLowerCase().includes(q)
      );
    }

    return result;
  }, [search, incomeFilter]);

  const incomeCounts = useMemo(() => ({
    all: equbCategories.length,
    low: equbCategories.filter((e) => e.incomeLevel === 'low').length,
    medium: equbCategories.filter((e) => e.incomeLevel === 'medium').length,
    high: equbCategories.filter((e) => e.incomeLevel === 'high').length,
  }), []);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <div className="space-y-4">
        <div>
          <h3 className="text-2xl font-black text-[#314fa0] mb-2 text-center">
            Choose Your Equb Group
          </h3>
          <p className="text-center text-sm text-gray-600 mb-4 max-w-md mx-auto">
            Select the profession-based community that matches your income level. Each group has tailored contribution amounts and payment methods.
          </p>
        </div>

        {/* Search */}
        <div className="relative">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
          </svg>
          <input
            type="text"
            placeholder="Search by profession, name, or keyword..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-3 border-2 border-slate-300 rounded-lg focus:outline-none focus:border-[#314fa0] font-medium text-sm"
          />
        </div>

        {/* Income Level Filter */}
        <div className="flex flex-wrap gap-2">
          {(['all', 'low', 'medium', 'high'] as IncomeFilter[]).map((level) => (
            <button
              key={level}
              onClick={() => setIncomeFilter(level)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all ${
                incomeFilter === level
                  ? 'bg-[#314fa0] text-white shadow-md'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {level === 'all' ? `All (${incomeCounts.all})` :
               level === 'low' ? `Low Income (${incomeCounts.low})` :
               level === 'medium' ? `Medium Income (${incomeCounts.medium})` :
               `High Income (${incomeCounts.high})`}
            </button>
          ))}
        </div>

        {/* Equb List */}
        <div className="space-y-3 max-h-[calc(100vh-20rem)] sm:max-h-[28rem] overflow-y-auto pr-1">
          {filteredEqubs.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <p className="font-bold">No groups found</p>
              <p className="text-sm mt-1">Try adjusting your search or filter</p>
            </div>
          ) : (
            filteredEqubs.map((equb) => {
              const isSelected = selected?.id === equb.id;
              return (
                <motion.div
                  key={equb.id}
                  onClick={() => onSelect(equb)}
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                  className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${
                    isSelected
                      ? 'border-[#314fa0] bg-[#314fa0]/5 shadow-md'
                      : 'border-gray-200 bg-white hover:border-[#314fa0]/40 hover:shadow-sm'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <span className="text-3xl shrink-0">{equb.icon}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-black text-[#314fa0] text-sm leading-tight">{equb.name}</h4>
                        {isSelected && (
                          <div className="w-5 h-5 rounded-full bg-[#314fa0] flex items-center justify-center shrink-0">
                            <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                            </svg>
                          </div>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 mb-2 leading-relaxed line-clamp-2">{equb.description}</p>
                      <div className="flex gap-2 flex-wrap text-xs">
                        <span className="px-2 py-0.5 bg-[#314fa0]/10 text-[#314fa0] rounded font-bold">
                          ETB {equb.monthlyPayment.toLocaleString()}/mo
                        </span>
                        <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded font-bold">
                          Return: ETB {equb.expectedReturn.toLocaleString()}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded font-bold ${
                            equb.incomeLevel === 'low'
                              ? 'bg-amber-100 text-amber-700'
                              : equb.incomeLevel === 'medium'
                              ? 'bg-blue-100 text-blue-700'
                              : 'bg-green-100 text-green-700'
                          }`}
                        >
                          {equb.incomeLevel.charAt(0).toUpperCase() + equb.incomeLevel.slice(1)}
                        </span>
                        <span className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded font-bold">
                          {equb.members.toLocaleString()} members
                        </span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })
          )}
        </div>

        {selected && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-[#314fa0]/5 border border-[#314fa0]/20 rounded-xl p-4"
          >
            <p className="text-xs text-gray-600 mb-1">Selected group:</p>
            <p className="font-bold text-[#314fa0] text-sm">{selected.icon} {selected.name}</p>
            <p className="text-xs text-gray-500 mt-1">
              {selected.paymentCycle.duration}-month cycle · {selected.paymentMethods.length} payment methods available
            </p>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}
