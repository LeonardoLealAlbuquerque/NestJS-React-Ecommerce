import { Controller, useForm, type SubmitHandler } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { createUserRequest } from "../../services/user";

interface IFormInput {
  name: string;
  email: string;
  password: string;
}

const SignUp = () => {
  const navigate = useNavigate();

  const { control, handleSubmit, setError, clearErrors } = useForm({
    defaultValues: {
      name: "",
      email: "",
      password: "",
    },
  });

  const onSubmit: SubmitHandler<IFormInput> = async (values) => {
    try {
      await createUserRequest(values);

      navigate("/signIn");
    } catch {
      setError("root", {
        message: "Dados inválidos",
      });
    }
  };

  return (
    <form className="signin-container" onSubmit={handleSubmit(onSubmit)}>
      <div className="content">
        <label className="labelTitle">Cadastro</label>

        <Controller
          name="name"
          control={control}
          rules={{ required: "Nome é obrigatório" }}
          render={({ field, fieldState }) => (
            <>
              <input
                {...field}
                className="input"
                type="name"
                placeholder="Digite seu Nome"
              />
              {fieldState.error && (
                <span className="labelError">{fieldState.error.message}</span>
              )}
            </>
          )}
        />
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
          Cadastrar
        </button>

        <label className="labelSignin">
          <strong>
            <Link to="/signin">&nbsp;Entrar</Link>
          </strong>
        </label>
      </div>
    </form>
  );
};

export default SignUp;
