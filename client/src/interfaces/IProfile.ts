export interface IProfile {
    id: string;
    name: string;
    cpf: string | null;
    birthDate: string | null;
    phone: string | null;

    createdAt: string;
    createdBy: string;

    updatedAt?: string;
    updatedBy?: string;

    user: {
        id: string;
    };

    emergencyContact?: {
        name: string | null;
        phone: string | null;
        relationship: string | null;
    } | null;

    address?: {
        street: string | null;
        number: string | null;
        district: string | null;
        city: string | null;
        state: string | null;
        zipCode: string | null;
        cep: string | null;
    } | null;
}

export interface IUpdateProfileInput {
    name?: string;
    cpf?: string | null;
    birthDate?: string | null;
    phone?: string | null;

    emergencyContact?: {
        name: string | null;
        phone: string | null;
        relationship: string | null;
    } | null;

    address?: {
        street: string | null;
        number: string | null;
        district: string | null;
        city: string | null;
        state: string | null;
        zipCode: string | null;
        cep: string | null;
    } | null;
}
