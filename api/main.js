import 'reflect-metadata';
import { Body, Controller, Get, Headers, HttpException, Module, Param, Post } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { CampusError, createCampus } from './campus.js';

const campus = createCampus();
const token = authorization => authorization?.match(/^Bearer (\S+)$/i)?.[1];

class CampusController {
  group(auth) { return campus.group(token(auth)); }
  assign(auth,id,body) { return campus.assign(token(auth),id,body?.role); }
  enter(auth,id) { return campus.enter(token(auth),id); }
  health() { return { status: 'ok' }; }
  register(body) { return campus.register(body); }
  login(body) { return campus.login(body); }
  logout(auth) { return campus.logout(token(auth)); }
  me(auth) { return campus.me(token(auth)); }
  applicants(auth) { return campus.applicants(token(auth)); }
  approve(auth, id) { return campus.approve(token(auth), id); }
  courses(auth) { return campus.courses(token(auth)); }
}

const routes = [
  [Get('group'), 'group', Headers('authorization')],
  [Post('applicants/:id/role'), 'assign', Headers('authorization'), Param('id'), Body()],
  [Post('courses/:id/enter'), 'enter', Headers('authorization'), Param('id')],
  [Get('health'), 'health'],
  [Post('register'), 'register', Body()],
  [Post('login'), 'login', Body()],
  [Post('logout'), 'logout', Headers('authorization')],
  [Get('me'), 'me', Headers('authorization')],
  [Get('applicants'), 'applicants', Headers('authorization')],
  [Post('applicants/:id/approve'), 'approve', Headers('authorization'), Param('id')],
  [Get('courses'), 'courses', Headers('authorization')],
];
for (const [route, name, ...parameters] of routes) {
  const prototype = CampusController.prototype;
  const method = prototype[name];
  prototype[name] = async function (...args) {
    try { return await method.apply(this, args); }
    catch (error) {
      if (error instanceof CampusError) throw new HttpException(error.message, error.status);
      throw new HttpException('No se pudo completar la solicitud.', 502);
    }
  };
  parameters.forEach((decorate, index) => decorate(prototype, name, index));
  route(prototype, name, Object.getOwnPropertyDescriptor(prototype, name));
}
Controller()(CampusController);

class AppModule {}
Module({ controllers: [CampusController] })(AppModule);
const app = await NestFactory.create(AppModule);
await app.listen(Number(process.env.PORT || 3001), '127.0.0.1');
