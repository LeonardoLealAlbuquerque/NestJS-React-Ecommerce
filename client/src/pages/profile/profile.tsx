import { Controller, useForm, type SubmitHandler } from "react-hook-form";

import type { IProfile, IUpdateProfileInput } from "../../interfaces/IProfile";
import { useEffect, useState } from "react";
import { ProfilesService } from "../../services/profiles";
import "./profile.css";

const Profile = () => {
  const { control, handleSubmit, setError, clearErrors, reset } = useForm<IUpdateProfileInput>();
  const [profile, setProfile] = useState<IProfile>();

  useEffect(() => {
    async function fetchProfile() {
      try {
        const data = await ProfilesService.getProfile();
        setProfile(data);
        
        reset({
          name: data.name,
          cpf: data.cpf,
          phone: data.phone,
          birthDate: data.birthDate,
        });

      } catch (error) {
        console.error("Erro ao buscar produtos:", error);
      }
    }
    fetchProfile();
  }, [])

  const onSubmit: SubmitHandler<IUpdateProfileInput> = async (values) => {
    try {
      const { data } = await ProfilesService.updateProfileRequest(values);

      console.log(data)
    } catch {
      setError("root", {
        message: "Email ou senha inválidos",
      });
    }
  };


  return (
    <form className="signin-container" onSubmit={handleSubmit(onSubmit)}>
      <div className="content">
        <label className="labelTitle">Meu Perfil</label>

        <Controller
          name="name"
          control={control}
          rules={{ required: "Nome é obrigatório" }}
          render={({ field, fieldState }) => (
            <>
              <input
                {...field}
                className="input"
                type="text"
                placeholder="Digite seu Email"
              />
              {fieldState.error && (
                <span className="labelError">{fieldState.error.message}</span>
              )}
            </>
          )}
        />

        <Controller
          name="cpf"
          control={control}
          rules={{ required: "CPF é obrigatório" }}
          render={({ field, fieldState }) => (
            <>
              <input
                {...field}
                className="input"
                type="text"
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
          Salvar
        </button>

      </div>
    </form>
  );
};

export default Profile;
