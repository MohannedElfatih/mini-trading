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
import { MarketStreamService } from './app/stream/market-stream.service';

async function bootstrap() {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter(),
  );
  const globalPrefix = 'api';
  app.setGlobalPrefix(globalPrefix);
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  await app.register(fastifyCors, { origin: true });
  await app.register(fastifyWebsocket);
  // `/ws` lives outside the `/api` global prefix, so register it on the raw Fastify instance.
  app.get(MarketStreamService).registerRoutes(app.getHttpAdapter().getInstance() as never);

  const port = Number(process.env.PORT) || 3000;
  await app.listen(port, '0.0.0.0');
  Logger.log(`API running on http://localhost:${port}/${globalPrefix}`);
}

bootstrap();
