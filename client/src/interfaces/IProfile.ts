export interface IProfile {
    id: string;
    name: string;
    cpf: string;
    birthDate: string;
    phone: string;

    createdAt: string;
    createdBy: string;

    updatedAt?: string;
    updatedBy?: string;

    user: {
        id: string;
    };

    emergencyContact?: {
        name: string;
        telephone: string;
        kinship: string;
    };

    address?: {
        street: string;
        city: string;
        state: string;
        zipCode: string;
    };
}

export interface ICreateProfileInput {
    name: string;
    cpf: string;
    birthDate: string;
    phone: string;

    emergencyContact?: {
        name: string;
        telephone: string;
        kinship: string;
    };

    address?: {
        street: string;
        city: string;
        state: string;
        zipCode: string;
    };
}

export type IUpdateProfileInput = Partial<ICreateProfileInput>;
