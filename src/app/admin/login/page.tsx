import Header from "@/components/Header";
import LoginForm from "./LoginForm";
import { ORGANIZATION } from "@/config/organizace";

export const dynamic = "force-dynamic";

export const metadata = { title: `Přihlášení do administrace – ${ORGANIZATION.name}` };

export default function LoginPage() {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-content px-5 py-16">
        <div className="mx-auto max-w-sm rounded-xl bg-white p-8 shadow-sm">
          <h1 className="text-2xl font-bold text-dark">AMOS – administrace OPJAK</h1>
          <p className="mt-2 text-sm text-muted">
            {ORGANIZATION.texts.adminLoginHint}
          </p>
          <div className="mt-6">
            <LoginForm />
          </div>
        </div>
      </main>
    </>
  );
}
