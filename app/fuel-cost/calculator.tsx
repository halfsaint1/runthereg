'use client';
import { useState } from 'react';
export function Calculator() {
  const [inputs, setInputs] = useState(['100', '45', '145.9']);
  const [miles, mpg, price] = inputs.map(Number);
  const litres = (miles / mpg) * 4.54609;
  const cost = (litres * price) / 100;
  const valid = inputs.every((n) => Number(n) > 0 && Number(n) <= 1e6) && Number.isFinite(cost);
  return (
    <div className="calculator">
      {['Distance (miles)', 'Fuel economy (UK mpg)', 'Fuel price (pence per litre)'].map(
        (name, index) => (
          <label key={name}>
            {name}
            <input
              type="number"
              min="0.01"
              max="1000000"
              step="any"
              inputMode="decimal"
              value={inputs[index]}
              onChange={(e) => setInputs(inputs.map((v, i) => (i === index ? e.target.value : v)))}
            />
          </label>
        )
      )}
      <output>
        {valid ? (
          <>
            <span>Estimated cost</span>
            <strong>£{cost.toFixed(2)}</strong>
            <span>
              {litres.toFixed(2)} litres · {((cost * 100) / miles).toFixed(1)}p per mile
            </span>
          </>
        ) : (
          'Enter positive values up to 1,000,000.'
        )}
      </output>
    </div>
  );
}
