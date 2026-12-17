import React from 'react';
import { HardHat, Database } from 'lucide-react';

export const SetupNotice: React.FC = () => {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-teal-700 text-white flex items-center justify-center">
            <HardHat className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900">BuildTrack Setup</h1>
            <p className="text-xs text-slate-500">Connect your free Supabase project</p>
          </div>
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 text-xs text-amber-900 space-y-1.5">
          <div className="flex items-center gap-1.5 font-semibold">
            <Database className="w-4 h-4" />
            <span>Supabase environment variables missing</span>
          </div>
          <p className="leading-relaxed">
            Copy <code className="bg-amber-100 px-1 rounded">.env.example</code> to{' '}
            <code className="bg-amber-100 px-1 rounded">.env.local</code> and add your Supabase
            Project URL &amp; Publishable Key (or set them in Vercel Environment Variables).
          </p>
        </div>

        <ol className="text-xs text-slate-600 space-y-2 list-decimal list-inside leading-relaxed">
          <li>Create a free project at <strong>supabase.com</strong>.</li>
          <li>
            Run <code className="bg-slate-100 px-1 rounded">supabase/schema.sql</code> in the
            Supabase SQL Editor.
          </li>
          <li>
            Add <code className="bg-slate-100 px-1 rounded">VITE_SUPABASE_URL</code> and{' '}
            <code className="bg-slate-100 px-1 rounded">VITE_SUPABASE_PUBLISHABLE_KEY</code> (never
            use the Secret key in the browser).
          </li>
          <li>Restart the dev server or redeploy on Vercel.</li>
        </ol>
      </div>
    </div>
  );
};
