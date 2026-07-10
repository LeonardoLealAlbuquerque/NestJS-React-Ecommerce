import { NestFactory } from '@nestjs/core';
import { AppModule } from './app/app.module';
import { ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  if(process.env.NODE_ENV === 'production'){
    app.use(helmet());

    app.enableCors({
      origin: 'https://meuapp.com.br',
    })
  }else{
     app.enableCors({
      origin: 'http://localhost:5173',
      credentials: true, 
    })
  }

  const documentBuilderConfig = new DocumentBuilder()
    .setTitle('Ecommerce API')
    .setDescription('Loja virtual de produtos')
    .setVersion('1.0')
    .addBearerAuth()
    .build()

  const document = SwaggerModule.createDocument(app, documentBuilderConfig);

  SwaggerModule.setup('docs', app, document);

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
