import { HttpException, HttpStatus, ValidationPipe } from '@nestjs/common';
import { ValidationError } from 'class-validator';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { CORS_ORIGIN, PORT } from './common/constants';
import cookieParser from 'cookie-parser';

function flattenValidationErrors(
  errors: ValidationError[],
  prefix = '',
): { field: string; message: string }[] {
  const result: { field: string; message: string }[] = [];
  for (const e of errors) {
    const field = prefix ? `${prefix}.${e.property}` : e.property;
    if (e.constraints) {
      result.push({ field, message: Object.values(e.constraints)[0] ?? 'Invalid value' });
    }
    if (e.children?.length) {
      result.push(...flattenValidationErrors(e.children, field));
    }
  }
  return result;
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.use(cookieParser());
  app.setGlobalPrefix('api/v1');

  app.enableCors({
    origin: CORS_ORIGIN,
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      exceptionFactory: (errors) =>
        new HttpException({ errors: flattenValidationErrors(errors) }, HttpStatus.BAD_REQUEST),
    }),
  );

  await app.listen(PORT);
}
bootstrap();
