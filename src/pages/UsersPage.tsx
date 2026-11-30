import React, { useEffect, useState } from "react";
import { Users, UserPlus, KeyRound, Trash2, AlertCircle, CheckCircle2 } from "lucide-react";
import { apiFetch, ApiException } from "../lib/api";
import { User, UserRole } from "../types/wms";
import { useAuth } from "../context/AuthContext";

export const UsersPage: React.FC = () => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [newUsername, setNewUsername] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState<UserRole>("TECHNICIAN");
  const [creating, setCreating] = useState(false);
  const [roleDrafts, setRoleDrafts] = useState<Record<number, UserRole>>({});

  const loadUsers = async () => {
    setLoading(true);
    try {
      const list = await apiFetch<User[]>("/api/v1/admin/users/");
      setUsers(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load users.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setError(null);
    setNotice(null);
    try {
      await apiFetch<User>("/api/v1/admin/users/", {
        method: "POST",
        body: JSON.stringify({
          username: newUsername.trim().toLowerCase(),
          password: newPassword,
          role: newRole,
        }),
      });
      setNewUsername("");
      setNewPassword("");
      setNotice("User created successfully.");
      await loadUsers();
    } catch (err) {
      setError(err instanceof ApiException ? err.envelope.message : "Failed to create user.");
    } finally {
      setCreating(false);
    }
  };

  const handleRoleChange = async (id: number, role: UserRole) => {
    setError(null);
    setNotice(null);
    try {
      await apiFetch<User>(`/api/v1/admin/users/${id}/`, {
        method: "PATCH",
        body: JSON.stringify({ role }),
      });
      setNotice("Role updated.");
      await loadUsers();
    } catch (err) {
      setError(err instanceof ApiException ? err.envelope.message : "Failed to update role.");
    }
  };

  const handleToggleActive = async (id: number, isActive: boolean, username: string) => {
    setError(null);
    setNotice(null);
    try {
      await apiFetch<User>(`/api/v1/admin/users/${id}/`, {
        method: "PATCH",
        body: JSON.stringify({ is_active: isActive }),
      });
      setNotice(`${username} ${isActive ? "activated" : "deactivated"}.`);
      await loadUsers();
    } catch (err) {
      setError(err instanceof ApiException ? err.envelope.message : "Failed to update user status.");
    }
  };

  const handleResetPassword = async (id: number, username: string) => {
    const pw = window.prompt(`Enter new password (min 8 chars) for ${username}:`);
    if (!pw) return;
    setError(null);
    setNotice(null);
    try {
      await apiFetch(`/api/v1/admin/users/${id}/reset-password/`, {
        method: "POST",
        body: JSON.stringify({ password: pw }),
      });
      setNotice(`Password reset for ${username}.`);
    } catch (err) {
      setError(err instanceof ApiException ? err.envelope.message : "Failed to reset password.");
    }
  };

  const handleDelete = async (id: number, username: string) => {
    if (!window.confirm(`Revoke access for ${username}?`)) return;
    setError(null);
    setNotice(null);
    try {
      await apiFetch(`/api/v1/admin/users/${id}/`, { method: "DELETE" });
      setNotice(`Access revoked for ${username}.`);
      await loadUsers();
    } catch (err) {
      setError(err instanceof ApiException ? err.envelope.message : "Failed to revoke user.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2.5">
        <Users className="w-5 h-5 text-slate-700" />
        <div>
          <h1 className="text-xl font-bold text-slate-900">User & RBAC Administration</h1>
          <p className="text-xs text-slate-500">Provision operator accounts, assign roles, and revoke access</p>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      <form
        onSubmit={handleCreate}
        className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
      >
        <div>
          <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
            Username
          </label>
          <input
            type="text"
            required
            value={newUsername}
            onChange={(e) => setNewUsername(e.target.value)}
            placeholder="operator_name"
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
            Password
          </label>
          <input
            type="password"
            required
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Min 8 characters"
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
            Role
          </label>
          <select
            value={newRole}
            onChange={(e) => setNewRole(e.target.value as UserRole)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
          >
            <option value="TECHNICIAN">TECHNICIAN</option>
            <option value="AUDITOR">AUDITOR</option>
            <option value="ADMIN">ADMIN</option>
          </select>
        </div>
        <button
          type="submit"
          disabled={creating}
          className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-50 min-h-[40px] flex items-center justify-center gap-2"
        >
          <UserPlus className="w-4 h-4" />
          {creating ? "Creating..." : "Create User"}
        </button>
      </form>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 font-semibold uppercase border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Username</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && users.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-slate-500">
                    Loading users...
                  </td>
                </tr>
              ) : (
                users.map((u) => {
                  const isSelf = currentUser?.id === u.id;
                  return (
                    <tr key={u.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-mono font-semibold text-slate-900">
                        {u.username} {isSelf && <span className="text-slate-400">(you)</span>}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <select
                            value={roleDrafts[u.id] ?? u.role}
                            disabled={isSelf}
                            onChange={(e) =>
                              setRoleDrafts((prev) => ({
                                ...prev,
                                [u.id]: e.target.value as UserRole,
                              }))
                            }
                            className="px-2.5 py-1.5 rounded border border-slate-300 font-mono text-xs bg-white disabled:opacity-60"
                          >
                            <option value="ADMIN">ADMIN</option>
                            <option value="TECHNICIAN">TECHNICIAN</option>
                            <option value="AUDITOR">AUDITOR</option>
                          </select>
                          {!isSelf && (
                            <button
                              type="button"
                              onClick={() =>
                                handleRoleChange(u.id, roleDrafts[u.id] ?? u.role)
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-emerald-600 text-white hover:bg-emerald-700 font-medium text-xs"
                              title="Assign selected role"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Assign Role
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full font-mono text-[11px] font-semibold ${u.is_active
                            ? "bg-emerald-100 text-emerald-900"
                            : "bg-slate-200 text-slate-600"
                            }`}
                        >
                          {u.is_active ? "ACTIVE" : "REVOKED"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right space-x-2">
                        {!isSelf && !u.is_active && (
                          <button
                            type="button"
                            onClick={() => handleToggleActive(u.id, true, u.username)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-emerald-600 text-white hover:bg-emerald-700 font-medium"
                            title="Activate user"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Activate
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleResetPassword(u.id, u.username)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-slate-300 text-slate-700 hover:bg-slate-100"
                          title="Reset password"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                          Reset PW
                        </button>
                        {!isSelf && (
                          <button
                            type="button"
                            onClick={() => handleDelete(u.id, u.username)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-rose-200 text-rose-700 hover:bg-rose-50"
                            title="Revoke access"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Revoke
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default UsersPage;
