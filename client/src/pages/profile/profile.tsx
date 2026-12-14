import { useCallback, useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import imageAvatar from "../../assets/image_avatar.png";
import {
  ACCOUNT_UPDATED_EVENT,
  getAvatarUrl,
  getCurrentUser,
  uploadCurrentUserAvatar,
  type ICurrentUser,
} from "../../services/user";
import { ProfilesService } from "../../services/profiles";
import { useCepLookup } from "../../hooks/useCepLookup";
import type { IAddress } from "../../interfaces/IAdress";
import type { IProfile, IUpdateProfileInput } from "../../interfaces/IProfile";
import "./profile.css";

const MAX_AVATAR_SIZE = 5 * 1024 * 1024;
const ALLOWED_AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp"];

const emptyProfileForm: IUpdateProfileInput = {
  name: "",
  cpf: "",
  birthDate: "",
  phone: "",
  address: {
    cep: "",
    street: "",
    number: "",
    district: "",
    city: "",
    state: "",
    zipCode: "",
  },
  emergencyContact: {
    name: "",
    phone: "",
    relationship: "",
  },
};

function profileFormValues(profile: IProfile): IUpdateProfileInput {
  return {
    name: profile.name,
    cpf: profile.cpf ?? "",
    birthDate: profile.birthDate ?? "",
    phone: profile.phone ?? "",
    address: {
      cep: profile.address?.cep ?? "",
      street: profile.address?.street ?? "",
      number: profile.address?.number ?? "",
      district: profile.address?.district ?? "",
      city: profile.address?.city ?? "",
      state: profile.address?.state ?? "",
      zipCode: profile.address?.zipCode ?? "",
    },
    emergencyContact: {
      name: profile.emergencyContact?.name ?? "",
      phone: profile.emergencyContact?.phone ?? "",
      relationship: profile.emergencyContact?.relationship ?? "",
    },
  };
}

function normalizeProfile(values: IUpdateProfileInput): IUpdateProfileInput {
  const address = {
    cep: values.address?.cep?.trim() || null,
    street: values.address?.street?.trim() || null,
    number: values.address?.number?.trim() || null,
    district: values.address?.district?.trim() || null,
    city: values.address?.city?.trim() || null,
    state: values.address?.state?.trim().toUpperCase() || null,
    zipCode: values.address?.zipCode?.trim() || null,
  };
  const emergencyContact = {
    name: values.emergencyContact?.name?.trim() || null,
    phone: values.emergencyContact?.phone?.trim() || null,
    relationship: values.emergencyContact?.relationship?.trim() || null,
  };
  const hasEmergencyContact = Object.values(emergencyContact).some(Boolean);

  return {
    name: values.name?.trim(),
    cpf: values.cpf?.replace(/\D/g, "") || null,
    birthDate: values.birthDate || null,
    phone: values.phone?.trim() || null,
    address,
    emergencyContact: hasEmergencyContact ? emergencyContact : null,
  };
}

const Profile = () => {
  const avatarInput = useRef<HTMLInputElement>(null);
  const [account, setAccount] = useState<ICurrentUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingError, setLoadingError] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<IUpdateProfileInput>({ defaultValues: emptyProfileForm });

  const fillAddress = useCallback(
    (address: IAddress) => {
      setValue("address.street", address.street, {
        shouldDirty: true,
        shouldValidate: true,
      });
      setValue("address.district", address.neighborhood, {
        shouldDirty: true,
        shouldValidate: true,
      });
      setValue("address.city", address.city, {
        shouldDirty: true,
        shouldValidate: true,
      });
      setValue("address.state", address.state, {
        shouldDirty: true,
        shouldValidate: true,
      });
    },
    [setValue],
  );
  const { lookupCep, isLoading: cepLoading, error: cepLookupError } =
    useCepLookup(fillAddress);

  const loadAccount = useCallback(async () => {
    setLoading(true);
    setLoadingError(false);
    try {
      const [profile, currentAccount] = await Promise.all([
        ProfilesService.getProfile(),
        getCurrentUser(),
      ]);
      reset(profileFormValues(profile));
      setAccount(currentAccount);
    } catch {
      toast.error("Não foi possível carregar sua conta.");
      setLoadingError(true);
    } finally {
      setLoading(false);
    }
  }, [reset]);

  useEffect(() => {
    void loadAccount();
  }, [loadAccount]);

  const cepField = register("address.cep", {
    validate: (value) =>
      !value ||
      /^\d{5}-?\d{3}$/.test(value) ||
      "Informe um CEP válido.",
  });
  const cepError = errors.address?.cep?.message ?? cepLookupError;

  const onSubmit = async (values: IUpdateProfileInput) => {
    const emergencyValues = [
      values.emergencyContact?.name,
      values.emergencyContact?.phone,
      values.emergencyContact?.relationship,
    ].map((value) => value?.trim() ?? "");
    const hasPartialEmergencyContact =
      emergencyValues.some(Boolean) && emergencyValues.some((value) => !value);

    if (hasPartialEmergencyContact) {
      toast.error("Preencha todos os campos do contato de emergência.");
      return;
    }

    try {
      const updatedProfile = normalizeProfile(values);
      await ProfilesService.updateProfileRequest(updatedProfile);
      if (account && updatedProfile.name) {
        setAccount({ ...account, name: updatedProfile.name });
        window.dispatchEvent(new Event(ACCOUNT_UPDATED_EVENT));
      }
      toast.success("Perfil atualizado com sucesso.");
    } catch {
      toast.error("Não foi possível atualizar seu perfil.");
    }
  };

  const onAvatarSelected = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_AVATAR_TYPES.includes(file.type)) {
      toast.error("Escolha uma imagem JPEG, PNG ou WEBP.");
      event.target.value = "";
      return;
    }
    if (file.size > MAX_AVATAR_SIZE) {
      toast.error("A imagem deve ter no máximo 5 MB.");
      event.target.value = "";
      return;
    }

    setUploadingAvatar(true);
    try {
      const updatedAccount = await uploadCurrentUserAvatar(file);
      setAccount(updatedAccount);
      window.dispatchEvent(new Event(ACCOUNT_UPDATED_EVENT));
      toast.success("Foto de perfil atualizada.");
    } catch {
      toast.error("Não foi possível atualizar sua foto de perfil.");
    } finally {
      setUploadingAvatar(false);
      event.target.value = "";
    }
  };

  if (loading) {
    return (
      <main className="account-page">
        <p className="account-status" role="status">
          Carregando sua conta...
        </p>
      </main>
    );
  }

  if (loadingError || !account) {
    return (
      <main className="account-page">
        <section className="account-status" role="alert">
          <p>Não foi possível carregar sua conta.</p>
          <button type="button" onClick={() => void loadAccount()}>
            Tentar novamente
          </button>
        </section>
      </main>
    );
  }

  return (
    <main className="account-page">
      <header className="account-page-heading">
        <p className="account-eyebrow">Minha conta</p>
        <h1>Meu perfil</h1>
        <p>Gerencie seus dados pessoais e informações de entrega.</p>
      </header>

      <section className="account-card">
        <div className="account-summary">
          <img
            className="account-avatar"
            src={getAvatarUrl(account.avatarKey) ?? imageAvatar}
            alt={`Foto de ${account.name}`}
            onError={(event) => {
              event.currentTarget.src = imageAvatar;
            }}
          />
          <div className="account-identity">
            <h2>{account.name}</h2>
            <p>{account.email}</p>
          </div>
          <input
            ref={avatarInput}
            className="account-file-input"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={onAvatarSelected}
            aria-label="Escolher foto de perfil"
          />
          <button
            className="account-avatar-button"
            type="button"
            disabled={uploadingAvatar}
            onClick={() => avatarInput.current?.click()}
          >
            {uploadingAvatar ? "Enviando..." : "Alterar foto"}
          </button>
        </div>

        <form className="account-form" onSubmit={handleSubmit(onSubmit)}>
          <section className="account-section">
            <h2>Dados pessoais</h2>
            <div className="account-fields">
              <label className="account-field account-field-wide">
                <span>Nome completo</span>
                <input
                  {...register("name", {
                    validate: (value) =>
                      Boolean(value?.trim()) || "Nome é obrigatório.",
                  })}
                  type="text"
                  autoComplete="name"
                  aria-invalid={Boolean(errors.name)}
                />
                {errors.name && (
                  <span className="account-field-error" role="alert">
                    {errors.name.message}
                  </span>
                )}
              </label>

              <label className="account-field">
                <span>CPF</span>
                <input
                  {...register("cpf", {
                    validate: (value) =>
                      !value ||
                      /^\d{11}$/.test(value) ||
                      "Informe os 11 dígitos do CPF.",
                  })}
                  type="text"
                  inputMode="numeric"
                  maxLength={11}
                  placeholder="Somente números"
                  aria-invalid={Boolean(errors.cpf)}
                />
                {errors.cpf && (
                  <span className="account-field-error" role="alert">
                    {errors.cpf.message}
                  </span>
                )}
              </label>

              <label className="account-field">
                <span>Data de nascimento</span>
                <input
                  {...register("birthDate")}
                  type="date"
                  aria-invalid={Boolean(errors.birthDate)}
                />
              </label>

              <label className="account-field">
                <span>Telefone</span>
                <input
                  {...register("phone")}
                  type="tel"
                  autoComplete="tel"
                  placeholder="(00) 00000-0000"
                  aria-invalid={Boolean(errors.phone)}
                />
              </label>
            </div>
          </section>

          <section className="account-section">
            <h2>Endereço</h2>
            <div className="account-fields">
              <label className="account-field">
                <span>CEP</span>
                <input
                  {...cepField}
                  type="text"
                  autoComplete="postal-code"
                  placeholder="00000-000"
                  aria-invalid={Boolean(cepError)}
                  aria-describedby={
                    cepError ? "account-cep-error" : undefined
                  }
                  onChange={(event) => {
                    cepField.onChange(event);
                    clearErrors("address.cep");
                    void lookupCep(event.target.value);
                  }}
                />
                {cepLoading && (
                  <span className="account-field-hint" role="status">
                    Consultando CEP...
                  </span>
                )}
                {cepError && (
                  <span
                    id="account-cep-error"
                    className="account-field-error"
                    role="alert"
                  >
                    {cepError}
                  </span>
                )}
              </label>

              <label className="account-field account-field-wide">
                <span>Rua</span>
                <input
                  {...register("address.street")}
                  type="text"
                  autoComplete="address-line1"
                  placeholder="Nome da rua"
                />
              </label>

              <label className="account-field">
                <span>Número</span>
                <input
                  {...register("address.number")}
                  type="text"
                  autoComplete="address-line2"
                  placeholder="Número"
                />
              </label>

              <label className="account-field">
                <span>Bairro</span>
                <input
                  {...register("address.district")}
                  type="text"
                  placeholder="Bairro"
                />
              </label>

              <label className="account-field">
                <span>Cidade</span>
                <input
                  {...register("address.city")}
                  type="text"
                  autoComplete="address-level2"
                  placeholder="Cidade"
                />
              </label>

              <label className="account-field">
                <span>Estado</span>
                <input
                  {...register("address.state")}
                  type="text"
                  autoComplete="address-level1"
                  maxLength={2}
                  placeholder="UF"
                />
              </label>
            </div>
          </section>

          <section className="account-section">
            <h2>Contato de emergência <span>(opcional)</span></h2>
            <div className="account-fields">
              <label className="account-field">
                <span>Nome</span>
                <input
                  {...register("emergencyContact.name")}
                  type="text"
                  placeholder="Nome do contato"
                />
              </label>

              <label className="account-field">
                <span>Telefone</span>
                <input
                  {...register("emergencyContact.phone")}
                  type="tel"
                  placeholder="(00) 00000-0000"
                />
              </label>

              <label className="account-field">
                <span>Vínculo</span>
                <input
                  {...register("emergencyContact.relationship")}
                  type="text"
                  placeholder="Ex.: familiar"
                />
              </label>
            </div>
          </section>

          <div className="account-form-actions">
            <button
              className="account-save-button"
              type="submit"
              disabled={isSubmitting || cepLoading}
            >
              {isSubmitting ? "Salvando..." : "Salvar alterações"}
            </button>
          </div>
        </form>
      </section>
    </main>
  );
};

export default Profile;
