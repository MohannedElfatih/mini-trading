import 'reflect-metadata';
import fastifyCors from '@fastify/cors';
import fastifyWebsocket from '@fastify/websocket';
import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import {
  FastifyAdapter,
  NestFastifyApplication,
} from '@nestjs/platform-fastify';
import { AppModule } from './app/app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter(),
  );
  const globalPrefix = 'api';
  app.setGlobalPrefix(globalPrefix);
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  await app.register(fastifyCors, { origin: true });
  // WebSocket route `/ws` is registered in Phase 3A on top of this plugin.
  await app.register(fastifyWebsocket);

  const port = Number(process.env.PORT) || 3000;
  await app.listen(port, '0.0.0.0');
  Logger.log(`API running on http://localhost:${port}/${globalPrefix}`);
}

bootstrap();
