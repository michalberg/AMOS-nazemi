import Header from "@/components/Header";
import LoginForm from "./LoginForm";

export const dynamic = "force-dynamic";

export const metadata = { title: "Přihlášení do administrace – Fakta o klimatu" };

export default function LoginPage() {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-content px-5 py-16">
        <div className="mx-auto max-w-sm rounded-xl bg-white p-8 shadow-sm">
          <h1 className="text-2xl font-bold text-dark">Administrace akcí</h1>
          <p className="mt-2 text-sm text-muted">
            Přihlaste se firemním účtem Fakta o klimatu.
          </p>
          <div className="mt-6">
            <LoginForm />
          </div>
        </div>
      </main>
    </>
  );
}
