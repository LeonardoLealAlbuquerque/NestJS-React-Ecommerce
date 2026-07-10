import { HttpStatus, INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ServeStaticModule } from '@nestjs/serve-static';
import { TestingModule, Test } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import * as path from 'path';
import globalConfig from 'src/global-config/global.config';
import * as request from 'supertest';
import { makeCreateUserDto, makeCreateUserDtoAuth } from './utils/user-mock';
import { UserModule } from 'src/user/user.module';
import { AppModule } from 'src/app/app.module';
import { GlobalConfigModule } from 'src/global-config/global-config.module';

const login = async (
  app: INestApplication,
  email: string,
  password: string,
) => {
  const response = await request(app.getHttpServer())
    .post('/auth')
    .send({ email, password });
  return response.body.accessToken;
};

const createUserAndLogin = async (app: INestApplication) => {
  const createUserDto = makeCreateUserDtoAuth();
  const userLogin = {
    name: createUserDto.name,
    email: createUserDto.email,
    password: createUserDto.password,
  };
  await request(app.getHttpServer()).post('/user').send(createUserDto);

  return login(app, userLogin.email, userLogin.password);
};

describe('AppController (e2e)', () => {
  let app: INestApplication;
  let authToken: string;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forFeature(globalConfig),
        TypeOrmModule.forRoot({
          type: 'postgres',
          host: 'localhost',
          port: 5432,
          username: 'postgres',
          database: 'testing',
          password: '1234',
          autoLoadEntities: true,
          synchronize: true,
          dropSchema: true,
        }),
        ServeStaticModule.forRoot({
          rootPath: path.resolve(__dirname, '..', '..', 'pictures'),
          serveRoot: '/pictures',
        }),
        UserModule,
        AppModule,
        GlobalConfigModule,
      ],
    }).compile();

    app = module.createNestApplication();

    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );

    await app.init();
    authToken = await createUserAndLogin(app);
  });

  afterEach(async () => {
    await app.close();
  });

  describe('POST /users', () => {
    it('should create a user whitout erros', async () => {
      const createUserDto = makeCreateUserDto();
      const response = await request(app.getHttpServer())
        .post('/user')
        .send(createUserDto)
        .expect(HttpStatus.CREATED);

      expect(response.body).toEqual(
        expect.objectContaining({
          id: expect.any(String),
          password: expect.any(String),
          name: createUserDto.name,
          email: createUserDto.email,
          role: createUserDto.role,
          isActive: true,
          createdAt: expect.any(String),
        }),
      );
    });

    it('should geet an error with invalid email', async () => {
      const createUserDto = makeCreateUserDto();
      await request(app.getHttpServer())
        .post('/user')
        .send(createUserDto)
        .expect(HttpStatus.CREATED);

      const response = await request(app.getHttpServer())
        .post('/user')
        .send(createUserDto)
        .expect(HttpStatus.CONFLICT);

      expect(response.body.message).toBe('E-mail já está cadastrado.');
    });

    it('should generate a error with short password', async () => {
      const createUserDto = makeCreateUserDto({ password: '123' });
      const response = await request(app.getHttpServer())
        .post('/user')
        .send(createUserDto)
        .expect(HttpStatus.BAD_REQUEST);

      expect(response.body.message).toEqual([
        'password must be longer than or equal to 6 characters',
      ]);
    });
  });

  describe('GET /users', () => {
    it('should return all users', async () => {
      const createUserDto = makeCreateUserDto();
      await request(app.getHttpServer())
        .post('/user')
        .send(createUserDto)
        .expect(HttpStatus.CREATED);
      const response = await request(app.getHttpServer())
        .get('/user')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(HttpStatus.OK);

      expect(response.body).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            id: expect.any(String),
            email: createUserDto.email,
            name: createUserDto.name,
          }),
        ]),
      );
    });
  });

  describe('GET /users/:id', () => {
    it('should return a user by id', async () => {
      const createUserDto = makeCreateUserDto();
      const createResponse = await request(app.getHttpServer())
        .post('/user')
        .send(createUserDto)
        .expect(HttpStatus.CREATED);

      const userId = createResponse.body.id;

      const response = await request(app.getHttpServer())
        .get(`/user/${userId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(HttpStatus.OK);

      expect(response.body).toEqual(
        expect.objectContaining({
          id: userId,
          email: createUserDto.email,
          name: createUserDto.name,
        }),
      );
    });
    it('should return error for user not found', async () => {
      const nonExistentId = 'b8b12f27-04f5-4c8c-a7ee-bc79cfb52d99';
      await request(app.getHttpServer())
        .get(`/user/${nonExistentId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(HttpStatus.NOT_FOUND);
    });
  });

  describe('PATCH /users/:id', () => {
    it('should update a user', async () => {
      const createUserDto = makeCreateUserDto();
      const createResponse = await request(app.getHttpServer())
        .post('/user')
        .send(createUserDto)
        .expect(HttpStatus.CREATED);

      const userId = createResponse.body.id;
      const authToken = await login(
        app,
        createUserDto.email,
        createUserDto.password,
      );

      const updateResponse = await request(app.getHttpServer())
        .patch(`/user/${userId}`)
        .send({
          name: 'Updated Name',
        })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(HttpStatus.OK);

      expect(updateResponse.body).toEqual(
        expect.objectContaining({
          id: userId,
          name: 'Updated Name',
        }),
      );
    });

    it('should return error for updating non-existing user', async () => {
      const nonExistentId = 'b8b12f27-04f5-4c8c-a7ee-bc79cfb52d99';
      await request(app.getHttpServer())
        .patch(`/user/${nonExistentId}`)
        .send({ name: 'Updated Name' })
        .set('Authorization', `Bearer ${authToken}`);
      expect(HttpStatus.NOT_FOUND);
    });
  });

  describe('DELETE /user/:id', () => {
    it('should delete a user', async () => {
      const createUserDto = makeCreateUserDto();
      const createResponse = await request(app.getHttpServer())
        .post('/user')
        .send(createUserDto)
        .expect(HttpStatus.CREATED);
      const expected = {
        message: `Usuário com ID ${createResponse.body.id} apagado.`,
      };

      const authToken = await login(
        app,
        createUserDto.email,
        createUserDto.password,
      );
      const userId = createResponse.body.id;
      const response = await request(app.getHttpServer())
        .delete(`/user/${userId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(HttpStatus.OK);

      expect(response.body.message).toBe(expected.message);
    });

    it('should return error for person not found', async () => {
      const nonExistentId = 'b8b12f27-04f5-4c8c-a7ee-bc79cfb52d99';
      await request(app.getHttpServer())
        .delete(`/user/${nonExistentId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(HttpStatus.NOT_FOUND);
    });
  });
});
