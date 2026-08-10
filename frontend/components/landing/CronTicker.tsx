'use client';

import { useEffect, useState } from 'react';

type FieldState = 'normal' | 'warning' | 'critical';

const FIELDS = [
  { value: '*/5', label: 'menit' },
  { value: '*', label: 'jam' },
  { value: '*', label: 'tanggal' },
  { value: '*', label: 'bulan' },
  { value: '*', label: 'hari' },
] as const;

const JOB_NAME = 'backup_database.sh';

/**
 * Signature element: menampilkan cron expression asli sebagai 5 "slot" yang
 * berdetak. Setiap beberapa detik, satu slot berubah status (normal/warning/
 * critical) merepresentasikan AI mendeteksi anomali pada eksekusi berikutnya —
 * ini bukan animasi dekoratif, tapi menunjukkan mekanisme inti produk.
 */
export default function CronTicker() {
  const [tick, setTick] = useState(0);
  const [fieldStates, setFieldStates] = useState<FieldState[]>(['normal', 'normal', 'normal', 'normal', 'normal']);
  const [statusLabel, setStatusLabel] = useState('Normal');

  useEffect(() => {
    const interval = setInterval(() => {
      setTick((t) => t + 1);
    }, 1800);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const cycle = tick % 6;
    if (cycle === 2) {
      setFieldStates(['warning', 'normal', 'normal', 'normal', 'normal']);
      setStatusLabel('Warning — durasi eksekusi naik 40%');
    } else if (cycle === 4) {
      setFieldStates(['critical', 'normal', 'normal', 'normal', 'normal']);
      setStatusLabel('Critical — 3x gagal berturut-turut');
    } else {
      setFieldStates(['normal', 'normal', 'normal', 'normal', 'normal']);
      setStatusLabel('Normal');
    }
  }, [tick]);

  const statusColor =
    statusLabel.startsWith('Critical') ? 'text-danger' : statusLabel.startsWith('Warning') ? 'text-amber' : 'text-teal';

  return (
    <div className="w-full max-w-md rounded-lg border border-border bg-panel p-6">
      <div className="flex items-center justify-between mb-4">
        <span className="font-mono text-xs text-muted">{JOB_NAME}</span>
        <span className="flex items-center gap-1.5">
          <span
            className={`h-1.5 w-1.5 rounded-full animate-pulse ${
              statusLabel === 'Normal' ? 'bg-teal' : statusLabel.startsWith('Warning') ? 'bg-amber' : 'bg-danger'
            }`}
          />
          <span className="font-mono text-[11px] text-muted">live</span>
        </span>
      </div>

      <div className="flex gap-1.5 font-mono text-lg font-medium">
        {FIELDS.map((field, i) => (
          <div key={i} className="flex-1 text-center">
            <div
              className={`rounded-sm border py-2.5 transition-colors duration-500 ${
                fieldStates[i] === 'critical'
                  ? 'border-danger/50 bg-danger/10 text-danger'
                  : fieldStates[i] === 'warning'
                  ? 'border-amber/50 bg-amber/10 text-amber'
                  : 'border-border bg-panel2 text-ink'
              }`}
            >
              {field.value}
            </div>
            <div className="mt-1 font-body text-[10px] uppercase tracking-wide text-muted">{field.label}</div>
          </div>
        ))}
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
        <span className="font-body text-xs text-muted">Status AI Detection</span>
        <span className={`font-mono text-xs font-medium transition-colors duration-500 ${statusColor}`}>
          {statusLabel}
        </span>
      </div>
    </div>
  );
}
