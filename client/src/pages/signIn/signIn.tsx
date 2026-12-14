import { Controller, useForm, type SubmitHandler } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { loginRequest } from "../../services/auth";
import { useAuth } from "../../context/authContext";
import { toast } from "sonner";
import "./signIn.css";

interface IFormInput {
  email: string;
  password: string;
}

const Signin = () => {
  const navigate = useNavigate();
  const { login } = useAuth();

  const { control, handleSubmit } = useForm<IFormInput>({
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit: SubmitHandler<IFormInput> = async (values) => {
    try {
      const { data } = await loginRequest(values);

      login(data.accessToken, data.refreshToken);

      toast.success("Login realizado com sucesso.");
      navigate("/home");
    } catch {
      toast.error("Email ou senha inválidos.");
    }
  };

  return (
    <form
      className="signin-page"
      aria-labelledby="signin-title"
      onSubmit={handleSubmit(onSubmit)}
    >
      <div className="signin-card">
        <header className="signin-heading">
          <span className="signin-eyebrow">Sua loja online</span>
          <h1 id="signin-title">Bem-vindo de volta</h1>
          <p>Entre para continuar suas compras.</p>
        </header>

        <Controller
          name="email"
          control={control}
          rules={{ required: "Email é obrigatório" }}
          render={({ field, fieldState }) => (
            <div className="signin-field">
              <label htmlFor="signin-email">Email</label>
              <input
                {...field}
                id="signin-email"
                className="signin-input"
                type="email"
                autoComplete="email"
                aria-invalid={Boolean(fieldState.error)}
                aria-describedby={
                  fieldState.error ? "signin-email-error" : undefined
                }
                placeholder="voce@exemplo.com"
              />
              {fieldState.error && (
                <span
                  className="signin-error"
                  id="signin-email-error"
                  role="alert"
                >
                  {fieldState.error.message}
                </span>
              )}
            </div>
          )}
        />

        <Controller
          name="password"
          control={control}
          rules={{ required: "Senha é obrigatória" }}
          render={({ field, fieldState }) => (
            <div className="signin-field">
              <label htmlFor="signin-password">Senha</label>
              <input
                {...field}
                id="signin-password"
                className="signin-input"
                type="password"
                autoComplete="current-password"
                aria-invalid={Boolean(fieldState.error)}
                aria-describedby={
                  fieldState.error ? "signin-password-error" : undefined
                }
                placeholder="Digite sua senha"
              />
              {fieldState.error && (
                <span
                  className="signin-error"
                  id="signin-password-error"
                  role="alert"
                >
                  {fieldState.error.message}
                </span>
              )}
            </div>
          )}
        />

        <button className="signin-submit" type="submit">
          Entrar
        </button>

        <p className="signin-footer">
          Não tem uma conta?
          <Link to="/signup">Registre-se</Link>
        </p>
      </div>
    </form>
  );
};

export default Signin;
