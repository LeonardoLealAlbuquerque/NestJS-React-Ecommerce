export class TokenPayloadDto {
  sub: string;
  email: string;
  role?: import('src/user/entities/user.entity').UserRole;
  iat: number;
  exp: number;
  aud: string;
  iss: string;
}
