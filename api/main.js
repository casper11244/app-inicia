import 'reflect-metadata';
import { Controller, Get, Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
class HealthController { status() { return { status: 'ok' }; } }
Get('health')(HealthController.prototype, 'status', Object.getOwnPropertyDescriptor(HealthController.prototype, 'status'));
Controller()(HealthController);
class AppModule {}
Module({ controllers: [HealthController] })(AppModule);
const app = await NestFactory.create(AppModule);
await app.listen(Number(process.env.PORT || 3001), '127.0.0.1');
