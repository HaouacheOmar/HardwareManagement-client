import {
  useEffect,
  useState,
  type CSSProperties,
  type FormEvent,
} from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Gauge,
  PackageCheck,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { getErrorMessage } from "@/api/client";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const from =
    (location.state as { from?: string } | null)?.from &&
    (location.state as { from?: string }).from !== "/login"
      ? (location.state as { from: string }).from
      : "/";

  useEffect(() => {
    document.title = "Connexion — Parc IT";
  }, []);

  if (user) {
    return <Navigate to={from} replace />;
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError("Renseignez votre email professionnel et votre mot de passe.");
      return;
    }

    setSubmitting(true);
    try {
      await login({ email: email.trim(), password });
      navigate(from, { replace: true });
    } catch (loginError) {
      setError(getErrorMessage(loginError));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-page">
      <ThemeToggle className="theme-toggle--floating" />
      <div className="login-shell">
        <section className="login-brand">
          <span className="login-brand__aura" aria-hidden />
          <div className="login-brand__brand">
            <span className="login-brand__mark">
              <img
                src="/logo-sofinance.svg"
                alt="Logo Sofinance SPA"
                className="login-brand__logo"
              />
            </span>
            <span className="login-brand__wordmark">
              <span className="sr-only">SOFINANCE SPA</span>
              <span className="login-brand__wordmark-name" aria-hidden="true">
                {"SOFINANCE".split("").map((char, index) => (
                  <span
                    key={`${char}-${index}`}
                    className="login-brand__letter"
                    style={{ "--letter-index": index } as CSSProperties}
                  >
                    {char}
                  </span>
                ))}
              </span>
              <span className="login-brand__wordmark-suffix" aria-hidden="true">
                {"SPA".split("").map((char, index) => (
                  <span
                    key={`${char}-${index}`}
                    className="login-brand__letter"
                    style={
                      { "--letter-index": index + 10 } as CSSProperties
                    }
                  >
                    {char}
                  </span>
                ))}
              </span>
            </span>
          </div>

          <div className="login-brand__content">
            <span className="login-brand__eyebrow">
              <ShieldCheck size={14} />
              Gestion du parc informatique
            </span>
            <h1 className="login-brand__title">
              Pilotez vos équipements,
              <br />
              vos stocks et vos retours.
            </h1>
            <p className="login-brand__text">
              Une plateforme unique pour tracer chaque affectation, chaque
              dotation et chaque relevé de compteur.
            </p>

            <div className="login-brand__features">
              <div className="login-brand__feature">
                <span className="login-brand__feature-icon">
                  <PackageCheck size={16} />
                </span>
                Mouvements de stock tracés et bons générés automatiquement
              </div>
              <div className="login-brand__feature">
                <span className="login-brand__feature-icon">
                  <Gauge size={16} />
                </span>
                Relevés de compteurs et contrôle des consommables installés
              </div>
              <div className="login-brand__feature">
                <span className="login-brand__feature-icon">
                  <ShieldCheck size={16} />
                </span>
                Audit des retours et détection des anomalies par département
              </div>
            </div>
          </div>

          <p className="login-brand__footer">
            © {new Date().getFullYear()} Parc IT · Service informatique
          </p>
        </section>

        <section className="login-panel">
          <div className="login-form">
            <span className="login-form__mark" aria-hidden>
              <img
                src="/logo-sofinance.svg"
                alt=""
                className="login-form__logo"
              />
            </span>
            <h2 className="login-form__title">Bienvenue</h2>
            <p className="login-form__subtitle">
              Connectez-vous avec votre compte professionnel pour accéder à
              votre espace.
            </p>

            <form onSubmit={handleSubmit} noValidate>
              <div className="login-form__fields">
                {error && (
                  <div className="error-state" role="alert">
                    <span>{error}</span>
                  </div>
                )}

                <Field label="Adresse email" htmlFor="login-email" required>
                  <Input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    autoFocus
                    placeholder="nom.prenom@sofinance.inves"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                  />
                </Field>

                <Field label="Mot de passe" htmlFor="login-password" required>
                  <div className="password-input">
                    <Input
                      id="login-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      placeholder="Votre mot de passe"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                    />
                    <button
                      type="button"
                      className="password-input__toggle"
                      onClick={() => setShowPassword((visible) => !visible)}
                      aria-label={
                        showPassword
                          ? "Masquer le mot de passe"
                          : "Afficher le mot de passe"
                      }
                    >
                      {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                </Field>

                <Button
                  type="submit"
                  size="lg"
                  block
                  loading={submitting}
                  icon={!submitting ? <ArrowRight size={17} /> : undefined}
                >
                  Se connecter
                </Button>
              </div>
            </form>

            <p className="login-form__footer">
              Un problème d'accès ? Contactez le service informatique.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
