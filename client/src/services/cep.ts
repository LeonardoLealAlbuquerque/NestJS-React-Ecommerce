import axios from "axios";
import type { IAddress } from "../interfaces/IAdress";

interface ViaCepResponse {
  response: IAddress;
  status?: number;
}

export async function getAddressByCEP(
  cep: string
): Promise<ViaCepResponse> {
  const { data, status } = await axios.get(
    `https://viacep.com.br/ws/${cep}/json/`
  );

  if (data.erro) {
    throw new Error("CEP não encontrado");
  }
  const res: IAddress = {
    street: data.logradouro,
    neighborhood: data.bairro,
    city: data.localidade,
    state: data.uf,
  }

  return {
    response: res,
    status
  };
}