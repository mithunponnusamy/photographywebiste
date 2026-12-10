import { LoginForm } from "./login-form";

export const metadata = { title: "Admin login", robots: { index: false, follow: false } };

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-orange-600 via-pink-600 to-purple-700 p-4">
      <div className="w-full max-w-sm rounded-2xl bg-black/25 p-8 shadow-2xl backdrop-blur">
        <h1 className="text-2xl font-bold text-white">Admin sign in</h1>
        <p className="mb-6 mt-1 text-sm text-white/90">Manage your photos, categories and team.</p>
        <LoginForm />
      </div>
    </main>
  );
}
