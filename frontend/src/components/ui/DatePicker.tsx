import React, { useState, useEffect } from 'react';
import * as Popover from '@radix-ui/react-popover';
import { format, addMonths, subMonths, startOfMonth, endOfMonth, startOfWeek, endOfWeek, isSameMonth, isSameDay, addDays, parseISO, isValid, parse, setMonth, setYear } from 'date-fns';
import { vi } from 'date-fns/locale';
import { CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react';

interface DatePickerProps {
  value?: string;
  onChange: (dateStr: string) => void;
  placeholder?: string;
  disabled?: boolean;
  minDate?: Date;
}

export function DatePicker({ value, onChange, placeholder = 'Ngày/Tháng/Năm', disabled = false, minDate }: DatePickerProps) {
  const [currentMonth, setCurrentMonth] = useState(value ? new Date(value) : new Date());
  const [isOpen, setIsOpen] = useState(false);
  const [inputValue, setInputValue] = useState('');

  // Sync input value with external value
  useEffect(() => {
    if (value) {
      const parsed = parseISO(value);
      if (isValid(parsed)) {
        setInputValue(format(parsed, 'dd/MM/yyyy'));
        if (isOpen) setCurrentMonth(parsed);
      }
    } else {
      setInputValue('');
      if (isOpen) setCurrentMonth(new Date());
    }
  }, [value, isOpen]);

  const selectedDate = value ? parseISO(value) : null;

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    const isDeleting = val.length < inputValue.length;
    
    // Remove all non-digits
    const clean = val.replace(/\D/g, '');
    let formatted = '';

    for (let i = 0; i < clean.length && i < 8; i++) {
      if (i === 2 || i === 4) {
        formatted += '/';
      }
      formatted += clean[i];
    }

    // Auto-append slash if user just finished typing day or month
    if (!isDeleting && (clean.length === 2 || clean.length === 4)) {
      formatted += '/';
    }

    setInputValue(formatted);
    
    // Parse input only when full 10 characters are entered (dd/MM/yyyy)
    if (formatted.length === 10) {
      const parsed = parse(formatted, 'dd/MM/yyyy', new Date());
      // Strict validation to prevent rollover (e.g., 35/05/2023 -> 04/06/2023)
      if (isValid(parsed) && format(parsed, 'dd/MM/yyyy') === formatted) {
        setCurrentMonth(parsed);
        onChange(format(parsed, 'yyyy-MM-dd'));
      } else {
        onChange(''); // Invalid date
      }
    } else {
      onChange(''); // Clear the backend value if input is incomplete
    }
  };

  const handleDateClick = (day: Date) => {
    onChange(format(day, 'yyyy-MM-dd'));
    setIsOpen(false);
  };

  const handleClear = () => {
    onChange('');
    setIsOpen(false);
  };

  const handleToday = () => {
    const today = new Date();
    onChange(format(today, 'yyyy-MM-dd'));
    setCurrentMonth(today);
    setIsOpen(false);
  };

  const renderHeader = () => {
    const currentYear = currentMonth.getFullYear();
    const years = Array.from({ length: 100 }, (_, i) => new Date().getFullYear() - 80 + i);
    const months = Array.from({ length: 12 }, (_, i) => i);

    return (
      <div className="flex justify-between items-center mb-4 gap-2">
        <button type="button" onClick={() => setCurrentMonth(subMonths(currentMonth, 1))} className="p-1.5 hover:bg-background rounded-full text-on-surface-variant transition-colors">
          <ChevronLeft size={16} />
        </button>
        
        <div className="flex gap-1">
          <select 
            value={currentMonth.getMonth()} 
            onChange={(e) => setCurrentMonth(setMonth(currentMonth, parseInt(e.target.value)))}
            className="text-sm font-semibold bg-transparent cursor-pointer hover:bg-background p-1 rounded focus:outline-none appearance-none"
          >
            {months.map(m => <option key={m} value={m}>Tháng {m + 1}</option>)}
          </select>
          <select 
            value={currentYear} 
            onChange={(e) => setCurrentMonth(setYear(currentMonth, parseInt(e.target.value)))}
            className="text-sm font-semibold bg-transparent cursor-pointer hover:bg-background p-1 rounded focus:outline-none appearance-none"
          >
            {years.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>

        <button type="button" onClick={() => setCurrentMonth(addMonths(currentMonth, 1))} className="p-1.5 hover:bg-background rounded-full text-on-surface-variant transition-colors">
          <ChevronRight size={16} />
        </button>
      </div>
    );
  };

  const renderDays = () => {
    const days = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
    return (
      <div className="grid grid-cols-7 gap-1 mb-2">
        {days.map((day, i) => (
          <div key={i} className="text-center font-bold text-[10px] uppercase text-disabled py-1">
            {day}
          </div>
        ))}
      </div>
    );
  };

  const renderCells = () => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(monthStart);
    const startDate = startOfWeek(monthStart, { weekStartsOn: 0 }); // Sunday as start
    const endDate = endOfWeek(monthEnd, { weekStartsOn: 0 });

    const rows = [];
    let days = [];
    let day = startDate;

    while (day <= endDate) {
      for (let i = 0; i < 7; i++) {
        const cloneDay = day;
        const isSelected = selectedDate && isSameDay(day, selectedDate);
        const isCurrentMonth = isSameMonth(day, monthStart);
        const isToday = isSameDay(day, new Date());

        const isPastMinDate = minDate && day < minDate && !isSameDay(day, minDate);

        days.push(
          <button
            type="button"
            key={day.toString()}
            onClick={() => !isPastMinDate && handleDateClick(cloneDay)}
            disabled={isPastMinDate}
            className={`
              w-8 h-8 flex items-center justify-center text-sm rounded-full transition-all duration-200 relative
              ${!isCurrentMonth ? 'text-gray-300 hover:text-on-surface-variant' : 'text-gray-700 hover:bg-blue-50'}
              ${isSelected ? 'bg-primary text-white hover:bg-blue-700 shadow-md shadow-blue-200' : ''}
              ${isToday && !isSelected ? 'text-primary font-bold bg-blue-50/50' : ''}
              ${isPastMinDate ? 'opacity-30 cursor-not-allowed hover:bg-transparent hover:text-gray-300' : ''}
            `}
          >
            {format(day, 'd')}
            {isToday && !isSelected && <span className="absolute bottom-1 w-1 h-1 bg-primary rounded-full"></span>}
          </button>
        );
        day = addDays(day, 1);
      }
      rows.push(
        <div className="grid grid-cols-7 gap-1 mb-1" key={day.toString()}>
          {days}
        </div>
      );
      days = [];
    }
    return <div>{rows}</div>;
  };

  return (
    <Popover.Root open={isOpen && !disabled} onOpenChange={setIsOpen}>
      <Popover.Trigger asChild>
        <div className={`relative group cursor-text ${disabled ? 'opacity-70 pointer-events-none' : ''}`}>
          <input
            type="text"
            value={inputValue}
            onChange={handleInputChange}
            placeholder={placeholder}
            disabled={disabled}
            className="w-full px-4 py-2 border border-default rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-background/50 pr-10 text-on-surface transition-colors group-hover:border-strong disabled:bg-gray-100 disabled:text-gray-500"
          />
          <CalendarIcon size={16} className="text-disabled absolute right-3 top-1/2 transform -translate-y-1/2 pointer-events-none group-hover:text-primary transition-colors" />
        </div>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content 
          className="bg-surface p-4 rounded-xl shadow-2xl border border-gray-100 w-[280px] z-50 animate-in fade-in zoom-in-95 data-[side=bottom]:slide-in-from-top-2 font-sans"
          sideOffset={5}
        >
          {renderHeader()}
          {renderDays()}
          {renderCells()}
          <div className="flex justify-between items-center mt-4 pt-3 border-t border-gray-100/60 text-sm">
            <button type="button" onClick={handleClear} className="text-on-surface-variant hover:text-red-500 hover:bg-red-50 rounded px-3 py-1.5 font-medium transition-colors">Xóa</button>
            <button type="button" onClick={handleToday} className="text-primary hover:bg-blue-50 rounded px-3 py-1.5 font-medium transition-colors">Hôm nay</button>
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
