import { INestApplication, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { DomainErrorFilter } from './shared/http/filters/domain-error.filter';

export const openApiConfig = new DocumentBuilder().setTitle('Cuentas Claras API').addBearerAuth().build();

/** Configuración común de pipes/filtros/Swagger, compartida por main.ts y los tests e2e. */
export function configureApp(app: INestApplication): void {
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  app.useGlobalFilters(new DomainErrorFilter());
  SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, openApiConfig));
}
