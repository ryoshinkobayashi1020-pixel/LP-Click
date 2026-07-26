"use client";

import { useEffect, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { useCurrentUserEmail } from "@/lib/use-current-user";
import { PageHeader } from "@/components/PageHeader";

function useCurrentCompanyName(): string | null {
  const [companyName, setCompanyName] = useState<string | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const supabase = getSupabaseBrowserClient();

    async function load() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from("profiles")
        .select("company_id")
        .eq("id", user.id)
        .maybeSingle();
      if (!profile) return;

      const { data: company } = await supabase
        .from("companies")
        .select("name")
        .eq("id", profile.company_id)
        .maybeSingle();
      if (company) setCompanyName(company.name);
    }

    load();
  }, []);

  return companyName;
}

type Message = { type: "success" | "error"; text: string };

function MessageBanner({ message }: { message: Message | null }) {
  if (!message) return null;
  return (
    <p
      className={`rounded-md border px-3 py-2 text-sm ${
        message.type === "success"
          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
          : "border-red-200 bg-red-50 text-red-600"
      }`}
    >
      {message.text}
    </p>
  );
}

export default function SettingsPage() {
  const currentEmail = useCurrentUserEmail();
  const companyName = useCurrentCompanyName();

  const [newEmail, setNewEmail] = useState("");
  const [emailSubmitting, setEmailSubmitting] = useState(false);
  const [emailMessage, setEmailMessage] = useState<Message | null>(null);

  async function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    setEmailMessage(null);
    if (!isSupabaseConfigured()) {
      setEmailMessage({ type: "error", text: "Supabaseが未設定です。.env.local を設定してください。" });
      return;
    }
    setEmailSubmitting(true);
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.auth.updateUser({ email: newEmail });
    setEmailSubmitting(false);
    if (error) {
      setEmailMessage({ type: "error", text: error.message });
      return;
    }
    setEmailMessage({
      type: "success",
      text: "確認メールを送信しました。新しいメールアドレス宛のリンクをクリックすると変更が完了します。",
    });
    setNewEmail("");
  }

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newPasswordConfirm, setNewPasswordConfirm] = useState("");
  const [passwordSubmitting, setPasswordSubmitting] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState<Message | null>(null);

  async function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPasswordMessage(null);

    if (!isSupabaseConfigured()) {
      setPasswordMessage({ type: "error", text: "Supabaseが未設定です。.env.local を設定してください。" });
      return;
    }
    if (newPassword.length < 8) {
      setPasswordMessage({ type: "error", text: "新しいパスワードは8文字以上で入力してください。" });
      return;
    }
    if (newPassword !== newPasswordConfirm) {
      setPasswordMessage({ type: "error", text: "新しいパスワード（確認）が一致しません。" });
      return;
    }
    if (!currentEmail) {
      setPasswordMessage({ type: "error", text: "ログイン情報の取得に失敗しました。再読み込みしてください。" });
      return;
    }

    setPasswordSubmitting(true);
    const supabase = getSupabaseBrowserClient();

    // 現在のパスワードを検証してからでないと変更できないようにする
    const { error: reauthError } = await supabase.auth.signInWithPassword({
      email: currentEmail,
      password: currentPassword,
    });
    if (reauthError) {
      setPasswordSubmitting(false);
      setPasswordMessage({ type: "error", text: "現在のパスワードが正しくありません。" });
      return;
    }

    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setPasswordSubmitting(false);
    if (error) {
      setPasswordMessage({ type: "error", text: error.message });
      return;
    }
    setPasswordMessage({ type: "success", text: "パスワードを変更しました。" });
    setCurrentPassword("");
    setNewPassword("");
    setNewPasswordConfirm("");
  }

  return (
    <div className="space-y-6 max-w-xl">
      <PageHeader title="設定" description="ログインID（メールアドレス）とパスワードを変更できます。" />

      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h3 className="text-sm font-semibold text-slate-700">組織</h3>
        <p className="mt-1 text-sm text-slate-500">
          会社名: <span className="text-slate-700">{companyName ?? "読み込み中…"}</span>
        </p>
      </div>

      <form onSubmit={handleEmailSubmit} className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-700">ログインID（メールアドレス）</h3>
          <p className="mt-1 text-sm text-slate-500">
            現在のログインID: <span className="text-slate-700">{currentEmail ?? "読み込み中…"}</span>
          </p>
        </div>
        <div>
          <label htmlFor="newEmail" className="block text-sm font-medium text-slate-700 mb-1.5">
            新しいメールアドレス
          </label>
          <input
            id="newEmail"
            type="email"
            required
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            placeholder="new-admin@example.com"
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
          />
        </div>
        <MessageBanner message={emailMessage} />
        <button
          type="submit"
          disabled={emailSubmitting}
          className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
        >
          {emailSubmitting ? "送信中…" : "変更する"}
        </button>
      </form>

      <form onSubmit={handlePasswordSubmit} className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <h3 className="text-sm font-semibold text-slate-700">パスワード変更</h3>
        <div>
          <label htmlFor="currentPassword" className="block text-sm font-medium text-slate-700 mb-1.5">
            現在のパスワード
          </label>
          <input
            id="currentPassword"
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
          />
        </div>
        <div>
          <label htmlFor="newPassword" className="block text-sm font-medium text-slate-700 mb-1.5">
            新しいパスワード（8文字以上）
          </label>
          <input
            id="newPassword"
            type="password"
            required
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
          />
        </div>
        <div>
          <label htmlFor="newPasswordConfirm" className="block text-sm font-medium text-slate-700 mb-1.5">
            新しいパスワード（確認）
          </label>
          <input
            id="newPasswordConfirm"
            type="password"
            required
            minLength={8}
            value={newPasswordConfirm}
            onChange={(e) => setNewPasswordConfirm(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
          />
        </div>
        <MessageBanner message={passwordMessage} />
        <button
          type="submit"
          disabled={passwordSubmitting}
          className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
        >
          {passwordSubmitting ? "変更中…" : "変更する"}
        </button>
      </form>
    </div>
  );
}
