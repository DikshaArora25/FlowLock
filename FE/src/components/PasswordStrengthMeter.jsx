import { useMemo } from 'react';
import { calculatePasswordStrength } from '../utils/passwordUtils.js';

const CRITERIA_ITEMS = [
  { key: 'length', label: '8+ Characters' },
  { key: 'upper', label: 'Uppercase letter' },
  { key: 'lower', label: 'Lowercase letter' },
  { key: 'number', label: 'Number (0-9)' },
  { key: 'special', label: 'Special character (!@#$%^&*)' },
  { key: 'maxBytes', label: '72 UTF-8 bytes max' }
];

export const PasswordStrengthMeter = ({ password }) => {
  const strength = useMemo(
    () => calculatePasswordStrength(password),
    [password]
  );

  if (!password) return null;

  return (
    <div className="mt-2 flex flex-col gap-2">
      <div className="flex justify-between items-center text-[11px]">
        <span className="text-flow-dim">Strength:</span>
        <span
          className="font-bold uppercase tracking-wider"
          style={{ color: strength.color }}
        >
          {strength.label}
        </span>
      </div>
      <div className="w-full h-1.5 bg-flow-primary rounded overflow-hidden flex">
        <div
          className="h-full rounded transition-all duration-300"
          style={{
            width: `${strength.percent}%`,
            backgroundColor: strength.color
          }}
        />
      </div>
      <div className="grid grid-cols-2 gap-1.5 mt-1">
        {CRITERIA_ITEMS.map((item) => {
          const met = strength.criteria[item.key];
          return (
            <div
              key={item.key}
              className={`text-[11px] flex items-center gap-1.5 transition-colors ${
                met
                  ? 'text-flow-done font-semibold'
                  : item.key === 'maxBytes'
                  ? 'text-flow-locked font-semibold'
                  : 'text-flow-dim'
              } ${item.spanTwo ? 'col-span-2' : ''}`}
            >
              <span className="text-[11px]">
                {met ? '✓' : item.key === 'maxBytes' ? '✕' : '○'}
              </span>{' '}
              {item.label}
            </div>
          );
        })}
      </div>
      {!strength.withinByteLimit && (
        <div className="text-[11px] text-flow-locked font-medium" role="alert">
          Password cannot exceed 72 UTF-8 bytes ({strength.byteLength}/72 bytes).
        </div>
      )}
    </div>
  );
};
