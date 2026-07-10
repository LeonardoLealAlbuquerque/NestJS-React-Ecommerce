import { Controller, useForm, type SubmitHandler } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { loginRequest } from "../../services/auth";
import { useAuth } from "../../context/authContext";
import "./signIn.css";

interface IFormInput {
  email: string;
  password: string;
}

const Signin = () => {
  const navigate = useNavigate();
  const { login } = useAuth();

  const { control, handleSubmit, setError, clearErrors } = useForm({
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit: SubmitHandler<IFormInput> = async (values) => {
    try {
      const { data } = await loginRequest(values);

      login(data.accessToken, data.refreshToken);

      navigate("/home");
    } catch {
      setError("root", {
        message: "Email ou senha inválidos",
      });
    }
  };

  return (
    <form className="signin-container" onSubmit={handleSubmit(onSubmit)}>
      <div className="content">
        <label className="labelTitle">LOGIN</label>

        <Controller
          name="email"
          control={control}
          rules={{ required: "Email é obrigatório" }}
          render={({ field, fieldState }) => (
            <>
              <input
                {...field}
                className="input"
                type="email"
                placeholder="Digite seu Email"
              />
              {fieldState.error && (
                <span className="labelError">{fieldState.error.message}</span>
              )}
            </>
          )}
        />

        <Controller
          name="password"
          control={control}
          rules={{ required: "Senha é obrigatória" }}
          render={({ field, fieldState }) => (
            <>
              <input
                {...field}
                className="input"
                type="password"
                placeholder="Digite sua Senha"
                onChange={(e) => {
                  field.onChange(e);
                  clearErrors("root");
                }}
              />
              {fieldState.error && (
                <span className="labelError">{fieldState.error.message}</span>
              )}
            </>
          )}
        />

        <button className="buttonForm" type="submit">
          Entrar
        </button>

        <label className="labelSignin">
          Não tem uma conta?
          <strong>
            <Link to="/signup">&nbsp;Registre-se</Link>
          </strong>
        </label>
      </div>
    </form>
  );
};

export default Signin;
