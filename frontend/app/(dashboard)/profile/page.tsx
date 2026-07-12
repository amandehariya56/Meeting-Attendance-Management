'use client';

import { useAppSelector } from '@/store/hooks';
import Card, { CardHeader } from '@/components/ui/Card';
import { User, Mail, Shield, Clock } from 'lucide-react';

export default function ProfilePage() {
  const { user } = useAppSelector((s) => s.auth);

  if (!user) return null;

  return (
    <div className="space-y-6 max-w-xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Your Profile</h1>
        <p className="text-slate-500">View your account details and role permissions.</p>
      </div>

      <Card>
        <CardHeader title="Account Details" />
        <div className="p-5 pt-0 space-y-4 text-sm text-slate-600">
          <div className="flex items-center gap-4 border-b border-slate-100 pb-4">
            {user.avatar ? (
              <img src={user.avatar} alt={user.name} className="h-16 w-16 rounded-full ring-2 ring-indigo-500/20" />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-indigo-100 text-2xl font-bold text-indigo-700">
                {user.name.charAt(0)}
              </div>
            )}
            <div>
              <h3 className="text-lg font-semibold text-slate-900">{user.name}</h3>
              <p className="text-slate-400 capitalize">{user.role} Account</p>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <Mail className="h-5 w-5 text-slate-400" />
              <div>
                <p className="text-xs text-slate-400 font-medium">Email Address</p>
                <p className="text-slate-800">{user.email}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Shield className="h-5 w-5 text-slate-400" />
              <div>
                <p className="text-xs text-slate-400 font-medium">Account Role</p>
                <p className="text-slate-800 capitalize">{user.role}</p>
              </div>
            </div>

            {user.lastLogin && (
              <div className="flex items-center gap-3">
                <Clock className="h-5 w-5 text-slate-400" />
                <div>
                  <p className="text-xs text-slate-400 font-medium">Last Login Session</p>
                  <p className="text-slate-800">{new Date(user.lastLogin).toLocaleString()}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}
