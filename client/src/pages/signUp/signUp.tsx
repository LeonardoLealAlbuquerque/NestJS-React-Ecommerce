import { Controller, useForm, type SubmitHandler } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { createUserRequest } from "../../services/user";
import { toast } from "sonner";
import "../signIn/signIn.css";

interface IFormInput {
  name: string;
  email: string;
  password: string;
}

const SignUp = () => {
  const navigate = useNavigate();

  const { control, handleSubmit } = useForm<IFormInput>({
    defaultValues: {
      name: "",
      email: "",
      password: "",
    },
  });

  const onSubmit: SubmitHandler<IFormInput> = async (values) => {
    try {
      await createUserRequest(values);

      toast.success("Cadastro realizado com sucesso.");
      navigate("/signIn");
    } catch {
      toast.error("Não foi possível concluir o cadastro. Verifique os dados e tente novamente.");
    }
  };

  return (
    <form
      className="signin-page"
      aria-labelledby="signup-title"
      onSubmit={handleSubmit(onSubmit)}
    >
      <div className="signin-card">
        <header className="signin-heading">
          <span className="signin-eyebrow">Cadastro</span>
          <h1 id="signup-title">Crie sua conta</h1>
          <p>Cadastre-se para começar suas compras.</p>
        </header>

        <Controller
          name="name"
          control={control}
          rules={{ required: "Nome é obrigatório" }}
          render={({ field, fieldState }) => (
            <div className="signin-field">
              <label htmlFor="signup-name">Nome</label>
              <input
                {...field}
                id="signup-name"
                className="signin-input"
                type="text"
                autoComplete="name"
                aria-invalid={Boolean(fieldState.error)}
                aria-describedby={
                  fieldState.error ? "signup-name-error" : undefined
                }
                placeholder="Seu nome"
              />
              {fieldState.error && (
                <span
                  className="signin-error"
                  id="signup-name-error"
                  role="alert"
                >
                  {fieldState.error.message}
                </span>
              )}
            </div>
          )}
        />
        <Controller
          name="email"
          control={control}
          rules={{ required: "Email é obrigatório" }}
          render={({ field, fieldState }) => (
            <div className="signin-field">
              <label htmlFor="signup-email">Email</label>
              <input
                {...field}
                id="signup-email"
                className="signin-input"
                type="email"
                autoComplete="email"
                aria-invalid={Boolean(fieldState.error)}
                aria-describedby={
                  fieldState.error ? "signup-email-error" : undefined
                }
                placeholder="voce@exemplo.com"
              />
              {fieldState.error && (
                <span
                  className="signin-error"
                  id="signup-email-error"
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
              <label htmlFor="signup-password">Senha</label>
              <input
                {...field}
                id="signup-password"
                className="signin-input"
                type="password"
                autoComplete="new-password"
                aria-invalid={Boolean(fieldState.error)}
                aria-describedby={
                  fieldState.error ? "signup-password-error" : undefined
                }
                placeholder="Crie uma senha"
              />
              {fieldState.error && (
                <span
                  className="signin-error"
                  id="signup-password-error"
                  role="alert"
                >
                  {fieldState.error.message}
                </span>
              )}
            </div>
          )}
        />

        <button className="signin-submit" type="submit">
          Cadastrar
        </button>

        <p className="signin-footer">
          Já tem uma conta?
          <Link to="/signin">Entrar</Link>
        </p>
      </div>
    </form>
  );
};

export default SignUp;
