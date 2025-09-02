import * as React from 'react';

interface QuantityInputProps {
  value: number;
  onChange: (newValue: number) => void;
  min?: number;
  max?: number;
}

export const QuantityInput: React.FC<QuantityInputProps> = ({ value, onChange, min = 0, max = 9999 }) => {
  const handleDecrement = () => {
    const newValue = Math.max(min, value - 1);
    onChange(newValue);
  };

  const handleIncrement = () => {
    const newValue = Math.min(max, value + 1);
    onChange(newValue);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const num = parseInt(e.target.value, 10);
    if (isNaN(num)) {
      onChange(min);
    } else {
      onChange(Math.max(min, Math.min(max, num)));
    }
  };

  return (
    <div className="flex items-center justify-center border border-[color:var(--theme-border-primary)] rounded-lg w-[100px]">
      <button
        type="button"
        onClick={handleDecrement}
        className="px-2 py-1 text-lg font-bold text-[color:var(--theme-text-secondary)] hover:text-[color:var(--theme-primary-accent)] focus:outline-none"
        aria-label="Decrement quantity"
      >
        -
      </button>
      <input
        type="text"
        value={value}
        onChange={handleChange}
        className="w-full text-center border-l border-r border-[color:var(--theme-border-primary)] focus:outline-none"
        aria-label="Current quantity"
      />
      <button
        type="button"
        onClick={handleIncrement}
        className="px-2 py-1 text-lg font-bold text-[color:var(--theme-text-secondary)] hover:text-[color:var(--theme-primary-accent)] focus:outline-none"
        aria-label="Increment quantity"
      >
        +
      </button>
    </div>
  );
};
